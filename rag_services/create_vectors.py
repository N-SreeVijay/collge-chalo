from sentence_transformers import SentenceTransformer
from qdrant_client import QdrantClient
from qdrant_client.models import VectorParams, PointStruct
import os
import uuid

model = SentenceTransformer("all-MiniLM-L6-v2")

QDRANT_URL = "http://localhost:6333"
COLLECTION_NAME = "college_knowledge"

client = QdrantClient(url=QDRANT_URL)

if not client.collection_exists(COLLECTION_NAME):
    client.create_collection(
        collection_name=COLLECTION_NAME,
        vectors_config=VectorParams(
            size=384,
            distance="Cosine"
        )
    )


def create_vectors(college_id, knowledge_file):

    with open(knowledge_file, "r", encoding="utf-8") as f:
        text = f.read()
    chunks = [c.strip() for c in text.split("\n\n") if c.strip()]
    embeddings = model.encode(chunks)
    points = []
    for chunk, vector in zip(chunks, embeddings):
        points.append(
            PointStruct(
                id=str(uuid.uuid4()),
                vector=vector.tolist(),
                payload={
                    "college_id": college_id,
                    "content": chunk
                }
            )
        )

    client.upsert(
        collection_name=COLLECTION_NAME,
        points=points
    )

    print(f"Vectors stored in Qdrant for {college_id}")


