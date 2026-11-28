@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

echo ==========================================
echo   Мисия: Подкрепа - стартиране на проекта
echo ==========================================
echo.

REM --- Проверка за Node.js ---
where node >nul 2>nul
if errorlevel 1 (
  echo [ГРЕШКА] Node.js не е намерен!
  echo Изтегли и инсталирай от https://nodejs.org (LTS версията).
  echo.
  pause
  exit /b 1
)

REM ================= BACKEND (server) =================
echo [1/2] Backend (server)...
cd /d "%~dp0server"
if not exist node_modules (
  echo    Инсталирам зависимости за сървъра (само първия път)...
  call npm install
)
start "Misiya Podkrepa API" cmd /k "npm run dev"

REM ================= FRONTEND (web) =================
echo [2/2] Frontend (web)...
cd /d "%~dp0web"
if not exist node_modules (
  echo    Инсталирам зависимости за уеб частта (само първия път)...
  call npm install
)
start "Misiya Podkrepa Web" cmd /k "npm run dev"

cd /d "%~dp0"
echo.
echo ==========================================
echo   Готово! Отвориха се два прозореца:
echo     - API:  http://localhost:4000
echo     - Web:  http://localhost:5173
echo.
echo   Отвори http://localhost:5173 в браузъра.
echo   За спиране: затвори двата прозореца.
echo ==========================================
echo.
pause
