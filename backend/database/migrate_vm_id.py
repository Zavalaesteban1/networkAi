"""
Migration script to add vm_id column to conversations table
Run this after adding the multi-VM feature
"""

from database.connection import engine
from sqlalchemy import text

def add_vm_id_column():
    """Add vm_id column to conversations table"""
    print("=" * 60)
    print("DATABASE MIGRATION: Adding vm_id to conversations")
    print("=" * 60)
    print()
    
    try:
        with engine.connect() as conn:
            # Check if column already exists
            result = conn.execute(text("""
                SELECT COUNT(*) as count
                FROM information_schema.COLUMNS
                WHERE TABLE_SCHEMA = DATABASE()
                AND TABLE_NAME = 'conversations'
                AND COLUMN_NAME = 'vm_id'
            """))
            
            column_exists = result.fetchone()[0] > 0
            
            if column_exists:
                print("✓ vm_id column already exists - skipping migration")
                print()
                return
            
            # Add vm_id column
            print("Adding vm_id column to conversations table...")
            conn.execute(text("""
                ALTER TABLE conversations
                ADD COLUMN vm_id INT NULL
            """))
            conn.commit()
            print("✓ vm_id column added")
            
            # Add foreign key constraint
            print("Adding foreign key constraint...")
            conn.execute(text("""
                ALTER TABLE conversations
                ADD CONSTRAINT fk_conversations_vm
                FOREIGN KEY (vm_id) REFERENCES virtual_machines(id)
                ON DELETE SET NULL
            """))
            conn.commit()
            print("✓ Foreign key constraint added")
            
            # Add index for performance
            print("Adding index on vm_id...")
            conn.execute(text("""
                CREATE INDEX idx_vm_id ON conversations(vm_id)
            """))
            conn.commit()
            print("✓ Index added")
            
            # Add composite index for vm_id + session_id queries
            print("Adding composite index...")
            conn.execute(text("""
                CREATE INDEX idx_vm_session ON conversations(vm_id, session_id)
            """))
            conn.commit()
            print("✓ Composite index added")
            
            print()
            print("=" * 60)
            print("MIGRATION COMPLETED SUCCESSFULLY!")
            print("=" * 60)
            print()
            print("What changed:")
            print("- vm_id column added to conversations table")
            print("- Each conversation is now linked to a specific VM")
            print("- When you switch VMs, you'll see separate chat histories")
            print()
            print("Next steps:")
            print("1. Restart your backend server")
            print("2. Refresh your browser")
            print("3. Switch between VMs - each will have its own chat!")
            print()
            
    except Exception as e:
        print(f"❌ Migration failed: {e}")
        print()
        print("Troubleshooting:")
        print("- Make sure you ran migrate_add_vms.py first")
        print("- Check that virtual_machines table exists")
        print("- Verify MySQL is running")
        raise

if __name__ == "__main__":
    add_vm_id_column()

