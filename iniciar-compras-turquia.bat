@echo off
cd /d "%~dp0"
start "" http://localhost:3077
python -m http.server 3077
