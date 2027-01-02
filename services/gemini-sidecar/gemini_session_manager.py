"""Persistent Gemini WebAPI session manager with folder watcher, atomic reload, and failover."""
from __future__ import annotations

import asyncio
import hashlib
import logging
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Callable

from cookie_parser import has_required_cookies, parse_netscape_cookies, strip_gemini_ui_artifacts

logger = logging.getLogger(__name__)
COOKIE_SCAN_INTERVAL_SECONDS = 3.0
COOKIE_SCAN_DEBOUNCE_SECONDS = 0.75
DEFAULT_INIT_TIMEOUT_SECONDS = 25.0
DEFAULT_REQUEST_TIMEOUT_SECONDS = 35.0
DEFAULT_REFRESH_INTERVAL_SECONDS = 3600


class SidecarError(RuntimeError):
    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code = code


@dataclass
class ManagedGeminiSession:
    account_id: str
    source: str
    fingerprint: str
    client: Any
    state: str = "active"
    loaded_at: float = field(default_factory=time.time)
    last_error: str | None = None
    operation_lock: asyncio.Lock = field(default_factory=asyncio.Lock)


def _default_client_factory(psid: str, psidts: str) -> Any:
    from gemini_webapi import GeminiClient  # type: ignore

    return GeminiClient(psid, psidts)


def _account_id_for(psid: str) -> str:
    return hashlib.sha256(f"psid:{psid}".encode("utf-8")).hexdigest()[:12]


def _cookie_fingerprint(cookies: dict[str, str]) -> str:
    joined = "|".join(f"{k}={cookies[k]}" for k in sorted(cookies.keys()))
    return hashlib.sha256(joined.encode("utf-8")).hexdigest()


