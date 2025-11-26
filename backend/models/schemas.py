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
