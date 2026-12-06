@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 18+ is required. Please install Node.js and restart this launcher.
  pause
  exit /b 1
)
node dev-server.cjs
if errorlevel 1 pause
