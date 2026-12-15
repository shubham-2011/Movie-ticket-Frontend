@echo off
setlocal

set "FRONTEND_DIR=%~dp0"
for %%I in ("%~dp0..") do set "WORKSPACE_DIR=%%~fI"
set "BACKEND_DIR=%WORKSPACE_DIR%\Movie-ticket-Backend"

if not exist "%BACKEND_DIR%\dotnet-movie-api.csproj" (
  echo Backend project was not found at "%BACKEND_DIR%".
  exit /b 1
)

echo Starting Movie Ticket Backend at http://localhost:5002...
start "Backend Server" cmd /k "cd /d ""%BACKEND_DIR%"" ^&^& dotnet run --launch-profile http"

echo Starting Movie Ticket Frontend at http://localhost:4200...
start "Frontend Server" cmd /k "cd /d ""%FRONTEND_DIR%"" ^&^& npm run start"

echo Both development servers are starting in separate windows.
