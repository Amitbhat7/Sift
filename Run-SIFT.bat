@echo off
setlocal EnableExtensions

set "ROOT=%~dp0"
if "%ROOT:~-1%"=="\" set "ROOT=%ROOT:~0,-1%"

echo ==================================================
echo   Sift - Explainable Scam Inspector ^& Awareness
echo ==================================================
echo.

REM --- Locate Python for backend ---
set "BACKEND_PY=%ROOT%\backend\.venv\Scripts\python.exe"
if not exist "%BACKEND_PY%" (
    echo [Setup] Backend virtual environment not found. Creating one...
    set "SYS_PY="
    if exist "%LOCALAPPDATA%\Python\bin\python.exe" (
        set "SYS_PY=%LOCALAPPDATA%\Python\bin\python.exe"
    ) else (
        for /f "delims=" %%P in ('where python 2^>nul') do (
            if not defined SYS_PY set "SYS_PY=%%P"
        )
    )
    if not defined SYS_PY (
        echo [Error] Python was not found and backend\.venv is missing.
        pause
        exit /b 1
    )
    "%SYS_PY%" -m venv "%ROOT%\backend\.venv"
    if errorlevel 1 (
        echo [Error] Failed to create backend\.venv.
        pause
        exit /b 1
    )
    "%BACKEND_PY%" -m pip install -r "%ROOT%\backend\requirements.txt"
    if errorlevel 1 (
        echo [Error] Failed to install backend Python dependencies.
        pause
        exit /b 1
    )
)

REM --- Ensure frontend dependencies are installed ---
if not exist "%ROOT%\frontend\node_modules" (
    echo [Setup] Frontend node_modules not found. Running npm install...
    where npm >nul 2>nul
    if errorlevel 1 (
        echo [Error] Node.js / npm was not found in PATH.
        pause
        exit /b 1
    )
    pushd "%ROOT%\frontend"
    call npm install
    if errorlevel 1 (
        popd
        echo [Error] Failed to install frontend dependencies.
        pause
        exit /b 1
    )
    popd
)

REM --- Pick dedicated Sift ports (8040+ backend, 5179+ frontend) ---
set "PORT_ENV=%TEMP%\sift_ports_%RANDOM%.env"
powershell -NoProfile -Command "$b=$null; foreach($p in 8040..8060){try{$c=New-Object Net.Sockets.TcpClient('127.0.0.1',$p);$c.Close();try{$r=Invoke-WebRequest -UseBasicParsing -Uri ('http://127.0.0.1:'+$p+'/api/health') -TimeoutSec 2;if($r.Content -match 'Sift API'){$b=$p;break}}catch{}}catch{$b=$p;break}}; if(-not $b){$b=8040}; $f=$null; foreach($p in 5179..5199){try{$c=New-Object Net.Sockets.TcpClient('127.0.0.1',$p);$c.Close();try{$r=Invoke-WebRequest -UseBasicParsing -Uri ('http://127.0.0.1:'+$p) -TimeoutSec 2;if($r.Content -match 'Sift'){$f=$p;break}}catch{}}catch{$f=$p;break}}; if(-not $f){$f=5179}; ('BACKEND_PORT='+$b); ('FRONTEND_PORT='+$f)" > "%PORT_ENV%"
for /f "usebackq tokens=1,2 delims==" %%A in ("%PORT_ENV%") do set "%%A=%%B"
del "%PORT_ENV%" >nul 2>nul

if not defined BACKEND_PORT set "BACKEND_PORT=8040"
if not defined FRONTEND_PORT set "FRONTEND_PORT=5179"

REM --- Start Backend if not already listening ---
powershell -NoProfile -Command "try { $c = New-Object Net.Sockets.TcpClient('127.0.0.1', %BACKEND_PORT%); $c.Close(); exit 0 } catch { exit 1 }" >nul 2>nul
if errorlevel 1 (
    echo [Start] Launching Sift backend on http://127.0.0.1:%BACKEND_PORT% ...
    start "Sift Backend (%BACKEND_PORT%)" /D "%ROOT%\backend" cmd /k ".venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port %BACKEND_PORT%"
) else (
    echo [Info] Sift backend already running on port %BACKEND_PORT%.
)

REM --- Start Frontend if not already listening ---
powershell -NoProfile -Command "try { $c = New-Object Net.Sockets.TcpClient('127.0.0.1', %FRONTEND_PORT%); $c.Close(); exit 0 } catch { exit 1 }" >nul 2>nul
if errorlevel 1 (
    echo [Start] Launching Sift frontend on http://127.0.0.1:%FRONTEND_PORT% ...
    set "SIFT_BACKEND_URL=http://127.0.0.1:%BACKEND_PORT%"
    start "Sift Frontend (%FRONTEND_PORT%)" /D "%ROOT%\frontend" cmd /k "npm run dev -- --host 127.0.0.1 --port %FRONTEND_PORT% --strictPort"
) else (
    echo [Info] Sift frontend already running on port %FRONTEND_PORT%.
)

REM --- Wait for Sift frontend to become ready ---
echo [Wait] Waiting for Sift to become ready...
powershell -NoProfile -Command "for ($i=0; $i -lt 40; $i++) { try { $c = New-Object Net.Sockets.TcpClient('127.0.0.1', %FRONTEND_PORT%); $c.Close(); exit 0 } catch { Start-Sleep -Milliseconds 500 } } exit 1" >nul 2>nul

echo [Open] Opening http://127.0.0.1:%FRONTEND_PORT% in your default browser...
start "" "http://127.0.0.1:%FRONTEND_PORT%"

echo.
echo Sift is running at http://127.0.0.1:%FRONTEND_PORT% (API on port %BACKEND_PORT%).
echo Close the Sift Backend/Frontend terminal windows when finished.
ping -n 3 127.0.0.1 >nul
endlocal
