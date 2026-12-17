@echo off
echo ===================================================
echo HMS Backup Project Launcher (2026-02-10 20:22)
echo ===================================================
echo.

echo 1. Ensuring Admin Account...
cd backend
node ensure_admin.js
cd ..
echo.

echo 2. Starting Backend Server (Port 5000)...
start "HMS Backup Backend" cmd /k "cd backend && node server.js"
echo Backend launched.

echo 3. Starting Frontend Client (Port 5173)...
start "HMS Backup Frontend" cmd /k "npm run dev"
echo Frontend launched.
echo.

echo ===================================================
echo Project is running!
echo Access Client: http://localhost:5173
echo Access API:    http://localhost:5000
echo ===================================================
pause
