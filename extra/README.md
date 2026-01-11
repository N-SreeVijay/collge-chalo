# Django Activity Logs + RAG Service

A production-ready microservice architecture combining user authentication, activity logging, and AI-powered document retrieval.

## 🏗️ Architecture

```
┌─────────────┐     ┌────────────────┐     ┌──────────────┐
│   Frontend  │────→│ Django Backend │────→│ RAG Service  │
│  (React)    │     │   (Auth/Logs)  │     │  (LLM/Docs)  │
└─────────────┘     └────────────────┘     └──────────────┘
                           │
                           ↓
                      ┌────────────┐
                      │ Activity   │
                      │ Logs       │
                      └────────────┘
```

## 🚀 Quick Start

See [QUICKSTART.md](./QUICKSTART.md) for step-by-step setup in 5 minutes.

## 📚 Full Documentation

See [INTEGRATION.md](./INTEGRATION.md) for:
- Complete API contracts
- Configuration details
- Security considerations
- Production deployment
- Troubleshooting guide

## 🎯 Key Features

### Backend (Django)
- ✅ JWT + OTP authentication
- ✅ User session management
- ✅ Activity logging (auth, queries, etc.)
- ✅ Protected REST APIs
- ✅ WebSocket support for real-time updates

### RAG Service (Flask)
- ✅ Document ingestion & vector indexing
- ✅ Semantic search with embeddings
- ✅ LLM-powered answer generation
- ✅ College knowledge base support

### Integration
- ✅ HTTP-based communication only
- ✅ Separate virtual environments
- ✅ Independent deployment
- ✅ Complete architectural isolation
- ✅ Production-ready error handling

## 📁 Project Structure

```
project/
├── backend/                    # Django - Ports 8000
│   ├── accounts/
│   ├── backend/
│   ├── requirements.txt
│   ├── .env.example
│   └── manage.py
│
├── rag_services/              # Flask - Port 5000
│   ├── app.py
│   ├── retrieve_agent.py
│   ├── groq_generator.py
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/                  # React - Port 3000
│   ├── src/
│   ├── package.json
│   └── public/
│
├── INTEGRATION.md             # Detailed integration guide
├── QUICKSTART.md             # 5-minute setup guide
└── README.md                 # This file
```

## 🔧 Setup Instructions

### Prerequisites
- Python 3.9+
- Node.js 16+ (for frontend)
- Docker (for Qdrant vector database)

### Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate    # macOS/Linux
# OR venv\Scripts\activate  # Windows

# Install dependencies
pip install -r requirements.txt

# Setup environment
cp .env.example .env

# Run migrations
python manage.py migrate

# Start server
python manage.py runserver
# ✅ Available at http://localhost:8000
```

### RAG Service Setup

```bash
cd rag_services

# Create virtual environment
python -m venv venv
source venv/bin/activate    # macOS/Linux
# OR venv\Scripts\activate  # Windows

# Install dependencies
pip install -r requirements.txt

# Setup environment
cp .env.example .env

# Start server
python app.py
# ✅ Available at http://localhost:5000
```

### Vector Database Setup

```bash
# Start Qdrant using Docker
docker run -p 6333:6333 -p 6334:6334 qdrant/qdrant:latest

# ✅ Vector DB available at http://localhost:6333
```

## 🔌 API Endpoints

### Authentication

```bash
# Register
POST /api/register/
{
  "email": "user@example.com",
  "password": "password123"
}

# Login
POST /api/login/
{
  "email": "user@example.com",
  "password": "password123"
}
# Returns: { "access": "JWT_TOKEN", "refresh": "REFRESH_TOKEN" }

# Logout
POST /api/logout/
Authorization: Bearer JWT_TOKEN
```

### RAG Queries (Protected)

```bash
# Query RAG service
POST /api/ask-rag/
Authorization: Bearer JWT_TOKEN
{
  "college_id": "xyz_university",
  "question": "What are the admission requirements?"
}
# Returns: { "answer": "...", "college_id": "...", "chunks_retrieved": 3 }
```

### Activity Logs (Protected)

```bash
# Get my activities
GET /api/my-activity/
Authorization: Bearer JWT_TOKEN

# Get all activities (admin only)
GET /api/all-activity/
Authorization: Bearer JWT_TOKEN (Admin)
```

## 🛡️ Security Features

- **JWT Authentication**: Secure token-based auth
- **OTP Verification**: Email-based one-time passwords
- **Activity Logging**: Track all user actions
- **Session Management**: Multi-session support with conflict detection
- **CORS Protection**: Configured for specific origins
- **Rate Limiting**: Recommended for production

## 📊 Database Models

### User
```python
- email (unique)
- password (hashed)
- is_verified (OTP verified)
- created_at
```

### UserSession
```python
- user (FK)
- ip_address
- user_agent
- login_time
- logout_time
- duration_minutes
- is_active
```

### ActivityLog
```python
- user (FK)
- session (FK, nullable)
- activity_type (REGISTER, LOGIN, LOGOUT, RAG_QUERY, etc.)
- college_id (for RAG queries)
- query_text (for RAG queries)
- ip_address
- user_agent
- created_at
```

## 🚢 Production Deployment

### Using Docker Compose

```bash
docker-compose up -d

# Monitor
docker-compose logs -f

# Stop
docker-compose down
```

### Environment Variables (Production)

```env
DEBUG=False
ALLOWED_HOSTS=yourdomain.com
RAG_SERVICE_URL=https://rag.yourdomain.com
RAG_SERVICE_TIMEOUT=30
RAG_SERVICE_MAX_RETRIES=2
```

### Recommended Changes

1. Use **PostgreSQL** for Django
2. Use **Gunicorn** with multiple workers
3. Setup **SSL/TLS** (HTTPS)
4. Configure **logging** and monitoring
5. Setup **backups** for database and logs

## 🧪 Testing

```bash
# Backend tests
cd backend
python manage.py test

# RAG service tests
cd rag_services
pytest

# API testing with curl
curl http://localhost:8000/api/test/ \
  -H "Authorization: Bearer <TOKEN>"
```

## 📝 API Documentation

For comprehensive API documentation, including:
- All endpoints and parameters
- Error codes and handling
- Example requests/responses
- Configuration details
- Security guidelines

→ See [INTEGRATION.md](./INTEGRATION.md)

## 🐛 Troubleshooting

### Connection Issues
- Verify all services are running
- Check `.env` files are properly configured
- Ensure ports 3000, 5000, 8000, 6333 are available

### Database Issues
- Run migrations: `python manage.py migrate`
- Check database file exists: `backend/db.sqlite3`
- For Qdrant: ensure Docker container is running

### Import Errors
- Verify virtual environments are activated
- Run `pip install -r requirements.txt`
- Clear Python cache: `find . -type d -name __pycache__ -exec rm -r {} +`

→ See [INTEGRATION.md](./INTEGRATION.md) for detailed troubleshooting

## 📞 Support

For detailed documentation:
- 📖 [INTEGRATION.md](./INTEGRATION.md) - Complete integration guide
- 🚀 [QUICKSTART.md](./QUICKSTART.md) - 5-minute setup
- 💬 Check error logs in both services

## 📄 License

[Add your license here]

## 👨‍💻 Contributors

[Add contributors here]

---

**Microservice Architecture** with complete separation of concerns, independent deployment, and production-ready error handling.
