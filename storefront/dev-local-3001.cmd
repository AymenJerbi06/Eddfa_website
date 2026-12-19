@echo off
title EDDFA site preview - http://127.0.0.1:3001/fr
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js is not installed on this computer. Install the LTS version from nodejs.org, then run this again. & pause & exit /b 1)
if not exist node_modules\next\package.json (echo Installing the site's packages, this takes a minute... & call npm install)
echo EDDFA site, presentation mode, with live reload.
echo The site opens in your browser at http://127.0.0.1:3001/fr as soon as it is ready.
echo Close this window to stop the preview. Its messages are also saved in dev-3001.log.
echo.
node scripts\dev-preview.mjs
pause
