# 🚀 Quick Start Guide - NEW RAG Service

## After Migration: What Changed?

### ✅ Old Service (DEPRECATED)
- **Name**: `rag_services/`
- **Framework**: Flask
- **Port**: 5000
- **Status**: ❌ No longer used

### ✅ New Service (ACTIVE)
- **Name**: `rag/`
- **Framework**: FastAPI
- **Port**: 8000
- **Status**: ✅ Currently active

---

## 🎯 Running the System (Local Development)

### Option A: Manual (Step-by-Step)

**Terminal 1: Start Qdrant Vector Database**
```bash
cd rag
docker-compose up -d
# Wait 30 seconds for startup
```

**Terminal 2: Start RAG Service (FastAPI)**
```bash
cd rag
python3.10 app.py
# Or: uvicorn app:app --host 0.0.0.0 --port 8000

# You should see:
# INFO:     Uvicorn running on http://0.0.0.0:8000
```

**Terminal 3: Start Django Backend**
```bash
cd backend
python manage.py runserver

# You should see:
# Starting development server at http://127.0.0.1:8000/
```

**Terminal 4: Start React Frontend**
```bash
cd frontend
npm start

# You should see:
# Webpack compiled... ready on http://localhost:3000
```

### Option B: Docker Compose (Production)

```bash
cd extra
docker-compose up -d

# Wait for all services to be healthy (1-2 minutes)
docker-compose ps

# Should show:
# qdrant_db              healthy
# rag_service_fastapi    healthy
# django_backend         healthy
```

---

## 🧪 Testing the New RAG Service

### Health Check
```bash
curl http://localhost:8000/health

# Response:
# {
#   "status": "healthy",
#   "service": "rag-service",
#   "version": "2.0",
#   "qdrant": "connected",
#   "embedding_model": "all-MiniLM-L6-v2"
# }
```

### Query College Information
```bash
curl -X POST http://localhost:8000/rag/query \
  -H "Content-Type: application/json" \
  -d '{
    "college_id": "xyz_university",
    "question": "What are the courses offered?"
  }'

# Response:
# {
#   "answer": "Retrieved information about courses...",
#   "college_id": "xyz_university",
#   "chunks_retrieved": 3
# }
```

### API Documentation
Open browser: http://localhost:8000/docs

(Interactive Swagger UI for testing all endpoints)

---

## ⚙️ Configuration

### Backend Settings
**File**: `backend/backend/settings.py`

Current setting:
```python
RAG_SERVICE_URL = 'http://localhost:8000'  # NEW service
```

To use old service (if needed):
```python
RAG_SERVICE_URL = 'http://localhost:5000'  # OLD service (if running)
```

### Environment Variables
**File**: `.env` (if using Docker Compose)

```
QDRANT_HOST=localhost
QDRANT_PORT=6333
GROQ_API_KEY=your_api_key_here
RAG_SERVICE_URL=http://localhost:8000
```

---

## 🛠️ Troubleshooting

### Problem: "Connection refused on port 8000"
**Solution**: RAG service not running
```bash
cd rag
python3.10 app.py
```

### Problem: "Qdrant connection failed"
**Solution**: Qdrant not running
```bash
cd rag
docker-compose up -d
docker-compose logs  # Check status
```

### Problem: "Port 8000 already in use"
**Solution**: Change port in settings
```python
# backend/backend/settings.py
RAG_SERVICE_URL = 'http://localhost:8001'  # Use different port
```

### Problem: "Embedding model downloading (slow first run)"
**Solution**: Normal behavior - model is ~130MB
- Subsequent requests will be fast
- Wait 2-3 minutes on first request

### Problem: "No matching data in database"
**Solution**: Vector data not ingested yet
```bash
cd rag
python3.10 ingest_to_qdrant.py  # Ingest sample data
```

---

## 📊 Service Ports Reference

