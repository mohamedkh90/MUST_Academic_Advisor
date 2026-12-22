@echo off
cd /d "%~dp0"
where swipl >nul 2>&1
if errorlevel 1 (echo Install SWI-Prolog and add it to PATH. & pause & exit /b 1)
swipl -q -s server.pl
pause
