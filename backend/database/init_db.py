"""
Initialize the database tables
Run this script once to create all tables
"""
from database.connection import engine, Base
from database.models import Conversation

def init_database():
    """Create all tables in the database"""
    print("Creating database tables...")
    Base.metadata.create_all(bind=engine)
    print("✓ Database tables created successfully!")

if __name__ == "__main__":
    init_database()

