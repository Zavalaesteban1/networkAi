"""
Migration script to handle old conversations from hardcoded VM
This creates a "Legacy VM" entry and links old conversations (vm_id = NULL) to it
"""

from database.connection import engine, get_db
from database.models import VirtualMachine, Conversation, User
from sqlalchemy import text
from sqlalchemy.orm import Session
import os
from dotenv import load_dotenv

load_dotenv()

def create_legacy_vm_and_link_conversations():
    """Create a Legacy VM for old hardcoded conversations"""
    print("=" * 60)
    print("MIGRATION: Link Old Conversations to Legacy VM")
    print("=" * 60)
    print()
    
    db = next(get_db())
    
    try:
        # Check if there are any conversations with vm_id = NULL
        result = db.execute(text("""
            SELECT COUNT(*) as count
            FROM conversations
            WHERE vm_id IS NULL
        """))
        
        null_count = result.fetchone()[0]
        
        if null_count == 0:
            print("✓ No orphaned conversations found - all good!")
            print()
            return
        
        print(f"Found {null_count} conversations without a VM")
        print()
        
        # Get hardcoded VM details from .env
        ssh_host = os.getenv("SSH_HOST")
        ssh_port = int(os.getenv("SSH_PORT", 22))
        ssh_username = os.getenv("SSH_USERNAME")
        ssh_password = os.getenv("SSH_PASSWORD")
        
        if not ssh_host:
            print("⚠️  Warning: No SSH_HOST found in .env")
            print("Creating a placeholder Legacy VM instead")
            ssh_host = "legacy-vm.local"
            ssh_username = "legacy"
        
        # Get the first user (or create a system user)
        user = db.query(User).first()
        
        if not user:
            print("❌ No users found in database. Please create a user first.")
            return
        
        print(f"Creating Legacy VM for user: {user.username}")
        print(f"  Host: {ssh_host}")
        print(f"  Port: {ssh_port}")
        print(f"  Username: {ssh_username}")
        print()
        
        # Check if a VM with this host already exists
        existing_vm = db.query(VirtualMachine).filter(
            VirtualMachine.host == ssh_host,
            VirtualMachine.user_id == user.id
        ).first()
        
        if existing_vm:
            print(f"✓ Found existing VM: {existing_vm.name} (ID: {existing_vm.id})")
            legacy_vm_id = existing_vm.id
        else:
            # Create Legacy VM
            # Store password as plain text (SSH needs actual password, not hash)
            legacy_vm = VirtualMachine(
                user_id=user.id,
                name="Legacy VM (Original)",
                host=ssh_host,
                port=ssh_port,
                username=ssh_username,
                password=ssh_password,  # Store plain text for SSH
                is_active=True,
                is_default=True  # Make it default since it's the original
            )
            
            db.add(legacy_vm)
            db.commit()
            db.refresh(legacy_vm)
            
            legacy_vm_id = legacy_vm.id
            print(f"✓ Created Legacy VM (ID: {legacy_vm_id})")
        
        print()
        print(f"Linking {null_count} old conversations to Legacy VM...")
        
        # Update all conversations with vm_id = NULL to point to legacy VM
        db.execute(text(f"""
            UPDATE conversations
            SET vm_id = {legacy_vm_id}
            WHERE vm_id IS NULL
        """))
        db.commit()
        
        print(f"✓ Linked {null_count} conversations to Legacy VM")
        print()
        print("=" * 60)
        print("MIGRATION COMPLETED!")
        print("=" * 60)
        print()
        print("What happened:")
        print(f"✓ Created 'Legacy VM (Original)' with your .env credentials")
        print(f"✓ All old conversations now belong to Legacy VM")
        print(f"✓ You can now see your old chat by selecting 'Legacy VM'")
        print()
        print("Next steps:")
        print("1. Restart backend")
        print("2. Refresh browser")
        print("3. Select 'Legacy VM (Original)' to see your old conversations")
        print("4. Add new VMs in VM Setup page")
        print()
        
    except Exception as e:
        print(f"❌ Migration failed: {e}")
        db.rollback()
        raise
    finally:
        db.close()

if __name__ == "__main__":
    create_legacy_vm_and_link_conversations()

