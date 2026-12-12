@echo off
chcp 65001 >nul
title Lumen
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 goto semnode

if not exist ".env" goto criarenv
goto dependencias

:criarenv
copy ".env.example" ".env" >nul
echo.
echo  Criei o arquivo .env. Vai abrir no Bloco de Notas:
echo  cole a URL e a chave do Supabase, salve e feche.
echo.
notepad ".env"

:dependencias
echo.
echo  Conferindo as bibliotecas. Na primeira vez demora uns minutos...
echo.
call npm install --no-audit --no-fund
if errorlevel 1 goto erroinstalar

:abrir
echo.
echo  Abrindo o Lumen no navegador. Para fechar, feche esta janela.
echo.
call npm run dev -- --open
pause
exit /b

:semnode
echo.
echo  Node.js nao encontrado. Instale a versao LTS em https://nodejs.org
echo  e depois abra este arquivo de novo.
echo.
pause
exit /b

:erroinstalar
echo.
echo  Deu erro ao instalar. Tire um print desta janela e mande pro Claude.
echo.
pause
