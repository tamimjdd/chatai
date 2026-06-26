# Local Development Guide

## Prerequisites

Before running the project, ensure you have the following installed:

### Required Software

| Software | Version | Download |
|----------|---------|----------|
| Python | 3.11+ | https://www.python.org/downloads/ |
| Node.js | 18+ | https://nodejs.org/ |
| PostgreSQL | 14+ | https://www.postgresql.org/download/ |
| Redis | 7+ | https://redis.io/download |
| Git | Latest | https://git-scm.com/ |

### Optional (for GPU support)

| Software | Version | Download |
|----------|---------|----------|
| NVIDIA Drivers | Latest | https://www.nvidia.com/drivers |
| CUDA Toolkit | 11.8+ | https://developer.nvidia.com/cuda-toolkit |
| cuDNN | 8.6+ | https://developer.nvidia.com/cudnn |

---

## Quick Start (Docker)

The easiest way to run the project is using Docker Compose:

### Step 1: Clone the Repository

```bash
git clone https://github.com/your-username/personaplex-live-ai.git
cd personaplex-live-ai
```

### Step 2: Set Environment Variables

Create a `.env` file in the root directory:

```bash
# Windows (PowerShell)
@"
HUGGINGFACE_TOKEN=your_huggingface_token_here
"@ | Out-File -Encoding utf8 .env

# Linux/Mac
echo "HUGGINGFACE_TOKEN=your_huggingface_token_here" > .env
```

### Step 3: Start All Services

```bash
docker-compose up --build
```

### Step 4: Access the Application

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8000 |
| Swagger Docs | http://localhost:8000/docs |
| PostgreSQL | localhost:5432 |
| Redis | localhost:6379 |

---

## Manual Setup (Without Docker)

### Step 1: Clone the Repository

```bash
git clone https://github.com/your-username/personaplex-live-ai.git
cd personaplex-live-ai
```

---

### Step 2: Database Setup

#### Start PostgreSQL

**Windows:**
```powershell
# Start PostgreSQL service
net start postgresql-x64-14

# Or use pgAdmin to start the service
```

**Mac (Homebrew):**
```bash
brew services start postgresql@14
```

**Linux:**
```bash
sudo systemctl start postgresql
```

#### Create Database

```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE personaplex;

# Exit psql
\q
```

#### Start Redis

**Windows:**
```powershell
# Start Redis service
redis-server

# Or if installed as a service
net start Redis
```

**Mac (Homebrew):**
```bash
brew services start redis
```

**Linux:**
```bash
sudo systemctl start redis
```

---

### Step 3: Backend Setup

#### Navigate to Backend Directory

```bash
cd backend
```

#### Create Virtual Environment

**Windows:**
```powershell
python -m venv venv
.\venv\Scripts\activate
```

**Mac/Linux:**
```bash
python3 -m venv venv
source venv/bin/activate
```

#### Install Dependencies

```bash
pip install -r requirements.txt
```

#### Configure Environment Variables

```bash
# Windows (PowerShell)
@"
APP_NAME=PersonaPlex Live Talking AI
APP_VERSION=1.0.0
DEBUG=true
DATABASE_URL=postgresql+asyncpg://postgres:postgres@localhost:5432/personaplex
DATABASE_SYNC_URL=postgresql://postgres:postgres@localhost:5432/personaplex
SECRET_KEY=dev-secret-key-change-in-production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
HUGGINGFACE_TOKEN=your_huggingface_token_here
PERSONAPLEX_MODEL_ID=nvidia/personaplex-7b-v1
DEVICE=cpu
CORS_ORIGINS=["http://localhost:3000","http://localhost:5173"]
REDIS_URL=redis://localhost:6379
"@ | Out-File -Encoding utf8 .env

# Mac/Linux
cat > .env << EOF
APP_NAME=PersonaPlex Live Talking AI
APP_VERSION=1.0.0
DEBUG=true
DATABASE_URL=postgresql+asyncpg://postgres:postgres@localhost:5432/personaplex
DATABASE_SYNC_URL=postgresql://postgres:postgres@localhost:5432/personaplex
SECRET_KEY=dev-secret-key-change-in-production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
HUGGINGFACE_TOKEN=your_huggingface_token_here
PERSONAPLEX_MODEL_ID=nvidia/personaplex-7b-v1
DEVICE=cpu
CORS_ORIGINS=["http://localhost:3000","http://localhost:5173"]
REDIS_URL=redis://localhost:6379
EOF
```

