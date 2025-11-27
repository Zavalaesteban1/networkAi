import uvicorn
from fastapi import FastAPI, HTTPException, Depends, Header
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import Optional
from models.schemas import (
    CommandRequest, CommandResponse, HealthResponse,
    UserSignup, UserLogin, Token, UserResponse,
    VMCreate, VMUpdate, VMResponse, VMTestConnection
)
from services.claude_service import claude_service
from services.ssh_service import ssh_service
from services.conversation_service import conversation_service
from services.auth_service import auth_service
from database.connection import get_db
from database.models import User, Conversation, MessageRole, VirtualMachine
import uuid
import traceback
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Network AI Agent API")

# CORS middleware - Allow production frontend
import os

ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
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


# ==================== VM MANAGEMENT ENDPOINTS ====================

@app.post("/vms")
async def create_vm(
    vm_data: VMCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Add a new VM configuration for the current user"""
    if not current_user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    try:
        # If this is set as default, unset other defaults
        if vm_data.is_default:
            db.query(VirtualMachine).filter(
                VirtualMachine.user_id == current_user.id,
                VirtualMachine.is_default == True
            ).update({"is_default": False})
        
        # Store password as plain text (SSH needs the actual password, not a hash)
        # TODO: In production, use reversible encryption (AES) instead of plain text
        # Create new VM
        vm = VirtualMachine(
            user_id=current_user.id,
            name=vm_data.name,
            host=vm_data.host,
            port=vm_data.port,
            username=vm_data.username,
            password=vm_data.password,  # Store plain text password for SSH
            ssh_key=vm_data.ssh_key,
            is_default=vm_data.is_default
        )
        
        db.add(vm)
        db.commit()
        db.refresh(vm)
        
        return {"message": "VM added successfully", "vm": vm.to_dict()}
    except Exception as e:
        db.rollback()
        logger.error(f"Error creating VM: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/vms")
async def list_vms(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all VMs for the current user"""
    if not current_user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    vms = db.query(VirtualMachine).filter(
        VirtualMachine.user_id == current_user.id,
        VirtualMachine.is_active == True
    ).order_by(VirtualMachine.is_default.desc(), VirtualMachine.created_at.desc()).all()
    
    return {"vms": [vm.to_dict() for vm in vms]}


@app.get("/vms/{vm_id}")
async def get_vm(
    vm_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get a specific VM configuration"""
    if not current_user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    vm = db.query(VirtualMachine).filter(
        VirtualMachine.id == vm_id,
        VirtualMachine.user_id == current_user.id
    ).first()
    
    if not vm:
        raise HTTPException(status_code=404, detail="VM not found")
    
    return vm.to_dict()


@app.patch("/vms/{vm_id}")
async def update_vm(
    vm_id: int,
    vm_data: VMUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update a VM configuration"""
    if not current_user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    vm = db.query(VirtualMachine).filter(
        VirtualMachine.id == vm_id,
        VirtualMachine.user_id == current_user.id
    ).first()
    
    if not vm:
        raise HTTPException(status_code=404, detail="VM not found")
    
    try:
        # If setting as default, unset other defaults
        if vm_data.is_default:
            db.query(VirtualMachine).filter(
                VirtualMachine.user_id == current_user.id,
                VirtualMachine.id != vm_id,
                VirtualMachine.is_default == True
            ).update({"is_default": False})
        
        # Update fields
        if vm_data.name is not None:
            vm.name = vm_data.name
        if vm_data.host is not None:
            vm.host = vm_data.host
        if vm_data.port is not None:
            vm.port = vm_data.port
        if vm_data.username is not None:
            vm.username = vm_data.username
        if vm_data.password is not None:
            vm.password = vm_data.password  # Store plain text for SSH
        if vm_data.ssh_key is not None:
            vm.ssh_key = vm_data.ssh_key
        if vm_data.is_default is not None:
            vm.is_default = vm_data.is_default
        if vm_data.is_active is not None:
            vm.is_active = vm_data.is_active
        
        db.commit()
        db.refresh(vm)
        
        return {"message": "VM updated successfully", "vm": vm.to_dict()}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@app.delete("/vms/{vm_id}")
async def delete_vm(
    vm_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a VM configuration"""
    if not current_user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    vm = db.query(VirtualMachine).filter(
        VirtualMachine.id == vm_id,
        VirtualMachine.user_id == current_user.id
    ).first()
    
    if not vm:
        raise HTTPException(status_code=404, detail="VM not found")
    
    db.delete(vm)
    db.commit()
    
    return {"message": "VM deleted successfully"}


@app.post("/vms/test")
async def test_vm_connection(
    test_data: VMTestConnection,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Test connection to a VM"""
    if not current_user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    vm = db.query(VirtualMachine).filter(
        VirtualMachine.id == test_data.vm_id,
        VirtualMachine.user_id == current_user.id
    ).first()
    
    if not vm:
        raise HTTPException(status_code=404, detail="VM not found")
    
    # Build VM config for SSH service
    vm_config = {
        'name': vm.name,
        'host': vm.host,
        'port': vm.port,
        'username': vm.username,
        'password': vm.password,  # Already hashed, will need to handle
        'ssh_key': vm.ssh_key
    }
    
    # Test connection
    is_connected = ssh_service.test_connection(vm_config)
    
    return {
        "success": is_connected,
        "message": "Connection successful" if is_connected else "Connection failed",
        "vm_name": vm.name
    }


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
    
    # Get VM ID from request
    vm_id = request.vm_id if hasattr(request, 'vm_id') and request.vm_id else None
    
    # Generate or use provided session ID
    session_id = request.session_id if hasattr(request, 'session_id') and request.session_id else str(uuid.uuid4())
    
    try:
        # Step 0: Retrieve conversation history for context (filtered by VM)
        history_records = conversation_service.get_conversation_history(
            db=db,
            session_id=session_id,
            vm_id=vm_id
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
        
        # Save user message to database with VM ID
        conversation_service.save_user_message(
            db=db,
            session_id=session_id,
            natural_language=request.command,
            user_id=user_id,
            vm_id=vm_id
        )

        # Step 1: Get last output for context
        last_output = None
        if history_records:
            # Get the most recent assistant message output
            for record in reversed(history_records):
                if record.output:
                    last_output = record.output
                    break

        # Step 2: Use intelligent AI to decide: command execution or conversation
        ai_response = claude_service.intelligent_response(
            user_input=request.command,
            conversation_history=conversation_history,
            last_output=last_output
        )
        
        mode = ai_response.get("mode", "command")

        # Handle conversation mode (no command execution)
        if mode == "conversation":
            conversational_response = ai_response.get("response", "I understand your question.")
            
            # Save the conversational response
            conversation_service.save_assistant_message(
                db=db,
                session_id=session_id,
                bash_command="",  # No command executed
                output=conversational_response,
                error=None,
                status="conversation",
                user_id=user_id,
                vm_id=vm_id
            )
            
            return CommandResponse(
                natural_language=request.command,
                bash_command="",
                output=conversational_response,
                error=None,
                status="conversation",
                session_id=session_id
            )
        
        # Command mode - execute bash command
        bash_command = ai_response.get("bash_command", "echo 'No command generated'")

        # Step 3: Get VM configuration
        vm_config = None
        if request.vm_id and current_user:
            # Get specific VM
            vm = db.query(VirtualMachine).filter(
                VirtualMachine.id == request.vm_id,
                VirtualMachine.user_id == current_user.id,
                VirtualMachine.is_active == True
            ).first()
            
            if vm:
                vm_config = {
                    'name': vm.name,
                    'host': vm.host,
                    'port': vm.port,
                    'username': vm.username,
                    'password': vm.password,
                    'ssh_key': vm.ssh_key
                }
        elif current_user:
            # Use default VM for this user
            vm = db.query(VirtualMachine).filter(
                VirtualMachine.user_id == current_user.id,
                VirtualMachine.is_default == True,
                VirtualMachine.is_active == True
            ).first()
            
            if vm:
                vm_config = {
                    'name': vm.name,
                    'host': vm.host,
                    'port': vm.port,
                    'username': vm.username,
                    'password': vm.password,
                    'ssh_key': vm.ssh_key
                }
        
        # If no VM found and user is authenticated, return error
        if current_user and not vm_config:
            raise HTTPException(
                status_code=404, 
                detail="No VM configured. Please add a VM in the VM Setup page."
            )

        # Step 4: Execute bash command on selected VM via SSH
        output, error = ssh_service.execute_command(bash_command, vm_config)
        
        # Debug logging
        print(f"Mode: {mode}")
        print(f"SSH Output: {repr(output)}")
        print(f"SSH Error: {repr(error)}")

        # Step 5: Save assistant response to database with VM ID
        conversation_service.save_assistant_message(
            db=db,
            session_id=session_id,
            bash_command=bash_command,
            output=output or "Command executed successfully (no output)",
            error=error if error else None,
            status="error" if (error and not output) else "success",
            user_id=user_id,
            vm_id=vm_id
        )

        # Step 6: Return response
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
    vm_id: Optional[int] = None,
    db: Session = Depends(get_db)
):
    """Get conversation history for a specific session, optionally filtered by VM"""
    try:
        conversations = conversation_service.get_conversation_history(
            db=db, 
            session_id=session_id,
            vm_id=vm_id
        )
        return {
            "session_id": session_id,
            "vm_id": vm_id,
            "conversations": [conv.to_dict() for conv in conversations]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/sessions")
async def get_all_sessions(
    vm_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user_optional)
):
    """Get all sessions with metadata for the current user, optionally filtered by VM"""
    try:
        user_id = current_user.get("id") if current_user else None
        sessions = conversation_service.get_all_sessions(
            db=db, 
            user_id=user_id,
            vm_id=vm_id
        )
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
