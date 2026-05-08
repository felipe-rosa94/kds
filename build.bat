@echo off
setlocal EnableDelayedExpansion

echo.
echo ====================
echo Versao do app
echo ====================
echo.

set /p op_versao=Deseja alterar a versao? (sim = 1/nao = enter):

if "!op_versao!"=="1" (
    for /f "delims=" %%i in ('npm version patch --no-git-tag-version') do set versao=%%i
    set versao=!versao:~1!
    echo Nova versao: !versao!
)

if not defined versao (
    for /f "delims=" %%i in ('npm pkg get version') do set versao=%%i
    set versao=!versao:"=!
    set versao=!versao: =!
    echo Versao: !versao!
)

echo.
echo ====================
echo Gravando no .env
echo ====================
echo.

set foundVersion=0

(
    for /f "usebackq delims=" %%L in (".env") do (
        set "line=%%L"
        echo !line! | findstr /B "NEXT_PUBLIC_VERSION=" >nul
        if !errorlevel! == 0 (
            echo NEXT_PUBLIC_VERSION=!versao!
            set foundVersion=1
        ) else (
            echo !line!
        )
    )
) > temp.env

if "!foundVersion!"=="0" (
    echo NEXT_PUBLIC_VERSION=!versao!>> temp.env
)

move /y temp.env .env >nul

echo.
echo ====================
echo Compilando app
echo ====================
echo.

call npm run build
if errorlevel 1 (
    echo ERRO no build!
    pause
    exit /b 1
)

echo.
echo ====================
echo Limpando pasta antiga
echo ====================
echo.

if exist kds rmdir /S /Q kds
mkdir kds

echo.
echo ====================
echo Movendo arquivos
echo ====================
echo.

robocopy .next\standalone kds /E >nul
robocopy .next\static kds\.next\static /E >nul
if exist public robocopy public kds\public /E >nul

echo.
echo ====================
echo ENTER para gerar o ZIP...
echo ====================
echo.
pause

set zipName=kds-!versao!.zip

if exist "!zipName!" del "!zipName!"

"C:\Program Files\7-Zip\7z.exe" a -tzip "!zipName!" kds\ >nul

echo ZIP gerado: !zipName!
echo.

echo.
echo ====================
echo Upload app
echo ====================
echo.

set /p op_send=Deseja enviar o zip? (sim = 1/nao = enter):

if "!op_send!"=="1" (
    if exist "!zipName!" (
        echo Enviando !zipName!...
        curl -X PUT -T "!zipName!" "https://ftp.bitbar.com.br/util/upload.php?filename=!zipName!&destdir=download&passe=4dc0a28e3915b6177d9f19171c8d0d4f" || echo ERRO no upload!
    ) else (
        echo Arquivo nao encontrado!
    )
)

echo.
echo ====================
echo Deletar pasta
echo ====================
echo.

set /p op_delete=Deseja apagar a pasta kds? (sim = 1/nao = enter):

if "!op_delete!"=="1" (
    if exist kds rmdir /S /Q kds
    echo Pasta deletada
)

echo Processo concluido! versao: !versao!

pause
