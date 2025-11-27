# Deployment Guide

This guide covers deploying the Network AI Agent application to production.

## Overview

The application consists of three main components:
1. **Frontend** - React application
2. **Backend** - FastAPI server
3. **Database** - MySQL server

Each component can be deployed separately to different hosting providers.

## Prerequisites

- GitHub account
- Claude API key from Anthropic
- Azure VM with SSH access
- Cloud hosting accounts (Vercel, Railway, etc.)

## Frontend Deployment

### Option 1: Vercel (Recommended)

Vercel provides free hosting with automatic deployments from GitHub.

**Steps:**

1. Push your code to GitHub
2. Go to [vercel.com](https://vercel.com)
3. Click "New Project"
4. Import your GitHub repository
5. Configure build settings:
   - **Framework Preset**: Create React App
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `build`

6. Add environment variable:
   - `REACT_APP_API_URL`: Your backend URL (e.g., `https://your-backend.railway.app`)

7. Deploy

**Update frontend API calls:**

Create `frontend/src/config.ts`:
```typescript
export const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';
```

Update all `fetch` calls to use `API_URL` instead of hardcoded localhost.

### Option 2: Netlify

Similar to Vercel:

1. Connect GitHub repository
2. Set build settings:
   - **Base directory**: `frontend`
   - **Build command**: `npm run build`
   - **Publish directory**: `frontend/build`
3. Add environment variables
4. Deploy

## Backend Deployment

### Option 1: Railway (Recommended)

Railway provides free tier with MySQL database included.

**Steps:**

1. Go to [railway.app](https://railway.app)
2. Create new project
3. Add MySQL database:
   - Click "New" → "Database" → "MySQL"
   - Note the connection details

4. Deploy backend:
   - Click "New" → "GitHub Repo"
   - Select your repository
   - Set **Root Directory**: `backend`
   - Railway auto-detects Python

5. Add environment variables:
   ```
   CLAUDE_API_KEY=your_key
   SSH_HOST=your_azure_vm_ip
   SSH_PORT=22
   SSH_USERNAME=your_username
   SSH_PASSWORD=your_password
   SECRET_KEY=your_secret_key
   DATABASE_NAME=railway
   DATABASE_USER=root
   DATABASE_PASS=<from railway>
   DATABASE_HOST=<from railway>
   DATABASE_PORT=<from railway>
   ```

6. Add start command in `railway.toml`:
   ```toml
   [build]
   builder = "nixpacks"
   
   [deploy]
   startCommand = "python -m database.init_db && uvicorn main:app --host 0.0.0.0 --port $PORT"
   ```

7. Update CORS in `main.py`:
   ```python
   allow_origins=[
       "http://localhost:3000",
       "https://your-frontend.vercel.app"
   ]
   ```

### Option 2: Render

1. Create account at [render.com](https://render.com)
2. Click "New +" → "Web Service"
3. Connect GitHub repository
4. Configure:
   - **Name**: network-ai-agent-backend
   - **Root Directory**: `backend`
   - **Runtime**: Python 3
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn main:app --host 0.0.0.0 --port $PORT`

5. Add environment variables (same as Railway)
6. Create PostgreSQL database (or connect external MySQL)

### Option 3: Heroku

1. Install Heroku CLI
2. Create `Procfile` in `backend/`:
   ```
   web: uvicorn main:app --host 0.0.0.0 --port $PORT
   ```

3. Deploy:
   ```bash
   cd backend
   heroku create network-ai-agent-backend
   heroku addons:create cleardb:ignite  # MySQL addon
   git subtree push --prefix backend heroku main
   ```

4. Set environment variables:
   ```bash
   heroku config:set CLAUDE_API_KEY=your_key
   heroku config:set SSH_HOST=your_vm_ip
   ```

## Database Deployment

### Option 1: Railway MySQL (Easiest)

Included with Railway backend deployment. Automatically configured.

### Option 2: PlanetScale (Free Tier)

1. Go to [planetscale.com](https://planetscale.com)
2. Create new database
3. Get connection string
4. Update backend `.env` with PlanetScale credentials
5. Run migrations

### Option 3: AWS RDS

1. Create RDS MySQL instance in AWS
2. Configure security group for your backend IP
3. Get connection endpoint
4. Update environment variables

### Option 4: Azure Database for MySQL

Since you're using Azure VM:

1. Azure Portal → "Azure Database for MySQL"
2. Create flexible server
3. Configure firewall rules
4. Get connection string
5. Update backend configuration

## Environment Variables Configuration

### Backend Production Variables

```env
# Claude AI
CLAUDE_API_KEY=sk-ant-xxxxx

# Azure VM SSH
SSH_HOST=your-vm-public-ip
SSH_PORT=22
SSH_USERNAME=azureuser
SSH_PASSWORD=your_secure_password
# OR
SSH_KEY_PATH=/app/ssh_key  # For key-based auth

# Database (from Railway/PlanetScale)
DATABASE_NAME=railway
DATABASE_USER=root
DATABASE_PASS=xxxxx
DATABASE_HOST=containers-us-west-xx.railway.app
DATABASE_PORT=5432

# Security
SECRET_KEY=generate-long-random-string-here
```

### Frontend Production Variables

```env
REACT_APP_API_URL=https://your-backend.railway.app
```

## Initialize Production Database

After deploying backend, run database initialization:

**Railway:**
```bash
railway run python -m database.init_db
```

**Render/Heroku:**
Access shell and run:
```bash
python -m database.init_db
```

## SSH Key Deployment

If using SSH key-based authentication:

1. Base64 encode your private key:
   ```bash
   cat ~/.ssh/id_rsa | base64 > key.txt
   ```

2. Add as environment variable:
   ```
   SSH_KEY_BASE64=<contents of key.txt>
   ```

3. Update `ssh_service.py` to decode:
   ```python
   import base64
   
   if os.getenv("SSH_KEY_BASE64"):
       key_content = base64.b64decode(os.getenv("SSH_KEY_BASE64"))
       key = paramiko.RSAKey.from_private_key(io.StringIO(key_content.decode()))
   ```

## CORS Configuration for Production

Update `backend/main.py`:

```python
import os

ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

Add to environment variables:
```
ALLOWED_ORIGINS=https://your-frontend.vercel.app,http://localhost:3000
```

## Domain Configuration

### Custom Domain for Frontend (Vercel)

1. Go to Project Settings → Domains
2. Add your custom domain
3. Update DNS records as instructed
4. SSL certificate auto-generated

### Custom Domain for Backend (Railway)

1. Project Settings → Domains
2. Add custom domain
3. Update DNS CNAME record
4. SSL auto-configured

## Security Checklist

Before deploying to production:

- [ ] Change SECRET_KEY to a strong random value
- [ ] Use environment variables for all sensitive data
- [ ] Enable HTTPS (automatically handled by most platforms)
- [ ] Update CORS to only allow your frontend domain
- [ ] Use SSH keys instead of passwords for VM access
- [ ] Set up database backups
- [ ] Enable database SSL connections
- [ ] Add rate limiting to API endpoints
- [ ] Review and test all authentication flows
- [ ] Set up monitoring and logging

## Recommended Deployment Stack

For ease and cost-effectiveness:

1. **Frontend**: Vercel (Free)
   - Automatic HTTPS
   - GitHub integration
   - CDN included

2. **Backend**: Railway (Free tier: $5/month credit)
   - Easy Python deployment
   - Built-in MySQL
   - Environment variable management

3. **Database**: Railway MySQL (Included)
   - Automatic backups
   - Easy connection

**Total Cost**: Free (with Railway's $5/month credit)

## Deployment Commands Summary

### Deploy Frontend to Vercel
```bash
cd frontend
npm install -g vercel
vercel login
vercel --prod
```

### Deploy Backend to Railway
```bash
# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# Link project
cd backend
railway link

# Deploy
railway up
```

## Testing Production Deployment

1. Test health endpoint:
   ```bash
   curl https://your-backend.railway.app/health
   ```

2. Test authentication:
   ```bash
   curl -X POST https://your-backend.railway.app/auth/signup \
     -H "Content-Type: application/json" \
     -d '{"email":"test@example.com","username":"test","password":"pass123"}'
   ```

3. Test command execution:
   ```bash
   curl -X POST https://your-backend.railway.app/execute \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer YOUR_TOKEN" \
     -d '{"command":"show disk usage"}'
   ```

## Monitoring

### Backend Logs

**Railway:**
- Dashboard → View Logs

**Render:**
- Dashboard → Logs tab

**Heroku:**
```bash
heroku logs --tail
```

### Database Monitoring

Check connection:
```bash
railway connect mysql
SHOW TABLES;
SELECT COUNT(*) FROM users;
SELECT COUNT(*) FROM conversations;
```

## Troubleshooting Production Issues

### Frontend can't connect to backend
- Verify CORS settings include frontend URL
- Check API_URL environment variable
- Verify backend is running (check health endpoint)

### Database connection errors
- Verify database credentials
- Check SSL requirements for cloud databases
- Ensure database is initialized (tables exist)

### SSH connection failures
- Verify Azure VM allows connections from backend server IP
- Check Azure VM firewall rules
- Test SSH manually from deployment platform

### Claude API errors
- Verify API key is correct
- Check API quota/billing
- Test with simple request

## Cost Estimates

### Free Tier Deployment
- Vercel: Free
- Railway: $5/month credit (sufficient for development)
- **Total**: ~$0/month

### Production Deployment
- Vercel Pro: $20/month (optional)
- Railway: ~$10-20/month (with usage)
- Azure VM: ~$10-50/month (existing)
- Claude API: Pay per use (~$3-15/month for moderate use)
- **Total**: ~$23-105/month

## Scaling Considerations

### For Higher Traffic:

1. **Database**: Upgrade to dedicated MySQL instance
2. **Backend**: Enable auto-scaling on Railway/Render
3. **Caching**: Add Redis for session storage
4. **CDN**: Enable on Vercel (automatic)
5. **Load Balancing**: Multiple backend instances

## Rollback Strategy

### Vercel (Frontend)
- Dashboard → Deployments → Click previous deployment → "Promote to Production"

### Railway (Backend)
- Dashboard → Deployments → Select previous deployment → Redeploy

## Continuous Deployment

Both Vercel and Railway support automatic deployments:

1. Push to `main` branch → Automatic production deployment
2. Push to `dev` branch → Automatic preview deployment
3. Pull requests → Automatic preview environments

## Next Steps After Deployment

1. Set up custom domain
2. Configure monitoring and alerts
3. Set up automated backups
4. Add rate limiting
5. Implement logging service (e.g., Sentry)
6. Add analytics (optional)
7. Document API endpoints (FastAPI auto-generates docs at `/docs`)

## Support Resources

- Vercel Documentation: https://vercel.com/docs
- Railway Documentation: https://docs.railway.app
- FastAPI Deployment: https://fastapi.tiangolo.com/deployment
- React Production Build: https://create-react-app.dev/docs/deployment

