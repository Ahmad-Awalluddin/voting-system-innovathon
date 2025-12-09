@echo off
start "" cmd /k "node app.js"
timeout /t 1 >nul
start "" "http://localhost:3000"


