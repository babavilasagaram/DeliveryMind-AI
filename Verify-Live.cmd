@echo off
cd /d "%~dp0"
node --env-file-if-exists=.env verify-live.mjs
if errorlevel 1 echo Live verification incomplete. Check the messages above.
pause
