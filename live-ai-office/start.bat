@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js belum terpasang. Pasang Node.js v20+ dari https://nodejs.org/
  pause
  exit /b 1
)
if not exist "node_modules\express" (
  echo [Live AI Office] Menginstall dependensi Node.js pertama kali...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo npm install gagal.
    pause
    exit /b 1
  )
)
node scripts\launch.mjs
