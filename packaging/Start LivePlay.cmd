@echo off
setlocal
cd /d "%~dp0"
title LivePlay - Monitor lokal
if "%~1"=="" (
  "%~dp0node.exe" "apps\server\cli.ts" --open
) else (
  "%~dp0node.exe" "apps\server\cli.ts" %*
)
if errorlevel 1 (
  echo Server tidak dapat berjalan. Pastikan semua file diekstrak dan port lokal tersedia ^(3210-3220^).
  pause
)
