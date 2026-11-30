@echo off
cd /d "%~dp0"
if exist "alimama-helper\node_modules\electron\dist\electron.exe" (
  start "" "alimama-helper\node_modules\electron\dist\electron.exe" alimama-helper
) else if exist "desktop\node_modules\electron\dist\electron.exe" (
  start "" "desktop\node_modules\electron\dist\electron.exe" alimama-helper
) else (
  node scripts\launch-alimama-helper.js
)
