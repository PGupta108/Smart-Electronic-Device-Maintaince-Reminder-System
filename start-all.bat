
@echo off
echo Starting ML...
start cmd /k "cd ml & setup.bat"
timeout /t 30
echo Starting Backend...
start cmd /k "cd backend & start.bat"
timeout /t 10
echo Seeding data...
cd backend & run-seed.bat
echo ALL READY! Open frontend/login.html
pause

