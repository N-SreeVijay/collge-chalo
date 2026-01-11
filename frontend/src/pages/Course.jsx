import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import "./Course.css";

export default function CourseDetails() {
  const [params] = useSearchParams();
  const type = params.get("type") || "btech";

  const [course, setCourse] = useState(null);
  const [colleges, setColleges] = useState([]);
  const [loadingColleges, setLoadingColleges] = useState(false);
  const [collegeError, setCollegeError] = useState(null);

  /* 🔥 CUSTOM CURSOR (GLOBAL FOR THIS PAGE) */
  useEffect(() => {
    // Disable cursor on mobile
    if (window.matchMedia("(max-width: 768px)").matches) return;

    const dot = document.createElement("div");
    const outline = document.createElement("div");

    dot.className = "cursor-dot";
    outline.className = "cursor-outline";

    document.body.appendChild(dot);
    document.body.appendChild(outline);

    const move = (e) => {
      dot.style.left = `${e.clientX}px`;
      dot.style.top = `${e.clientY}px`;
      outline.style.left = `${e.clientX}px`;
      outline.style.top = `${e.clientY}px`;
    };

    const hoverCheck = (e) => {
      if (e.target.closest("a, button, select")) {
        document.body.classList.add("hovering");
      } else {
        document.body.classList.remove("hovering");
      }
    };

    window.addEventListener("mousemove", move);
    window.addEventListener("mouseover", hoverCheck);

    return () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseover", hoverCheck);
      dot.remove();
      outline.remove();
      document.body.classList.remove("hovering");
    };
  }, []);

  /* ---------- DATA FETCH ---------- */
  useEffect(() => {
    const db = {
      btech: {
        title: "Bachelor of Technology (B.Tech)",
        desc:
          "A comprehensive 4-year undergraduate program designed to turn aspirants into engineering leaders.",
        duration: "4 Years",
        eligibility: "10+2 (PCM) > 60%",
        seats: "1200+",
        streams: [
          { name: "Computer Science (CSE)", icon: "💻", desc: "Algorithms, AI & full-stack development." },
          { name: "Electronics (ECE)", icon: "📡", desc: "Communication systems & IoT devices." },
          { name: "Mechanical Engg", icon: "⚙️", desc: "Thermodynamics & robotics." },
          { name: "Civil Engineering", icon: "🏗️", desc: "Structural engineering & construction." }
        ]
      },
      mtech: {
                title: "Master of Technology (M.Tech)",
                desc: "Advanced postgraduate program for those who wish to specialize and drive research in their engineering fields.",
                duration: "2 Years",
                eligibility: "B.Tech / B.E > 60%",
                seats: "300+",
                streams: [
                    { name: "Artificial Intelligence", icon: "🤖", desc: "Deep dive into Neural Networks and Machine Learning." },
                    { name: "VLSI Design", icon: "🔋", desc: "Advanced circuit design and semiconductor technology." },
                    { name: "Structural Engg", icon: "🌉", desc: "Advanced analysis of structures and earthquake engineering." },
                    { name: "Thermal Engg", icon: "🔥", desc: "Specialization in heat transfer and energy systems." }
                ]
            },
            pharma: {
                title: "Pharmaceutical Sciences",
                desc: "Explore the world of medicine, drug development, and healthcare with our top-tier Pharmacy programs.",
                duration: "4 Years",
                eligibility: "10+2 (PCB) > 60%",
                seats: "150+",
                streams: [
                    { name: "B.Pharmacy", icon: "💊", desc: "Foundational course in drug properties and manufacturing." },
                    { name: "Pharm.D", icon: "🩺", desc: "Doctor of Pharmacy - Clinical practice and patient care." },
                    { name: "Drug Regulatory", icon: "📜", desc: "Laws and regulations governing the pharma industry." }
                ]
            },
            mba: {
                title: "Master of Business (MBA)",
                desc: "Accelerate your career with a world-class MBA program focusing on leadership and innovation.",
                duration: "2 Years",
                eligibility: "Graduate > 50%",
                seats: "200+",
                streams: [
                    { name: "Marketing", icon: "📢", desc: "Brand management and digital marketing strategies." },
                    { name: "Operations", icon: "🏭", desc: "Supply chain logistics and process optimization." },
                    { name: "Business Analytics", icon: "📊", desc: "Data-driven decision making." },
                    { name: "Finance", icon: "💰", desc: "Investment banking, corporate finance, and accounting." }
                ]
            },
            mbbs: {
                title: "MBBS (Medicine)",
                desc: "The gold standard in medical education. Become a certified doctor.",
                duration: "5.5 Years",
                eligibility: "NEET Qualified",
                seats: "150",
                streams: [
                    { name: "General Medicine", icon: "🏥", desc: "Diagnosis and treatment of adult diseases." },
                    { name: "Pediatrics", icon: "👶", desc: "Medical care of infants, children, and adolescents." },
                    { name: "Surgery", icon: "🔪", desc: "Specialized training in surgical procedures." }
                ]
            },
            diploma: {
                title: "Polytechnic Diploma",
                desc: "Practical, hands-on technical education for immediate industry employment.",
                duration: "3 Years",
                eligibility: "10th Pass",
                seats: "400+",
                streams: [
                    { name: "Mechanical Diploma", icon: "🔧", desc: "Basics of machines and mechanics." },
                    { name: "Civil Diploma", icon: "🧱", desc: "Construction and surveying basics." },
                    { name: "Electrical Diploma", icon: "⚡", desc: "Wiring, circuits, and electrical safety." }
                ]
            },
    };

    setCourse(db[type]);

    setLoadingColleges(true);
    setCollegeError(null);

    fetch(`http://127.0.0.1:5000/api/courses/${type}/top`, {
      method: "GET",
    })
      .then(res => {
        if (!res.ok) throw new Error("Failed to fetch colleges");
        return res.json();
      })
      .then(data => {
        setColleges(
          data.map(c => ({
            id: c.college_id,
            name: c.college_name,
            location: c.location,
            rating: `NIRF #${c.nirf_rank}`,
            fees: "—"
          }))
        );
        setLoadingColleges(false);
      })
      .catch(err => {
        setCollegeError(err.message);
        setLoadingColleges(false);
      });
  }, [type]);

  if (!course) return null;

  return (
    <>
      {/* HEADER */}
      <header>
        <div className="brand">EduMon</div>
      </header>

      {/* HERO */}
      <section className="course-hero">
        <h1>{course.title}</h1>
        <p>{course.desc}</p>
      </section>

      <div className="details-container">
        {/* STATS */}
        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-value">{course.duration}</span>
            <span className="stat-label">Duration</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{course.eligibility}</span>
            <span className="stat-label">Eligibility</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{course.seats}</span>
            <span className="stat-label">Seats</span>
          </div>
        </div>

        <div className="section-title">Specializations Offered</div>
        <div className="streams-grid">
          {course.streams.map((s, i) => (
            <div className="stream-card" key={i}>
              <div className="stream-icon">{s.icon}</div>
              <h3>{s.name}</h3>
              <p>{s.desc}</p>
              <button className="apply-btn" type="button">
                View Details
              </button>
            </div>
          ))}
        </div>

        <div className="section-title" style={{ marginTop: "60px" }}>
          Top Colleges
        </div>

        <div className="streams-grid">
          {loadingColleges && <p>Loading top colleges...</p>}
          {collegeError && <p style={{ color: "red" }}>{collegeError}</p>}

          {!loadingColleges &&
            !collegeError &&
            colleges.map((c, i) => (
              <div className="stream-card" key={i}>
                <div className="stream-icon">🏛️</div>
                <h3>{c.name}</h3>
                <p>📍 {c.location} | ⭐ {c.rating}</p>
                <p>Fees: {c.fees}</p>

                <Link
                  to={`/college?college_id=${c.id}`}
                  className="apply-btn"
                >
                  View Details
                </Link>
              </div>
            ))}
        </div>
      </div>
    </>
  );
}
