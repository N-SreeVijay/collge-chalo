# Django → RAG Service Integration Guide

## Architecture Overview

This project implements a **microservice architecture** with two independently deployed services:

1. **Django Backend** - User authentication, API gateway, activity logging
2. **RAG Service** (Flask) - Document retrieval, vector search, LLM inference

### Key Principles

✅ **Complete Isolation**: No code is shared between services  
✅ **HTTP-Based Communication**: Services communicate via REST APIs only  
✅ **Independent Deployment**: Each service has its own virtual environment and dependencies  
✅ **Clear Responsibilities**: Django handles auth & logging; RAG handles retrieval & inference  
✅ **Production-Ready**: Error handling, timeouts, retry logic, and monitoring included  

---

## API Contracts

### RAG Service Endpoints

#### 1. **POST /rag/query** - Main Query Endpoint

Query the RAG service with college knowledge base.

**Request:**
```json
{
  "college_id": "xyz_university",
  "question": "What are the admission requirements?"
}
```

**Response (200 OK):**
```json
{
  "answer": "The answer from the knowledge base...",
  "college_id": "xyz_university",
  "chunks_retrieved": 3
}
```

**Error Responses:**
- `400` - Missing college_id or question
- `500` - RAG service error

#### 2. **GET /health** - Health Check

Check if RAG service is running.

**Response (200 OK):**
```json
{
  "status": "healthy",
  "service": "rag-service"
}
```

---

### Django Backend Endpoints

#### 1. **POST /api/ask-rag/** - Protected Query Endpoint

Query RAG with JWT authentication.

**Headers:**
```
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

**Request Body:**
```json
{
  "college_id": "xyz_university",
  "question": "What are the admission requirements?"
}
```

**Response (200 OK):**
```json
{
  "answer": "The answer from the knowledge base...",
  "college_id": "xyz_university",
  "chunks_retrieved": 3
}
```

**Error Responses:**
- `400` - Missing college_id or question, or invalid JWT
- `401` - Unauthorized (no valid token)
- `503` - RAG service unavailable
- `504` - RAG service timeout
- `500` - Server error

---

## Environment Setup

### Backend (.env)

```bash
# Copy the template
cp backend/.env.example backend/.env

# Edit with your values
RAG_SERVICE_URL=http://localhost:5000
RAG_SERVICE_TIMEOUT=30
RAG_SERVICE_MAX_RETRIES=1
```

### RAG Service (.env)

```bash
# Copy the template
cp rag_services/.env.example rag_services/.env

# Edit with your values
QDRANT_URL=http://localhost:6333
GROQ_API_KEY=your-api-key
```

---

## Running the Services

### Prerequisites

1. **Python 3.9+** installed
2. **Qdrant** vector database running (for RAG service)
3. **Two separate virtual environments** (recommended)

### Start RAG Service

```bash
cd rag_services

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run the service
python app.py
# Server runs on http://localhost:5000
```

### Start Django Backend

```bash
cd backend

# Create virtual environment (separate from RAG)
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Apply migrations
python manage.py migrate

# Run the development server
python manage.py runserver
# Server runs on http://localhost:8000
```

### Start Qdrant Vector Database (if using Docker)

```bash
docker run -p 6333:6333 -p 6334:6334 \
  -e QDRANT_API_KEY=your-api-key \
  qdrant/qdrant:latest
```

---

## Client Implementation

### Using the RAG Client in Django

```python
from accounts.rag_client import get_rag_client

# Get the client instance
client = get_rag_client()

# Query the RAG service
success, response = client.query(
    college_id="xyz_university",
    question="What are the courses offered?"
)

if success:
    print(f"Answer: {response['answer']}")
else:
    print(f"Error: {response['error']}")
    print(f"Error Code: {response['error_code']}")
