@echo off
setlocal
pushd "%~dp0" || exit /b 1
node.exe -e "process.exit(process.versions.node.split('.')[0]==='24'?0:1)" >nul 2>&1
if errorlevel 1 (
  echo [CEK] Pasang atau aktifkan Node.js 24 lalu buka terminal baru.
  echo Panduan ada di docs\LOCAL.md
  set "result=1"
) else (
  node.exe "scripts\local-check.ts"
  set "result=0"
  if errorlevel 1 set "result=1"
)
popd
if /i not "%~1"=="--no-pause" pause
exit /b %result%
