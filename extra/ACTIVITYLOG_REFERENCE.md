# ActivityLog Fields Reference

## Quick Reference: ActivityLog Activity Types

| Activity Type | Fields Used | Session | college_id | query_text |
|---------------|------------|---------|-----------|-----------|
| **LOGIN** | user, session, activity_type, ip_address, user_agent | ✅ Yes | ❌ No | ❌ No |
| **LOGOUT** | user, session, activity_type, ip_address, user_agent | ✅ Yes | ❌ No | ❌ No |
| **FORCE_LOGOUT** | user, session, activity_type, ip_address, user_agent | ✅ Yes | ❌ No | ❌ No |
| **REGISTER** | user, activity_type, ip_address, user_agent | ❌ No | ❌ No | ❌ No |
| **RAG_QUERY** | user, activity_type, college_id, query_text, ip_address, user_agent | ❌ No | ✅ Yes | ✅ Yes |

## Code Examples

### Example 1: Log Login (views.py line 200)
```python
ActivityLog.objects.create(
    user=user,
    session=new_session,
    activity_type=ActivityLog.LOGIN,
    ip_address=self.get_ip(request),
    user_agent=request.META.get("HTTP_USER_AGENT", "")
    # college_id and query_text are NULL (not needed for LOGIN)
)
```

### Example 2: Log RAG Query (views.py line 461)
```python
ActivityLog.objects.create(
    user=request.user,
    activity_type=ActivityLog.RAG_QUERY,
    college_id=college_id,
    query_text=question,
    ip_address=self.get_ip(request),
    user_agent=request.META.get("HTTP_USER_AGENT", "")
    # session is NULL (not needed for RAG queries)
)
```

### Example 3: Query All RAG Activities for a User
```python
from accounts.models import ActivityLog

rag_activities = ActivityLog.objects.filter(
    user=request.user,
    activity_type=ActivityLog.RAG_QUERY
).order_by('-created_at')

for activity in rag_activities:
    print(f"{activity.created_at} - {activity.college_id}: {activity.query_text}")
```

### Example 4: Get Most Queried Colleges
```python
from django.db.models import Count

popular_colleges = ActivityLog.objects.filter(
    activity_type=ActivityLog.RAG_QUERY
).values('college_id').annotate(
    count=Count('id')
).order_by('-count')

for college in popular_colleges:
    print(f"{college['college_id']}: {college['count']} queries")
```

## Database Schema

### ActivityLog Table
```sql
CREATE TABLE accounts_activitylog (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    session_id CHAR(32),                          -- NULL for RAG_QUERY
    activity_type VARCHAR(20) NOT NULL,
    ip_address CHAR(39) NOT NULL,
    user_agent TEXT NOT NULL,
    college_id VARCHAR(255),                      -- NULL for AUTH activities
    query_text TEXT,                              -- NULL for AUTH activities
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES accounts_user(id),
    FOREIGN KEY(session_id) REFERENCES accounts_usersession(id),
    INDEX(user_id),
    INDEX(activity_type),
    INDEX(created_at)
);
```

## When to Use college_id and query_text

### ✅ DO Use college_id and query_text
- Logging RAG service queries
- Analytics: Which colleges are most queried?
- Audit trail: What questions were asked?
- User history: What has this user searched?

### ❌ DON'T Use college_id and query_text
- Authentication activities (LOGIN, LOGOUT, FORCE_LOGOUT)
- User registration (REGISTER)
- These will be NULL and waste storage

## Related Models

### CollegeView Model
Separate from ActivityLog, tracks user college interactions:
```python
class CollegeView(models.Model):
    user = ForeignKey(User)
    college_id = CharField(max_length=255)
    college_name = CharField(max_length=255)
    view_count = PositiveIntegerField(default=1)
    first_viewed_at = DateTimeField(auto_now_add=True)
    last_viewed_at = DateTimeField(auto_now=True)
    
    class Meta:
        unique_together = ('user', 'college_id')
        ordering = ['-last_viewed_at']
```

**Use for**: Recent colleges UI, view counts, recommendations

## Migration History

| Migration | Changes |
|-----------|---------|
| 0010 | Added is_locked to EmailOTP |
| **0011** | ✅ **Added college_id and query_text to ActivityLog** |
| **0011** | ✅ **Created CollegeView model** |

## Testing

### Test ActivityLog Creation
```python
from accounts.models import ActivityLog, User

user = User.objects.first()

# Test 1: LOGIN (no college_id)
log1 = ActivityLog.objects.create(
    user=user,
    activity_type=ActivityLog.LOGIN,
    ip_address="127.0.0.1",
    user_agent="Test"
)
assert log1.college_id is None

# Test 2: RAG_QUERY (with college_id)
log2 = ActivityLog.objects.create(
    user=user,
    activity_type=ActivityLog.RAG_QUERY,
    college_id="xyz_university",
    query_text="Test query",
    ip_address="127.0.0.1",
    user_agent="Test"
)
assert log2.college_id == "xyz_university"
assert log2.query_text == "Test query"

print("✅ All tests passed")
```

## Common Queries

### Get all queries for a specific college
```python
ActivityLog.objects.filter(
    college_id="xyz_university",
    activity_type=ActivityLog.RAG_QUERY
)
```

### Get user's recent RAG queries (last 10)
```python
ActivityLog.objects.filter(
    user=user,
    activity_type=ActivityLog.RAG_QUERY
).order_by('-created_at')[:10]
```

### Find most active users
```python
from django.db.models import Count

User.objects.annotate(
    query_count=Count('activities', filter=Q(activities__activity_type=ActivityLog.RAG_QUERY))
).order_by('-query_count')
```

### Export RAG query logs to CSV
```python
import csv
from django.http import HttpResponse
from accounts.models import ActivityLog

def export_rag_logs(request):
    logs = ActivityLog.objects.filter(
        activity_type=ActivityLog.RAG_QUERY
    ).select_related('user')
    
    response = HttpResponse(content_type='text/csv')
    response['Content-Disposition'] = 'attachment; filename="rag_logs.csv"'
    
    writer = csv.writer(response)
    writer.writerow(['User', 'College', 'Query', 'Timestamp'])
    
    for log in logs:
        writer.writerow([
            log.user.email,
            log.college_id,
            log.query_text,
            log.created_at
        ])
    
    return response
```