```

### Frontend Integration (React)

```javascript
// Fetch with JWT token
const queryRAG = async (collegeId, question) => {
  const token = localStorage.getItem('access_token');
  
  const response = await fetch('/api/ask-rag/', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      college_id: collegeId,
      question: question
    })
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || 'Query failed');
  }
  
  return await response.json();
};

// Usage
try {
  const result = await queryRAG('xyz_university', 'What are the fees?');
  console.log('Answer:', result.answer);
} catch (error) {
  console.error('RAG Query Error:', error.message);
}
```

---

## Activity Logging

All RAG queries are automatically logged in the `ActivityLog` model.

### Query Activity Fields

```python
ActivityLog(
    user=authenticated_user,
    activity_type='RAG_QUERY',
    college_id='xyz_university',
    query_text='What are the admission requirements?',
    ip_address='192.168.1.1',
    user_agent='Mozilla/5.0...'
)
```

### View Query History

```python
# Get all RAG queries for current user
from accounts.models import ActivityLog

queries = ActivityLog.objects.filter(
    user=request.user,
    activity_type='RAG_QUERY'
).order_by('-created_at')

for log in queries:
    print(f"Query: {log.query_text}")
    print(f"College: {log.college_id}")
    print(f"Time: {log.created_at}")
```

---

## Configuration Details

### Django Settings (`settings.py`)

```python
# RAG Service Configuration
RAG_SERVICE_URL = os.getenv('RAG_SERVICE_URL', 'http://localhost:5000')
RAG_SERVICE_TIMEOUT = int(os.getenv('RAG_SERVICE_TIMEOUT', '30'))
RAG_SERVICE_MAX_RETRIES = int(os.getenv('RAG_SERVICE_MAX_RETRIES', '1'))
```

### Timeout & Retry Strategy

- **Timeout**: 30 seconds (configurable)
- **Max Retries**: 1 by default (for transient failures)
- **Backoff**: None (configure in `RagServiceClient` if needed)

### Error Handling

The `RagServiceClient` handles:

1. **Connection Errors** → Returns `service_error`
2. **Timeout Errors** → Returns `timeout` + HTTP 504
3. **Validation Errors** → Returns `validation_error` + HTTP 400
4. **Service Errors** → Returns `service_error` + HTTP 503
5. **Invalid JSON** → Returns `service_error` + HTTP 503

---

## Security Considerations

### 1. JWT Authentication

- All RAG queries require valid JWT token
- Tokens expire after 15 minutes (configurable)
- Token blacklist prevents reuse of revoked tokens

### 2. CORS Configuration

Both services have CORS enabled for localhost:

```python
# Django
CORS_ALLOW_ORIGINS = [
    "http://localhost:3000",
]

# Flask RAG Service
CORS(app)  # Or restrict to specific origins
```

### 3. Input Validation

- college_id and question are required
- Both fields are stripped and validated
- Maximum length checks recommended (add in production)

### 4. Rate Limiting

Consider adding rate limiting in production:

```python
# Example: Django REST Framework throttling
REST_FRAMEWORK = {
    'DEFAULT_THROTTLE_CLASSES': [
        'rest_framework.throttling.AnonRateThrottle',
        'rest_framework.throttling.UserRateThrottle'
    ],
    'DEFAULT_THROTTLE_RATES': {
        'anon': '100/hour',
        'user': '1000/hour'
    }
}
```

---

## Monitoring & Debugging

### Health Check

```bash
# Check RAG service health
curl http://localhost:5000/health

# Check Django backend
curl http://localhost:8000/api/test/
```

### Logs

**Django Logs:**
```bash
tail -f backend/logs/django.log
```

**RAG Service Logs:**
```bash
tail -f rag_services/logs/app.log
```

### Testing the Integration

```bash
# 1. Get JWT token
curl -X POST http://localhost:8000/api/login/ \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}'

# 2. Use token to query RAG
curl -X POST http://localhost:8000/api/ask-rag/ \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "college_id":"xyz_university",
    "question":"What are the courses?"
  }'
