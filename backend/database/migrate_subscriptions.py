"""
Migration script to add subscription tables and columns
Run this to add Stripe subscription support to your database
"""

import sys
import os
# Add parent directory to path so we can import from database
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import create_engine, text
from database.connection import engine
from database.models import Base, User, Subscription, SubscriptionTier
from sqlalchemy.orm import Session

def run_migration():
    """Add subscription tables and update users table"""
    
    print("🚀 Starting subscription migration...")
    
    with engine.connect() as conn:
        try:
            # Add stripe_customer_id to users table if it doesn't exist
            print("📝 Adding stripe_customer_id column to users table...")
            try:
                conn.execute(text("""
                    ALTER TABLE users 
                    ADD COLUMN stripe_customer_id VARCHAR(255) UNIQUE NULL
                """))
                conn.execute(text("""
                    CREATE INDEX idx_users_stripe_customer ON users(stripe_customer_id)
                """))
                conn.commit()
                print("✅ Added stripe_customer_id column")
            except Exception as e:
                if "Duplicate column name" in str(e) or "already exists" in str(e):
                    print("⏭️  stripe_customer_id column already exists, skipping...")
                else:
                    raise
            
            # Create subscriptions table
            print("📝 Creating subscriptions table...")
            try:
                conn.execute(text("""
                    CREATE TABLE IF NOT EXISTS subscriptions (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        user_id INT NOT NULL UNIQUE,
                        tier ENUM('free', 'pro', 'team') NOT NULL DEFAULT 'free',
                        status ENUM('active', 'canceled', 'past_due', 'trialing') NOT NULL DEFAULT 'active',
                        stripe_subscription_id VARCHAR(255) UNIQUE NULL,
                        stripe_price_id VARCHAR(255) NULL,
                        current_period_start DATETIME NULL,
                        current_period_end DATETIME NULL,
                        cancel_at_period_end BOOLEAN DEFAULT FALSE,
                        commands_used_this_month INT DEFAULT 0,
                        last_reset_date DATETIME DEFAULT CURRENT_TIMESTAMP,
                        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                        INDEX idx_user_id (user_id),
                        INDEX idx_stripe_subscription_id (stripe_subscription_id)
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                """))
                conn.commit()
                print("✅ Created subscriptions table")
            except Exception as e:
                if "already exists" in str(e):
                    print("⏭️  Subscriptions table already exists, skipping...")
                else:
                    raise
            
            # Create free tier subscriptions for all existing users
            print("📝 Creating free tier subscriptions for existing users...")
            result = conn.execute(text("""
                INSERT INTO subscriptions (user_id, tier, status, commands_used_this_month)
                SELECT id, 'free', 'active', 0
                FROM users
                WHERE id NOT IN (SELECT user_id FROM subscriptions)
            """))
            conn.commit()
            rows_added = result.rowcount
            print(f"✅ Created {rows_added} free tier subscriptions for existing users")
            
            print("\n✨ Migration completed successfully!")
            print("\n📋 Next steps:")
            print("1. Set STRIPE_SECRET_KEY in your .env file")
            print("2. Create products and prices in Stripe Dashboard")
            print("3. Set STRIPE_PRO_PRICE_ID and STRIPE_TEAM_PRICE_ID in .env")
            print("4. Configure webhook endpoint in Stripe Dashboard")
            
        except Exception as e:
            conn.rollback()
            print(f"\n❌ Migration failed: {str(e)}")
            raise

if __name__ == "__main__":
    run_migration()

