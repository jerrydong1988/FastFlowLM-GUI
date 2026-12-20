@echo off
setlocal
echo Staging FastFlowLM CLI and Desktop GUI into src\inno\stage ...

if exist stage rmdir /s /q stage
mkdir stage

if exist "..\out\flm.exe" (
    copy /y "..\out\flm.exe" "stage\flm.exe" >nul
) else (
    copy /y "..\build\flm.exe" "stage\flm.exe" >nul
)

if exist "..\out\FastFlowLM.exe" (
    copy /y "..\out\FastFlowLM.exe" "stage\FastFlowLM.exe" >nul
) else (
    copy /y "..\build\FastFlowLM.exe" "stage\FastFlowLM.exe" >nul
)

if exist "..\out\*.dll" (
    copy /y "..\out\*.dll" "stage\" >nul
) else (
    copy /y "..\lib\xrt\*.dll" "stage\" >nul
    copy /y "..\lib\*.dll" "stage\" >nul
)

copy /y "..\model_list.json" "stage\model_list.json" >nul
copy /y "..\model_info.json" "stage\model_info.json" >nul

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0write_payload.ps1"
if errorlevel 1 exit /b 1
echo Done staging src\inno\stage.
endlocal
