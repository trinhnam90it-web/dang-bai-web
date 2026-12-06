@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Dang bai web - DUNG DONG CUA SO NAY khi dang dung phan mem
if not exist "%ProgramFiles%\nodejs\node.exe" goto :run
set "PATH=%ProgramFiles%\nodejs;%PATH%"

:run
if not exist node_modules (
  echo Phan mem chua duoc cai dat. Hay chay file CAI-DAT.bat truoc.
  pause
  exit /b 1
)
set LAUNCHER=1
set OPEN_BROWSER=1
rem Khi tu chay luc bat may (tham so "an") thi khong mo trinh duyet
if /i "%~1"=="an" set OPEN_BROWSER=0

:start
node server.js
if %errorlevel%==42 (
  echo.
  echo Da cap nhat xong, dang khoi dong lai...
  set OPEN_BROWSER=0
  goto :start
)
echo.
echo Phan mem da dung. Neu co loi, chup man hinh cua so nay de duoc ho tro.
pause
