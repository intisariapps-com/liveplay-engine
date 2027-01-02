@echo off
setlocal
set "LP_RUNTIME=%~dp0runtime"
if not exist "%~dp0runtime\node.exe" set "LP_RUNTIME=%~dp0"
cd /d "%LP_RUNTIME%"
title LivePlay - Monitor lokal
if "%~1"=="" (
  "%LP_RUNTIME%\node.exe" "apps\server\cli.ts" --open
) else (
  "%LP_RUNTIME%\node.exe" "apps\server\cli.ts" %*
)
if errorlevel 1 (
  echo Server tidak dapat berjalan. Pastikan semua file diekstrak dan port lokal tersedia ^(3210-3220^).
  pause
)
