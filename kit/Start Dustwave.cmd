@echo off
setlocal
cd /d "%~dp0"
title Dustwave 14.0 - Friends and family
echo.
echo   DUSTWAVE   /   PRIVATE TWO-PLAYER BETA
echo.
docker compose version >nul 2>&1
if errorlevel 1 goto docker
docker info --format "{{.OSType}}" 2>nul | findstr /x /i "linux" >nul
if errorlevel 1 goto docker
echo   1   Computer only
echo   2   This computer and phones on trusted Wi-Fi
echo.
echo   Use Wi-Fi only on a network you trust. Traffic stays on your LAN over HTTP.
echo   If you already have a game here, wait for the GM to finish before updating.
choice /c 12 /n /m "Choose 1 or 2: "
if errorlevel 3 goto end
if errorlevel 2 goto phones
if not errorlevel 1 goto end
docker compose up -d --build --wait
if errorlevel 1 goto problem
goto open
:phones
echo.
echo Use this PC's Wi-Fi or Ethernet IPv4 address from the list.
powershell.exe -NoProfile -Command "Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -match '^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)' } | Format-Table InterfaceAlias,IPAddress"
set "DUSTWAVE_PHONE_IP="
set /p "DUSTWAVE_PHONE_IP=Local IPv4 address: "
powershell.exe -NoProfile -Command "$a=$env:DUSTWAVE_PHONE_IP; if($a -notmatch '^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)' -or $a -notin (Get-NetIPAddress -AddressFamily IPv4).IPAddress){ exit 1 }"
if errorlevel 1 goto badip
docker compose -f compose.yaml -f compose.phones.yaml up -d --build --wait
if errorlevel 1 goto problem
echo Open Phones on the host to enable access and match both device labels.
:open
echo Dustwave is ready at http://127.0.0.1:14788/
start "" "http://127.0.0.1:14788/"
goto end
:docker
echo Start Docker Desktop with Linux containers and Docker Compose. See START HERE.html.
goto end
:badip
echo Choose an address from the list. The table has not been changed.
goto end
:problem
echo Startup failed. See the messages above. Open START HERE.html for help.
:end
pause
