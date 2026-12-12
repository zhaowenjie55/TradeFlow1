@echo off
setlocal
cd /d "%~dp0"
set "DEMO_URL=http://127.0.0.1:18080"

docker info >nul 2>&1
if errorlevel 1 (
    echo Open Docker Desktop, wait for the engine to start, and run this file again.
    goto failed
)

if /i "%~1"=="stop" goto stop

docker compose -f compose.local-demo.yml up -d --build
if errorlevel 1 goto failed

echo Waiting for TradeFlow to start...
for /l %%A in (1,1,60) do (
    curl.exe --fail --silent --max-time 2 "%DEMO_URL%/api/auth/csrf" >nul 2>&1
    if not errorlevel 1 goto ready
    ping -n 3 127.0.0.1 >nul
)
echo TradeFlow did not become ready. Recent application logs:
docker compose -f compose.local-demo.yml logs --tail 30 frontend backend
goto failed

:ready
docker compose -f compose.local-demo.yml exec -T postgres psql -v ON_ERROR_STOP=1 -U tradeflow_demo -d tradeflow_demo < "ops\local-demo-products.sql"
if errorlevel 1 goto failed

echo TradeFlow is ready at %DEMO_URL%/app
start "" "%DEMO_URL%/app"
exit /b 0

:stop
docker compose -f compose.local-demo.yml down
if errorlevel 1 goto failed
exit /b 0

:failed
echo See the Windows quick-start guide in README.md.
pause
exit /b 1
