# Network AI Agent

A web application that enables control of Azure Virtual Machines through natural language commands using Claude AI. Built to demonstrate network automation, client-server architecture, SSH protocol, and AI integration for computer networks education.

## Overview

This application allows users to interact with remote Azure VMs using conversational language. The system translates natural language commands into bash scripts via Claude AI and executes them securely through SSH protocol.

### Key Features

- Natural language to bash command translation using Claude AI
- Secure SSH-based remote command execution
- Real-time command output display
- User authentication and session management
- Conversation history storage with MySQL
- Modern responsive web interface

## Architecture

### Frontend
- React 18 with TypeScript
- Styled Components for UI
- React Router for navigation
- JWT-based authentication

### Backend
- FastAPI REST API
- SQLAlchemy ORM with MySQL
- Paramiko for SSH connections
- Anthropic Claude API integration
- JWT token authentication

### Database
- MySQL 8.0
- User account management
- Conversation history tracking

## Installation

### Prerequisites

- Node.js 16+ and npm
- Python 3.10+
- MySQL 8.0
- Azure VM with SSH access
- Anthropic Claude API key

### Database Setup

```bash
mysql -u root -p
```

```sql
CREATE DATABASE networkAiAgentDatabase CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
EXIT;
```

### Backend Installation

```bash
cd backend
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

Create a `.env` file in the `backend/` directory:

```env
# Claude API
CLAUDE_API_KEY=your_claude_api_key

# Azure VM SSH
SSH_HOST=your_vm_ip
SSH_PORT=22
SSH_USERNAME=your_username
SSH_PASSWORD=your_password

# Database
DATABASE_NAME=networkAiAgentDatabase
DATABASE_USER=root
DATABASE_PASS=your_password
DATABASE_HOST=localhost
DATABASE_PORT=3306

# Security
SECRET_KEY=your_secret_key_here
```

Initialize database tables:

```bash
python -m database.init_db
```

Start the backend server:

```bash
python main.py
```

The backend API will be available at `http://localhost:8000`

### Frontend Installation

```bash
cd frontend
npm install
npm start
```

The frontend application will be available at `http://localhost:3000`

## Usage

1. Navigate to `http://localhost:3000`
2. Create an account or login
3. Access the AI Agent from the dashboard
4. Enter natural language commands such as:
   - "Show me disk usage"
   - "List all running processes"
   - "Check system memory"
   - "Display network interfaces"
5. View real-time command execution results

## API Documentation

### Authentication Endpoints

- `POST /auth/signup` - Create new user account
- `POST /auth/login` - Authenticate and receive JWT token
- `GET /auth/me` - Get current user information

### Command Execution

- `POST /execute` - Execute natural language command
  - Request: `{ "command": "string", "session_id": "optional" }`
  - Response: `{ "natural_language": "string", "bash_command": "string", "output": "string", "status": "string" }`

### History Management

- `GET /history/{session_id}` - Retrieve conversation history
- `GET /sessions` - List all user sessions
- `DELETE /sessions/{session_id}` - Delete session history

### System Health

- `GET /health` - Check system status and service connectivity

## Project Structure

```
network-ai-agent/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── HomePage.tsx
│   │   │   ├── LoginPage.tsx
│   │   │   ├── SignupPage.tsx
│   │   │   ├── DashboardPage.tsx
│   │   │   ├── DashboardHome.tsx
│   │   │   ├── AgentPage.tsx
│   │   │   ├── ProfilePage.tsx
│   │   │   └── VMSetupPage.tsx
│   │   ├── App.tsx
│   │   └── index.tsx
│   └── package.json
│
├── backend/
│   ├── database/
│   │   ├── connection.py
│   │   ├── models.py
│   │   └── init_db.py
│   ├── models/
│   │   └── schemas.py
│   ├── services/
│   │   ├── auth_service.py
│   │   ├── claude_service.py
│   │   ├── ssh_service.py
│   │   └── conversation_service.py
│   ├── main.py
│   └── requirements.txt
│
├── .gitignore
└── README.md
```

## Security Considerations

- Passwords are hashed using bcrypt with SHA256 preprocessing
- JWT tokens expire after 24 hours
- SSH connections support both password and key-based authentication
- CORS configured for localhost:3000 only
- SQL injection prevention through SQLAlchemy ORM
- Environment variables for sensitive credentials

## Technologies Used

**Frontend:**
- React 18.2.0
- TypeScript 4.9.5
- Styled Components 6.1.1
- React Router DOM 6.20.0
- React Icons 4.12.0

**Backend:**
- FastAPI 0.104.1
- SQLAlchemy 2.0.23
- PyMySQL 1.1.0
- Anthropic Claude API 0.40.0
- Paramiko 3.4.0
- Python-Jose 3.3.0
- Bcrypt 4.0.1

**Database:**
- MySQL 8.0

## Educational Purpose

This project demonstrates several computer networking concepts:

- **Client-Server Architecture**: React frontend communicating with FastAPI backend
- **SSH Protocol**: Secure remote command execution
- **RESTful API Design**: Standard HTTP methods and JSON data exchange
- **Network Security**: Authentication, encryption, and secure communication
- **Database Integration**: Persistent storage with relational database
- **API Integration**: Third-party service integration (Claude AI)

## Troubleshooting

### Backend won't start
- Verify virtual environment is activated
- Check all environment variables in `.env`
- Ensure MySQL server is running
- Verify database exists and tables are initialized

### Frontend build errors
- Delete `node_modules` and `package-lock.json`
- Run `npm install` again
- Clear browser cache

### Database connection errors
- Verify MySQL credentials
- Check database name matches `.env` configuration
- Ensure user has proper permissions

### SSH connection failures
- Verify VM is accessible from your network
- Check SSH credentials and port
- Test connection manually: `ssh username@vm_ip`

## License

Educational project for Computer Networks coursework.

## Author

Esteban Zavala
Computer Networks Class
