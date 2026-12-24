@echo off
setlocal
cd /d "%~dp0"
title LivePlay - Monitor lokal
"%~dp0node.exe" "apps\server\cli.ts"
if errorlevel 1 (
  echo Server tidak dapat berjalan. Pastikan semua file diekstrak dan port 3210 tersedia.
  pause
)
