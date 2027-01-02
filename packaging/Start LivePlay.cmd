@echo off
setlocal
set "LP_RUNTIME=%~dp0runtime"
if not exist "%LP_RUNTIME%\node.exe" if exist "%~dp0..\runtime\node.exe" set "LP_RUNTIME=%~dp0..\runtime"
if not exist "%LP_RUNTIME%\node.exe" set "LP_RUNTIME=%~dp0"
set "LP_ENTRY=apps\server\cli.ts"
if exist "%LP_RUNTIME%\server.mjs" set "LP_ENTRY=server.mjs"
cd /d "%LP_RUNTIME%"
title LivePlay - Monitor lokal
if "%~1"=="" (
  "%LP_RUNTIME%\node.exe" "%LP_ENTRY%" --open
) else (
  "%LP_RUNTIME%\node.exe" "%LP_ENTRY%" %*
)
if errorlevel 1 (
  echo Server tidak dapat berjalan. Pastikan semua file diekstrak dan port lokal tersedia ^(3210-3220^).
  pause
)
