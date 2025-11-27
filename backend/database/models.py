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
    
    # Relationships
    conversations = relationship("Conversation", back_populates="user")
    virtual_machines = relationship("VirtualMachine", back_populates="user")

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

