import uvicorn
from fastapi import FastAPI, HTTPException, Depends, Header
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import Optional
from models.schemas import (
    CommandRequest, CommandResponse, HealthResponse,
    UserSignup, UserLogin, Token, UserResponse
)
from services.claude_service import claude_service
from services.ssh_service import ssh_service
from services.conversation_service import conversation_service
from services.auth_service import auth_service
from database.connection import get_db
from database.models import User
import uuid
import traceback
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Network AI Agent API")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Dependency to get current user from token
async def get_current_user(
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
) -> Optional[User]:
    """Get current user from JWT token"""
    if not authorization:
        return None
    
    try:
        # Extract token from "Bearer <token>"
        token = authorization.replace("Bearer ", "")
        payload = auth_service.decode_token(token)
        if not payload:
            return None
        
        user_id = payload.get("sub")
        if not user_id:
            return None
        
        user = auth_service.get_user_by_id(db, int(user_id))
        return user
    except:
        return None


@app.get("/")
async def root():
    return {"message": "Network AI Agent API - Ready"}


# ==================== AUTH ENDPOINTS ====================

@app.post("/auth/signup", response_model=Token)
async def signup(user_data: UserSignup, db: Session = Depends(get_db)):
    """Register a new user"""
    # Check if user already exists
    if auth_service.get_user_by_email(db, user_data.email):
        raise HTTPException(status_code=400, detail="Email already registered")
    
    if auth_service.get_user_by_username(db, user_data.username):
        raise HTTPException(status_code=400, detail="Username already taken")
    
    # Create new user
    user = auth_service.create_user(
        db=db,
        email=user_data.email,
        username=user_data.username,
        password=user_data.password
    )
    
    # Create access token
    access_token = auth_service.create_access_token(data={"sub": str(user.id)})
    
    return {"access_token": access_token, "token_type": "bearer"}


@app.post("/auth/login", response_model=Token)
async def login(user_data: UserLogin, db: Session = Depends(get_db)):
    """Login user and return JWT token"""
    user = auth_service.authenticate_user(db, user_data.email, user_data.password)
    
    if not user:
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    
    # Create access token
    access_token = auth_service.create_access_token(data={"sub": str(user.id)})
    
    return {"access_token": access_token, "token_type": "bearer"}


@app.get("/auth/me", response_model=UserResponse)
async def get_current_user_info(current_user: User = Depends(get_current_user)):
    """Get current logged in user info"""
    if not current_user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    return current_user.to_dict()


@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Check if Claude and SSH are both working"""
    claude_ok = claude_service.test_connection()
    ssh_ok = ssh_service.test_connection()

    return HealthResponse(
        status="ok" if (claude_ok and ssh_ok) else "degraded",
        claude_connected=claude_ok,
        ssh_connected=ssh_ok,
    )


@app.post("/execute", response_model=CommandResponse)
async def execute_command(
    request: CommandRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user)
):
    """
    Main endpoint: Takes natural language, converts to bash, executes on VM
    Saves conversation history to database
    """
    # Get user ID if authenticated
    user_id = current_user.id if current_user else None
    
    # Generate or use provided session ID
    session_id = request.session_id if hasattr(request, 'session_id') and request.session_id else str(uuid.uuid4())
    
    try:
        # Save user message to database
        conversation_service.save_user_message(
            db=db,
            session_id=session_id,
            natural_language=request.command,
            user_id=user_id
        )

        # Step 1: Convert natural language to bash using Claude
        bash_command = claude_service.translate_to_bash(request.command)

        # Step 2: Execute bash command on Azure VM via SSH
        output, error = ssh_service.execute_command(bash_command)

        # Step 3: Save assistant response to database
        conversation_service.save_assistant_message(
            db=db,
            session_id=session_id,
            bash_command=bash_command,
            output=output or "Command executed successfully (no output)",
            error=error if error else None,
            status="error" if (error and not output) else "success",
            user_id=user_id
        )

        # Step 4: Return response
        if error and not output:
            return CommandResponse(
                natural_language=request.command,
                bash_command=bash_command,
                output="",
                error=error,
                status="error",
                session_id=session_id
            )

        return CommandResponse(
            natural_language=request.command,
            bash_command=bash_command,
            output=output or "Command executed successfully (no output)",
            error=error if error else None,
            status="success",
            session_id=session_id
        )

    except Exception as e:
        logger.error(f"Error in execute_command: {str(e)}")
        logger.error(traceback.format_exc())
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/history/{session_id}")
async def get_conversation_history(
    session_id: str,
    db: Session = Depends(get_db)
):
    """Get conversation history for a specific session"""
    try:
        conversations = conversation_service.get_conversation_history(db, session_id)
        return {
            "session_id": session_id,
            "conversations": [conv.to_dict() for conv in conversations]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/sessions")
async def get_all_sessions(db: Session = Depends(get_db)):
    """Get all session IDs"""
    try:
        sessions = conversation_service.get_all_sessions(db)
        return {"sessions": sessions}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.delete("/sessions/{session_id}")
async def delete_session(
    session_id: str,
    db: Session = Depends(get_db)
):
    """Delete a session and all its conversations"""
    try:
        count = conversation_service.delete_session(db, session_id)
        return {
            "message": f"Deleted {count} conversations",
            "session_id": session_id
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.on_event("shutdown")
async def shutdown_event():
    """Clean up SSH connections on shutdown"""
    ssh_service.close()


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
