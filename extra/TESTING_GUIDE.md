# Integration Testing Guide

This guide provides step-by-step instructions to test the complete Django → RAG integration.

---

## Prerequisites

- Python 3.9+
- curl or Postman
- Docker (for Qdrant)
- Two terminal windows

---

## Step 1: Start Qdrant Vector Database

**Terminal A:**
```bash
docker run -p 6333:6333 -p 6334:6334 qdrant/qdrant:latest
```

Wait for output: `"Qdrant is up and running"`

---

## Step 2: Start RAG Service

**Terminal B:**
```bash
cd rag_services

# Create virtual environment
python -m venv venv
source venv/bin/activate  # macOS/Linux
# OR venv\Scripts\activate  # Windows

# Install dependencies
pip install -r requirements.txt

# Copy environment
cp .env.example .env

# Run service
python app.py
# Output: "Running on http://127.0.0.1:5000"
```

### Test RAG Service Health

```bash
curl http://localhost:5000/health
# Expected response:
# {
#   "status": "healthy",
#   "service": "rag-service"
# }
```

---

## Step 3: Start Django Backend

**Terminal C:**
```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # macOS/Linux
# OR venv\Scripts\activate  # Windows

# Install dependencies
pip install -r requirements.txt

# Copy environment
cp .env.example .env

# Apply migrations
python manage.py migrate

# Create superuser (optional)
python manage.py createsuperuser

# Run server
python manage.py runserver
# Output: "Starting development server at http://127.0.0.1:8000"
```

---

## Step 4: Test User Registration

```bash
curl -X POST http://localhost:8000/api/register/ \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testuser@example.com",
    "password": "TestPassword123!"
  }'

# Expected response (201 Created):
# {
#   "message": "Registration successful. OTP sent to email."
# }
```

**Note**: OTP is printed to console in development mode. Check Django terminal output.

---

## Step 5: Test User Login

First, verify the email:

```bash
curl -X POST http://localhost:8000/api/verify-otp/ \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testuser@example.com",
    "otp": "123456"  # Check console output for actual OTP
  }'

# Expected response (200 OK):
# {
#   "message": "Account verified successfully"
# }
```

Now login:

```bash
curl -X POST http://localhost:8000/api/login/ \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testuser@example.com",
    "password": "TestPassword123!"
  }'

# Expected response (200 OK):
# {
#   "access": "eyJ0eXAiOiJKV1QiLCJhbGc...",
#   "refresh": "eyJ0eXAiOiJKV1QiLCJhbGc...",
#   "session_id": "123e4567-e89b-12d3-a456-426614174000"
# }
```

**Save the access token** for next steps.

---

## Step 6: Test Protected Endpoint

```bash
TOKEN="your-access-token-from-login"

curl -X GET http://localhost:8000/api/test/ \
  -H "Authorization: Bearer $TOKEN"

# Expected response (200 OK):
# {
#   "message": "You are authenticated",
#   "user": "testuser@example.com"
# }
```

---

## Step 7: Test RAG Query (Core Integration)

This is the main integration test - Django calling RAG service.

```bash
TOKEN="your-access-token-from-login"

curl -X POST http://localhost:8000/api/ask-rag/ \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "college_id": "test_college",
    "question": "What is the college about?"
  }'
```

### Expected Responses

**Scenario 1: No data in knowledge base (200 OK)**
```json
{
  "answer": "No relevant information found for this query in the knowledge base.",
  "college_id": "test_college",
  "chunks_retrieved": 0
}
```

**Scenario 2: Data exists (200 OK)**
```json
{
  "answer": "The answer generated from knowledge base...",
  "college_id": "test_college",
  "chunks_retrieved": 3
}
```

**Scenario 3: Missing college_id (400 Bad Request)**
```json
{
  "detail": "college_id is required"
}
```

**Scenario 4: Missing question (400 Bad Request)**
```json
{
  "detail": "question is required"
}
```

---

## Step 8: Verify Activity Logging

Check that the query was logged:

```bash
TOKEN="your-access-token-from-login"

curl -X GET http://localhost:8000/api/my-activity/ \
  -H "Authorization: Bearer $TOKEN"

# Expected response (should include RAG_QUERY):
# [
#   {
#     "id": 1,
#     "user": "testuser@example.com",
#     "activity_type": "RAG_QUERY",
#     "college_id": "test_college",
#     "query_text": "What is the college about?",
#     "ip_address": "127.0.0.1",
#     "created_at": "2026-01-09T12:34:56Z"
#   },
#   ...
# ]
```

---

## Step 9: Error Handling Tests

### Test Missing Authorization

```bash
curl -X POST http://localhost:8000/api/ask-rag/ \
  -H "Content-Type: application/json" \
  -d '{
    "college_id": "test_college",
    "question": "What is the college about?"
  }'

# Expected: 401 Unauthorized
```

### Test Invalid Token

```bash
curl -X POST http://localhost:8000/api/ask-rag/ \
  -H "Authorization: Bearer invalid-token" \
  -H "Content-Type: application/json" \
  -d '{
    "college_id": "test_college",
    "question": "What is the college about?"
  }'

# Expected: 401 Unauthorized
```

### Test RAG Service Down

1. Stop RAG service (Terminal B: Ctrl+C)
2. Try query:

```bash
TOKEN="your-access-token-from-login"

curl -X POST http://localhost:8000/api/ask-rag/ \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "college_id": "test_college",
    "question": "What is the college about?"
  }'

# Expected: 503 Service Unavailable
# {
#   "detail": "RAG service temporarily unavailable"
# }
```

