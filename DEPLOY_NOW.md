# 🚀 Deploy Network AI - Step by Step

## What I've Done ✅

1. ✅ Created `frontend/src/config.ts` - API URL configuration
2. ✅ Updated all frontend pages to use dynamic API URL
3. ✅ Updated backend CORS to allow production domains
4. ✅ Created `backend/railway.toml` - Railway deployment config
5. ✅ Created `backend/vercel.json` - Vercel backend config (alternative)
6. ✅ Created `backend/Procfile` - Heroku config (alternative)

## What YOU Need to Do 🎯

### OPTION 1: Deploy Backend to Railway (RECOMMENDED - Easiest)

#### Step 1: Install Railway CLI
```bash
npm install -g @railway/cli
```

#### Step 2: Login
```bash
railway login
```

#### Step 3: Deploy Backend
```bash
cd backend
railway init
# Follow prompts to create new project
railway up
```

#### Step 4: Add MySQL Database
In Railway dashboard (https://railway.app):
1. Click your project
2. Click "New" → "Database" → "MySQL"
3. Wait for it to provision

#### Step 5: Set Environment Variables
In Railway dashboard → Variables, add:

```env
CLAUDE_API_KEY=sk-ant-your-actual-key-here
SECRET_KEY=your-random-secret-key-here
ALLOWED_ORIGINS=https://network-ai-rosy.vercel.app,http://localhost:3000
```

Generate SECRET_KEY:
```bash
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

#### Step 6: Initialize Database
```bash
railway run python -m database.init_db
```

#### Step 7: Copy Your Backend URL
Railway will give you a URL like: `https://your-app.up.railway.app`
**COPY THIS URL - YOU NEED IT FOR NEXT STEP!**

---

### Step 8: Update Vercel Frontend Environment Variable

1. Go to: https://vercel.com/zloves-projects/network-ai
2. Click "Settings" → "Environment Variables"
3. Add new variable:
   - **Key**: `REACT_APP_API_URL`
   - **Value**: `https://your-app.up.railway.app` (paste your Railway URL)
   - **Environments**: Select all (Production, Preview, Development)
4. Click "Save"

---

### Step 9: Redeploy Frontend

You need to push your code changes so Vercel rebuilds with the new API config:

```bash
# Make sure you're in the project root
cd /Users/estebanzavala/Desktop/ComputerNetworks/networkAi

# Push to trigger Vercel rebuild
git push origin main
```

Vercel will automatically detect the push and redeploy! ✨

---

### Step 10: Test Your Live App! 🎉

1. Visit: https://network-ai-rosy.vercel.app
2. Create an account (Sign Up)
3. Go to "VM Setup" and add your VMs
4. Start chatting with your AI agent!

---

## Alternative: Deploy Backend to Vercel

If you prefer Vercel for backend too:

```bash
cd backend
vercel --prod
```

But Railway is better because:
- ✅ Built-in MySQL database
- ✅ Better for long-running WebSocket connections
- ✅ Easier Python environment setup

---

## Troubleshooting

### If frontend can't connect to backend:
1. Check backend is running: Visit `https://your-backend-url/health`
2. Verify `REACT_APP_API_URL` is set in Vercel
3. Check `ALLOWED_ORIGINS` includes your Vercel URL

### If database errors:
```bash
railway run python -m database.init_db
```

### If Claude API errors:
- Check your API key at https://console.anthropic.com
- Make sure billing is set up

---

## Quick Commands Reference

```bash
# Deploy backend
cd backend
railway up

# View backend logs
railway logs

# Run database migrations
railway run python -m database.init_db

# Deploy frontend (just push to git)
git push origin main
```

---

## Your URLs

**Frontend (Already Live)**: https://network-ai-rosy.vercel.app
**Backend (After Railway deploy)**: https://your-app.up.railway.app

---

## 💰 Cost Estimate

- Vercel: **$0** (Free tier)
- Railway: **$5/month credit** (free effectively)
- Claude API: **~$0.50-2/month** (light usage)

**Total**: Essentially FREE! 🎉

---

## Need Help?

- Railway Docs: https://docs.railway.app
- Vercel Docs: https://vercel.com/docs
- Full deployment guide: See `VERCEL_DEPLOY.md`

---

**TLDR**: Deploy backend to Railway, add env vars, then set `REACT_APP_API_URL` in Vercel and redeploy! 🚀

