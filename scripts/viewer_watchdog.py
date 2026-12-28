"""Pantau jumlah penonton real TikTok LIVE dari LivePlay / TikTok LIVE Studio.

Jika jumlah penonton turun di bawah ambang batas (--threshold, bawaan 2)
selama beberapa pemeriksaan berturut-turut (--grace, bawaan 3), skrip akan
memanggil POST /api/live-studio/end pada server LivePlay lokal untuk
mengakhiri siaran dengan aman.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path


def load_operator_token() -> str:
    local_app_data = os.environ.get("LOCALAPPDATA") or str(Path.home())
    token_path = Path(local_app_data) / ".liveplay" / "operator.token"
    if not token_path.exists():
        raise FileNotFoundError(f"Token operator tidak ditemukan di {token_path}")
    return token_path.read_text(encoding="utf-8").strip()


def post_json(base_url: str, route: str, token: str, payload: dict) -> dict:
    url = base_url.rstrip("/") + route
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        method="POST",
        headers={
            "Authorization": f"Bearer {token}",
            "Origin": base_url.rstrip("/"),
            "Content-Type": "application/json",
        },
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        return json.loads(resp.read().decode("utf-8"))


def extract_viewer_count(op_payload: dict) -> int | None:
    """Ambil jumlah penonton dari tikfinityDiagnostics.viewerCount pada POST /api/operator."""
    diag = op_payload.get("tikfinityDiagnostics")
    if isinstance(diag, dict):
        v = diag.get("viewerCount")
        if isinstance(v, (int, float)) and not isinstance(v, bool):
            return int(v)
    return None


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Watchdog penonton TikTok LIVE untuk mengakhiri siaran otomatis."
    )
    parser.add_argument("--base-url", default="http://127.0.0.1:3210", help="URL server LivePlay lokal.")
    parser.add_argument("--threshold", type=int, default=2, help="Batas minimum penonton (bawaan: 2).")
    parser.add_argument("--interval", type=float, default=10.0, help="Interval cek dalam detik (bawaan: 10).")
    parser.add_argument("--grace", type=int, default=3, help="Jumlah cek berturut-turut di bawah batas sebelum end live (bawaan: 3).")
    parser.add_argument("--dry-run", action="store_true", help="Hanya pantau dan log tanpa benar-benar mengakhiri LIVE.")
    args = parser.parse_args()

    token = load_operator_token()
    below_count = 0
    print(
        f"[Watchdog] Aktif | url={args.base_url} | threshold<{args.threshold} | "
        f"interval={args.interval}s | grace={args.grace} | dry_run={args.dry_run}",
        flush=True,
    )

    while True:
        try:
            op = post_json(args.base_url, "/api/operator", token, {})
            studio = post_json(args.base_url, "/api/live-studio/status", token, {})
            studio_status = studio.get("liveStudioStatus") or {}
            viewers = extract_viewer_count(op)
            is_live = studio_status.get("streamStatus") == 2 or studio_status.get("label") == "live"
            ts = time.strftime("%H:%M:%S")

            if viewers is None:
                print(
                    f"[{ts}] [Watchdog] Menunggu event roomUser (viewerCount) dari TikFinity "
                    f"(live={is_live})",
                    flush=True,
                )
                below_count = 0
            elif not is_live:
                print(
                    f"[{ts}] [Watchdog] Status bukan LIVE (label={studio_status.get('label', 'unknown')}, viewers={viewers})",
                    flush=True,
                )
                below_count = 0
            elif viewers < args.threshold:
                below_count += 1
                print(
                    f"[{ts}] [Watchdog] Penonton {viewers} < {args.threshold} "
                    f"({below_count}/{args.grace})",
                    flush=True,
                )
                if below_count >= args.grace:
                    if args.dry_run:
                        print(f"[{ts}] [Watchdog] DRY-RUN: akan memanggil /api/live-studio/end", flush=True)
                        below_count = 0
                    else:
                        print(f"[{ts}] [Watchdog] Mengirim permintaan akhiri LIVE...", flush=True)
                        end_res = post_json(
                            args.base_url, "/api/live-studio/end", token, {"confirm": True}
                        )
                        print(f"[{ts}] [Watchdog] Hasil end live: {end_res}", flush=True)
                        return 0
            else:
                if below_count:
                    print(f"[{ts}] [Watchdog] Penonton pulih ({viewers} >= {args.threshold}), reset counter.", flush=True)
                else:
                    print(f"[{ts}] [Watchdog] OK viewers={viewers}", flush=True)
                below_count = 0
        except urllib.error.HTTPError as err:
            print(f"[{time.strftime('%H:%M:%S')}] [Watchdog] HTTP {err.code}: {err.reason}", flush=True)
        except Exception as exc:
            print(f"[{time.strftime('%H:%M:%S')}] [Watchdog] Error: {exc}", flush=True)

        time.sleep(max(1.0, args.interval))


if __name__ == "__main__":
    raise SystemExit(main())
