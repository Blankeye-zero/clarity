@echo off
call "C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\VC\Auxiliary\Build\vcvars64.bat"
cd /d "C:\Users\fires\projects\cli-tools\clarity\pgvector-0.8.2"
set PGROOT=C:\Program Files\PostgreSQL\16
echo Cleaning previous build artifacts...
nmake /f Makefile.win clean 2>nul
echo Building pgvector...
nmake /f Makefile.win
if %errorlevel% neq 0 (
    echo BUILD FAILED
    exit /b 1
)
echo Build succeeded. Installing...
nmake /f Makefile.win install
if %errorlevel% neq 0 (
    echo INSTALL FAILED
    exit /b 1
)
echo Done! pgvector installed to PostgreSQL 16.
