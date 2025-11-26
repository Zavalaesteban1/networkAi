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
        user_id: Optional[int] = None
    ) -> Conversation:
        """Save user's natural language command"""
        conversation = Conversation(
            session_id=session_id,
            role=MessageRole.user,
            natural_language=natural_language,
            user_id=user_id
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
        user_id: Optional[int] = None
    ) -> Conversation:
        """Save assistant's response with bash command and output"""
        conversation = Conversation(
            session_id=session_id,
            role=MessageRole.assistant,
            bash_command=bash_command,
            output=output,
            error=error,
            status=status,
            user_id=user_id
        )
        db.add(conversation)
        db.commit()
        db.refresh(conversation)
        return conversation

    @staticmethod
    def get_conversation_history(
        db: Session,
        session_id: str,
        limit: int = 50
    ) -> List[Conversation]:
        """Get conversation history for a session"""
        return db.query(Conversation).filter(
            Conversation.session_id == session_id
        ).order_by(
            Conversation.created_at.desc()
        ).limit(limit).all()

    @staticmethod
    def get_all_sessions(db: Session) -> List[str]:
        """Get all unique session IDs"""
        sessions = db.query(Conversation.session_id).distinct().all()
        return [session[0] for session in sessions]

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

