@echo off
setlocal
cd /d "%~dp0"
echo Finish the current reply before stopping. Both players will disconnect.
choice /c YN /m "Stop Dustwave and keep all saves?"
if errorlevel 2 exit /b
if not errorlevel 1 exit /b
docker compose stop
pause
