@echo off
cd /d "%~dp0"
echo ============================================
echo  Auto-Adding Projects From projects_inbox\
echo ============================================
python auto_add_projects.py
echo.
pause