| Service | Port | Purpose |
|---------|------|---------|
| Qdrant | 6333 | Vector database |
| RAG Service | 8000 | Query endpoint |
| Django Backend | 8000 | API gateway |
| React Frontend | 3000 | Web UI |
| Redis | 6379 | Cache (optional) |

---

## 🔍 Monitoring

### View RAG Service Logs
```bash
# If running manually:
# Terminal will show logs

# If running via Docker:
docker-compose logs -f rag_service_fastapi
```

### View Backend Logs
```bash
docker-compose logs -f django_backend
```

### View Qdrant Status
```bash
curl http://localhost:6333/health
```

---

## ✅ Verification Checklist

After starting all services:

- [ ] Qdrant is running: `curl http://localhost:6333/health`
- [ ] RAG service is running: `curl http://localhost:8000/health`
- [ ] Backend is running: `curl http://localhost:8000/api/`
- [ ] Frontend loads: Open http://localhost:3000
- [ ] Can query college data: Try RAG query via frontend
- [ ] No errors in logs

---

## 📝 Environment Variables (Complete List)

### RAG Service (`rag/app.py`)
```
QDRANT_HOST=localhost         # Qdrant server host
QDRANT_PORT=6333              # Qdrant server port
QDRANT_COLLECTION=university_data  # Collection name
EMBEDDING_MODEL=all-MiniLM-L6-v2   # Embedding model
GROQ_API_KEY=your_key        # Optional: For enhanced generation
```

### Django Backend (`backend/backend/settings.py`)
```
RAG_SERVICE_URL=http://localhost:8000  # NEW RAG service
RAG_SERVICE_TIMEOUT=30                 # Request timeout
RAG_SERVICE_MAX_RETRIES=1              # Retry attempts
```

### Docker Compose (`extra/docker-compose.yml`)
All environment variables from above, plus:
```
DEBUG=false
SECRET_KEY=your_secret_key
ALLOWED_HOSTS=localhost,127.0.0.1
```

---

## 🎓 Key Differences: Old vs New Service

| Feature | Old (rag_services) | New (rag) |
|---------|-------------------|-----------|
| Framework | Flask | FastAPI |
| Server | 5000 | 8000 |
| Async Support | Limited | Full |
| Auto Docs | ❌ No | ✅ Yes (/docs) |
| Type Safety | ❌ No | ✅ Pydantic |
| Performance | Good | Better |
| API Compatibility | - | ✅ 100% |

---

## 🚀 Production Deployment

### Using Docker Compose
```bash
cd extra
export RAG_SERVICE_URL=http://rag_service_fastapi:8000
export QDRANT_HOST=qdrant
docker-compose up -d
```

### Using Kubernetes
(Example values for `rag_service`)
```yaml
kind: Deployment
metadata:
  name: rag-service
spec:
  containers:
  - name: rag
    image: your-registry/rag:latest
    ports:
    - containerPort: 8000
    env:
    - name: QDRANT_HOST
      value: "qdrant"
    - name: QDRANT_PORT
      value: "6333"
```

---

## 💡 Quick Tips

1. **First time slow?** Embedding model is downloading (~130MB) on first request
2. **Port conflicts?** Change `RAG_SERVICE_URL` to use a different port
3. **No data?** Run data ingestion script: `python3.10 ingest_to_qdrant.py`
4. **Need help?** Check logs: `docker-compose logs -f rag_service_fastapi`
5. **Emergency rollback?** Change `RAG_SERVICE_URL` back to `http://localhost:5000`

---

## 📚 Additional Resources

- **API Docs**: http://localhost:8000/docs (Swagger UI)
- **ReDoc**: http://localhost:8000/redoc (Alternative API docs)
- **Vector DB Dashboard**: http://localhost:6333/dashboard
- **Migration Notes**: See `MIGRATION_NOTES.md`
- **Full Summary**: See `IMPLEMENTATION_SUMMARY_NEW.md`

---

**Last Updated**: January 11, 2026  
**Service Status**: ✅ Active and Running
