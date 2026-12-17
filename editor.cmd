@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "PATH=%PATH%;%LOCALAPPDATA%\Programs\MinGit\cmd"
node scripts/editor.cjs
if errorlevel 1 pause
