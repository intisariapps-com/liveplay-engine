"""Netscape cookie parser and Gemini Web UI artifact sanitizer."""
from pathlib import Path
import re

BLOCKED_COOKIE_NAMES = frozenset({"COMPASS"})
REQUIRED_COOKIE_NAMES = frozenset({"__Secure-1PSID", "__Secure-1PSIDTS"})
_FOLLOWUP_TAG_RE = re.compile(r"<FollowUp\b[^>]*?(?:/>|>.*?</FollowUp>)", re.IGNORECASE | re.DOTALL)


def strip_gemini_ui_artifacts(text: str) -> str:
    """Remove Gemini Web UI tags such as <FollowUp .../> from raw completion text."""
    if not isinstance(text, str):
        return ""
    return _FOLLOWUP_TAG_RE.sub("", text).strip()


def filter_essential_cookies(cookies: dict[str, str]) -> dict[str, str]:
    """Drop __Host-* and blocked cookies before initializing GeminiClient."""
    filtered: dict[str, str] = {}
    for name, value in (cookies or {}).items():
        if not isinstance(name, str) or not isinstance(value, str) or not value:
            continue
        if name.startswith("__Host-") or name in BLOCKED_COOKIE_NAMES:
            continue
        filtered[name] = value
    return filtered


def parse_netscape_cookies(path: Path) -> dict[str, str]:
    """Parse a 7-column Netscape cookie .txt file into a sanitized cookie dict."""
    raw: dict[str, str] = {}
    if not path.is_file():
        return raw
    for line in path.read_text(encoding="utf-8", errors="ignore").splitlines():
        stripped = line.strip()
        if not stripped:
            continue
        if stripped.startswith("#HttpOnly_"):
            stripped = stripped[len("#HttpOnly_"):]
        elif stripped.startswith("#"):
            continue
        parts = stripped.split("\t")
        if len(parts) < 7:
            continue
        domain = parts[0].lower().lstrip(".")
        if domain != "google.com" and not domain.endswith(".google.com"):
            continue
        name = parts[5].strip()
        value = parts[6].strip()
        if name and value:
            raw[name] = value
    return filter_essential_cookies(raw)


def has_required_cookies(cookies: dict[str, str]) -> bool:
    return all(bool(cookies.get(name)) for name in REQUIRED_COOKIE_NAMES)
