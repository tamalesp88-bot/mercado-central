@echo off
chcp 65001 >nul
title Mercado Central
cd /d "%~dp0"
set "PATH=%LOCALAPPDATA%\nodejs;%PATH%"

where node >nul 2>nul || (echo No se encontro Node.js. Instalalo desde https://nodejs.org & pause & exit /b 1)

tasklist /FI "IMAGENAME eq mysqld.exe" | find /I "mysqld.exe" >nul
if errorlevel 1 (
  if exist "C:\xampp\mysql\bin\mysqld.exe" (
    echo Iniciando MySQL de XAMPP...
    start "" /B "C:\xampp\mysql\bin\mysqld.exe" --defaults-file="C:\xampp\mysql\bin\my.ini" --standalone
    timeout /t 4 /nobreak >nul
  ) else (
    echo Enciende MySQL desde el panel de XAMPP y vuelve a ejecutar este archivo.
    pause & exit /b 1
  )
)

if not exist node_modules call npm install
if not exist .env copy .env.example .env >nul

start "" http://localhost:3000
node server.js
pause