3. Restart RAG service to continue

---

## Step 10: Complete Integration Flow Test

```bash
#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo "=== Starting Integration Test ==="

# 1. Register
echo -e "\n${GREEN}1. Registering user...${NC}"
REGISTER=$(curl -s -X POST http://localhost:8000/api/register/ \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testuser@example.com",
    "password": "TestPassword123!"
  }')
echo $REGISTER

# 2. Verify OTP (check console for actual OTP)
echo -e "\n${GREEN}2. Verifying OTP (manual step - check console)${NC}"
read -p "Enter OTP from console: " OTP
VERIFY=$(curl -s -X POST http://localhost:8000/api/verify-otp/ \
  -H "Content-Type: application/json" \
  -d "{
    \"email\": \"testuser@example.com\",
    \"otp\": \"$OTP\"
  }")
echo $VERIFY

# 3. Login
echo -e "\n${GREEN}3. Logging in...${NC}"
LOGIN=$(curl -s -X POST http://localhost:8000/api/login/ \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testuser@example.com",
    "password": "TestPassword123!"
  }')
echo $LOGIN

# Extract token
TOKEN=$(echo $LOGIN | grep -o '"access":"[^"]*' | cut -d'"' -f4)
echo -e "${GREEN}Token: $TOKEN${NC}"

# 4. Test protected endpoint
echo -e "\n${GREEN}4. Testing protected endpoint...${NC}"
TEST=$(curl -s -X GET http://localhost:8000/api/test/ \
  -H "Authorization: Bearer $TOKEN")
echo $TEST

# 5. Query RAG
echo -e "\n${GREEN}5. Querying RAG service...${NC}"
QUERY=$(curl -s -X POST http://localhost:8000/api/ask-rag/ \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "college_id": "test_college",
    "question": "What is the college about?"
  }')
echo $QUERY

# 6. Check activity log
echo -e "\n${GREEN}6. Checking activity log...${NC}"
ACTIVITY=$(curl -s -X GET http://localhost:8000/api/my-activity/ \
  -H "Authorization: Bearer $TOKEN")
echo $ACTIVITY

echo -e "\n${GREEN}=== Integration Test Complete ===${NC}"
```

Save as `test_integration.sh` and run:
```bash
chmod +x test_integration.sh
./test_integration.sh
```

---

## Step 11: Performance Testing

### Test RAG Query Latency

```bash
TOKEN="your-token"

# Time the request
time curl -X POST http://localhost:8000/api/ask-rag/ \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "college_id": "test_college",
    "question": "What is the college about?"
  }'

# Should complete within 30 seconds (configurable timeout)
```

### Test Concurrent Requests

```bash
#!/bin/bash
TOKEN="your-token"

for i in {1..5}; do
  curl -X POST http://localhost:8000/api/ask-rag/ \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d "{
      \"college_id\": \"test_college_$i\",
      \"question\": \"Query $i\"
    }" &
done

wait
echo "All requests completed"
```

---

## Step 12: Database Verification

Check that everything is properly stored:

```bash
cd backend

python manage.py shell
```

In Django shell:

```python
from accounts.models import User, ActivityLog

# Check user
user = User.objects.get(email="testuser@example.com")
print(f"User: {user.email}, Verified: {user.is_verified}")

# Check activity logs
logs = ActivityLog.objects.filter(user=user).order_by('-created_at')
for log in logs:
    print(f"\nActivity: {log.activity_type}")
    if log.activity_type == 'RAG_QUERY':
        print(f"  College: {log.college_id}")
        print(f"  Query: {log.query_text}")
        print(f"  Time: {log.created_at}")

# Exit
exit()
```

---

## Troubleshooting

### "Connection refused" (RAG Service)

```bash
# Check if RAG service is running
curl http://localhost:5000/health

# If not running, check error in Terminal B
```

### "Invalid token"

```bash
# Get a fresh token
curl -X POST http://localhost:8000/api/login/ \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testuser@example.com",
    "password": "TestPassword123!"
  }'

# Use the new token
```

### "504 Gateway Timeout"

```bash
# Check RAG service is responsive
curl http://localhost:5000/health

# Increase timeout in backend/.env
RAG_SERVICE_TIMEOUT=60
```

### "ValidationError" on RAG query

```bash
# Check college_id and question are not empty
curl -X POST http://localhost:8000/api/ask-rag/ \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "college_id": "xyz_university",
    "question": "What are the admission requirements?"
  }'
```

---

## Checklist

- [ ] Qdrant running on port 6333
- [ ] RAG service running on port 5000
- [ ] Django running on port 8000
- [ ] User can register
- [ ] User can verify OTP
- [ ] User can login and get JWT token
- [ ] Protected endpoints require valid token
- [ ] RAG query works and returns answer
- [ ] Query is logged in activity log
- [ ] Error handling works correctly
- [ ] Timeout handling works
- [ ] Performance is acceptable

---

## Next Steps

Once all tests pass:

1. Review code changes in both services
2. Check INTEGRATION.md for production settings
3. Set up proper logging
4. Configure monitoring
5. Plan deployment strategy
6. Load test before production

---

## Support

For issues or questions:
1. Check logs in both services
2. Review INTEGRATION.md
3. Check DEPLOYMENT_CHECKLIST.md
4. Verify environment variables
