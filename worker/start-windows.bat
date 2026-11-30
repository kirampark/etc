@echo off
cd /d %~dp0..
:loop
git pull
call npm install --omit=dev
node worker\run.mjs
echo 워커가 멈췄어요. 10초 뒤 다시 시작해요...
timeout /t 10
goto loop
