@echo off
title GlobSuite Platform Launcher
echo ========================================================
echo Launching GlobSuite Enterprise Platform
echo 1. Starting Backend API Server (Port 8000)...
echo 2. Starting Frontend Web Portal (Port 5173)...
echo ========================================================

start "GlobSuite Backend API" cmd /k "%~dp0run_backend.bat"
timeout /t 3 /nobreak >nul
start "GlobSuite Web Portal" cmd /k "%~dp0run_frontend.bat"

echo.
echo Both servers have been launched in separate terminal windows.
echo - Backend API:  http://127.0.0.1:8000/
echo - Swagger Docs: http://127.0.0.1:8000/api/docs/
echo - Frontend Web: http://localhost:5173/
echo.
pause

