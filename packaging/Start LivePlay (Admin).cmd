@echo off
setlocal
:: Cek apakah sesi sudah berjalan sebagai Administrator
net session >nul 2>&1
if not %errorlevel%==0 (
  echo Meminta izin Administrator untuk fitur Auto-Kill TikTok LIVE Studio...
  set "LP_SELF=%~f0"
  if "%~1"=="" (
    powershell -NoProfile -Command "Start-Process -FilePath $env:LP_SELF -Verb RunAs"
  ) else (
    set "LP_ARGS=%*"
    powershell -NoProfile -Command "Start-Process -FilePath $env:LP_SELF -ArgumentList $env:LP_ARGS -Verb RunAs"
  )
  exit /b
)
cd /d "%~dp0"
title LivePlay - Monitor lokal (ADMIN)
if "%~1"=="" (
  "%~dp0node.exe" "apps\server\cli.ts" --open
) else (
  "%~dp0node.exe" "apps\server\cli.ts" %*
)
if errorlevel 1 (
  echo Server tidak dapat berjalan. Pastikan semua file diekstrak dan port lokal tersedia ^(3210-3220^).
  pause
)
