@echo off
setlocal
cd /d "%~dp0"
if not exist "node.exe" goto missing
if not exist "scripts\diagnostic.ts" goto missing
if not exist "packages\connectors\tikfinity\index.ts" goto missing
".\node.exe" "scripts\diagnostic.ts"
pause
exit /b
:missing
echo Ekstrak semua berkas ZIP dahulu. Jalankan Cek LivePlay.cmd dari folder hasil ekstraksi.
pause
