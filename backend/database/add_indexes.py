"""
Migration script to add composite indexes for performance optimization
Run this to update existing databases with new indexes
"""

from database.connection import engine, Base
from database.models import Conversation
from sqlalchemy import text

def add_indexes():
    """Add composite indexes to conversations table for better query performance"""
    print("Adding performance indexes to conversations table...")
    
    with engine.connect() as conn:
        try:
            # Check if indexes already exist and create them if they don't
            indexes_to_create = [
                ("idx_user_created", "CREATE INDEX idx_user_created ON conversations(user_id, created_at)"),
                ("idx_session_created", "CREATE INDEX idx_session_created ON conversations(session_id, created_at)"),
                ("idx_user_session", "CREATE INDEX idx_user_session ON conversations(user_id, session_id)"),
            ]
            
            for index_name, create_sql in indexes_to_create:
                try:
                    conn.execute(text(create_sql))
                    conn.commit()
                    print(f"✓ Created index: {index_name}")
                except Exception as e:
                    if "Duplicate key name" in str(e) or "already exists" in str(e):
                        print(f"✓ Index {index_name} already exists")
                    else:
                        print(f"✗ Error creating {index_name}: {e}")
            
            # Also add index on created_at if it doesn't exist
            try:
                conn.execute(text("CREATE INDEX idx_created_at ON conversations(created_at)"))
                conn.commit()
                print("✓ Created index: idx_created_at")
            except Exception as e:
                if "Duplicate key name" in str(e) or "already exists" in str(e):
                    print("✓ Index idx_created_at already exists")
                else:
                    print(f"✗ Error creating idx_created_at: {e}")
            
            # Also add index on user_id if it doesn't exist
            try:
                conn.execute(text("CREATE INDEX idx_user_id ON conversations(user_id)"))
                conn.commit()
                print("✓ Created index: idx_user_id")
            except Exception as e:
                if "Duplicate key name" in str(e) or "already exists" in str(e):
                    print("✓ Index idx_user_id already exists")
                else:
                    print(f"✗ Error creating idx_user_id: {e}")
                    
            print("\n✅ Index migration completed!")
            print("Your database queries should now be much faster.")
            
        except Exception as e:
            print(f"❌ Migration failed: {e}")
            raise

if __name__ == "__main__":
    print("=" * 60)
    print("DATABASE PERFORMANCE OPTIMIZATION")
    print("=" * 60)
    print("\nThis script will add composite indexes to improve query speed.")
    print("This is safe to run multiple times - existing indexes will be skipped.\n")
    
    add_indexes()

