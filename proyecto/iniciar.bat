@echo off
chcp 65001 >nul
title Mercado Central
cd /d "%~dp0"
set "PATH=%LOCALAPPDATA%\nodejs;%PATH%"

where node >nul 2>nul
if errorlevel 1 (
  echo No se encontro Node.js. Instalalo desde https://nodejs.org y vuelve a abrir este archivo.
  pause
  exit /b 1
)

tasklist | findstr /I "mysqld.exe mariadbd.exe" >nul
if errorlevel 1 (
  if exist "C:\xampp\mysql\bin\mysqld.exe" (
    echo Iniciando MySQL de XAMPP...
    start "" /B "C:\xampp\mysql\bin\mysqld.exe" --defaults-file="C:\xampp\mysql\bin\my.ini" --standalone
    timeout /t 5 /nobreak >nul
  ) else (
    echo Enciende MySQL desde el panel de XAMPP y vuelve a ejecutar este archivo.
    pause
    exit /b 1
  )
)

if not exist node_modules (
  echo Instalando dependencias, solo la primera vez...
  call npm install --omit=dev --no-audit --no-fund
  if errorlevel 1 (
    echo No se pudieron instalar las dependencias. Revisa tu conexion a internet.
    pause
    exit /b 1
  )
)

rem Crea .env y la base de datos solo si aun no existen
node scripts\setup.js
if errorlevel 1 (
  pause
  exit /b 1
)

start "" http://localhost:3000
node server.js
pause
