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
from database.models import User, Conversation, MessageRole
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


# Optional dependency - returns None or user dict (not User model)
async def get_current_user_optional(
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
) -> Optional[dict]:
    """Get current user from JWT token, returns dict or None (doesn't raise errors)"""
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
        if user:
            return {"id": user.id, "username": user.username, "email": user.email}
        return None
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
        # Step 0: Retrieve conversation history for context
        history_records = conversation_service.get_conversation_history(
            db=db,
            session_id=session_id
        )
        
        # Format history for Claude (last 10 messages for context)
        conversation_history = []
        for record in history_records[-10:]:  # Keep last 10 messages
            if record.natural_language:
                # User message
                conversation_history.append({
                    "role": "user",
                    "content": record.natural_language
                })
            if record.bash_command:
                # Assistant response with command and output
                response_content = f"Command: {record.bash_command}\nOutput: {record.output[:500] if record.output else 'No output'}"
                conversation_history.append({
                    "role": "assistant",
                    "content": response_content
                })
        
        # Save user message to database
        conversation_service.save_user_message(
            db=db,
            session_id=session_id,
            natural_language=request.command,
            user_id=user_id
        )

        # Step 1: Convert natural language to bash using Claude with history
        bash_command = claude_service.translate_to_bash(request.command, conversation_history)

        # Step 2: Execute bash command on Azure VM via SSH
        output, error = ssh_service.execute_command(bash_command)
        
        # Debug logging
        print(f"SSH Output: {repr(output)}")
        print(f"SSH Error: {repr(error)}")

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
async def get_all_sessions(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user_optional)
):
    """Get all sessions with metadata for the current user"""
    try:
        user_id = current_user.get("id") if current_user else None
        sessions = conversation_service.get_all_sessions(db, user_id=user_id)
        return {"sessions": sessions}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/stats")
async def get_user_stats(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user_optional)
):
    """Get detailed statistics for the current user"""
    try:
        user_id = current_user.get("id") if current_user else None
        
        # Get total commands executed (user messages)
        query = db.query(Conversation).filter(Conversation.role == MessageRole.user)
        if user_id:
            query = query.filter(Conversation.user_id == user_id)
        total_commands = query.count()
        
        # Get total sessions
        sessions = conversation_service.get_all_sessions(db, user_id=user_id)
        total_sessions = len(sessions)
        
        # Get success/error counts
        assistant_query = db.query(Conversation).filter(Conversation.role == MessageRole.assistant)
        if user_id:
            assistant_query = assistant_query.filter(Conversation.user_id == user_id)
        
        successful_commands = assistant_query.filter(Conversation.status == "success").count()
        failed_commands = assistant_query.filter(Conversation.status == "error").count()
        
        # Get recent activity (last 5 commands)
        recent_query = db.query(Conversation).filter(Conversation.role == MessageRole.user)
        if user_id:
            recent_query = recent_query.filter(Conversation.user_id == user_id)
        
        recent_commands = recent_query.order_by(Conversation.created_at.desc()).limit(5).all()
        recent_activity = [
            {
                "command": cmd.natural_language,
                "timestamp": cmd.created_at.isoformat() if cmd.created_at else None
            }
            for cmd in recent_commands
        ]
        
        # Check system status
        claude_ok = claude_service.test_connection()
        ssh_ok = ssh_service.test_connection()
        system_status = "Online" if (claude_ok and ssh_ok) else "Degraded"
        
        return {
            "total_commands": total_commands,
            "total_sessions": total_sessions,
            "successful_commands": successful_commands,
            "failed_commands": failed_commands,
            "success_rate": round((successful_commands / total_commands * 100) if total_commands > 0 else 0, 1),
            "system_status": system_status,
            "recent_activity": recent_activity
        }
    except Exception as e:
        logger.error(f"Error in get_user_stats: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.patch("/sessions/{session_id}/title")
async def update_session_title(
    session_id: str,
    request: dict,
    db: Session = Depends(get_db)
):
    """Update the title of a session"""
    try:
        new_title = request.get("title")
        if not new_title or not new_title.strip():
            raise HTTPException(status_code=400, detail="Title cannot be empty")
        
        success = conversation_service.update_session_title(db, session_id, new_title.strip())
        if success:
            return {
                "message": "Session title updated",
                "session_id": session_id,
                "title": new_title.strip()
            }
        else:
            raise HTTPException(status_code=500, detail="Failed to update title")
    except HTTPException:
        raise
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
