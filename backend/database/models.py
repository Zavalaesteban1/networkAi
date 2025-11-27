from sqlalchemy import Column, Integer, String, Text, DateTime, Enum, Boolean, ForeignKey, Index
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from database.connection import Base
import enum

class MessageRole(enum.Enum):
    user = "user"
    assistant = "assistant"

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    username = Column(String(100), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationship to conversations
    conversations = relationship("Conversation", back_populates="user")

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
    )

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "session_id": self.session_id,
            "role": self.role.value,
            "natural_language": self.natural_language,
            "bash_command": self.bash_command,
            "output": self.output,
            "error": self.error,
            "status": self.status,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }

