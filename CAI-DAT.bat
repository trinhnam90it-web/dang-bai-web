@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
title Cai dat phan mem Dang bai web

echo ==================================================
echo      CAI DAT PHAN MEM DANG BAI WEB
echo ==================================================
echo.

rem ---- Buoc 1: kiem tra Node.js ----
where node >nul 2>nul
if errorlevel 1 if exist "%ProgramFiles%\nodejs\node.exe" set "PATH=%ProgramFiles%\nodejs;%PATH%"
where node >nul 2>nul
if errorlevel 1 (
  echo [1/4] Chua co Node.js. Dang tu dong cai Node.js...
  where winget >nul 2>nul
  if errorlevel 1 goto :manual_node
  winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
  set "PATH=%ProgramFiles%\nodejs;%PATH%"
  where node >nul 2>nul
  if errorlevel 1 goto :manual_node
)
node -e "process.exit(parseInt(process.versions.node)>=20?0:1)"
if errorlevel 1 (
  echo Node.js tren may qua cu. Can ban 20 tro len.
  goto :manual_node
)
for /f "delims=" %%v in ('node -v') do echo [1/4] Da co Node.js %%v

rem ---- Buoc 2: cai thu vien ----
echo [2/4] Dang cai thu vien (can mang Internet, 1-3 phut)...
call npm install --omit=dev --no-audit --no-fund
if errorlevel 1 (
  echo.
  echo LOI: Cai thu vien that bai. Kiem tra mang Internet roi chay lai CAI-DAT.bat
  pause
  exit /b 1
)

rem ---- Buoc 3: thong tin cau hinh ----
echo [3/4] Thiet lap thong tin...
node scripts\setup.js
if errorlevel 1 (
  echo LOI: Khong luu duoc cau hinh.
  pause
  exit /b 1
)

rem ---- Buoc 4: tao bieu tuong tren man hinh ----
echo [4/4] Tao bieu tuong "Dang bai web" tren man hinh Desktop...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$d=[Environment]::GetFolderPath('Desktop'); $s=(New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $d 'Dang bai web.lnk')); $s.TargetPath='%~dp0Chay-phan-mem.bat'; $s.WorkingDirectory='%~dp0'; $s.IconLocation='%SystemRoot%\System32\shell32.dll,13'; $s.Save()"

echo.
echo ==================================================
echo   CAI DAT XONG!
echo   Tu nay chi can bam dup bieu tuong "Dang bai web"
echo   tren man hinh Desktop de mo phan mem.
echo ==================================================
echo.
choice /m "Mo phan mem ngay bay gio"
if errorlevel 2 exit /b 0
start "" "%~dp0Chay-phan-mem.bat"
exit /b 0

:manual_node
echo.
echo Khong tu cai duoc Node.js. Vui long cai thu cong:
echo   1. Trang tai Node.js se tu mo ra.
echo   2. Bam nut tai ban LTS, mo file vua tai va bam Next den khi xong.
echo   3. Chay lai file CAI-DAT.bat nay.
start "" "https://nodejs.org/vi/download"
pause
exit /b 1
