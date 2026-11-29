@echo off
chcp 65001 >nul
title 셀러마진 (seller-calc) 새 PC 자동 복원기
echo [안내] PowerShell 실행 정책 제한 없이 새 PC 환경 복원 스크립트를 실행합니다...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup_new_pc.ps1"
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [오류] 복원 도중 문제가 발생했습니다. 위 안내 메시지를 확인해 주세요.
    pause
    exit /b %ERRORLEVEL%
)
echo.
pause
