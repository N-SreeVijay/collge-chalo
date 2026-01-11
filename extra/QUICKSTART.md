# Microservice Architecture - Quick Start

## Overview

This project contains two **independent microservices**:

```
project/
├── backend/              ← Django (Port 8000)
├── rag_services/        ← Flask RAG Service (Port 5000)
└── frontend/            ← React (Port 3000)
```

**Important**: Each service has its own virtual environment and dependencies. They communicate ONLY via HTTP.

---

## Quick Start (5 minutes)

### Step 1: Start Qdrant Vector Database

```bash
# Using Docker (recommended)
docker run -p 6333:6333 -p 6334:6334 qdrant/qdrant:latest

# Or download from: https://qdrant.tech/documentation/quick-start/
```

### Step 2: Start RAG Service (Terminal 1)

```bash
cd rag_services

# Create & activate virtual environment
python -m venv venv
source venv/bin/activate          # macOS/Linux
# OR
venv\Scripts\activate             # Windows

# Install dependencies
pip install -r requirements.txt

# Copy environment file
cp .env.example .env

# Run the service
python app.py
# ✅ Service running on http://localhost:5000
```

### Step 3: Start Django Backend (Terminal 2)

```bash
cd backend

# Create & activate virtual environment
python -m venv venv
source venv/bin/activate          # macOS/Linux
# OR
venv\Scripts\activate             # Windows

# Install dependencies
pip install -r requirements.txt

# Copy environment file
cp .env.example .env

# Apply database migrations
python manage.py migrate

# Run the server
python manage.py runserver
# ✅ Server running on http://localhost:8000
```

### Step 4: Test Integration

```bash
# Test RAG service health
curl http://localhost:5000/health

# Test Django backend
curl http://localhost:8000/api/test/ \
  -H "Authorization: Bearer <JWT_TOKEN>"
```

---

## Directory Structure

```
backend/
├── manage.py              ← Django management
├── requirements.txt       ← Backend dependencies
├── .env.example          ← Environment template
├── backend/              ← Django project settings
│   ├── settings.py       ← RAG_SERVICE_URL configured here
│   ├── urls.py
│   ├── asgi.py
│   └── wsgi.py
└── accounts/
    ├── views.py          ← AskRAGView endpoint
    ├── urls.py           ← ask-rag/ route
    ├── models.py         ← ActivityLog (with RAG_QUERY)
    ├── rag_client.py     ← ⭐ HTTP client (no RAG imports!)
    └── serializers.py

rag_services/
├── app.py                ← ⭐ /rag/query endpoint
├── requirements.txt      ← RAG dependencies
├── .env.example         ← Environment template
├── retrieve_agent.py    ← Vector search
├── groq_generator.py    ← LLM inference
├── admin_upload.py      ← Document ingestion
└── qdrant_data/         ← Vector database storage
```

---

## Key Files

### RAG Service Entry Point

**File**: `rag_services/app.py`

```python
@app.route("/rag/query", methods=["POST"])
def rag_query():
    """Query the knowledge base"""
    data = request.get_json()
    college_id = data.get("college_id")
    question = data.get("question")
    # ... returns { "answer": "..." }
```

### Django RAG Client

**File**: `backend/accounts/rag_client.py`

```python
from accounts.rag_client import get_rag_client

client = get_rag_client()
success, response = client.query(
    college_id="xyz_university",
    question="What are the courses?"
)
```

### Protected Endpoint

**File**: `backend/accounts/views.py` → `AskRAGView`

```python
class AskRAGView(APIView):
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        # Requires JWT token
        # Calls RAG service
        # Logs activity
```

---

## Environment Variables

### Backend (`.env` in backend/)

```env
# RAG Service URL
RAG_SERVICE_URL=http://localhost:5000
RAG_SERVICE_TIMEOUT=30

# Other settings...
DEBUG=True
```

### RAG Service (`.env` in rag_services/)

```env
# Qdrant
QDRANT_URL=http://localhost:6333

# Groq API
GROQ_API_KEY=your-api-key-here
```

---

## API Usage

### 1. User Registration (No Auth Required)

```bash
curl -X POST http://localhost:8000/api/register/ \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "securepass123"
  }'
```

### 2. User Login (Get JWT Token)

```bash
curl -X POST http://localhost:8000/api/login/ \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "securepass123"
  }'

# Response includes "access" token
```

### 3. Query RAG (Requires JWT Token)

```bash
TOKEN="your-jwt-token-from-login"

curl -X POST http://localhost:8000/api/ask-rag/ \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "college_id": "xyz_university",
    "question": "What are the admission requirements?"
  }'

# Response:
# {
#   "answer": "Admission requirements include...",
#   "college_id": "xyz_university",
#   "chunks_retrieved": 3
# }
```

---

## Architectural Guarantees

✅ **No Cross-Imports**: Backend never imports RAG code  
✅ **Separate Virtualenvs**: Each service has isolated dependencies  
✅ **HTTP-Only Communication**: All interaction via REST APIs  
✅ **Independent Scaling**: Deploy/restart services independently  
✅ **Clear Boundaries**: Each service has single responsibility  

---

## Common Issues

### RAG Service Connection Error

**Error**: `Unable to connect to RAG service`

**Fix**:
1. Ensure RAG service is running on port 5000
2. Check `RAG_SERVICE_URL` in backend `.env`
3. Try: `curl http://localhost:5000/health`

### JWT Token Expired

**Error**: `401 Unauthorized`

**Fix**:
1. Login again to get new token
2. Use refresh token to get new access token

### Database Not Running

**Error**: `ConnectionError` from RAG service

**Fix**:
1. Start Qdrant: `docker run -p 6333:6333 qdrant/qdrant:latest`
2. Or configure `QDRANT_URL` if running elsewhere

### Import Errors

**Error**: `ModuleNotFoundError`

**Fix**:
1. Activate correct virtual environment
2. Run `pip install -r requirements.txt`
3. Verify Python version is 3.9+

---

## Development Workflow

### Making Changes

1. **Backend changes**: Edit `backend/accounts/` files
2. **RAG Service changes**: Edit `rag_services/` files
3. **No restart needed** for most Python changes (dev mode)
4. **Restart required** for:
   - Settings changes
   - New dependencies
   - Database migrations

### Testing

```bash
# Backend tests
cd backend
python manage.py test

# RAG service tests
cd rag_services
pytest tests/
```

### Debugging

```bash
# Django shell
cd backend
python manage.py shell

# See RAG client logs
tail -f rag_services/logs/app.log
```

---

## Production Deployment

### Using Docker

```yaml
# docker-compose.yml
version: '3.8'
services:
  qdrant:
    image: qdrant/qdrant:latest
    ports:
      - "6333:6333"

  rag_service:
    build: ./rag_services
    ports:
      - "5000:5000"
    environment:
      QDRANT_URL: http://qdrant:6333
    depends_on:
      - qdrant

  django_backend:
    build: ./backend
    ports:
      - "8000:8000"
    environment:
      RAG_SERVICE_URL: http://rag_service:5000
    depends_on:
      - qdrant
      - rag_service
```

### Running with Docker Compose

```bash
docker-compose up -d

# Check logs
docker-compose logs -f django_backend
docker-compose logs -f rag_service

# Stop
docker-compose down
```

---

## Documentation

- **Integration Guide**: See `INTEGRATION.md` for detailed API docs
- **Architecture**: See architecture diagram in `INTEGRATION.md`
- **API Contracts**: See `INTEGRATION.md` → API Contracts section

---

## Support

For detailed information, see `INTEGRATION.md` in the project root.
