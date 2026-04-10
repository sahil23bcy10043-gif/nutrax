# 🚀 NutraX Deployment Guide - GCP Cloud Run with GitHub Integration

## Overview
This guide walks you through deploying the NutraX application to Google Cloud Platform (GCP) Cloud Run with automatic CI/CD from GitHub.

### Architecture
```
GitHub Repository
        ↓
GitHub Actions (CI/CD)
        ↓
Google Container Registry (GCR)
        ↓
Cloud Run Services
    ├── Backend (Node.js)
    │   ├── Port: 5000
    │   ├── Auto-scaling: 0-10 instances
    │   └── Memory: 512MB
    └── Frontend (Next.js)
        ├── Port: 3000
        ├── Auto-scaling: 0-5 instances
        └── Memory: 512MB
```

---

## Prerequisites

1. **GCP Account with Project** ✅ `nutrax-492909`
2. **GitHub Account** ✅ `sahil23bcy10043-gif`
3. **Local Git Installation**
4. **GCP CLI** (optional but recommended)

---

## Step-by-Step Deployment Setup

### Step 1: Set Up GitHub Repository

#### Option A: Create New Repository (Recommended)

```bash
# Initialize git in your project
cd ~/Desktop/nutrax
git init
git config user.name "Your Name"
git config user.email "your.email@gmail.com"

# Add all files
git add .

# Create initial commit
git commit -m "Initial commit: NutraX app setup"

# Add remote (replace <username> with your GitHub username)
git remote add origin https://github.com/sahil23bcy10043-gif/nutrax.git

# Push to GitHub
git branch -M main
git push -u origin main
```

#### Option B: If Repository Exists
```bash
cd ~/Desktop/nutrax
git remote add origin https://github.com/sahil23bcy10043-gif/nutrax.git
git branch -M main
git push -u origin main
```

---

### Step 2: Set Up GCP Service Account

This creates credentials for GitHub Actions to deploy to your GCP project.

```bash
# 1. Go to GCP Console
# https://console.cloud.google.com/iam-admin/serviceaccounts?project=nutrax-492909

# 2. Create Service Account
gcloud iam service-accounts create github-actions \
  --display-name="GitHub Actions Deployment" \
  --project=nutrax-492909

# 3. Grant Cloud Run Admin role
gcloud projects add-iam-policy-binding nutrax-492909 \
  --member=serviceAccount:github-actions@nutrax-492909.iam.gserviceaccount.com \
  --role=roles/run.admin

# 4. Grant Container Registry Service Agent role
gcloud projects add-iam-policy-binding nutrax-492909 \
  --member=serviceAccount:github-actions@nutrax-492909.iam.gserviceaccount.com \
  --role=roles/storage.admin

# 5. Grant Service Account User role
gcloud projects add-iam-policy-binding nutrax-492909 \
  --member=serviceAccount:github-actions@nutrax-492909.iam.gserviceaccount.com \
  --role=roles/iam.serviceAccountUser

# 6. Create JSON key
gcloud iam service-accounts keys create ~/nutrax-gcp-key.json \
  --iam-account=github-actions@nutrax-492909.iam.gserviceaccount.com
```

---

### Step 3: Add GitHub Secrets

These secrets allow GitHub Actions to authenticate with GCP.

**In GitHub:**
1. Go to: `https://github.com/sahil23bcy10043-gif/nutrax/settings/secrets/actions`
2. Click **"New repository secret"** for each:

| Name | Value |
|------|-------|
| `GCP_SA_KEY` | *Contents of ~/nutrax-gcp-key.json* |
| `JWT_SECRET` | *Generate a random string* |
| `GCP_PROJECT_ID` | `nutrax-492909` |
| `GCP_REGION` | `us-central1` |

**Generate JWT_SECRET:**
```bash
# Linux/Mac
openssl rand -base64 32

# Windows PowerShell
[Convert]::ToBase64String((1..32 | ForEach-Object {[byte](Get-Random -Maximum 256)})) | Out-String
```

**Example JWT_SECRET:**
```
aBcDeF1234567890AbCdEf1234567890AbCdEf12=
```

---

### Step 4: Enable Required GCP APIs

```bash
# Enable Cloud Run API
gcloud services enable run.googleapis.com --project=nutrax-492909

# Enable Container Registry API
gcloud services enable storage-api.googleapis.com --project=nutrax-492909

# Enable Cloud Build API (optional, for Cloud Build alternative)
gcloud services enable cloudbuild.googleapis.com --project=nutrax-492909
```

---

