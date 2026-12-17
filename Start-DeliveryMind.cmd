@echo off
cd /d "%~dp0"
echo Open the local address printed below.
echo Keep this window open while using the app. Press Ctrl+C to stop.
node --env-file-if-exists=.env server.mjs
pause

