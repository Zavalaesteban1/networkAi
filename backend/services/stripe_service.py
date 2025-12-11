import stripe
import os
from datetime import datetime, timedelta
from typing import Optional, Dict, Any
from sqlalchemy.orm import Session
from database.models import User, Subscription, SubscriptionTier, SubscriptionStatus

# Initialize Stripe with your secret key
stripe.api_key = os.getenv("STRIPE_SECRET_KEY")

# Your Stripe Price IDs (you'll get these after creating products in Stripe Dashboard)
STRIPE_PRICES = {
    "pro": os.getenv("STRIPE_PRO_PRICE_ID", "price_pro_placeholder"),
    "team": os.getenv("STRIPE_TEAM_PRICE_ID", "price_team_placeholder")
}

class StripeService:
    """Service for handling Stripe payment operations"""
    
    @staticmethod
    async def create_customer(user: User, db: Session) -> str:
        """Create a Stripe customer for a user"""
        try:
            customer = stripe.Customer.create(
                email=user.email,
                name=user.username,
                metadata={
                    "user_id": user.id,
                    "username": user.username
                }
            )
            
            # Save Stripe customer ID to user
            user.stripe_customer_id = customer.id
            db.commit()
            
            return customer.id
        except stripe.error.StripeError as e:
            raise Exception(f"Failed to create Stripe customer: {str(e)}")
    
    @staticmethod
    async def create_checkout_session(
        user: User,
        tier: str,
        success_url: str,
        cancel_url: str,
        db: Session
    ) -> Dict[str, Any]:
        """Create a Stripe Checkout session for subscription"""
        try:
            # Ensure user has a Stripe customer ID
            if not user.stripe_customer_id:
                await StripeService.create_customer(user, db)
            
            # Get the price ID for the tier
            price_id = STRIPE_PRICES.get(tier)
            if not price_id:
                raise ValueError(f"Invalid subscription tier: {tier}")
            
            # Create checkout session
            session = stripe.checkout.Session.create(
                customer=user.stripe_customer_id,
                mode="subscription",
                payment_method_types=["card"],
                line_items=[{
                    "price": price_id,
                    "quantity": 1
                }],
                success_url=success_url,
                cancel_url=cancel_url,
                metadata={
                    "user_id": user.id,
                    "tier": tier
                },
                subscription_data={
                    "metadata": {
                        "user_id": user.id,
                        "tier": tier
                    }
                }
            )
            
            return {
                "session_id": session.id,
                "url": session.url
            }
        except stripe.error.StripeError as e:
            raise Exception(f"Failed to create checkout session: {str(e)}")
    
    @staticmethod
    async def create_portal_session(
        user: User,
        return_url: str
    ) -> Dict[str, Any]:
        """Create a Stripe Customer Portal session for managing subscription"""
        try:
            if not user.stripe_customer_id:
                raise ValueError("User does not have a Stripe customer ID")
            
            session = stripe.billing_portal.Session.create(
                customer=user.stripe_customer_id,
                return_url=return_url
            )
            
            return {
                "url": session.url
            }
        except stripe.error.StripeError as e:
            raise Exception(f"Failed to create portal session: {str(e)}")
    
    @staticmethod
    async def handle_subscription_created(
        subscription_data: Dict[str, Any],
        db: Session
    ):
        """Handle subscription.created webhook event"""
        try:
            user_id = int(subscription_data["metadata"]["user_id"])
            tier = subscription_data["metadata"]["tier"]
            
            user = db.query(User).filter(User.id == user_id).first()
            if not user:
                raise ValueError(f"User {user_id} not found")
            
            # Check if subscription already exists
            subscription = db.query(Subscription).filter(
                Subscription.user_id == user_id
            ).first()
            
            if subscription:
                # Update existing subscription
                subscription.tier = SubscriptionTier[tier]
                subscription.status = SubscriptionStatus.active
                subscription.stripe_subscription_id = subscription_data["id"]
                subscription.stripe_price_id = subscription_data["items"]["data"][0]["price"]["id"]
                subscription.current_period_start = datetime.fromtimestamp(
                    subscription_data["current_period_start"]
                )
                subscription.current_period_end = datetime.fromtimestamp(
                    subscription_data["current_period_end"]
                )
                subscription.cancel_at_period_end = subscription_data["cancel_at_period_end"]
            else:
                # Create new subscription
                subscription = Subscription(
                    user_id=user_id,
                    tier=SubscriptionTier[tier],
                    status=SubscriptionStatus.active,
                    stripe_subscription_id=subscription_data["id"],
                    stripe_price_id=subscription_data["items"]["data"][0]["price"]["id"],
                    current_period_start=datetime.fromtimestamp(
                        subscription_data["current_period_start"]
                    ),
                    current_period_end=datetime.fromtimestamp(
                        subscription_data["current_period_end"]
                    ),
                    cancel_at_period_end=subscription_data["cancel_at_period_end"],
                    commands_used_this_month=0
                )
                db.add(subscription)
            
            db.commit()
        except Exception as e:
            db.rollback()
            raise Exception(f"Failed to handle subscription creation: {str(e)}")
    
    @staticmethod
    async def handle_subscription_updated(
        subscription_data: Dict[str, Any],
        db: Session
    ):
        """Handle subscription.updated webhook event"""
        try:
            stripe_subscription_id = subscription_data["id"]
            
            subscription = db.query(Subscription).filter(
                Subscription.stripe_subscription_id == stripe_subscription_id
            ).first()
            
            if not subscription:
                # If subscription doesn't exist, treat as creation
                await StripeService.handle_subscription_created(subscription_data, db)
                return
            
            # Update subscription details
            subscription.status = SubscriptionStatus[subscription_data["status"]]
            subscription.current_period_start = datetime.fromtimestamp(
                subscription_data["current_period_start"]
            )
            subscription.current_period_end = datetime.fromtimestamp(
                subscription_data["current_period_end"]
            )
            subscription.cancel_at_period_end = subscription_data["cancel_at_period_end"]
            
            db.commit()
        except Exception as e:
            db.rollback()
            raise Exception(f"Failed to handle subscription update: {str(e)}")
    
    @staticmethod
    async def handle_subscription_deleted(
        subscription_data: Dict[str, Any],
        db: Session
    ):
        """Handle subscription.deleted webhook event"""
        try:
            stripe_subscription_id = subscription_data["id"]
            
            subscription = db.query(Subscription).filter(
                Subscription.stripe_subscription_id == stripe_subscription_id
            ).first()
            
            if subscription:
                # Downgrade to free tier
                subscription.tier = SubscriptionTier.free
                subscription.status = SubscriptionStatus.canceled
                subscription.stripe_subscription_id = None
                subscription.stripe_price_id = None
                subscription.cancel_at_period_end = False
                
                db.commit()
        except Exception as e:
            db.rollback()
            raise Exception(f"Failed to handle subscription deletion: {str(e)}")
    
    @staticmethod
    async def reset_monthly_usage(subscription: Subscription, db: Session):
        """Reset monthly command usage for a subscription"""
        try:
            subscription.commands_used_this_month = 0
            subscription.last_reset_date = datetime.utcnow()
            db.commit()
        except Exception as e:
            db.rollback()
            raise Exception(f"Failed to reset monthly usage: {str(e)}")
    
    @staticmethod
    async def increment_command_usage(subscription: Subscription, db: Session):
        """Increment the command usage counter"""
        try:
            # Check if we need to reset (new month)
            now = datetime.utcnow()
            if subscription.last_reset_date.month != now.month or \
               subscription.last_reset_date.year != now.year:
                await StripeService.reset_monthly_usage(subscription, db)
            
            subscription.commands_used_this_month += 1
            db.commit()
        except Exception as e:
            db.rollback()
            raise Exception(f"Failed to increment command usage: {str(e)}")