#### Run Database Migrations

```bash
# Initialize alembic (if not already done)
alembic init alembic

# Run migrations
alembic upgrade head
```

#### Start Backend Server

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

---

### Step 4: Frontend Setup

#### Navigate to Frontend Directory

```bash
cd ../frontend
```

#### Install Dependencies

```bash
npm install
```

#### Configure Environment Variables

```bash
# Windows (PowerShell)
@"
VITE_API_URL=http://localhost:8000
VITE_WS_URL=ws://localhost:8000
"@ | Out-File -Encoding utf8 .env

# Mac/Linux
cat > .env << EOF
VITE_API_URL=http://localhost:8000
VITE_WS_URL=ws://localhost:8000
EOF
```

#### Start Frontend Development Server

```bash
npm run dev
```

---

## Getting HuggingFace Token

To use the PersonaPlex model, you need a HuggingFace token:

### Step 1: Create HuggingFace Account

1. Go to https://huggingface.co
2. Click "Sign Up"
3. Create your account

### Step 2: Get API Token

1. Go to https://huggingface.co/settings/tokens
2. Click "New token"
3. Name it (e.g., "personaplex-dev")
4. Select "Read" permission
5. Click "Generate token"
6. Copy the token

### Step 3: Accept Model License

1. Go to https://huggingface.co/nvidia/personaplex-7b-v1
2. Click "Agree and access repository"
3. Accept the license terms

### Step 4: Add Token to Environment

```bash
# Replace your_token_here with your actual token
HUGGINGFACE_TOKEN=hf_xxxxxxxxxxxxxxxxxxxxxxxx
```

---

## Verify Installation

### Check Backend

```bash
# Test API health
curl http://localhost:8000/api/health

# Expected response:
# {"status": "healthy", "service": "PersonaPlex Live Talking AI", "version": "1.0.0"}
```

### Check Frontend

Open http://localhost:3000 in your browser. You should see the login page.

### Check Database

```bash
# Connect to database
psql -U postgres -d personaplex

# List tables
\dt

# Expected tables:
# - users
# - conversations
# - messages
# - voice_presets
# - system_metrics

# Exit
\q
```

### Check Redis

```bash
# Connect to Redis
redis-cli

# Ping
PING

# Expected response:
# PONG

# Exit
exit
```

---

## API Endpoints

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login user |
| GET | `/api/auth/me` | Get current user |

### Conversations

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/conversations` | List conversations |
| POST | `/api/conversations` | Create conversation |
| GET | `/api/conversations/{id}` | Get conversation |
| DELETE | `/api/conversations/{id}` | Delete conversation |

### WebSocket

| Endpoint | Description |
|----------|-------------|
| `ws://localhost:8000/ws/{client_id}` | Real-time audio streaming |

---

## Testing the Application

### Step 1: Register a User

```bash
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "Password123!"
  }'
```

### Step 2: Login

```bash
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "password": "Password123!"
  }'
```

### Step 3: Create Conversation

```bash
# Replace YOUR_TOKEN with the token from login response
curl -X POST http://localhost:8000/api/conversations \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "title": "Test Conversation",
    "persona_prompt": "You are a friendly assistant.",
    "voice_id": "EN-NAT-FEMALE-1"
  }'
```

### Step 4: Test WebSocket Connection

```bash
# Using websocat (install: cargo install websocat)
websocat ws://localhost:8000/ws/test-client-1

# Send configure message
{"type": "configure", "persona_prompt": "Hello", "voice_id": "EN-NAT-FEMALE-1"}
```

---

## Troubleshooting

### Issue: Port Already in Use

```bash
# Windows - Find and kill process on port 8000
netstat -ano | findstr :8000
taskkill /PID <PID> /F

# Mac/Linux - Find and kill process on port 8000
lsof -ti:8000 | xargs kill -9
```

