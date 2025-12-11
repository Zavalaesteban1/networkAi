from sqlalchemy import Column, Integer, String, Text, DateTime, Enum, Boolean, ForeignKey, Index, Float
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from database.connection import Base
import enum

class MessageRole(enum.Enum):
    user = "user"
    assistant = "assistant"

class SubscriptionTier(enum.Enum):
    free = "free"
    pro = "pro"
    team = "team"

class SubscriptionStatus(enum.Enum):
    active = "active"
    canceled = "canceled"
    past_due = "past_due"
    trialing = "trialing"

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    username = Column(String(100), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True)
    stripe_customer_id = Column(String(255), unique=True, nullable=True, index=True)  # Stripe customer ID
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    conversations = relationship("Conversation", back_populates="user")
    virtual_machines = relationship("VirtualMachine", back_populates="user")
    subscription = relationship("Subscription", back_populates="user", uselist=False)

    def to_dict(self):
        return {
            "id": self.id,
            "email": self.email,
            "username": self.username,
            "is_active": self.is_active,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }

class Conversation(Base):
    __tablename__ = "conversations"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey('users.id'), nullable=True, index=True)
    vm_id = Column(Integer, ForeignKey('virtual_machines.id'), nullable=True, index=True)  # Link to specific VM
    session_id = Column(String(255), index=True, nullable=False)
    session_title = Column(String(255), nullable=True)  # Custom title for the session
    role = Column(Enum(MessageRole), nullable=False)
    natural_language = Column(Text, nullable=True)
    bash_command = Column(Text, nullable=True)
    output = Column(Text, nullable=True)
    error = Column(Text, nullable=True)
    status = Column(String(50), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    
    # Relationship to user
    user = relationship("User", back_populates="conversations")
    
    # Composite indexes for common queries (PERFORMANCE OPTIMIZATION)
    __table_args__ = (
        Index('idx_user_created', 'user_id', 'created_at'),
        Index('idx_session_created', 'session_id', 'created_at'),
        Index('idx_user_session', 'user_id', 'session_id'),
        Index('idx_vm_session', 'vm_id', 'session_id'),  # For filtering by VM
    )

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "vm_id": self.vm_id,
            "session_id": self.session_id,
            "role": self.role.value,
            "natural_language": self.natural_language,
            "bash_command": self.bash_command,
            "output": self.output,
            "error": self.error,
            "status": self.status,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }


class VirtualMachine(Base):
    """Model for storing user's VM/server configurations"""
    __tablename__ = "virtual_machines"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey('users.id'), nullable=False, index=True)
    name = Column(String(100), nullable=False)  # "Azure VM 1", "My MacBook", etc.
    host = Column(String(255), nullable=False)  # IP address or hostname
    port = Column(Integer, default=22)
    username = Column(String(100), nullable=False)
    password = Column(String(255), nullable=True)  # Encrypted password
    ssh_key = Column(Text, nullable=True)  # Encrypted SSH private key
    is_active = Column(Boolean, default=True)
    is_default = Column(Boolean, default=False)  # Default VM for this user
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationship
    user = relationship("User", back_populates="virtual_machines")
    
    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "name": self.name,
            "host": self.host,
            "port": self.port,
            "username": self.username,
            "is_active": self.is_active,
            "is_default": self.is_default,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }


class Subscription(Base):
    """Model for user subscriptions and billing"""
    __tablename__ = "subscriptions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey('users.id'), unique=True, nullable=False, index=True)
    tier = Column(Enum(SubscriptionTier), nullable=False, default=SubscriptionTier.free)
    status = Column(Enum(SubscriptionStatus), nullable=False, default=SubscriptionStatus.active)
    
    # Stripe fields
    stripe_subscription_id = Column(String(255), unique=True, nullable=True, index=True)
    stripe_price_id = Column(String(255), nullable=True)  # The Stripe price ID for the plan
    
    # Billing dates
    current_period_start = Column(DateTime(timezone=True), nullable=True)
    current_period_end = Column(DateTime(timezone=True), nullable=True)
    cancel_at_period_end = Column(Boolean, default=False)
    
    # Usage tracking (resets monthly)
    commands_used_this_month = Column(Integer, default=0)
    last_reset_date = Column(DateTime(timezone=True), server_default=func.now())
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    
    # Relationship
    user = relationship("User", back_populates="subscription")
    
    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "tier": self.tier.value,
            "status": self.status.value,
            "commands_used_this_month": self.commands_used_this_month,
            "current_period_start": self.current_period_start.isoformat() if self.current_period_start else None,
            "current_period_end": self.current_period_end.isoformat() if self.current_period_end else None,
            "cancel_at_period_end": self.cancel_at_period_end,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None
        }
    
    def get_limits(self):
        """Get usage limits for the current tier"""
        limits = {
            SubscriptionTier.free: {
                "max_vms": 1,
                "max_commands": 50,
                "has_history": True,
                "has_email_support": False,
                "has_team_features": False
            },
            SubscriptionTier.pro: {
                "max_vms": 10,
                "max_commands": -1,  # Unlimited
                "has_history": True,
                "has_email_support": True,
                "has_team_features": False
            },
            SubscriptionTier.team: {
                "max_vms": 50,
                "max_commands": -1,  # Unlimited
                "has_history": True,
                "has_email_support": True,
                "has_team_features": True
            }
        }
        return limits.get(self.tier, limits[SubscriptionTier.free])
    
    def can_execute_command(self):
        """Check if user can execute another command"""
        limits = self.get_limits()
        max_commands = limits["max_commands"]
        
        # Unlimited commands
        if max_commands == -1:
            return True
            
        # Check if under limit
        return self.commands_used_this_month < max_commands
    
    def can_add_vm(self, current_vm_count):
        """Check if user can add another VM"""
        limits = self.get_limits()
        return current_vm_count < limits["max_vms"]

