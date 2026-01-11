from qdrant_client import QdrantClient
from qdrant_client.models import VectorParams, Distance, PointStruct

# 1️⃣ Connect to Qdrant
client = QdrantClient(url="http://localhost:6333")

# 2️⃣ Create / Reset BTech collection
client.recreate_collection(
    collection_name="btech",
    vectors_config=VectorParams(
        size=1,
        distance=Distance.COSINE
    )
)

# 3️⃣ Mock Top 5 BTech Colleges
btech_colleges = [
    {
        "college_id": "xyz_university",
        "college_name": "IIT Madras",
        "location": "Chennai, Tamil Nadu",
        "nirf_rank": 1
    },
    {
        "college_id": "college_knowledge_abc",
        "college_name": "IIT Delhi",
        "location": "New Delhi",
        "nirf_rank": 2
    },
    {
        "college_id": "test_clg",
        "college_name": "IIT Bombay",
        "location": "Mumbai, Maharashtra",
        "nirf_rank": 3
    },
    {
        "college_id": "iit_kanpur",
        "college_name": "IIT Kanpur",
        "location": "Kanpur, Uttar Pradesh",
        "nirf_rank": 4
    },
    {
        "college_id": "iit_kharagpur",
        "college_name": "IIT Kharagpur",
        "location": "Kharagpur, West Bengal",
        "nirf_rank": 5
    }
]

# 4️⃣ Convert to Qdrant points
points = []

for idx, college in enumerate(btech_colleges):
    points.append(
        PointStruct(
            id=idx,
            vector=[0.0],   # dummy vector
            payload=college
        )
    )

# 5️⃣ Insert into Qdrant
client.upsert(
    collection_name="btech",
    points=points
)

print("✅ BTech colleges seeded successfully")
