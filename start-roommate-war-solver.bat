@echo off
title Roommate War Solver AI (LAN Mode)

echo Starting LAN Server...
start cmd /k node server/index.js

timeout /t 2 > nul

echo Starting Frontend...
start cmd /k npm run dev

echo.
echo Share this IP with others on same Wi-Fi
ipconfig | findstr IPv4

pause
