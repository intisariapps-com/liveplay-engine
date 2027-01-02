@echo off
setlocal
set "LP_RUNTIME=%~dp0runtime"
if not exist "%~dp0runtime\node.exe" set "LP_RUNTIME=%~dp0"
cd /d "%LP_RUNTIME%"
if not exist "node.exe" goto missing
if not exist "scripts\diagnostic.ts" goto missing
if not exist "packages\connectors\tikfinity\index.ts" goto missing
".\node.exe" "scripts\diagnostic.ts"
pause
exit /b
:missing
echo Ekstrak semua berkas ZIP dahulu. Jalankan Cek LivePlay.cmd dari folder hasil ekstraksi.
pause