class GeminiSessionManager:
    """Maintains one persistent GeminiClient per deduplicated cookie account."""

    def __init__(
        self,
        cookie_dir: Path,
        *,
        client_factory: Callable[[str, str], Any] | None = None,
        init_timeout_seconds: float = DEFAULT_INIT_TIMEOUT_SECONDS,
        refresh_interval_seconds: int = DEFAULT_REFRESH_INTERVAL_SECONDS,
    ):
        self.cookie_dir = Path(cookie_dir)
        self._client_factory = client_factory or _default_client_factory
        self._init_timeout = max(1.0, float(init_timeout_seconds))
        self._refresh_interval = max(3600, int(refresh_interval_seconds))
        self._sessions: dict[str, ManagedGeminiSession] = {}
        self._reload_lock = asyncio.Lock()
        self._rr_index = 0
        self._watcher_task: asyncio.Task[None] | None = None
        self._last_dir_sig: str = ""

    def _scan_dir_signature(self) -> str:
        if not self.cookie_dir.exists():
            return ""
        items = []
        for p in sorted(self.cookie_dir.glob("*.txt")):
            if p.name.startswith(".tmp_"):
                continue
            try:
                st = p.stat()
                items.append(f"{p.name}:{st.st_mtime_ns}:{st.st_size}")
            except OSError:
                continue
        return "|".join(items)

    async def reload_cookies(self) -> dict[str, int | bool]:
        """Atomically load/reload cookie files; reject invalid updates without dropping healthy sessions."""
        async with self._reload_lock:
            self.cookie_dir.mkdir(parents=True, exist_ok=True)
            rejected = 0
            seen_ids: set[str] = set()

            for path in sorted(self.cookie_dir.glob("*.txt")):
                if path.name.startswith(".tmp_"):
                    continue
                cookies = parse_netscape_cookies(path)
                if not has_required_cookies(cookies):
                    rejected += 1
                    continue
                psid = cookies["__Secure-1PSID"]
                psidts = cookies["__Secure-1PSIDTS"]
                acc_id = _account_id_for(psid)
                fp = _cookie_fingerprint(cookies)
                seen_ids.add(acc_id)

                existing = self._sessions.get(acc_id)
                if existing and existing.fingerprint == fp and existing.state == "active":
                    continue

                candidate = self._client_factory(psid, psidts)
                if hasattr(candidate, "cookies"):
                    candidate.cookies = dict(cookies)
                try:
                    await asyncio.wait_for(
                        candidate.init(
                            timeout=180.0,
                            watchdog_timeout=45,
                            auto_close=False,
                            auto_refresh=False,
                            verbose=False,
                        ),
                        timeout=self._init_timeout + 5.0,
                    )
                except Exception as exc:
                    rejected += 1
                    logger.warning("[Sidecar] Cookie update rejected for %s: %s", path.name, type(exc).__name__)
                    try:
                        await candidate.close()
                    except Exception:
                        pass
                    # Atomic reload: preserve existing active session if present
                    continue

                old = self._sessions.get(acc_id)
                self._sessions[acc_id] = ManagedGeminiSession(
                    account_id=acc_id,
                    source=path.name,
                    fingerprint=fp,
                    client=candidate,
                    state="active",
                )
                if old is not None:
                    try:
                        await old.client.close()
                    except Exception:
                        pass

            # Remove sessions whose cookie files were deleted
            for removed_id in [aid for aid in self._sessions if aid not in seen_ids]:
                old = self._sessions.pop(removed_id, None)
                if old is not None:
                    try:
                        await old.client.close()
                    except Exception:
                        pass

            self._last_dir_sig = self._scan_dir_signature()
            active = sum(1 for s in self._sessions.values() if s.state == "active")
            return {"reloaded": True, "active": active, "rejected": rejected, "total": len(self._sessions)}

    async def send_chat(self, prompt: str, timeout_seconds: float = DEFAULT_REQUEST_TIMEOUT_SECONDS) -> dict[str, Any]:
        active_sessions = [s for s in self._sessions.values() if s.state == "active"]
        if not active_sessions:
            raise SidecarError("NO_ACTIVE_SESSIONS", "Tidak ada sesi Gemini aktif. Jalankan sync atau login profil Chrome.")

        start_idx = self._rr_index % len(active_sessions)
        self._rr_index = (self._rr_index + 1) % len(active_sessions)
        ordered = active_sessions[start_idx:] + active_sessions[:start_idx]

        last_code = "UNAUTHENTICATED"
        last_msg = "Semua akun gagal merespons."

        for sess in ordered:
            t0 = time.monotonic()
            try:
                async with sess.operation_lock:
                    resp = await asyncio.wait_for(sess.client.generate_content(prompt), timeout=timeout_seconds)
                raw = getattr(resp, "text", None)
                if raw is None:
                    raw = str(resp)
                clean = strip_gemini_ui_artifacts(raw)
                sess.last_error = None
                return {
                    "text": clean,
                    "account_id": sess.account_id,
                    "latency_ms": int((time.monotonic() - t0) * 1000),
                }
            except asyncio.TimeoutError:
                last_code = "TIMEOUT"
                last_msg = f"Akun {sess.account_id} melewati batas waktu {int(timeout_seconds)} detik."
                sess.last_error = last_code
            except Exception as exc:
                err_name = f"{type(exc).__name__}: {exc}".lower()
                if "auth" in err_name or "cookie" in err_name or "401" in err_name or "403" in err_name:
                    sess.state = "expired"
                    last_code = "UNAUTHENTICATED"
                    last_msg = f"Sesi akun {sess.account_id} kedaluwarsa."
                else:
                    last_code = "UPSTREAM_ERROR"
                    last_msg = f"Akun {sess.account_id} gagal: {type(exc).__name__}"
                sess.last_error = last_code

        raise SidecarError(last_code, last_msg)

    def health(self) -> dict[str, Any]:
        accounts = [
            {
                "account_id": s.account_id,
                "source": s.source,
                "state": s.state,
                "last_error": s.last_error,
            }
            for s in self._sessions.values()
        ]
        active = sum(1 for s in self._sessions.values() if s.state == "active")
        expired = sum(1 for s in self._sessions.values() if s.state != "active")
        return {
            "ok": True,
            "active": active,
            "expired": expired,
            "total": len(accounts),
            "accounts": accounts,
        }

    def start_watcher(self) -> None:
        if self._watcher_task is not None and not self._watcher_task.done():
            return
        self._watcher_task = asyncio.create_task(self._watch_loop())

    async def _watch_loop(self) -> None:
        while True:
            try:
                await asyncio.sleep(COOKIE_SCAN_INTERVAL_SECONDS)
                sig = self._scan_dir_signature()
                if sig != self._last_dir_sig:
                    await asyncio.sleep(COOKIE_SCAN_DEBOUNCE_SECONDS)
                    await self.reload_cookies()
            except asyncio.CancelledError:
                break
            except Exception as exc:
                logger.warning("[Sidecar] Watcher error: %s", type(exc).__name__)

    async def close_all(self) -> None:
        if self._watcher_task is not None:
            self._watcher_task.cancel()
            try:
                await self._watcher_task
            except asyncio.CancelledError:
                pass
            self._watcher_task = None
        for sess in list(self._sessions.values()):
            try:
                await sess.client.close()
            except Exception:
                pass
        self._sessions.clear()
