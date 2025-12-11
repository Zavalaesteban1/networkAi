# 💳 Stripe Integration - Quick Start

## 🚀 Get Started in 5 Minutes

### 1. Run the Setup Script

```bash
cd backend
chmod +x SETUP_STRIPE.sh
./SETUP_STRIPE.sh
```

This will:
- Install the Stripe Python SDK
- Run the database migration
- Create subscription tables

### 2. Get Your Stripe Keys

1. Go to [Stripe Dashboard](https://dashboard.stripe.com/test/apikeys)
2. Copy your **Secret Key** (starts with `sk_test_`)
3. Add to `backend/.env`:

```bash
STRIPE_SECRET_KEY=sk_test_your_key_here
```

### 3. Create Products in Stripe

#### Pro Plan ($49/month)
1. Go to **Products** → **Add Product**
2. Name: `Pro Plan`
3. Price: `$49.00` monthly
4. Copy the **Price ID** (starts with `price_`)

#### Team Plan ($149/month)
1. Click **Add Product**
2. Name: `Team Plan`
3. Price: `$149.00` monthly
4. Copy the **Price ID**

Add both to `backend/.env`:

```bash
STRIPE_PRO_PRICE_ID=price_your_pro_id
STRIPE_TEAM_PRICE_ID=price_your_team_id
FRONTEND_URL=http://localhost:3000
```

### 4. Test Webhooks Locally

```bash
# Install Stripe CLI
brew install stripe/stripe-cli/stripe

# Login
stripe login

# Forward webhooks
stripe listen --forward-to localhost:8000/webhooks/stripe
```

### 5. Install Frontend Dependencies

```bash
cd frontend
npm install
```

### 6. Start Everything

```bash
# Terminal 1: Backend
cd backend
source venv/bin/activate
uvicorn main:app --reload

# Terminal 2: Webhook forwarding
stripe listen --forward-to localhost:8000/webhooks/stripe

# Terminal 3: Frontend
cd frontend
npm start
```

### 7. Test It Out!

1. Go to `http://localhost:3000/pricing`
2. Click "Upgrade to Pro"
3. Use test card: `4242 4242 4242 4242`
4. Expiry: Any future date (e.g., `12/34`)
5. CVC: Any 3 digits (e.g., `123`)

✅ You should see your subscription update in `/profile`!

---

## 📊 What You Get

### Free Tier (Default)
- ✅ 1 VM
- ✅ 50 commands/month
- ✅ Basic features

### Pro Tier ($49/month)
- ✅ 10 VMs
- ✅ **Unlimited** commands
- ✅ Email support
- ✅ Priority processing

### Team Tier ($149/month)
- ✅ 50 VMs
- ✅ **Unlimited** commands
- ✅ Team collaboration
- ✅ Slack integration
- ✅ Priority support

---

## 🐛 Troubleshooting

**"Invalid API Key"**
→ Check your `.env` file, restart backend

**"Price not found"**
→ Make sure you copied Price ID (starts with `price_`), not Product ID

**Webhook not working**
→ Make sure `stripe listen` is running in a separate terminal

**Subscription not updating**
→ Check webhook logs: `stripe logs tail`

---

## 📚 Full Documentation

For detailed setup instructions, see [STRIPE_SETUP.md](./STRIPE_SETUP.md)

## 🎓 Test Cards

- **Success**: `4242 4242 4242 4242`
- **Decline**: `4000 0000 0000 0002`
- **Requires Auth**: `4000 0025 0000 3155`

More: [Stripe Testing](https://stripe.com/docs/testing)

---

## ✅ Checklist

- [ ] Ran `SETUP_STRIPE.sh`
- [ ] Added `STRIPE_SECRET_KEY` to `.env`
- [ ] Created Pro & Team products in Stripe
- [ ] Added `STRIPE_PRO_PRICE_ID` to `.env`
- [ ] Added `STRIPE_TEAM_PRICE_ID` to `.env`
- [ ] Running `stripe listen` for webhooks
- [ ] Installed frontend dependencies (`npm install`)
- [ ] Tested with test card
- [ ] Subscription updates in profile page

---

## 🚀 Going Live

When ready for production:

1. Switch to **Live Mode** in Stripe Dashboard
2. Get **Live API keys**
3. Create products again (or activate from test mode)
4. Update `.env` with live keys
5. Set up production webhook endpoint
6. Update `FRONTEND_URL` to production URL

See [STRIPE_SETUP.md](./STRIPE_SETUP.md) for production deployment details.

---

Need help? Check [Stripe Docs](https://stripe.com/docs) or reach out!

