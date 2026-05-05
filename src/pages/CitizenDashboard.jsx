import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { collection, addDoc, onSnapshot } from "firebase/firestore";
import { db } from "../firebase/config";
import ImageUpload from "../components/ImageUpload";
import ProjectMap from "../components/ProjectMap";
import { useRef } from "react";

function useChart(getData) {
  const ref = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    if (!ref.current) return;

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    if (window.Chart) {
      chartRef.current = new window.Chart(ref.current, getData());
    }

    return () => {
      if (chartRef.current) chartRef.current.destroy();
    };
  }, []);

  return ref;
}

function ComplaintChart({ complaints }) {
  const ref = useChart(() => ({
    type: "doughnut",
    data: {
      labels: ["Open", "In Review", "Resolved"],
      datasets: [{
        data: [
          complaints.filter(c => c?.status === "Open").length,
          complaints.filter(c => c?.status === "In Review").length,
          complaints.filter(c => c?.status === "Resolved").length
        ],
        backgroundColor: ["#dc2626", "#f59e0b", "#16a34a"]
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false
    }
  }));

  return <canvas ref={ref} />;
}




export default function CitizenDashboard({ activePage }) {
  const { user } = useAuth();
  
  const [showComplaintForm, setShowComplaintForm] = useState(false);
  const [showIdeaForm, setShowIdeaForm] = useState(false);
  const [complaints, setComplaints] = useState([]);
  const [ideas, setIdeas] = useState([]);
  const [newComplaint, setNewComplaint] = useState({ title: "", category: "Road", description: "", ward: "" });
  const [newIdea, setNewIdea] = useState({ title: "", category: "Safety", description: "" });
  const [submitted, setSubmitted] = useState("");
  const [trackingId, setTrackingId] = useState("");
  
  useEffect(() => {
  const unsubscribe = onSnapshot(
    collection(db, "complaints"),
    (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setComplaints(data);
    }
  );

  return () => unsubscribe();
}, []);
useEffect(() => {
  const unsubscribe = onSnapshot(collection(db, "ideas"), (snapshot) => {
    const data = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    setIdeas(data);
  });

  return () => unsubscribe();
}, []);
if (!user) return <div>Loading...</div>;

  const myComplaints = complaints.filter(c => c?.uid === user?.uid);
 const resolvedRate =
  complaints.length === 0
    ? 0
    : Math.round(
        (complaints.filter(c => c?.status === "Resolved").length / complaints.length) * 100
      );



  const submitComplaint = async () => {
  if (!newComplaint.title || !user) return;

  await addDoc(collection(db, "complaints"), {
    ...newComplaint,
    uid: user?.uid,
    status: "Open",
    priority: "Medium",
    date: new Date().toISOString().split("T")[0],
    upvotes: 0,
  });

  setNewComplaint({ title: "", category: "Road", description: "", ward: "" });
  setShowComplaintForm(false);
  setSubmitted("complaint");
  setTrackingId("CMP-" + Date.now().toString().slice(-6));
};

  const submitIdea = async () => {
  if (!newIdea.title || !user) return;

  try {
    await addDoc(collection(db, "ideas"), {
      ...newIdea,
      uid: user?.uid,
      votes: 0,
      status: "Proposed",
      date: new Date().toISOString().split("T")[0],
    });

    console.log("Saved to Firestore ✅");

    setNewIdea({ title: "", category: "Safety", description: "" });
    setShowIdeaForm(false);
    setSubmitted("idea");

  } catch (err) {
    console.error("Firestore Error ❌", err);
  }
};

  if (activePage === "map") return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Project Map</h2>
        <p className="text-muted">View all ongoing projects in your area</p>
      </div>
      <div className="card"><ProjectMap height={520} /></div>
    </div>
  );

  if (activePage === "upload") return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Upload Evidence</h2>
        <p className="text-muted">Report civic issues with photo evidence. AI will analyze severity automatically.</p>
      </div>
      <div className="card"><ImageUpload mode="citizen" /></div>
    </div>
  );

  if (activePage === "ideas") return (
    <div>
      <div className="flex-between mb-16" style={{ marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Project Ideas</h2>
          <p className="text-muted">Suggest infrastructure improvements for your ward</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowIdeaForm(true)}>+ New Idea</button>
      </div>

      {submitted === "idea" && (
        <div style={{ background: "var(--success-light)", color: "var(--success)", padding: "10px 16px", borderRadius: 8, marginBottom: 16, fontWeight: 600, fontSize: 13 }}>
          Idea submitted successfully! Admin will review it soon.
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 }}>
        {ideas.map(idea => (
          <div key={idea.id} className="card" style={{ cursor: "pointer" }}>
            <div className="flex-between" style={{ marginBottom: 10 }}>
              <span className="badge badge-info">{idea.category}</span>
              <span className={`badge ${idea.status === "Approved" ? "badge-success" : idea.status === "Under Review" ? "badge-warn" : "badge-neutral"}`}>{idea.status}</span>
            </div>
            <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 6 }}>{idea.title}</div>
            <div style={{ fontSize: 11.5, color: "var(--text-muted)", marginBottom: 10 }}>{idea.date}</div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <button style={{ background: "var(--primary-light)", border: "none", color: "var(--primary)", borderRadius: 6, padding: "4px 10px", fontSize: 12, cursor: "pointer", fontWeight: 600 }}>
                ▲ {idea.votes}
              </button>
              <span style={{ fontSize: 11.5, color: "var(--text-muted)" }}>community votes</span>
            </div>
          </div>
        ))}
      </div>

      {showIdeaForm && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowIdeaForm(false)}>
          <div className="modal-box">
            <div className="modal-title">Submit New Project Idea</div>
            <div className="form-group">
              <label className="form-label">Idea Title *</label>
              <input className="form-input" value={newIdea.title} onChange={e => setNewIdea(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Install solar lights near park entrance" />
            </div>
            <div className="form-group">
              <label className="form-label">Category</label>
              <select className="form-select" value={newIdea.category} onChange={e => setNewIdea(p => ({ ...p, category: e.target.value }))}>
                {["Safety", "Transport", "Commerce", "Technology", "Park", "Water", "Sanitation"].map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={newIdea.description} onChange={e => setNewIdea(p => ({ ...p, description: e.target.value }))} placeholder="Describe your idea in detail..." />
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button className="btn btn-primary" onClick={submitIdea}>Submit Idea</button>
              <button className="btn btn-outline" onClick={() => setShowIdeaForm(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  // Default: Complaints view
  if (activePage === "stats") return (
  <div>
    <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 10 }}>
      Live Stats
    </h2>

    <div className="stats-grid">
      <div className="stat-card green">
        <div className="label">My Complaints</div>
        <div className="value">{myComplaints.length}</div>
      </div>

      <div className="stat-card">
  <div className="label">Resolution Rate</div>
  <div className="value">{resolvedRate}%</div>
</div>

      <div className="card" style={{ marginTop: 20 }}>
     <div className="card-title">Complaint Status Distribution</div>
     <div style={{ height: 220 }}>
    <ComplaintChart complaints={complaints} />
     </div>
       </div>

      <div className="stat-card blue">
        <div className="label">Total Complaints</div>
        <div className="value">{complaints.length}</div>
      </div>

      <div className="stat-card">
        <div className="label">Ideas</div>
        <div className="value">{ideas.length}</div>
      </div>

      <div className="stat-card accent">
        <div className="label">Open Issues</div>
        <div className="value">
          {complaints.filter(c => c?.status === "Open").length}
        </div>
      </div>
    </div>
  </div>
);
  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Welcome, {user?.name?.split(" ")[0]}!</h2>
        <p className="text-muted">Your civic portal for complaints, ideas, and project tracking</p>
      </div>

      {submitted === "complaint" && (
        <div style={{ background: "var(--success-light)", color: "var(--success)", padding: "10px 16px", borderRadius: 8, marginBottom: 20, fontWeight: 600, fontSize: 13 }}>
          Complaint filed successfully! Tracking ID: {trackingId}
        </div>
      )}

      {/* Quick Stats */}
      <div className="stats-grid">
        <div className="stat-card green">
          <div className="label">My Complaints</div>
          <div className="value">{myComplaints.length}</div>
          <div className="sub">{myComplaints.filter(c => c?.status === "Resolved").length} resolved</div>
        </div>
        <div className="stat-card blue">
          <div className="label">My Ideas</div>
          <div className="value">{ideas.filter(i => i.uid === user?.uid).length}</div>
          <div className="sub">submitted</div>
        </div>
        <div className="stat-card accent">
          <div className="label">Active Projects</div>
          <div className="value">4</div>
          <div className="sub">in your area</div>
        </div>
        <div className="stat-card">
          <div className="label">Open Issues</div>
          <div className="value">{complaints.filter(c => c?.status === "Open").length}</div>
          <div className="sub">ward-wide</div>
        </div>
      </div>

      {/* Complaints */}
      <div className="card mb-24">
        <div className="flex-between" style={{ marginBottom: 16 }}>
          <div className="card-title" style={{ marginBottom: 0 }}>My Complaints</div>
          <button className="btn btn-primary btn-sm" onClick={() => setShowComplaintForm(true)}>+ File Complaint</button>
        </div>
        {myComplaints.length === 0 ? (
          <div style={{ textAlign: "center", padding: "32px 0", color: "var(--text-muted)" }}>
            <p style={{ marginBottom: 12 }}>No complaints filed yet</p>
            <button className="btn btn-primary btn-sm" onClick={() => setShowComplaintForm(true)}>File your first complaint</button>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Title</th><th>Category</th><th>Date</th><th>Priority</th><th>Status</th><th>Upvotes</th></tr></thead>
              <tbody>
                {myComplaints.map(c => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 600 }}>{c.title}</td>
                    <td><span className="badge badge-neutral">{c.category}</span></td>
                    <td className="text-muted text-sm">{c.date}</td>
                    <td><span className={`badge ${c.priority === "High" ? "badge-danger" : c.priority === "Medium" ? "badge-warn" : "badge-neutral"}`}>{c.priority}</span></td>
                    <td><span className={`badge ${c?.status === "Resolved" ? "badge-success" : c?.status === "In Review" ? "badge-warn" : "badge-danger"}`}>{c?.status}</span></td>
                    <td style={{ fontWeight: 600 }}>▲ {c.upvotes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* All Complaints */}
      <div className="card">
        <div className="card-title">Community Complaints</div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Issue</th><th>Ward</th><th>Category</th><th>Status</th><th>Votes</th></tr></thead>
            <tbody>
              {complaints.slice(0, 6).map(c => (
                <tr key={c.id}>
                  <td style={{ fontWeight: 600, maxWidth: 220 }}>{c.title}</td>
                  <td className="text-muted">{c.ward}</td>
                  <td><span className="badge badge-neutral">{c.category}</span></td>
                  <td><span className={`badge ${c?.status === "Resolved" ? "badge-success" : c?.status === "In Review" ? "badge-warn" : "badge-danger"}`}>{c?.status}</span></td>
                  <td style={{ fontWeight: 600 }}>▲ {c.upvotes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Complaint Modal */}
      {showComplaintForm && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowComplaintForm(false)}>
          <div className="modal-box">
            <div className="modal-title">File New Complaint</div>
            <div className="form-group">
              <label className="form-label">Issue Title *</label>
              <input className="form-input" value={newComplaint.title} onChange={e => setNewComplaint(p => ({ ...p, title: e.target.value }))} placeholder="Briefly describe the issue" />
            </div>
            <div className="grid-2" style={{ gap: 12 }}>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select className="form-select" value={newComplaint.category} onChange={e => setNewComplaint(p => ({ ...p, category: e.target.value }))}>
                  {["Road", "Electricity", "Water", "Drainage", "Sanitation", "Park", "Other"].map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Ward / Area</label>
                <input className="form-input" value={newComplaint.ward} onChange={e => setNewComplaint(p => ({ ...p, ward: e.target.value }))} placeholder="e.g. Sector 7" />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={newComplaint.description} onChange={e => setNewComplaint(p => ({ ...p, description: e.target.value }))} placeholder="Describe the issue in detail..." />
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button className="btn btn-primary" onClick={submitComplaint}>Submit Complaint</button>
              <button className="btn btn-outline" onClick={() => setShowComplaintForm(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
