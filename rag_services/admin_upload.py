import os
from create_vectors import create_vectors

UPLOAD_DIR = "uploads"

def handle_college_upload(college_id, uploaded_file):
    os.makedirs(UPLOAD_DIR, exist_ok=True)

    file_path = os.path.join(UPLOAD_DIR, f"{college_id}.txt")

    # Save uploaded file
    uploaded_file.save(file_path)

    # Create vectors for this college
    create_vectors(college_id, file_path)

    return True
