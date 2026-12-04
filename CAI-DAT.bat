@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
title Cai dat phan mem Dang bai web

echo ==================================================
echo      CAI DAT PHAN MEM DANG BAI WEB
echo ==================================================
echo.

rem ---- Kiem tra vi tri thu muc ----
echo "%~dp0" | findstr /i /c:"My Drive" /c:"Google Drive" /c:"OneDrive" /c:"Dropbox" >nul
if not errorlevel 1 (
  echo CANH BAO: Thu muc phan mem dang nam trong Google Drive / OneDrive / Dropbox:
  echo   "%~dp0"
  echo Cac thu muc dong bo nay lam hong qua trinh cai dat.
  echo Hay chep thu muc dang-bai-web sang o C, vi du C:\dang-bai-web
  echo roi chay lai CAI-DAT.bat trong thu muc moi.
  echo.
  pause
  exit /b 1
)

rem ---- Buoc 1: kiem tra Node.js ----
call :find_node
if not errorlevel 1 goto :node_ready

echo [1/4] Chua co Node.js. Dang tu dong cai Node.js...
where winget >nul 2>nul
if errorlevel 1 goto :node_msi
winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
call :find_node
if not errorlevel 1 goto :node_ready

:node_msi
echo.
echo Dang tai bo cai Node.js tu nodejs.org (khoang 30 MB, vui long doi)...
set "NODE_MSI=%TEMP%\nodejs-lts-x64.msi"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; [Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12; $v=(Invoke-RestMethod 'https://nodejs.org/dist/index.json' | Where-Object { $_.lts } | Select-Object -First 1).version; Write-Host ('Phien ban Node.js: ' + $v); Invoke-WebRequest ('https://nodejs.org/dist/' + $v + '/node-' + $v + '-x64.msi') -OutFile $env:NODE_MSI -UseBasicParsing"
if errorlevel 1 goto :manual_node
echo Dang cai Node.js... Neu Windows hoi quyen, hay bam Yes.
msiexec /i "%NODE_MSI%" /passive /norestart
del "%NODE_MSI%" >nul 2>nul
call :find_node
if errorlevel 1 goto :manual_node

:node_ready
node -e "process.exit(parseInt(process.versions.node)>=20?0:1)"
if errorlevel 1 (
  echo Node.js tren may qua cu. Can ban 20 tro len.
  goto :manual_node
)
for /f "delims=" %%v in ('node -v') do echo [1/4] Da co Node.js %%v

rem ---- Buoc 2: cai thu vien ----
echo [2/4] Dang cai thu vien (can mang Internet, 1-3 phut)...
call npm install --omit=dev --no-audit --no-fund
if not errorlevel 1 if exist "node_modules\express\package.json" if exist "node_modules\@anthropic-ai\sdk\package.json" goto :deps_ok
(
  echo.
  echo LOI: Cai thu vien that bai.
  echo  - Kiem tra mang Internet.
  echo  - Thu muc phan mem khong duoc nam trong Google Drive / OneDrive.
  echo Sau do chay lai CAI-DAT.bat
  pause
  exit /b 1
)

:deps_ok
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
echo   2. Bam nut "Windows Installer (.msi)", mo file vua tai va bam Next den khi xong.
echo   3. Chay lai file CAI-DAT.bat nay.
start "" "https://nodejs.org/en/download"
pause
exit /b 1

:find_node
rem Tim node.exe (ke ca khi vua cai xong ma PATH chua cap nhat)
where node >nul 2>nul
if not errorlevel 1 exit /b 0
if exist "%ProgramFiles%\nodejs\node.exe" (
  set "PATH=%ProgramFiles%\nodejs;%PATH%"
  exit /b 0
)
exit /b 1
