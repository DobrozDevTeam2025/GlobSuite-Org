@echo off
cd /d "%~dp0"
echo ========================================================
echo GlobSuite - Setup MySQL Database, Migrations and Seed
echo ========================================================
.\venv\Scripts\python.exe setup_mysql.py
pause

