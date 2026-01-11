from flask import Flask, jsonify, request
from flask_cors import CORS
from retrieve_agent import retrieve_context
from groq_generator import generate_college_content
from admin_upload import handle_college_upload
import warnings
warnings.filterwarnings("ignore", category=FutureWarning)
from qdrant_client import QdrantClient



app = Flask(__name__)
qdrant_client = QdrantClient(url="http://localhost:6333")
CORS(app)
def get_top_colleges(course, limit=5):
    points, _ = qdrant_client.scroll(
        collection_name=course,
        limit=limit,
        with_payload=True
    )

    colleges = [point.payload for point in points]

    # Sort by NIRF rank (ascending)
    colleges.sort(key=lambda x: x.get("nirf_rank", 999))

    return colleges[:limit]


@app.route("/api/college", methods=["GET"])
def college_info():

    # Accept both 'college_id' and 'college' parameter names
    college_id = request.args.get("college_id") or request.args.get("college")
    if not college_id:
        return jsonify({"error": "college_id or college parameter is required"}), 400

    queries = {
        "overview": "University overview of the college",
        "courses": "Courses offered by the college",
        "placements": "Placements and career opportunities"
    }

    collected_context = []

    for q in queries.values():
        chunks = retrieve_context(college_id, q)
        collected_context.extend(chunks)

    context = "\n\n".join(collected_context)

    sections = generate_college_content(
        context,
        "Generate university overview, courses offered, and placements overview"
    )

    return jsonify({
        "college_id": college_id,
        # Keep LLM-generated overview (polished) but also include raw DB context
        "overview": sections.get("overview", ""),
        "raw_overview": context,
        "courses": sections.get("courses", ""),
        "placements": sections.get("placements", "")
    })


@app.route("/rag/query", methods=["POST"])
def rag_query():
    """
    Accept a user query and retrieve relevant information from RAG.
    
    Request: { college_id, question }
    Response: { answer }
    """
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({
                "error": "Request body must be valid JSON"
            }), 400
        
        college_id = data.get("college_id", "").strip()
        question = data.get("question", "").strip()
        
        if not college_id:
            return jsonify({
                "error": "college_id is required"
            }), 400
        
        if not question:
            return jsonify({
                "error": "question is required"
            }), 400
        
        # Retrieve context from vector database
        chunks = retrieve_context(college_id, question, top_k=5)
        
        if not chunks:
            return jsonify({
                "answer": "No relevant information found for this query in the knowledge base."
            }), 200
        
        # Generate answer using LLM
        context = "\n\n".join(chunks)
        answer_dict = generate_college_content(context, question)
        
        # Extract the overview as the answer (first available section)
        answer = answer_dict.get("overview", "") or \
                 answer_dict.get("courses", "") or \
                 answer_dict.get("placements", "") or \
                 "Unable to generate an answer from the available information."
        
        return jsonify({
            "answer": answer.strip(),
            "college_id": college_id,
            "chunks_retrieved": len(chunks)
        }), 200
    
    except Exception as e:
        return jsonify({
            "error": f"RAG service error: {str(e)}"
        }), 500

@app.route("/api/courses/<course>/top", methods=["GET"])
def top_colleges(course):
    try:
        data = get_top_colleges(course)
        return jsonify(data), 200
    except Exception as e:
        return jsonify({
            "error": f"Failed to fetch colleges: {str(e)}"
        }), 500


@app.route("/admin/upload", methods=["POST"])
def admin_upload():
    college_id = request.form.get("college_id")
    file = request.files.get("file")

    if not college_id or not file:
        return jsonify({"error": "college_id and file required"}), 400

    handle_college_upload(college_id, file)

    return jsonify({
        "message": "College uploaded and vectors created",
        "college_id": college_id
    })


@app.route("/health", methods=["GET"])
def health_check():
    """
    Health check endpoint for monitoring service availability.
    """
    return jsonify({
        "status": "healthy",
        "service": "rag-service"
    }), 200


if __name__ == "__main__":
    app.run(debug=True)
