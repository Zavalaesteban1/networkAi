#!/bin/bash

# Stripe Setup Script
# This script helps you set up Stripe integration quickly

echo "🎯 Network AI - Stripe Integration Setup"
echo "=========================================="
echo ""

# Check if virtual environment is activated
if [[ -z "$VIRTUAL_ENV" ]]; then
    echo "⚠️  Virtual environment not detected. Activating..."
    source venv/bin/activate
fi

# Install Stripe package
echo "📦 Installing Stripe Python SDK..."
pip install stripe==7.8.0

# Run migration
echo ""
echo "🗄️  Running database migration..."
python database/migrate_subscriptions.py

echo ""
echo "✅ Setup complete!"
echo ""
echo "📋 Next steps:"
echo "1. Get your Stripe API keys from: https://dashboard.stripe.com/test/apikeys"
echo "2. Add them to your .env file:"
echo "   STRIPE_SECRET_KEY=sk_test_your_key_here"
echo ""
echo "3. Create products in Stripe Dashboard and add price IDs to .env:"
echo "   STRIPE_PRO_PRICE_ID=price_your_pro_price_id"
echo "   STRIPE_TEAM_PRICE_ID=price_your_team_price_id"
echo ""
echo "4. For local testing, run Stripe CLI:"
echo "   stripe listen --forward-to localhost:8000/webhooks/stripe"
echo ""
echo "📚 For detailed instructions, see STRIPE_SETUP.md"
echo ""

