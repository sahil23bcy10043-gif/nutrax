# Environment Variables Summary

## Backend Required Variables

| Variable | Purpose | Example | Status |
|----------|---------|---------|--------|
| `PORT` | Server port | `5000` | Optional (default: 5000) |
| `NODE_ENV` | Environment mode | `production` or `development` | Optional (default: development) |
| `JWT_SECRET` | JWT token secret | `abc123def456...` | ⚠️ **REQUIRED for production** |
| `CORS_ORIGIN` | Frontend URL for CORS | `https://nutrax-frontend-xxx.run.app` | Optional (default: localhost:3000) |

## Frontend Required Variables

| Variable | Purpose | Example | Status |
|----------|---------|---------|--------|
| `NEXT_PUBLIC_API_URL` | Backend API endpoint | `https://nutrax-backend-xxx.run.app/api` | Optional (default: http://localhost:5000/api) |
| `NODE_ENV` | Environment mode | `production` | Optional (default: development) |

## How to Set on Cloud Run

Via GitHub Actions (automatic):
```yaml
gcloud run deploy $SERVICE \
  --set-env-vars NODE_ENV=production,JWT_SECRET=${{ secrets.JWT_SECRET }}
```

Via GCP CLI (manual):
```bash
gcloud run services update nutrax-backend \
  --region=us-central1 \
  --update-env-vars NODE_ENV=production,JWT_SECRET=your-secret-here
```

---

**Next Step**: Follow the deployment guide steps in `DEPLOYMENT_GUIDE.md`