```

---

## Production Deployment

### Environment Variables (Production)

```bash
# .env (Production)
DEBUG=False
ALLOWED_HOSTS=yourdomain.com,www.yourdomain.com
RAG_SERVICE_URL=https://rag.yourdomain.com
RAG_SERVICE_TIMEOUT=30
RAG_SERVICE_MAX_RETRIES=2
```

### Recommended Changes

1. **Use PostgreSQL** instead of SQLite
2. **Use Gunicorn** for Django:
   ```bash
   gunicorn backend.wsgi:application --workers 4
   ```

3. **Use Waitress or Gunicorn** for Flask RAG:
   ```bash
   gunicorn app:app --workers 4 --bind 0.0.0.0:5000
   ```

4. **Add SSL/TLS** (HTTPS)
5. **Set up proper logging**
6. **Use environment-specific settings**

---

## Troubleshooting

### "RAG service connection error"

**Solution:**
1. Check if RAG service is running: `curl http://localhost:5000/health`
2. Verify `RAG_SERVICE_URL` in `.env`
3. Check firewall rules

### "RAG service timeout"

**Solution:**
1. Increase `RAG_SERVICE_TIMEOUT` in `.env`
2. Check RAG service performance
3. Check network latency

### "Invalid JSON response from RAG service"

**Solution:**
1. Verify RAG service response format
2. Check RAG service logs
3. Ensure proper Content-Type headers

### JWT Token Expired

**Solution:**
1. Frontend must use refresh token to get new access token
2. Check `JWT_ACCESS_TOKEN_LIFETIME` setting

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                         Frontend (React)                     │
│                    (http://localhost:3000)                   │
└─────────────────┬───────────────────────────────────────────┘
                  │
                  │ JWT Token
                  │
        ┌─────────▼──────────────────┐
        │                            │
        │    Django Backend          │
        │  (http://localhost:8000)   │
        │                            │
        │  - Authentication          │
        │  - Authorization           │
        │  - Activity Logging        │
        │  - API Gateway             │
        └─────────┬──────────────────┘
                  │
                  │ HTTP POST /rag/query
                  │ (college_id, question)
                  │
        ┌─────────▼──────────────────┐
        │                            │
        │    RAG Service (Flask)     │
        │  (http://localhost:5000)   │
        │                            │
        │  - Vector Search           │
        │  - LLM Inference           │
        │  - Answer Generation       │
        └─────────┬──────────────────┘
                  │
                  │ Vector Queries
                  │
        ┌─────────▼──────────────────┐
        │                            │
        │   Qdrant Vector DB         │
        │ (http://localhost:6333)    │
        │                            │
        │  - college_knowledge       │
        │  - Semantic Search         │
        └────────────────────────────┘
```

---

## Maintenance

### Database Migrations (Django)

After model changes:

```bash
cd backend
python manage.py makemigrations
python manage.py migrate
```

### Updating Dependencies

```bash
# Backend
cd backend
pip install -r requirements.txt --upgrade

# RAG Service
cd rag_services
pip install -r requirements.txt --upgrade
```

### Backup

- **Django Database**: Regular backups of `db.sqlite3` or PostgreSQL
- **Qdrant Collections**: Use Qdrant snapshots
- **Activity Logs**: Export periodically for compliance

---

## Support & Debugging

For issues:

1. Check logs in both services
2. Verify service connectivity: `curl http://localhost:PORT/health`
3. Test with curl/Postman before debugging frontend
4. Check environment variables are loaded: `django-admin shell`
5. Review error codes in `rag_client.py` for detailed error types

---

## Next Steps

1. ✅ Set up separate virtual environments
2. ✅ Configure `.env` files
3. ✅ Start Qdrant database
4. ✅ Start RAG service
5. ✅ Start Django backend
6. ✅ Test integration with provided curl commands
7. ✅ Integrate into frontend
8. ✅ Monitor and log queries
