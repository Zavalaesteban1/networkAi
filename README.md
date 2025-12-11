# Network AI Agent

A web application that enables control of remote virtual machines through natural language commands using Claude AI. Translate conversational requests into bash commands, execute them via SSH, and view results in real time.

## Overview

Network AI Agent provides a web interface for managing and controlling SSH accessible systems through natural language:

- **Web** – React-based UI with conversation history and multi-VM execution
- **Agent** – Claude AI translates natural language to bash commands
- **SSH** – Secure command execution on remote VMs via Paramiko

VMs are configured through the web UI with support for password or SSH key authentication. Conversation history is automatically saved per VM.

## Installation

### Quick Install

Backend:
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

Frontend:
```bash
cd frontend
npm install
```

Requirements:
- Python 3.10+
- Node.js 16+ and npm
- MySQL 8.0

## Configuration

Create `.env` file in `backend/`:

```env
CLAUDE_API_KEY=your_claude_api_key
DATABASE_NAME=networkAiAgentDatabase
DATABASE_USER=root
DATABASE_PASS=your_password
DATABASE_HOST=localhost
DATABASE_PORT=3306
SECRET_KEY=your_secret_key_here
```

Initialize database:
```bash
cd backend
mysql -u root -p -e "CREATE DATABASE networkAiAgentDatabase CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
python -m database.init_db
```

## Defining VMs

Use .pem key 

Each VM maintains separate conversation history and can be switched between in the agent interface.

## Running

Start backend (port 8000):
```bash
cd backend
source venv/bin/activate
python main.py
uvicorn main:app --reload --port 8000
```

Start frontend (port 3000):
```bash
cd frontend
npm start
```
