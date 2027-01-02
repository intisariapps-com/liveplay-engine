"""Unit tests for Local Gemini Sidecar (100% mocked, zero real network or Chrome calls)."""
from pathlib import Path
from types import SimpleNamespace
import asyncio
import sys

import pytest
from fastapi.testclient import TestClient

SIDECAR_DIR = Path(__file__).resolve().parents[1]
if str(SIDECAR_DIR) not in sys.path:
    sys.path.insert(0, str(SIDECAR_DIR))

from cookie_parser import parse_netscape_cookies, strip_gemini_ui_artifacts
from gemini_session_manager import GeminiSessionManager, SidecarError
from local_server import create_app


def _write_cookie_file(path: Path, psid: str, psidts: str) -> None:
    path.write_text(
        "# Netscape HTTP Cookie File\n"
        f".google.com\tTRUE\t/\tTRUE\t0\t__Secure-1PSID\t{psid}\n"
        f".google.com\tTRUE\t/\tTRUE\t0\t__Secure-1PSIDTS\t{psidts}\n"
        ".google.com\tTRUE\t/\tTRUE\t0\t__Host-GAPS\tdropme\n"
        ".google.com\tTRUE\t/\tTRUE\t0\tCOMPASS\tdropme\n",
        encoding="utf-8",
    )


class _FakeGeminiClient:
    def __init__(self, psid: str, psidts: str, *, fail_init: bool = False, fail_send: bool = False, reply_text: str = ""):
        self.psid = psid
        self.psidts = psidts
        self.fail_init = fail_init
        self.fail_send = fail_send
        self.reply_text = reply_text or f"ok:{psid}"
        self.closed = False

    async def init(self, **_kwargs):
        if self.fail_init:
            raise RuntimeError("AuthError: invalid cookies")

    async def generate_content(self, _prompt: str):
        if self.fail_send:
            raise RuntimeError("UNAUTHENTICATED session expired")
        return SimpleNamespace(text=self.reply_text)

    async def close(self):
        self.closed = True


def test_parse_netscape_cookies_and_strip_followup(tmp_path: Path):
    cookie_file = tmp_path / "profile_01.txt"
    _write_cookie_file(cookie_file, "psid_1", "ts_1")
    cookies = parse_netscape_cookies(cookie_file)
    assert cookies["__Secure-1PSID"] == "psid_1"
    assert cookies["__Secure-1PSIDTS"] == "ts_1"
    assert "__Host-GAPS" not in cookies
    assert "COMPASS" not in cookies
    assert strip_gemini_ui_artifacts('{"replies":[]}<FollowUp text="next"/>') == '{"replies":[]}'


def test_session_manager_atomic_reload_and_round_robin_failover(tmp_path: Path):
    _write_cookie_file(tmp_path / "profile_01.txt", "psid_a", "ts_a")
    _write_cookie_file(tmp_path / "profile_02.txt", "psid_b", "ts_b")

    fail_init_psids: set[str] = set()
    fail_send_psids: set[str] = {"psid_a"}

    def factory(psid: str, psidts: str):
        return _FakeGeminiClient(
            psid,
            psidts,
            fail_init=psid in fail_init_psids,
            fail_send=psid in fail_send_psids,
            reply_text=f'{{"replies":[{{"selected_id":"c1","reply_text":"from {psid}"}}]}}<FollowUp/>',
        )

    mgr = GeminiSessionManager(cookie_dir=tmp_path, client_factory=factory)

    async def scenario():
        res = await mgr.reload_cookies()
        assert res["active"] == 2
        assert res["rejected"] == 0

        # Failover: psid_a fails send -> psid_b succeeds and <FollowUp/> is stripped
        out = await mgr.send_chat("halo")
        assert "from psid_b" in out["text"]
        assert "<FollowUp" not in out["text"]

        # Atomic reload: corrupted psid_b update is rejected while previous healthy session survives
        fail_init_psids.add("psid_b")
        _write_cookie_file(tmp_path / "profile_02.txt", "psid_b", "ts_b_bad")
        reload2 = await mgr.reload_cookies()
        assert reload2["rejected"] >= 1
        assert mgr.health()["active"] >= 1
        await mgr.close_all()

    asyncio.run(scenario())


def test_local_server_endpoints_and_error_codes(tmp_path: Path):
    _write_cookie_file(tmp_path / "profile_01.txt", "psid_ok", "ts_ok")

    def factory(psid: str, psidts: str):
        return _FakeGeminiClient(psid, psidts, reply_text='{"replies":[]}')

    mgr = GeminiSessionManager(cookie_dir=tmp_path, client_factory=factory)
    app = create_app(manager=mgr, enable_watcher=False)

    with TestClient(app) as client:
        h = client.get("/v1/health")
        assert h.status_code == 200
        assert h.json()["active"] == 1

        bad = client.post("/v1/chat/completions", json={"prompt": "   "})
        assert bad.status_code == 400

        ok = client.post("/v1/chat/completions", json={"prompt": "Pilih pertanyaan"})
        assert ok.status_code == 200
        body = ok.json()
        assert body["text"] == '{"replies":[]}'
        assert "account_id" in body and "latency_ms" in body

        rel = client.post("/v1/cookies/reload")
        assert rel.status_code == 200
        assert rel.json()["reloaded"] is True


def test_local_server_returns_502_when_no_active_sessions(tmp_path: Path):
    mgr = GeminiSessionManager(cookie_dir=tmp_path, client_factory=lambda p, t: _FakeGeminiClient(p, t))
    app = create_app(manager=mgr, enable_watcher=False)

    with TestClient(app) as client:
        resp = client.post("/v1/chat/completions", json={"prompt": "Halo"})
        assert resp.status_code == 502
        assert resp.json()["detail"]["code"] == "NO_ACTIVE_SESSIONS"
