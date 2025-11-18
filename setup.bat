@echo off
echo ========================================
echo School Management System - Startup
echo ========================================
echo.

echo [1/5] Checking Node.js installation...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js is not installed!
    echo Please install Node.js from https://nodejs.org
    pause
    exit /b 1
)
echo ✓ Node.js found

echo.
echo [2/5] Checking PostgreSQL connection...
echo Make sure PostgreSQL is running on localhost:5432
echo.

echo [3/5] Installing dependencies...
call npm install
if %errorlevel% neq 0 (
    echo ERROR: Failed to install dependencies
    pause
    exit /b 1
)
echo ✓ Dependencies installed

echo.
echo [4/5] Setting up database...
echo Running Prisma migrations...
call npx prisma generate
call npx prisma migrate deploy
if %errorlevel% neq 0 (
    echo.
    echo WARNING: Migration failed. This might be because:
    echo  - PostgreSQL is not running
    echo  - DATABASE_URL in .env.local is incorrect
    echo  - Database 'school' does not exist
    echo.
    echo You can try to fix this and run: npx prisma migrate deploy
    echo.
)

echo.
echo [5/5] Seeding database with test data...
call npx prisma db seed
if %errorlevel% neq 0 (
    echo.
    echo WARNING: Seeding failed. You can seed later with: npx prisma db seed
    echo.
)

echo.
echo ========================================
echo Setup Complete!
echo ========================================
echo.
echo To start the development server, run:
echo   npm run dev
echo.
echo Then open: http://localhost:3000
echo.
echo Test login credentials:
echo   Username: admin
echo   Password: password123
echo   Role: Admin
echo.
pause
