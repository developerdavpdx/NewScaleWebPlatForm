@echo off
setlocal
echo ============================================
echo  PTM NewScale - SIMULACION (no copia nada)
echo ============================================
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0desplegar.ps1" -Environment TEST -Simular %*
echo.
pause
