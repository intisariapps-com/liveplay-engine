"""Loopback-only FastAPI Local Gemini Sidecar (127.0.0.1:4981)."""
from __future__ import annotations

from contextlib import asynccontextmanager
import os
from pathlib import Path

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

from gemini_session_manager import GeminiSessionManager, SidecarError


class CompletionRequest(BaseModel):
    prompt: str
    timeout_sec: float | None = 35.0


def default_cookie_dir() -> Path:
    env_dir = os.getenv("LIVEPLAY_GEMINI_COOKIE_DIR", "").strip()
    if env_dir:
        return Path(env_dir)
    local_app_data = os.getenv("LOCALAPPDATA") or str(Path.home() / "AppData" / "Local")
    return Path(local_app_data) / ".liveplay" / "gemini-sidecar" / "cookies"


def create_app(
    *,
    manager: GeminiSessionManager | None = None,
    enable_watcher: bool = True,
) -> FastAPI:
    session_manager = manager or GeminiSessionManager(cookie_dir=default_cookie_dir())

    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        await session_manager.reload_cookies()
        if enable_watcher:
            session_manager.start_watcher()
        try:
            yield
        finally:
            await session_manager.close_all()

    app = FastAPI(title="LivePlay Local Gemini Sidecar", version="1.0.0", lifespan=lifespan)

    @app.get("/v1/health")
    async def get_health():
        return session_manager.health()

    @app.post("/v1/cookies/reload")
    async def reload_cookies():
        return await session_manager.reload_cookies()

    @app.post("/v1/chat/completions")
    async def chat_completions(body: CompletionRequest):
        prompt = (body.prompt or "").strip()
        if not prompt:
            raise HTTPException(status_code=400, detail={"code": "EMPTY_PROMPT", "message": "Prompt tidak boleh kosong."})
        timeout_s = max(5.0, min(120.0, float(body.timeout_sec or 35.0)))
        try:
            return await session_manager.send_chat(prompt, timeout_seconds=timeout_s)
        except SidecarError as err:
            status = 504 if err.code == "TIMEOUT" else 502
            raise HTTPException(status_code=status, detail={"code": err.code, "message": str(err)}) from err

    return app


app = create_app()


if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("LIVEPLAY_GEMINI_SIDECAR_PORT", "4981"))
    uvicorn.run(app, host="127.0.0.1", port=port, log_level="info")
