@echo off
setlocal

set "REPO_URL=https://github.com/Nikola0803/gold-crm.git"
set "BRANCH=main"

cd /d "%~dp0"

echo ============================================
echo   GOLD CRM - Deploy to GitHub
echo ============================================
echo.

where git >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Git is not installed or not in PATH.
    echo Install it from https://git-scm.com/download/win and run this file again.
    pause
    exit /b 1
)

if exist ".git" (
    echo Wiping existing git history for a clean push...
    rmdir /s /q ".git"
)

echo Initializing git repository...
git init

git branch -M %BRANCH%

git remote get-url origin >nul 2>nul
if errorlevel 1 (
    echo Adding remote origin...
    git remote add origin %REPO_URL%
) else (
    echo Remote origin already set.
)

if not exist ".gitignore" (
    echo Creating .gitignore...
    (
        echo node_modules/
        echo dist/
        echo build/
        echo .next/
        echo .env
        echo .env.local
        echo .env.production
        echo .vercel
        echo drizzle/
    ) > .gitignore
)

echo.
echo Removing node_modules, build output, and env files from tracking (if present)...
git rm -r --cached node_modules >nul 2>nul
git rm -r --cached dist >nul 2>nul
git rm -r --cached build >nul 2>nul
git rm -r --cached .next >nul 2>nul
git rm --cached .env >nul 2>nul
git rm --cached .env.local >nul 2>nul
git rm --cached .env.production >nul 2>nul

echo Staging all changes...
git add -A

git diff --cached --quiet
if errorlevel 1 (
    echo Committing...
    git commit -m "Deploy %date% %time%"
) else (
    echo No local changes to commit.
)

echo.
echo Pushing to GitHub...
git push -u origin %BRANCH% --force

if errorlevel 1 (
    echo.
    echo [ERROR] Push failed - see messages above.
    echo If a browser/credential window popped up, sign in to GitHub then run this file again.
) else (
    echo.
    echo Done. Pushed to %REPO_URL%
    echo.
    echo Next: go to vercel.com, "Add New Project", import gold-crm, and add
    echo these Environment Variables before the first deploy:
    echo   TURSO_DATABASE_URL
    echo   TURSO_AUTH_TOKEN
    echo   WC_SITE_URL
    echo   WOOCOMMERCE_CONSUMER_KEY
    echo   WOOCOMMERCE_CONSUMER_SECRET
    echo   WP_SITE_URL
    echo   WP_CRM_API_KEY
    echo   GOLDPRICE_API_KEY
    echo   CRON_SECRET
    echo   BREVO_API_KEY
    echo ^(copy the values from your local .env.local - it is gitignored,
    echo   so it did NOT get pushed and Vercel will not have them otherwise^)
)

echo.
pause
endlocal
