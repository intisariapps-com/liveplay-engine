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
set "LP_RUNTIME=%~dp0runtime"
if not exist "%LP_RUNTIME%\node.exe" if exist "%~dp0..\runtime\node.exe" set "LP_RUNTIME=%~dp0..\runtime"
if not exist "%LP_RUNTIME%\node.exe" set "LP_RUNTIME=%~dp0"
set "LP_ENTRY=apps\server\cli.ts"
if exist "%LP_RUNTIME%\server.mjs" set "LP_ENTRY=server.mjs"
cd /d "%LP_RUNTIME%"
title LivePlay - Monitor lokal (ADMIN)
if "%~1"=="" (
  "%LP_RUNTIME%\node.exe" "%LP_ENTRY%" --open
) else (
  "%LP_RUNTIME%\node.exe" "%LP_ENTRY%" %*
)
if errorlevel 1 (
  echo Server tidak dapat berjalan. Pastikan semua file diekstrak dan port lokal tersedia ^(3210-3220^).
  pause
)
