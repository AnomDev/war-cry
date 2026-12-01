@echo off
title War Cry
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Iniciar-WarCry.ps1"
echo.
echo El servidor se ha detenido. Pulsa una tecla para cerrar.
pause >nul
