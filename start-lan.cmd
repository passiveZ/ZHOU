@echo off
setlocal
cd /d "%~dp0"
set "PY=python"
where py >nul 2>&1 && set "PY=py -3"
%PY% -c "import sys; assert sys.version_info >= (3,10)" >nul 2>&1
if errorlevel 1 (
 echo Please install Python 3.10 or newer from python.org first.
 pause
 exit /b 1
)
%PY% -c "from websockets.asyncio.server import serve" >nul 2>&1
if errorlevel 1 (
 echo This launcher needs the Python websockets library.
 choice /m "Install websockets from PyPI for this user"
 if errorlevel 2 exit /b 1
 %PY% -m pip install --user "websockets>=15,<17"
 if errorlevel 1 (
  pause
  exit /b 1
 )
)
chcp 65001 >nul
%PY% -X utf8 lan_server.py
pause
