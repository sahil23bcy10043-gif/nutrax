@echo off
REM NutraX GCP Deployment Setup Script for Windows
REM This script provides setup instructions for Windows users

cls
echo.
echo ========================================
echo    NutraX GCP Deployment Setup
echo ========================================
echo.

setlocal enabledelayedexpansion

set "PROJECT_ID=nutrax-492909"
set "GITHUB_USERNAME=sahil23bcy10043-gif"
set "REGION=us-central1"

echo Step 1: Check Prerequisites
echo.
where git >nul 2>nul && (
    echo [OK] Git is installed
) || (
    echo [!] Git not found - install from https://git-scm.com
)
echo.

echo Step 2: Initialize Git Repository
cd /d "%~dp0"
if not exist ".git" (
    git init
    git config user.name "NutraX Developer"
    git config user.email "developer@nutrax.local"
    echo [OK] Git repository initialized
) else (
    echo [OK] Git repository already exists
)
echo.

echo Step 3: Add GitHub Remote
echo To add your GitHub repository, run in PowerShell:
echo.
echo   git remote add origin https://github.com/%GITHUB_USERNAME%/nutrax.git
echo   git branch -M main
echo   git add .
echo   git commit -m "Initial commit: NutraX deployment setup"
echo   git push -u origin main
echo.

echo Step 4: Required GitHub Actions Secrets
echo.
echo Navigate to: https://github.com/%GITHUB_USERNAME%/nutrax/settings/secrets/actions
echo.
echo Set these secrets:
echo   - GCP_SA_KEY: Contents of service account JSON key
echo   - JWT_SECRET: Random 32+ character string
echo.

echo Step 5: Create GCP Service Account
echo.
echo Run in PowerShell (with GCP SDK installed):
echo.
echo   gcloud iam service-accounts create github-actions ^
echo     --display-name="GitHub Actions Deployment" ^
echo     --project=%PROJECT_ID%
echo.
echo   gcloud projects add-iam-policy-binding %PROJECT_ID% ^
echo     --member=serviceAccount:github-actions@%PROJECT_ID%.iam.gserviceaccount.com ^
echo     --role=roles/run.admin
echo.
echo   gcloud projects add-iam-policy-binding %PROJECT_ID% ^
echo     --member=serviceAccount:github-actions@%PROJECT_ID%.iam.gserviceaccount.com ^
echo     --role=roles/storage.admin
echo.
echo   gcloud projects add-iam-policy-binding %PROJECT_ID% ^
echo     --member=serviceAccount:github-actions@%PROJECT_ID%.iam.gserviceaccount.com ^
echo     --role=roles/iam.serviceAccountUser
echo.
echo   gcloud iam service-accounts keys create %%USERPROFILE%%\nutrax-gcp-key.json ^
echo     --iam-account=github-actions@%PROJECT_ID%.iam.gserviceaccount.com
echo.

echo Step 6: Enable GCP APIs
echo.
echo Run in PowerShell:
echo.
echo   gcloud services enable run.googleapis.com --project=%PROJECT_ID%
echo   gcloud services enable storage-api.googleapis.com --project=%PROJECT_ID%
echo.

echo.
echo ========================================
echo    Next Steps:
echo ========================================
echo.
echo 1. Install GCP SDK if not already installed:
echo    https://cloud.google.com/sdk/docs/install
echo.
echo 2. Follow the steps above in PowerShell
echo.
echo 3. Read DEPLOYMENT_GUIDE.md for detailed instructions
echo.
echo 4. Push your code to GitHub to trigger deployment
echo.
echo ========================================
echo.

pause
