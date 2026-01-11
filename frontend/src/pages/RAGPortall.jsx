import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./RAGPortal.css";

function RAGPortal() {
  const navigate = useNavigate();
  const [colleges, setColleges] = useState([
    { id: "xyz_university", name: "IIT Madras" },
    { id: "college_knowledge_abc", name: "IIT Delhi" },
    { id: "test_clg", name: "IIT Bombay" },
    { id: "iit_kanpur", name: "IIT Kanpur" },
    { id: "iit_kharagpur", name: "IIT Kharagpur" },
  ]);

  const [selectedCollege, setSelectedCollege] = useState(colleges[0]?.id);
  
  const [userToken, setUserToken] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    // Check if user is authenticated
    const token = localStorage.getItem("access");
    if (token) {
      setUserToken(token);
      setIsAuthenticated(true);
    }
    // If user was redirected here after login, pick up pending college
    const pending = localStorage.getItem("pending_college");
    if (pending) {
      setSelectedCollege(pending);
      // If user already authenticated, save this view automatically
      if (token) {
        try { saveCollegeView(pending); } catch (e) { console.error(e); }
        try { localStorage.removeItem("pending_college"); } catch(e) {}
      }
      // If not authenticated, we keep pending_college so Login route will redirect back after login
    }
  }, []);

  // College details fetched from RAG service via Backend API
  const [collegeDetails, setCollegeDetails] = useState({
    overview: "",
    courses: "",
    placements: "",
  });

  // Fetch college details whenever selectedCollege changes
  useEffect(() => {
    if (!selectedCollege) return;
    const fetchDetails = async () => {
      try {
        setCollegeDetails({ overview: "Loading...", courses: "", placements: "" });
        const res = await fetch(`http://127.0.0.1:5000/api/college?college=${selectedCollege}`, {
          method: "GET",
        });
        
        if (!res.ok) {
          setCollegeDetails({ overview: "Error loading overview", courses: "", placements: "" });
          return;
        }
        const data = await res.json();
        setCollegeDetails({
          overview: data.overview || "No overview available",
          courses: data.courses || "No courses available",
          placements: data.placements || "No placement data available",
        });
      } catch (err) {
        console.error("Error fetching college details:", err);
        setCollegeDetails({ overview: "Error loading overview", courses: "", placements: "" });
      }
    };

    fetchDetails();
  }, [selectedCollege]);

  // If selectedCollege changes and user is authenticated (but pending wasn't present),
  // we only auto-save when the selection came from a pending login; otherwise avoid noisy saves.

  

  const saveCollegeView = async (collegeId) => {
    try {
      const token = localStorage.getItem("access");
      if (!token) return;

      // Find college name
      const college = colleges.find(c => c.id === collegeId);
      const collegeName = college ? college.name : collegeId;

      await fetch("/api/save-college-view/", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          college_id: collegeId,
          college_name: collegeName,
        }),
      });
      // Silently save, don't show error if it fails
    } catch (err) {
      console.error("Error saving college view:", err);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    setIsAuthenticated(false);
    navigate("/login");
  };

  const handleGoToDashboard = () => {
    navigate("/dashboard");
  };

  return (
    <div className="rag-portal">
      {/* HEADER */}
      <header className="rag-header">
        <div className="header-content">
          <h1>🎓 College Information Portal</h1>
          <p>AI-Powered Knowledge Base Powered by RAG & Vector Search</p>
        </div>
        <div className="header-actions">
          {isAuthenticated ? (
            <>
              <button 
                className="btn btn-secondary" 
                onClick={handleGoToDashboard}
              >
                Dashboard
              </button>
              <button 
                className="btn btn-danger" 
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <button 
                className="btn btn-primary" 
                onClick={() => {
                  // Save the currently selected college so we can return here after login
                  try { localStorage.setItem("pending_college", selectedCollege); } catch(e) {}
                  navigate("/login");
                }}
              >
                Login
              </button>
              <button 
                className="btn btn-secondary" 
                onClick={() => navigate("/register")}
              >
                Register
              </button>
            </>
          )}
        </div>
      </header>

      {/* MAIN CONTENT */}
      <div className="rag-container">
        {/* COLLEGE SELECTION */}
        <div className="selection-card">
          <label htmlFor="collegeSelect">Select a College</label>
          <select
            id="collegeSelect"
            value={selectedCollege}
            onChange={(e) => setSelectedCollege(e.target.value)}
          >
            {colleges.map((college) => (
              <option key={college.id} value={college.id}>
                {college.name}
              </option>
            ))}
          </select>
        </div>

        {/* AUTHENTICATION NOTICE */}
        {!isAuthenticated && (
          <div className="auth-notice">
            <p>
              💡 <strong>Login to save your college searches</strong> and track 
              viewing history
            </p>
            <button 
              className="btn btn-primary" 
              onClick={() => navigate("/login")}
            >
              Login Now
            </button>
          </div>
        )}

        {/* INFO removed per request - simplified portal UI */}
        
        {/* COLLEGE DETAILS (from new rag/ service via backend) */}
        <div className="card">
          <h2>University Overview</h2>
          <p style={{whiteSpace: 'pre-line'}}>{collegeDetails.overview}</p>
        </div>

        <div className="card">
          <h2>Courses</h2>
          <p style={{whiteSpace: 'pre-line'}}>{collegeDetails.courses}</p>
        </div>

        <div className="card">
          <h2>Placements</h2>
          <p style={{whiteSpace: 'pre-line'}}>{collegeDetails.placements}</p>
        </div>
      </div>

      {/* FOOTER */}
      <footer className="rag-footer">
        <p>
          Powered by <strong>RAG Architecture</strong> | Vector DB + Groq LLM
        </p>
      </footer>
    </div>
  );
}

export default RAGPortal;
