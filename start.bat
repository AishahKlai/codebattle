@echo off
chcp 65001 >nul
title CodeBattle
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo [X] Node.js не найден. Скачайте LTS-версию с https://nodejs.org и запустите этот файл снова.
  pause
  exit /b
)
where python >nul 2>nul
if errorlevel 1 (
  echo [X] Python не найден. Скачайте с https://python.org
  echo     При установке ОБЯЗАТЕЛЬНО отметьте галочку "Add python.exe to PATH".
  pause
  exit /b
)

where g++ >nul 2>nul
if errorlevel 1 echo [!] g++ не найден - задания на C++ будут недоступны. Установите MSYS2/MinGW-w64 и добавьте g++ в PATH.
where javac >nul 2>nul
if errorlevel 1 echo [!] javac не найден - задания на Java будут недоступны. Установите JDK 17+ с https://adoptium.net

echo.
echo   Запускаю CodeBattle...  Чтобы остановить сервер - закройте это окно.
echo.
start "" http://localhost:3000
node server\server.js
pause
