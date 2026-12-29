@echo off
title GlobSuite Backend API Server (Django)
cd /d "%~dp0backend"
echo ========================================================
echo Starting GlobSuite Backend API on http://127.0.0.1:8000
echo ========================================================
.\venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
pause