### Issue: Database Connection Failed

```bash
# Check if PostgreSQL is running
# Windows
net start postgresql-x64-14

# Mac
brew services start postgresql@14

# Linux
sudo systemctl start postgresql

# Verify connection
psql -U postgres -h localhost
```

### Issue: Redis Connection Failed

```bash
# Check if Redis is running
redis-cli ping

# Should return: PONG

# If not, start Redis
# Windows
redis-server

# Mac
brew services start redis

# Linux
sudo systemctl start redis
```

### Issue: PersonaPlex Model Download Failed

```bash
# Check HuggingFace token
echo $HUGGINGFACE_TOKEN

# Test token
curl -H "Authorization: Bearer $HUGGINGFACE_TOKEN" \
  https://huggingface.co/api/models/nvidia/personaplex-7b-v1

# Should return model info if token is valid
```

### Issue: CUDA Out of Memory

```bash
# Use CPU mode instead
DEVICE=cpu

# Or reduce batch size in config.py
# BATCH_SIZE = 1
```

### Issue: WebSocket Connection Failed

```bash
# Check if backend is running
curl http://localhost:8000/api/health

# Check WebSocket endpoint
# Open browser console and run:
# new WebSocket('ws://localhost:8000/ws/test')
```

---

## Development Tips

### Hot Reload

Both frontend and backend support hot reload:

- **Backend**: Changes to Python files auto-restart the server
- **Frontend**: Changes to React files auto-refresh the browser

### Database Migrations

```bash
# Create a new migration
alembic revision --autogenerate -m "description_of_changes"

# Apply migrations
alembic upgrade head

# Rollback one migration
alembic downgrade -1
```

### Logging

```bash
# Backend logs are printed to console
# Set DEBUG=true in .env for verbose logging

# Frontend logs are in browser console
```

### Code Formatting

```bash
# Backend (Python)
black .
isort .

# Frontend (TypeScript/JavaScript)
npm run lint
```

---

## Project Structure

```
personaplex-live-ai/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI entry point
│   │   ├── websocket.py         # WebSocket handler
│   │   ├── core/
│   │   │   ├── config.py        # Configuration
│   │   │   ├── database.py      # Database connection
│   │   │   └── security.py      # JWT authentication
│   │   ├── models/
│   │   │   └── schemas.py       # SQLAlchemy models
│   │   ├── routes/
│   │   │   ├── auth.py          # Auth endpoints
│   │   │   ├── conversations.py # Conversation endpoints
│   │   │   └── general.py       # Health check, voices
│   │   └── services/
│   │       └── personaplex.py   # PersonaPlex integration
│   ├── alembic/                 # Database migrations
│   ├── tests/                   # Load testing
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/          # React components
│   │   ├── hooks/               # Custom hooks
│   │   ├── contexts/            # React contexts
│   │   └── services/            # API client
│   ├── package.json
│   └── Dockerfile
├── docs/                        # Documentation
├── docker-compose.yml
└── README.md
```

---

## Useful Commands

### Docker Commands

```bash
# Start all services
docker-compose up

# Start in background
docker-compose up -d

# Stop all services
docker-compose down

# Rebuild containers
docker-compose up --build

# View logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f backend
docker-compose logs -f frontend
```

### Git Commands

```bash
# Initialize repository
git init

# Add all files
git add .

# Commit changes
git commit -m "Initial commit"

# Add remote
git remote add origin https://github.com/your-username/personaplex-live-ai.git

# Push to GitHub
git push -u origin main
```

---

## Support

If you encounter issues:

1. Check this troubleshooting guide
2. Review the [README.md](../README.md)
3. Check the [Architecture Documentation](architecture.md)
4. Open an issue on GitHub

---

## Next Steps

After running locally:

1. **Test the application** - Register, login, and start a conversation
2. **Review the code** - Understand the architecture and implementation
3. **Deploy to AWS** - Follow the deployment guide in README.md
4. **Record video presentation** - Cover architecture, demo, and costs
5. **Submit deliverables** - Push to GitHub with all documentation
