@echo off
cd /d "%~dp0"
where python >nul 2>&1
if not errorlevel 1 (
  python app.py
) else (
  py app.py
)
echo.
echo Keep this window open while using the website.
echo Open http://127.0.0.1:8000 in your browser.
pause
