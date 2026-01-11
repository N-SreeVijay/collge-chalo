# 🧪 Complete Testing Guide - RAG Service Migration

**Status**: Ready to Test  
**All Changes**: ✅ Complete  
**Frontend**: ✅ Updated  
**Backend**: ✅ Configured  
**RAG Service**: ✅ Ready

---

## 🚀 Quick Start: Run All Services

### **Option A: Local Development (Recommended for Testing)**

**Terminal 1: Start Qdrant**
```bash
cd /Users/arjun/Documents/django_activitylogs-main/rag
docker-compose up -d
# Wait 30 seconds
docker-compose logs qdrant  # Verify health
```

**Terminal 2: Start RAG Service**
```bash
cd /Users/arjun/Documents/django_activitylogs-main/rag
python3.10 app.py
# Expected: Uvicorn running on http://0.0.0.0:8000
```

**Terminal 3: Start Backend**
```bash
cd /Users/arjun/Documents/django_activitylogs-main/backend
python manage.py runserver
# Expected: Starting development server at http://127.0.0.1:8000/
```

**Terminal 4: Start Frontend**
```bash
cd /Users/arjun/Documents/django_activitylogs-main/frontend
npm start
# Expected: Webpack compiled... ready on http://localhost:3000
```

---

## ✅ Verification Tests (In Order)

### **Test 1: Service Health Checks**

**Check Qdrant**:
```bash
curl http://localhost:6333/health
# Response: {"status":"ok"}
```

**Check RAG Service**:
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

**Check Backend**:
```bash
curl http://localhost:8000/
# Response: Welcome to Django backend
```

✅ **Expected Result**: All three services respond successfully

---

### **Test 2: API Documentation**

Visit in browser:
- **RAG Service Docs**: http://localhost:8000/docs
  - Should show Swagger UI with all endpoints
  - Should include POST `/rag/query` endpoint

- **RAG Service ReDoc**: http://localhost:8000/redoc
  - Alternative API documentation

✅ **Expected Result**: API documentation loads and shows endpoints

---

### **Test 3: Direct RAG Service Query**

```bash
curl -X POST http://localhost:8000/rag/query \
  -H "Content-Type: application/json" \
  -d '{
    "college_id": "xyz_university",
    "question": "What are the courses offered?"
  }'

# Expected Response:
# {
#   "answer": "Retrieved information about courses...",
#   "college_id": "xyz_university",
#   "chunks_retrieved": 3
# }
```

✅ **Expected Result**: RAG service returns college data

---

### **Test 4: Backend API (With Authentication)**

First, get an auth token by logging in as a test user, then:

```bash
# Using a valid JWT token from login
BEARER_TOKEN="your_actual_token_here"

curl -X POST http://localhost:8000/accounts/ask-rag/ \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $BEARER_TOKEN" \
  -d '{
    "college_id": "xyz_university",
    "question": "What are the courses offered?"
  }'

# Expected Response:
# {
#   "answer": "Retrieved information...",
#   "college_id": "xyz_university",
#   "chunks_retrieved": 3
# }
```

✅ **Expected Result**: Backend successfully forwards to RAG service

---

### **Test 5: Frontend RAG Portal**

1. Open browser: http://localhost:3000
2. Login with test account
3. Navigate to RAG Portal
4. Select a college from dropdown
5. Wait for details to load
6. Verify college information appears

**Success Indicators**:
- College name displays
- Overview text appears
- No error messages in console
- No 500 errors in network tab

**Check Browser Console** (F12 → Console):
```
✓ No errors
✓ No "fetch" failures to port 5000
✓ Successful POST to /accounts/ask-rag/
```

✅ **Expected Result**: Frontend displays college data

---

### **Test 6: Error Handling**

**Test 6A: Invalid College ID**
```bash
curl -X POST http://localhost:8000/accounts/ask-rag/ \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $BEARER_TOKEN" \
  -d '{
    "college_id": "",
    "question": "What are courses?"
  }'

# Expected: 400 Bad Request
# Response: {"detail": "college_id cannot be empty"}
```

**Test 6B: Invalid Question**
```bash
curl -X POST http://localhost:8000/accounts/ask-rag/ \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $BEARER_TOKEN" \
  -d '{
    "college_id": "xyz_university",
    "question": ""
  }'

# Expected: 400 Bad Request  
# Response: {"detail": "question cannot be empty"}
```

**Test 6C: Service Down (stop RAG service first)**
```bash
# Kill RAG service in Terminal 2: Ctrl+C

curl -X POST http://localhost:8000/accounts/ask-rag/ \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $BEARER_TOKEN" \
  -d '{
    "college_id": "xyz_university",
    "question": "What are courses?"
  }'

# Expected: 503 Service Unavailable
# Response: {"detail": "RAG service temporarily unavailable"}
```

✅ **Expected Result**: All error cases handled gracefully

---

### **Test 7: Activity Logging**

```bash
# Login to backend admin
# URL: http://localhost:8000/admin/

# Navigate to: Activity Logs
# Verify entries with:
# - activity_type: "rag_query"
# - college_id: matches your queries
# - query_text: contains your question
```

✅ **Expected Result**: Activity logs capture all RAG queries

---

### **Test 8: Multiple Frontend Pages**

