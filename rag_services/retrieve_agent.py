from sentence_transformers import SentenceTransformer
from qdrant_client import QdrantClient
from qdrant_client.models import Filter, FieldCondition, MatchValue

model = SentenceTransformer("all-MiniLM-L6-v2")

QDRANT_URL = "http://localhost:6333"
COLLECTION_NAME = "universities"  # Updated to new collection with enhanced data structure

client = QdrantClient(url=QDRANT_URL)

# Mapping from old college_id to university name in new collection
COLLEGE_ID_TO_UNIVERSITY = {
    "xyz_university": "Indian Institute of Technology Madras (IIT Madras)",
    "college_knowledge_abc": "Indian Institute of Technology Delhi (IIT Delhi)",
    "test_clg": "Indian Institute of Technology Bombay (IIT Bombay)",
    "iit_kanpur": "Indian Institute of Technology Kanpur (IIT Kanpur)",
    "iit_kharagpur": "Indian Institute of Technology Kharagpur (IIT Kharagpur)",
}

def retrieve_context(college_id, query, top_k=3):
    # Map old college_id to new university name
    university_name = COLLEGE_ID_TO_UNIVERSITY.get(college_id, college_id)
    
    query_vector = model.encode(query).tolist()

    results = client.query_points(
        collection_name=COLLECTION_NAME,
        query=query_vector,
        limit=top_k,
        with_payload=True,
        query_filter=Filter(
            must=[
                FieldCondition(
                    key="university",
                    match=MatchValue(value=university_name)
                )
            ]
        )
    )

    # Extract text from new collection structure (text field contains full content)
    chunks = []
    for _, points in results:
        for point in points:
            if point.payload:
                # New structure uses "text" field for main content
                text = point.payload.get("text") or point.payload.get("content")
                if text:
                    chunks.append(text)

    return chunks
