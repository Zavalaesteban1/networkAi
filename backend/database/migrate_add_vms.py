"""
Migration script to add virtual_machines table
Run this to update existing databases with VM support
"""

from database.connection import engine, Base
from database.models import User, Conversation, VirtualMachine
from sqlalchemy import text

def add_vms_table():
    """Add virtual_machines table to the database"""
    print("=" * 60)
    print("DATABASE MIGRATION: Adding VM Support")
    print("=" * 60)
    print()
    
    try:
        # Create all tables (will only create missing ones)
        print("Creating virtual_machines table...")
        Base.metadata.create_all(bind=engine, checkfirst=True)
        
        print("✅ virtual_machines table created successfully!")
        print()
        print("=" * 60)
        print("MIGRATION COMPLETED!")
        print("=" * 60)
        print()
        print("Next steps:")
        print("1. Restart your backend server")
        print("2. Go to /dashboard/vm-setup to add your first VM")
        print("3. Add your Azure VM and/or localhost (your MacBook)")
        print()
        
    except Exception as e:
        print(f"❌ Migration failed: {e}")
        raise

if __name__ == "__main__":
    add_vms_table()

