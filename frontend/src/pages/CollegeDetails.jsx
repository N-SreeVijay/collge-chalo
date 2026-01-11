import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import "./CollegeDetails.css";

export default function CollegeDetails() {
  const [params, setParams] = useSearchParams();
  const collegeId = params.get("college_id") || "college_knowledge_abc";

  // College metadata
  const collegeNames = {
    "xyz_university": "IIT Madras",
    "college_knowledge_abc": "IIT Delhi",
    "test_clg": "IIT Bombay",
    "iit_kanpur": "IIT Kanpur",
    "iit_kharagpur": "IIT Kharagpur",
  };

  const collegeName = collegeNames[collegeId] || collegeId.replace(/_/g, " ").toUpperCase();

  // State management
  const [activeTab, setActiveTab] = useState("info");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [rawData, setRawData] = useState({
    overview: "",
    courses: "",
    placements: ""
  });

  // Parse RAG text data into structured format
  const parseCoursesData = (coursesText) => {
    if (!coursesText) return [];
    
    const lines = coursesText.split('\n').filter(line => line.trim());
    const courses = [];
    
    lines.forEach(line => {
      // Parse course entries (flexible format handling)
      if (line.includes('-') || line.includes('•') || line.includes('*')) {
        const courseName = line.replace(/^[-•*]\s*/, '').trim();
        if (courseName.length > 0) {
          courses.push({
            name: courseName,
            degree: "B.Tech / M.Tech",
            duration: "4 / 2 Years",
            eligibility: "Class 12 / B.Tech",
            fees: "As per institute norms"
          });
        }
      }
    });
    
    return courses.length > 0 ? courses : [{
      name: coursesText.substring(0, 100),
      degree: "Various",
      duration: "Varies",
      eligibility: "Check institute website",
      fees: "As per institute norms"
    }];
  };

  const parsePlacementsData = (placementsText) => {
    if (!placementsText) return {};
    
    return {
      summary: placementsText.substring(0, 300),
      highlights: [
        "Strong placement record",
        "Top companies recruit from campus",
        "Average package among top performers",
        "International opportunities available"
      ]
    };
  };

  // Generate highlight cards/icons from overview text so icons differ per content
  const generateHighlightsFromOverview = (overview) => {
    const txt = (overview || "").toLowerCase();
    const found = [];

    if (txt.includes("rank") || txt.includes("top")) {
      found.push({ icon: "🏆", title: "Rankings", desc: "Top-ranked engineering institution" });
    }
    if (txt.includes("student") || txt.includes("campus") || txt.includes("community")) {
      found.push({ icon: "👥", title: "Student Life", desc: "Vibrant student and faculty community" });
    }
    if (txt.includes("research") || txt.includes("lab") || txt.includes("innovation") || txt.includes("faculty")) {
      found.push({ icon: "🔬", title: "Research", desc: "Cutting-edge research and labs" });
    }
    if (txt.includes("international") || txt.includes("collaborat") || txt.includes("global")) {
      found.push({ icon: "🌍", title: "Global", desc: "International collaborations" });
    }
    if (txt.includes("startup") || txt.includes("entrepreneur")) {
      found.push({ icon: "🚀", title: "Entrepreneurship", desc: "Strong startup & incubation support" });
    }
    if (txt.includes("placement") || txt.includes("placements") || txt.includes("recruit")) {
      found.push({ icon: "🎯", title: "Placements", desc: "Strong placement record and recruiters" });
    }

    const defaults = [
      { icon: "🏆", title: "Excellence", desc: "Top-ranked engineering institution" },
      { icon: "👥", title: "Community", desc: "Vibrant student and faculty community" },
      { icon: "🔬", title: "Research", desc: "Cutting-edge research opportunities" },
      { icon: "🌍", title: "Global", desc: "International collaborations" }
    ];

    // If nothing found, return useful defaults
    if (found.length === 0) return defaults;

    // Deduplicate by title and limit to 4
    const unique = [];
    for (const h of found) {
      if (!unique.find(u => u.title === h.title)) unique.push(h);
      if (unique.length >= 4) break;
    }

    let i = 0;
    while (unique.length < 4) {
      const d = defaults[i % defaults.length];
      if (!unique.find(u => u.title === d.title)) unique.push(d);
      i++;
    }

    return unique;
  };

  // Fetch data on mount and college change
  useEffect(() => {
    const fetchCollege = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `http://127.0.0.1:5000/api/college?college=${collegeId}`,
          { method: "GET" }
        );
        
        if (!res.ok) throw new Error("Failed to fetch college data");
        
        const json = await res.json();
        // Prefer raw DB context when available (longer, direct from Qdrant). Fall back to LLM-generated overview.
        setRawData({
          overview: json.raw_overview || json.overview || "No information available",
          courses: json.courses || "Course information not available",
          placements: json.placements || "Placement data not available"
        });
      } catch (err) {
        setError(err.message || "Error loading college data");
      } finally {
        setLoading(false);
      }
    };
    
    fetchCollege();
  }, [collegeId]);

  // Custom cursor effect
  useEffect(() => {
    const dot = document.createElement("div");
    const outline = document.createElement("div");
    dot.className = "cursor-dot";
    outline.className = "cursor-outline";
    document.body.append(dot, outline);

    const move = (e) => {
      dot.style.left = outline.style.left = `${e.clientX}px`;
      dot.style.top = outline.style.top = `${e.clientY}px`;
    };

    window.addEventListener("mousemove", move);
    const addHover = () => document.body.classList.add("hovering");
    const removeHover = () => document.body.classList.remove("hovering");

    document.querySelectorAll("a, button").forEach(el => {
      el.addEventListener("mouseenter", addHover);
      el.addEventListener("mouseleave", removeHover);
    });

    return () => {
      window.removeEventListener("mousemove", move);
      document.querySelectorAll("a, button").forEach(el => {
        el.removeEventListener("mouseenter", addHover);
        el.removeEventListener("mouseleave", removeHover);
      });
      dot.remove();
      outline.remove();
    };
  }, []);

  // Render loading skeleton
  if (loading) {
    return (
      <>
        <header>
          <span className="brand">EduMon</span>
          <Link to="/" className="back-btn">← Back to Search</Link>
        </header>
        <div className="clg-hero">
          <div className="skeleton skeleton-logo"></div>
          <div className="skeleton skeleton-title"></div>
        </div>
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading college information...</p>
        </div>
      </>
    );
  }

  // Render error state
  if (error) {
    return (
      <>
        <header>
          <span className="brand">EduMon</span>
          <Link to="/" className="back-btn">← Back to Search</Link>
        </header>
        <div className="error-container">
          <h2>⚠️ Error</h2>
          <p>{error}</p>
          <Link to="/" className="btn-primary">Go Back</Link>
        </div>
      </>
    );
  }

  const coursesData = parseCoursesData(rawData.courses);
  const placementsData = parsePlacementsData(rawData.placements);

  return (
    <>
      <header>
        <span className="brand">EduMon</span>
        <Link to="/" className="back-btn">← Back to Search</Link>
      </header>

      {/* Hero Section */}
      <div className="clg-hero">
        <div className="hero-content">
          <h1>{collegeName}</h1>
          <p className="hero-subtitle">Premier Institute of Excellence</p>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="tabs-wrapper">
        <nav className="tabs-nav">
          <button
            className={`tab-btn ${activeTab === 'info' ? 'active' : ''}`}
            onClick={() => setActiveTab('info')}
          >
            <span className="tab-icon">ℹ️</span>
            About Institute
          </button>
          <button
            className={`tab-btn ${activeTab === 'courses' ? 'active' : ''}`}
            onClick={() => setActiveTab('courses')}
          >
            <span className="tab-icon">📚</span>
            Courses & Fees
          </button>
          <button
            className={`tab-btn ${activeTab === 'placements' ? 'active' : ''}`}
            onClick={() => setActiveTab('placements')}
          >
            <span className="tab-icon">🎯</span>
            Placements
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      <div className="container tab-content-wrapper">
        {/* INFO TAB */}
        {activeTab === 'info' && (
          <div className="tab-content fade-in">
            <div className="info-section">
              <h2>About the Institute</h2>
              <div className="info-card">
                <p className="info-text">
                  {rawData.overview}
                </p>
              </div>
              
              <div className="highlights-grid">
                {generateHighlightsFromOverview(rawData.overview).map((h, idx) => (
                  <div className="highlight-card" key={idx}>
                    <span className="highlight-icon">{h.icon}</span>
                    <h4>{h.title}</h4>
                    <p>{h.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* COURSES & FEES TAB */}
        {activeTab === 'courses' && (
          <div className="tab-content fade-in">
            <div className="courses-section">
              <h2>Courses & Fees</h2>
              
              <div className="table-wrapper">
                <table className="courses-table">
                  <thead>
                    <tr>
                      <th>Course Name</th>
                      <th>Degree Type</th>
                      <th>Duration</th>
                      <th>Eligibility</th>
                      <th>Fees</th>
                    </tr>
                  </thead>
                  <tbody>
                    {coursesData.map((course, idx) => (
                      <tr key={idx} className="course-row">
                        <td className="course-name-cell">
                          <strong>{course.name}</strong>
                        </td>
                        <td>{course.degree}</td>
                        <td>{course.duration}</td>
                        <td>{course.eligibility}</td>
                        <td className="fees-cell">{course.fees}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="info-box">
                <p>💡 <strong>Note:</strong> For detailed fee structure and scholarship information, please visit the official institute website.</p>
              </div>
            </div>
          </div>
        )}

        {/* PLACEMENTS TAB */}
        {activeTab === 'placements' && (
          <div className="tab-content fade-in">
            <div className="placements-section">
              <h2>Placements & Career Outcomes</h2>
              
              <div className="placements-summary">
                <p>{placementsData.summary}</p>
              </div>

              <div className="highlights-grid">
                {placementsData.highlights.map((highlight, idx) => (
                  <div key={idx} className="placement-card">
                    <span className="placement-icon">✓</span>
                    <p>{highlight}</p>
                  </div>
                ))}
              </div>

              <div className="info-box success">
                <p>🎓 <strong>Career Support:</strong> The institute provides comprehensive placement assistance, mentorship, and alumni networking opportunities.</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
