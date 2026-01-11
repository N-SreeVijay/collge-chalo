"""
Isolated RAG Service HTTP Client

This module provides an HTTP-based client to communicate with the RAG service.
It does NOT import any Django models or RAG code - communication is purely HTTP.
This ensures complete architectural separation between the two services.
"""

import requests
import logging
from django.conf import settings
from typing import Dict, Optional, Tuple

logger = logging.getLogger(__name__)


class RagServiceClient:
    """
    HTTP client for communicating with the RAG service.
    
    Handles:
    - Timeout management
    - Error handling
    - Response validation
    - Retry logic for transient failures
    """
    
    def __init__(self):
        self.base_url = getattr(settings, 'RAG_SERVICE_URL', 'http://localhost:5000')
        self.timeout = getattr(settings, 'RAG_SERVICE_TIMEOUT', 30)
        self.max_retries = getattr(settings, 'RAG_SERVICE_MAX_RETRIES', 1)
    
    def query(self, college_id: str, question: str) -> Tuple[bool, Dict]:
        """
        Query the RAG service for an answer.
        
        Args:
            college_id: Identifier for the college/organization
            question: User's query question
        
        Returns:
            Tuple of (success: bool, response: dict)
            - success: True if query succeeded, False otherwise
            - response: Response data or error details
        
        Example response on success:
            (True, {
                "answer": "The answer to your question...",
                "college_id": "xyz_university",
                "chunks_retrieved": 3
            })
        
        Example response on error:
            (False, {
                "error": "Error message",
                "error_code": "timeout" | "service_error" | "validation_error"
            })
        """
        
        if not college_id or not college_id.strip():
            return False, {
                "error": "college_id cannot be empty",
                "error_code": "validation_error"
            }
        
        if not question or not question.strip():
            return False, {
                "error": "question cannot be empty",
                "error_code": "validation_error"
            }
        
        payload = {
            "college_id": college_id.strip(),
            "question": question.strip()
        }
        
        for attempt in range(self.max_retries):
            try:
                response = requests.post(
                    f"{self.base_url}/rag/query",
                    json=payload,
                    timeout=self.timeout
                )
                
                # Handle HTTP errors
                if response.status_code >= 500:
                    logger.error(
                        f"RAG service error (attempt {attempt + 1}): "
                        f"Status {response.status_code}: {response.text}"
                    )
                    if attempt < self.max_retries - 1:
                        continue
                    return False, {
                        "error": "RAG service temporarily unavailable",
                        "error_code": "service_error"
                    }
                
                # Handle client errors
                if response.status_code >= 400:
                    try:
                        error_data = response.json()
                        return False, {
                            "error": error_data.get("error", "RAG service returned an error"),
                            "error_code": "service_error"
                        }
                    except:
                        return False, {
                            "error": f"RAG service returned status {response.status_code}",
                            "error_code": "service_error"
                        }
                
                # Parse successful response
                try:
                    data = response.json()
                    
                    # Validate response structure
                    if "answer" not in data:
                        logger.error("RAG service response missing 'answer' field")
                        return False, {
                            "error": "Invalid response format from RAG service",
                            "error_code": "service_error"
                        }
                    
                    return True, data
                
                except ValueError as e:
                    logger.error(f"Failed to parse RAG service response: {str(e)}")
                    return False, {
                        "error": "Invalid JSON response from RAG service",
                        "error_code": "service_error"
                    }
            
            except requests.exceptions.Timeout:
                logger.error(
                    f"RAG service timeout (attempt {attempt + 1}): {self.timeout}s"
                )
                if attempt < self.max_retries - 1:
                    continue
                return False, {
                    "error": "RAG service query timed out",
                    "error_code": "timeout"
                }
            
            except requests.exceptions.ConnectionError as e:
                logger.error(
                    f"RAG service connection error (attempt {attempt + 1}): {str(e)}"
                )
                if attempt < self.max_retries - 1:
                    continue
                return False, {
                    "error": "Unable to connect to RAG service",
                    "error_code": "service_error"
                }
            
            except Exception as e:
                logger.error(f"Unexpected error querying RAG service: {str(e)}")
                return False, {
                    "error": "Unexpected error communicating with RAG service",
                    "error_code": "service_error"
                }
        
        return False, {
            "error": "RAG service query failed after retries",
            "error_code": "service_error"
        }
    
    def health_check(self) -> bool:
        """
        Check if RAG service is healthy.
        
        Returns:
            True if service is reachable and responding, False otherwise
        """
        try:
            response = requests.get(
                f"{self.base_url}/health",
                timeout=5
            )
            return response.status_code == 200
        except Exception as e:
            logger.warning(f"RAG service health check failed: {str(e)}")
            return False


# Global client instance
_rag_client = None


def get_rag_client() -> RagServiceClient:
    """
    Get the global RAG service client instance.
    Uses lazy initialization and singleton pattern.
    """
    global _rag_client
    if _rag_client is None:
        _rag_client = RagServiceClient()
    return _rag_client
