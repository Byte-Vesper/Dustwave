@echo off
setlocal
title Dustwave 15.2 - Last Light Wi-Fi
where node >nul 2>nul
if errorlevel 1 goto :missing
node -e "process.exit(Number(process.versions.node.split('.')[0])>=24?0:1)"
if errorlevel 1 goto :missing
node "%~dp0rooms150.mjs"
if errorlevel 1 pause
exit /b
:missing
echo This optional Wi-Fi host needs Node.js 24 or newer on one computer.
echo Your friend only needs a browser. See README.md for setup.
pause
exit /b 1
