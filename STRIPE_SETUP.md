# Stripe Integration Setup Guide

This guide will walk you through setting up Stripe payments for your Network AI application.

## 🎯 Overview

Your application now supports 3 subscription tiers:
- **Free**: 1 VM, 50 commands/month
- **Pro ($49/month)**: 10 VMs, unlimited commands
- **Team ($149/month)**: 50 VMs, unlimited commands + team features

---

## 📋 Step 1: Create Stripe Account

1. Go to [stripe.com](https://stripe.com) and sign up
2. Complete your account setup
3. You'll start in **Test Mode** (perfect for development)

---

## 🔑 Step 2: Get Your API Keys

1. Go to [Stripe Dashboard](https://dashboard.stripe.com/test/apikeys)
2. Copy your **Secret Key** (starts with `sk_test_...`)
3. Add to your `.env` file:

```bash
# Backend .env file
STRIPE_SECRET_KEY=sk_test_your_key_here
```

---

## 💳 Step 3: Create Products in Stripe

### Create Pro Product

1. Go to **Products** in Stripe Dashboard
2. Click **+ Add Product**
3. Fill in:
   - **Name**: Pro Plan
   - **Description**: Up to 10 VMs, unlimited commands
   - **Pricing Model**: Standard pricing
   - **Price**: $49.00 USD
   - **Billing period**: Monthly
4. Click **Save product**
5. Copy the **Price ID** (starts with `price_...`)

### Create Team Product

1. Click **+ Add Product** again
2. Fill in:
   - **Name**: Team Plan
   - **Description**: Up to 50 VMs, unlimited commands, team features
   - **Pricing Model**: Standard pricing
   - **Price**: $149.00 USD
   - **Billing period**: Monthly
3. Click **Save product**
4. Copy the **Price ID** (starts with `price_...`)

### Add Price IDs to Environment

```bash
# Backend .env file
STRIPE_PRO_PRICE_ID=price_your_pro_price_id
STRIPE_TEAM_PRICE_ID=price_your_team_price_id
```

---

## 🔔 Step 4: Set Up Webhooks

Webhooks allow Stripe to notify your app when subscriptions change.

### Local Development (Using Stripe CLI)

1. Install Stripe CLI:
   ```bash
   brew install stripe/stripe-cli/stripe
   ```

2. Login to Stripe:
   ```bash
   stripe login
   ```

3. Forward webhooks to your local server:
   ```bash
   stripe listen --forward-to localhost:8000/webhooks/stripe
   ```

4. The CLI will display a webhook signing secret - add it to `.env`:
   ```bash
   STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret
   ```

### Production (Railway/Vercel)

1. Go to **Developers > Webhooks** in Stripe Dashboard
2. Click **+ Add endpoint**
3. Enter your webhook URL:
   ```
   https://your-backend-domain.com/webhooks/stripe
   ```
4. Select events to listen for:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
5. Click **Add endpoint**
6. Copy the **Signing secret** and add to production environment variables

---

## 🗄️ Step 5: Run Database Migration

Run the migration script to add subscription tables:

```bash
cd backend
source venv/bin/activate  # or venv\Scripts\activate on Windows
python database/migrate_subscriptions.py
```

This will:
- Add `stripe_customer_id` column to users table
- Create `subscriptions` table
- Give all existing users a free tier subscription

---

## 🎨 Step 6: Install Frontend Dependencies

```bash
cd frontend
npm install
```

This installs the Stripe React libraries added to `package.json`.

---

## 🧪 Step 7: Test the Integration

### Test Mode Credit Cards

Stripe provides test cards for development:
- **Success**: 4242 4242 4242 4242
- **Decline**: 4000 0000 0000 0002
- Use any future expiry date (e.g., 12/34)
- Use any 3-digit CVC

### Testing Flow

1. Start your backend:
   ```bash
   cd backend
   source venv/bin/activate
   uvicorn main:app --reload
   ```

2. Start webhook forwarding (in another terminal):
   ```bash
   stripe listen --forward-to localhost:8000/webhooks/stripe
   ```

3. Start your frontend:
   ```bash
   cd frontend
   npm start
   ```

4. Navigate to `/pricing` in your browser
5. Click "Upgrade to Pro" or "Upgrade to Team"
6. Use test card 4242 4242 4242 4242
7. Complete checkout
8. Verify:
   - You're redirected back to your app
   - Your subscription tier updated in `/profile`
   - Usage limits reflect new tier
   - Can add more VMs (based on tier)

---

## 🚀 Step 8: Go Live

When ready for production:

1. **Switch to Live Mode** in Stripe Dashboard (toggle in top right)
2. Get your **Live API Keys** (starts with `sk_live_...`)
3. Create products again in Live Mode (or activate test products)
4. Update production environment variables:
   ```bash
   STRIPE_SECRET_KEY=sk_live_your_live_key
   STRIPE_PRO_PRICE_ID=price_your_live_pro_price_id
   STRIPE_TEAM_PRICE_ID=price_your_live_team_price_id
   ```
5. Set up production webhook endpoint
6. Update `FRONTEND_URL` in backend .env to your production URL

---

## 🛠️ Environment Variables Summary

Add these to your `backend/.env`:

```bash
# Stripe Configuration
STRIPE_SECRET_KEY=sk_test_...          # Required
STRIPE_PRO_PRICE_ID=price_...          # Required
STRIPE_TEAM_PRICE_ID=price_...         # Required
STRIPE_WEBHOOK_SECRET=whsec_...        # Optional for development, required for production

# Frontend URL (for redirects)
FRONTEND_URL=http://localhost:3000     # Development
# FRONTEND_URL=https://your-app.vercel.app  # Production
```

---

## 📊 Monitoring

Monitor your subscriptions in Stripe Dashboard:
- **Customers**: View all customers and their subscriptions
- **Subscriptions**: Track active, canceled, and past due subscriptions
- **Payments**: Monitor successful and failed payments
- **Logs**: View webhook events and API requests

---

## 🐛 Troubleshooting

### "Invalid API Key"
- Check that you copied the correct key from Stripe Dashboard
- Ensure no extra spaces in your .env file
- Restart your backend after updating .env

### "Price not found"
- Verify you copied the Price ID, not the Product ID
- Ensure you're in the same mode (test/live) as your keys
- Price IDs start with `price_`, not `prod_`

### Webhook not working
- Check that webhook URL is accessible from internet (use ngrok for local testing)
- Verify webhook secret is correct
- Check Stripe Dashboard > Developers > Webhooks for delivery status

### Subscription not updating after payment
- Check webhook logs in Stripe Dashboard
- Ensure webhook endpoint is receiving events
- Check your backend logs for errors
- Verify webhook secret is correct

---

## 💡 Tips

1. **Always test in Test Mode first** - Use test cards and verify everything works
2. **Monitor webhook events** - Check Stripe Dashboard for failed webhooks
3. **Handle edge cases** - What happens when payment fails? When user cancels?
4. **Keep prices in sync** - Update .env when you change prices in Stripe
5. **Secure your webhook endpoint** - Verify webhook signatures in production

---

## 🎓 Resources

- [Stripe Documentation](https://stripe.com/docs)
- [Stripe Testing](https://stripe.com/docs/testing)
- [Stripe Webhooks](https://stripe.com/docs/webhooks)
- [Stripe Customer Portal](https://stripe.com/docs/billing/subscriptions/integrating-customer-portal)

---

## ✅ Checklist

- [ ] Created Stripe account
- [ ] Got API keys and added to .env
- [ ] Created Pro and Team products
- [ ] Got Price IDs and added to .env
- [ ] Set up webhooks (local or production)
- [ ] Ran database migration
- [ ] Installed frontend dependencies
- [ ] Tested with test credit cards
- [ ] Verified subscription updates correctly
- [ ] Verified usage limits enforce correctly
- [ ] Ready to go live!

---

Need help? Check the [Stripe Discord](https://discord.gg/stripe) or reach out to Stripe support!

