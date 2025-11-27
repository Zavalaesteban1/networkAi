#!/bin/bash
# Quick Performance Fix Script
# Run this to apply all database optimizations

echo "=========================================="
echo "NETWORK AI - PERFORMANCE FIX"
echo "=========================================="
echo ""
echo "Applying database performance optimizations..."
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

# Run index migration
echo "Adding composite indexes to database..."
python -m database.add_indexes

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Performance optimizations applied successfully!"
    echo ""
    echo "Next steps:"
    echo "1. Restart your backend server (Ctrl+C then 'python main.py')"
    echo "2. Clear your browser cache or localStorage"
    echo "3. Test the app - navigation should be much faster!"
    echo ""
else
    echo ""
    echo "❌ Migration failed. Check the error messages above."
    echo ""
fi

