@echo off
echo Installing pgvector to PostgreSQL 16...
set SRC=C:\Users\fires\projects\cli-tools\clarity\pgvector-0.8.2
set PGROOT=C:\Program Files\PostgreSQL\16

copy "%SRC%\vector.dll" "%PGROOT%\lib\"
copy "%SRC%\vector.control" "%PGROOT%\share\extension\"
copy "%SRC%\sql\vector--*.sql" "%PGROOT%\share\extension\"

if not exist "%PGROOT%\include\server\extension\vector" mkdir "%PGROOT%\include\server\extension\vector"
copy "%SRC%\src\halfvec.h" "%PGROOT%\include\server\extension\vector\"
copy "%SRC%\src\sparsevec.h" "%PGROOT%\include\server\extension\vector\"
copy "%SRC%\src\vector.h" "%PGROOT%\include\server\extension\vector\"

echo Done! Now run in psql: CREATE EXTENSION vector;
