@echo off
setlocal
echo ============================================
echo  PTM NewScale - Despliegue TEST
echo ============================================
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0desplegar.ps1" -Environment TEST %*
echo.
pause
