from pydantic import BaseModel, EmailStr
from typing import Optional

# Auth schemas
class UserSignup(BaseModel):
    email: EmailStr
    username: str
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str

class UserResponse(BaseModel):
    id: int
    email: str
    username: str
    is_active: bool

# Command schemas
class CommandRequest(BaseModel):
    command: str  # Natural language command from user
    session_id: Optional[str] = None  # Optional session ID to track conversations
    vm_id: Optional[int] = None  # Optional VM ID to execute command on

class CommandResponse(BaseModel):
    natural_language: str      # Original user command
    bash_command: str          # Translated bash command
    output: str                # Execution result
    error: Optional[str] = None  # Error message if any
    status: str                # "success" or "error"
    session_id: Optional[str] = None  # Session ID for tracking

class HealthResponse(BaseModel):
    status: str
    claude_connected: bool
    ssh_connected: bool

# VM schemas
class VMCreate(BaseModel):
    name: str  # Friendly name like "Azure VM" or "My MacBook"
    host: str  # IP address or hostname
    port: int = 22
    username: str
    password: Optional[str] = None  # Either password or ssh_key required
    ssh_key: Optional[str] = None  # SSH private key
    is_default: bool = False

class VMUpdate(BaseModel):
    name: Optional[str] = None
    host: Optional[str] = None
    port: Optional[int] = None
    username: Optional[str] = None
    password: Optional[str] = None
    ssh_key: Optional[str] = None
    is_default: Optional[bool] = None
    is_active: Optional[bool] = None

class VMResponse(BaseModel):
    id: int
    name: str
    host: str
    port: int
    username: str
    is_active: bool
    is_default: bool
    created_at: str

class VMTestConnection(BaseModel):
    vm_id: int

# Subscription schemas
class SubscriptionResponse(BaseModel):
    id: int
    user_id: int
    tier: str  # "free", "pro", "team"
    status: str  # "active", "canceled", "past_due", "trialing"
    commands_used_this_month: int
    current_period_start: Optional[str] = None
    current_period_end: Optional[str] = None
    cancel_at_period_end: bool
    limits: dict  # Contains max_vms, max_commands, etc.

class CheckoutSessionRequest(BaseModel):
    tier: str  # "pro" or "team"

class CheckoutSessionResponse(BaseModel):
    session_id: str
    url: str

class PortalSessionResponse(BaseModel):
    url: str

class UsageResponse(BaseModel):
    can_execute: bool
    commands_used: int
    commands_limit: int  # -1 for unlimited
    percentage_used: float
