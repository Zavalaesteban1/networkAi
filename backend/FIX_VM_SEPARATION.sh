#!/bin/bash
# Fix VM Separation - Separate chat history per VM
# Run this to update your database

echo "=========================================="
echo "FIX: SEPARATE CHAT HISTORY PER VM"
echo "=========================================="
echo ""
echo "This will:"
echo "1. Add vm_id column to conversations table"
echo "2. Create a 'Legacy VM' for your old conversations"
echo "3. Link all old conversations to Legacy VM"
echo ""

# Navigate to backend directory
cd "$(dirname "$0")"

# Activate virtual environment
if [ -d "venv" ]; then
    source venv/bin/activate
else
    echo "❌ Virtual environment not found!"
    exit 1
fi

# Step 1: Add vm_id column
echo "Step 1: Adding vm_id column..."
python -m database.migrate_vm_id

if [ $? -ne 0 ]; then
    echo ""
    echo "❌ Failed to add vm_id column. Check errors above."
    exit 1
fi

echo ""
echo "Step 2: Creating Legacy VM and linking old conversations..."
python -m database.fix_old_conversations

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ All migrations completed successfully!"
    echo ""
    echo "What's fixed:"
    echo "✓ Each VM now has separate chat history"
    echo "✓ Your old conversations are in 'Legacy VM (Original)'"
    echo "✓ Switching VMs loads different conversations"
    echo ""
    echo "Next steps:"
    echo "1. Restart your backend (Ctrl+C then 'python main.py')"
    echo "2. Refresh your browser"
    echo "3. Select 'Legacy VM (Original)' to see your old chats"
    echo "4. Add new VMs and each will have separate history!"
    echo ""
else
    echo ""
    echo "❌ Migration failed. Check the error messages above."
    echo ""
fi

