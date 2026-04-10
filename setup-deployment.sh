#!/bin/bash
# NutraX GCP Deployment Setup Script
# This script automates the initial setup steps

set -e

echo "🚀 NutraX GCP Deployment Setup"
echo "================================"
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

PROJECT_ID="nutrax-492909"
GITHUB_USERNAME="sahil23bcy10043-gif"
REGION="us-central1"

echo -e "${BLUE}Step 1: Check Prerequisites${NC}"
command -v git &> /dev/null && echo -e "${GREEN}✓ Git installed${NC}" || echo -e "${YELLOW}✗ Git not found${NC}"
command -v gcloud &> /dev/null && echo -e "${GREEN}✓ gcloud installed${NC}" || echo -e "${YELLOW}✗ gcloud not found (optional but recommended)${NC}"
command -v docker &> /dev/null && echo -e "${GREEN}✓ Docker installed${NC}" || echo -e "${YELLOW}✗ Docker not found (for local testing)${NC}"
echo ""

echo -e "${BLUE}Step 2: Initialize Git Repository${NC}"
if ! git remote get-url origin &> /dev/null; then
  echo "Initializing git repository..."
  git init
  git config user.name "NutraX Developer"
  git config user.email "developer@nutrax.local"
  echo -e "${GREEN}✓ Git repository initialized${NC}"
else
  echo -e "${GREEN}✓ Git repository already exists${NC}"
fi
echo ""

echo -e "${BLUE}Step 3: Add GitHub Remote${NC}"
echo "To add your GitHub repository, run:"
echo ""
echo -e "${YELLOW}  git remote add origin https://github.com/$GITHUB_USERNAME/nutrax.git${NC}"
echo -e "${YELLOW}  git branch -M main${NC}"
echo -e "${YELLOW}  git add .${NC}"
echo -e "${YELLOW}  git commit -m \"Initial commit: NutraX deployment setup\"${NC}"
echo -e "${YELLOW}  git push -u origin main${NC}"
echo ""

echo -e "${BLUE}Step 4: Required GitHub Actions Secrets${NC}"
echo "Set these in: https://github.com/$GITHUB_USERNAME/nutrax/settings/secrets/actions"
echo ""
echo "Required Secrets:"
echo "  1. GCP_SA_KEY - Contents of service account JSON key"
echo "  2. JWT_SECRET - Random 32+ character string (generate: openssl rand -base64 32)"
echo ""

echo -e "${BLUE}Step 5: Create GCP Service Account${NC}"
echo "Run these commands:"
echo ""
echo -e "${YELLOW}  gcloud iam service-accounts create github-actions \\${NC}"
echo -e "${YELLOW}    --display-name=\"GitHub Actions Deployment\" \\${NC}"
echo -e "${YELLOW}    --project=$PROJECT_ID${NC}"
echo ""
echo -e "${YELLOW}  gcloud projects add-iam-policy-binding $PROJECT_ID \\${NC}"
echo -e "${YELLOW}    --member=serviceAccount:github-actions@$PROJECT_ID.iam.gserviceaccount.com \\${NC}"
echo -e "${YELLOW}    --role=roles/run.admin${NC}"
echo ""
echo -e "${YELLOW}  gcloud projects add-iam-policy-binding $PROJECT_ID \\${NC}"
echo -e "${YELLOW}    --member=serviceAccount:github-actions@$PROJECT_ID.iam.gserviceaccount.com \\${NC}"
echo -e "${YELLOW}    --role=roles/storage.admin${NC}"
echo ""
echo -e "${YELLOW}  gcloud projects add-iam-policy-binding $PROJECT_ID \\${NC}"
echo -e "${YELLOW}    --member=serviceAccount:github-actions@$PROJECT_ID.iam.gserviceaccount.com \\${NC}"
echo -e "${YELLOW}    --role=roles/iam.serviceAccountUser${NC}"
echo ""
echo -e "${YELLOW}  gcloud iam service-accounts keys create ~/nutrax-gcp-key.json \\${NC}"
echo -e "${YELLOW}    --iam-account=github-actions@$PROJECT_ID.iam.gserviceaccount.com${NC}"
echo ""

echo -e "${BLUE}Step 6: Enable GCP APIs${NC}"
echo "Run these commands:"
echo ""
echo -e "${YELLOW}  gcloud services enable run.googleapis.com --project=$PROJECT_ID${NC}"
echo -e "${YELLOW}  gcloud services enable storage-api.googleapis.com --project=$PROJECT_ID${NC}"
echo ""

echo -e "${BLUE}Next Steps:${NC}"
echo "1. Follow Section 1-6 above"
echo "2. Read DEPLOYMENT_GUIDE.md for detailed instructions"
echo "3. Push your code to GitHub to trigger deployment"
echo ""
echo -e "${GREEN}Setup complete! 🎉${NC}"
