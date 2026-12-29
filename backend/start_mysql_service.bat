@echo off
echo Starting MySQL80 Windows Service...
echo Please click 'Yes' on the Administrator prompt if asked.
powershell -NoProfile -Command "Start-Process cmd -ArgumentList '/c net start MySQL80 & echo. & echo MySQL service started successfully! & pause' -Verb RunAs"

