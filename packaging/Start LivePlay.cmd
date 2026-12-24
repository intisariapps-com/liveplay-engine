@echo off
setlocal
cd /d "%~dp0"
echo Salin tautan Dashboard lengkap di bawah ke browser pribadi Anda.
echo Biarkan jendela ini tetap terbuka selama sesi.
"%~dp0node.exe" "apps\server\cli.ts"
if errorlevel 1 (
  echo Server tidak dapat berjalan. Pastikan semua file diekstrak dan port 3210 tersedia.
  pause
)