**Test 8A: RAGPortall.jsx**
- http://localhost:3000 → Navigate to RAG Portal
- Select college
- Verify data loads

**Test 8B: CollegeDetails.jsx**
- http://localhost:3000/college?college_id=xyz_university
- Verify college info displays

**Test 8C: Course.jsx (if available)**
- http://localhost:3000/courses
- Try selecting a course type
- Verify results load

✅ **Expected Result**: All frontend pages work with new backend API

---

### **Test 9: Performance Test**

```bash
# Measure response time
time curl -X POST http://localhost:8000/accounts/ask-rag/ \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $BEARER_TOKEN" \
  -d '{
    "college_id": "xyz_university",
    "question": "What are the courses offered?"
  }'

# Expected:
# First request: ~1-2 seconds (model loading)
# Subsequent: <500ms
```

✅ **Expected Result**: Response times are acceptable

---

### **Test 10: No Old Service Calls**

**Browser Network Tab** (F12 → Network):
- ❌ NO requests to `http://127.0.0.1:5000`
- ❌ NO requests to `localhost:5000`
- ✅ Only requests to `localhost:3000` (frontend)
- ✅ Only requests to `localhost:8000` (backend)

✅ **Expected Result**: Frontend never calls old RAG service

---

## 📋 Complete Test Checklist

### **Prerequisite**
- [ ] All 4 services started (Qdrant, RAG, Backend, Frontend)
- [ ] No error messages in any terminal

### **Service Tests**
- [ ] Test 1: Qdrant health check passes
- [ ] Test 1: RAG service health check passes
- [ ] Test 1: Backend responds

### **API Tests**
- [ ] Test 2: API documentation loads
- [ ] Test 3: Direct RAG query works
- [ ] Test 4: Backend API query works
- [ ] Test 7: Activity logging works

### **Frontend Tests**
- [ ] Test 5: RAG Portal loads college data
- [ ] Test 8A: RAGPortall.jsx works
- [ ] Test 8B: CollegeDetails.jsx works
- [ ] Test 8C: Course.jsx works

### **Error Handling**
- [ ] Test 6A: Empty college_id returns 400
- [ ] Test 6B: Empty question returns 400
- [ ] Test 6C: Service down returns 503

### **Quality Checks**
- [ ] Test 9: Performance acceptable
- [ ] Test 10: No calls to old port 5000

---

## 🎯 Test Results Summary Template

```
═══════════════════════════════════════════════
MIGRATION TEST RESULTS
═══════════════════════════════════════════════

Date: [Date]
Tester: [Name]
Duration: [Time]

SERVICE HEALTH
  Qdrant: ✅ / ❌
  RAG Service: ✅ / ❌
  Backend: ✅ / ❌
  Frontend: ✅ / ❌

API TESTS (10/10)
  Test 1 - Health Checks: ✅ / ❌
  Test 2 - API Docs: ✅ / ❌
  Test 3 - RAG Query: ✅ / ❌
  Test 4 - Backend API: ✅ / ❌
  Test 5 - Frontend Portal: ✅ / ❌
  Test 6 - Error Handling: ✅ / ❌
  Test 7 - Activity Logs: ✅ / ❌
  Test 8 - Multiple Pages: ✅ / ❌
  Test 9 - Performance: ✅ / ❌
  Test 10 - No Old Calls: ✅ / ❌

ISSUES FOUND
  [ ] None
  [ ] Minor (document and fix later)
  [ ] Major (requires fix before deployment)

CRITICAL ISSUES
  [List any critical blocking issues]

RECOMMENDATION
  [ ] ✅ Ready for Staging
  [ ] ⚠️ Ready with caveats (see notes)
  [ ] ❌ Not ready (see issues)

NOTES
  [Any additional observations]

═══════════════════════════════════════════════
```

---

## 🔧 Troubleshooting

### **Issue: "Connection refused" on port 8000**
**Solution**: RAG service not running
```bash
cd rag && python3.10 app.py
```

### **Issue: Qdrant "disconnected" status**
**Solution**: Qdrant not running
```bash
cd rag && docker-compose up -d
```

### **Issue: "No relevant information found" response**
**Possible Causes**:
- Qdrant has no data ingested
- Query doesn't match any vectors
- **Solution**: Ingest sample data:
  ```bash
  cd rag && python3.10 ingest_to_qdrant.py
  ```

### **Issue: Frontend calls port 5000**
**Solution**: Rebuild frontend cache
```bash
cd frontend
rm -rf node_modules/.cache
npm start
```

### **Issue: Authentication errors on backend API**
**Solution**: Ensure JWT token is valid
```bash
# Get fresh token by logging in again
curl -X POST http://localhost:8000/accounts/login/ \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "password": "password"}'
```

---

## 🚀 After Tests Pass

1. ✅ Document test results
2. ✅ Fix any issues found
3. ✅ Deploy to staging
4. ✅ Run full regression tests
5. ✅ Get team sign-off
6. ✅ Deploy to production

---

## 📞 Support

If tests fail:
1. Check logs in each terminal
2. Review MIGRATION_NOTES.md for details
3. Verify all services are running
4. Check troubleshooting section
5. Reset environment and retry

**Total Test Time**: ~30 minutes

---

**Ready to Test?** ✅ Start with Test 1 above!
