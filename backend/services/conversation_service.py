from sqlalchemy.orm import Session
from database.models import Conversation, MessageRole
from typing import List, Optional

class ConversationService:
    """Service for managing conversation history"""

    @staticmethod
    def save_user_message(
        db: Session,
        session_id: str,
        natural_language: str,
        user_id: Optional[int] = None,
        vm_id: Optional[int] = None
    ) -> Conversation:
        """Save user's natural language command"""
        conversation = Conversation(
            session_id=session_id,
            role=MessageRole.user,
            natural_language=natural_language,
            user_id=user_id,
            vm_id=vm_id
        )
        db.add(conversation)
        db.commit()
        db.refresh(conversation)
        return conversation

    @staticmethod
    def save_assistant_message(
        db: Session,
        session_id: str,
        bash_command: str,
        output: str,
        error: Optional[str] = None,
        status: str = "success",
        user_id: Optional[int] = None,
        vm_id: Optional[int] = None
    ) -> Conversation:
        """Save assistant's response with bash command and output"""
        conversation = Conversation(
            session_id=session_id,
            role=MessageRole.assistant,
            bash_command=bash_command,
            output=output,
            error=error,
            status=status,
            user_id=user_id,
            vm_id=vm_id
        )
        db.add(conversation)
        db.commit()
        db.refresh(conversation)
        return conversation

    @staticmethod
    def get_conversation_history(
        db: Session,
        session_id: str,
        vm_id: Optional[int] = None,
        limit: int = 50
    ) -> List[Conversation]:
        """Get conversation history for a session, optionally filtered by VM"""
        query = db.query(Conversation).filter(
            Conversation.session_id == session_id
        )
        
        # Filter by VM if specified
        if vm_id is not None:
            query = query.filter(Conversation.vm_id == vm_id)
        
        return query.order_by(
            Conversation.created_at.asc()  # Chronological order
        ).limit(limit).all()

    @staticmethod
    def get_all_sessions(db: Session, user_id: Optional[int] = None, vm_id: Optional[int] = None, limit: int = 50) -> List[dict]:
        """Get all unique sessions with metadata - OPTIMIZED to prevent N+1 queries"""
        from sqlalchemy import func, case
        
        # Build efficient query that groups by session_id
        query = db.query(
            Conversation.session_id,
            Conversation.session_title,
            func.min(Conversation.created_at).label('created_at'),
            func.max(Conversation.created_at).label('updated_at'),
            func.count(Conversation.id).label('message_count'),
            # Get the first natural language message for default title
            func.min(
                case(
                    (Conversation.natural_language.isnot(None), Conversation.natural_language),
                    else_=None
                )
            ).label('first_message')
        ).group_by(
            Conversation.session_id,
            Conversation.session_title
        )
        
        # Filter by user if provided
        if user_id:
            query = query.filter(Conversation.user_id == user_id)
        
        # Filter by VM if provided
        if vm_id is not None:
            query = query.filter(Conversation.vm_id == vm_id)
        
        # Order by most recent activity and limit results
        results = query.order_by(func.max(Conversation.created_at).desc()).limit(limit).all()
        
        # Format results
        sessions = []
        for row in results:
                # Use custom title if set, otherwise use first message
            custom_title = row.session_title
            default_title = (
                (row.first_message[:50] + "...") 
                if row.first_message and len(row.first_message) > 50 
                else (row.first_message or "New Chat")
            )
                
            sessions.append({
                "session_id": row.session_id,
                    "title": custom_title or default_title,
                "created_at": row.created_at.isoformat() if row.created_at else None,
                "updated_at": row.updated_at.isoformat() if row.updated_at else None,
                "message_count": row.message_count
            })
        
        return sessions

    @staticmethod
    def update_session_title(db: Session, session_id: str, new_title: str) -> bool:
        """Update the custom title for all conversations in a session"""
        try:
            # Update all conversations in this session with the new title
            db.query(Conversation).filter(
                Conversation.session_id == session_id
            ).update({"session_title": new_title})
            db.commit()
            return True
        except Exception as e:
            db.rollback()
            print(f"Error updating session title: {e}")
            return False

    @staticmethod
    def delete_session(db: Session, session_id: str) -> int:
        """Delete all conversations for a session"""
        count = db.query(Conversation).filter(
            Conversation.session_id == session_id
        ).delete()
        db.commit()
        return count

# Create singleton instance
conversation_service = ConversationService()