### Step 5: Create Cloud Storage Bucket (for Database Backups)

```bash
# Create bucket
gsutil mb -p nutrax-492909 -l us-central1 gs://nutrax-db-backups/

# Set bucket permissions
gsutil iam ch serviceAccount:github-actions@nutrax-492909.iam.gserviceaccount.com:objectCreator gs://nutrax-db-backups/
gsutil iam ch serviceAccount:github-actions@nutrax-492909.iam.gserviceaccount.com:objectViewer gs://nutrax-db-backups/
```

---

### Step 6: Update Environment Variables

Create `.env` files in both backend and frontend (these are gitignored):

**backend/.env**
```
PORT=5000
NODE_ENV=production
JWT_SECRET=your-jwt-secret-from-github-secrets
GCP_PROJECT_ID=nutrax-492909
GCS_BUCKET_NAME=nutrax-db-backups
DATABASE_FILE_PATH=/tmp/nutrax.db
CORS_ORIGIN=https://nutrax-frontend-xxx.run.app
```

**frontend/.env.local**
```
NEXT_PUBLIC_API_URL=https://nutrax-backend-xxx.run.app/api
NODE_ENV=production
```

---

### Step 7: Update Backend CORS Configuration

Update [backend/src/server.js](backend/src/server.js) to support production URLs:

Replace line 23-25 with:
```javascript
app.use(cors({
  origin: process.env.CORS_ORIGIN || ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
```

---

### Step 8: Deploy via GitHub Push

```bash
# Navigate to project
cd ~/Desktop/nutrax

# Make a test commit
git add .
git commit -m "Add deployment configuration for GCP Cloud Run"

# Push to GitHub - this triggers the GitHub Actions workflow
git push origin main
```

Watch the deployment:
1. Go to: `https://github.com/sahil23bcy10043-gif/nutrax/actions`
2. Click the active workflow to see real-time logs

---

## Monitoring & Management

### View Deployed Services
```bash
# List all Cloud Run services
gcloud run services list --project=nutrax-492909 --region=us-central1

# Get service URLs
gcloud run services describe nutrax-backend --region=us-central1 --format='value(status.url)'
gcloud run services describe nutrax-frontend --region=us-central1 --format='value(status.url)'

# View service logs
gcloud run services logs read nutrax-backend --region=us-central1 --limit=50
gcloud run services logs read nutrax-frontend --region=us-central1 --limit=50
```

### Access Application
- **Frontend**: `https://nutrax-frontend-[hash].run.app`
- **Backend API**: `https://nutrax-backend-[hash].run.app/api`

---

## Troubleshooting

### Deployment Fails with "Authentication Error"
- ✅ Verify `GCP_SA_KEY` secret is correctly set (entire JSON file)
- ✅ Check service account has proper IAM roles

### Frontend Can't Reach Backend ("CORS Error")
- ✅ Get backend URL: `gcloud run services describe nutrax-backend --region=us-central1 --format='value(status.url)'`
- ✅ Update `NEXT_PUBLIC_API_URL` in GitHub Secrets
- ✅ Trigger new deployment: Push a commit to main branch

### Database Issues in Cloud Run
- ✅ Cloud Run instances are ephemeral - database in `/tmp` is temporary
- ✅ For persistent data, migrate to Cloud SQL or Cloud Firestore
- ✅ Current setup works for stateless sessions; data resets on container restart

### Container Build Fails
- ✅ Check Dockerfile syntax: `cd backend && docker build -t test . && docker run test`
- ✅ Verify Node.js version compatibility (currently Node 20)

---

## Next Steps (Optional Enhancements)

1. **Custom Domain**: Map Cloud Run services to your domain
2. **Cloud SQL**: Migrate from sql.js to PostgreSQL for persistent data
3. **Cloud CDN**: Add CDN for frontend assets
4. **Monitoring**: Set up Cloud Logging and Monitoring dashboards
5. **Auto-scaling**: Adjust memory/CPU based on load testing

---

## File Reference

All deployment files have been created:
- ✅ `.env.example` - Environment variable templates
- ✅ `backend/Dockerfile` - Backend container image
- ✅ `frontend/Dockerfile` - Frontend container image
- ✅ `.github/workflows/deploy-to-gcp.yml` - GitHub Actions CI/CD
- ✅ `cloudbuild.yaml` - Alternative Cloud Build configuration

---

## Support

For issues with:
- **GCP**: https://console.cloud.google.com
- **GitHub Actions**: Check workflow logs in Actions tab
- **Docker**: See Dockerfile comments for image details

---

**Happy Coding! 🎉**
