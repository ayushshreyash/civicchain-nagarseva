import { useState, useEffect, useRef } from "react";
import { STATS } from "../utils/mockData";
import { useAuth } from "../context/AuthContext";
import ProjectMap from "../components/ProjectMap";
import ImageUpload from "../components/ImageUpload";

import { db } from "../firebase/config";
import { collection, addDoc, onSnapshot, updateDoc, doc } from "firebase/firestore";

function useChart(getData) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    const init = () => {
      if (cancelled) return;
      const canvas = canvasRef.current;
      if (!canvas) return;

      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }

      const old = window.Chart?.getChart(canvas);
      if (old) old.destroy();

      if (!cancelled) {
        chartRef.current = new window.Chart(canvas, getData());
      }
    };

    if (!window.Chart) {
      if (!document.getElementById("chartjs-cdn")) {
        const s = document.createElement("script");
        s.id = "chartjs-cdn";
        s.src = "https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.js";
        s.onload = init;
        document.head.appendChild(s);
      } else {
        const wait = setInterval(() => {
          if (window.Chart) {
            clearInterval(wait);
            init();
          }
        }, 50);
      }
    } else {
      init();
    }

    return () => {
      cancelled = true;
      if (chartRef.current) chartRef.current.destroy();
    };
  }, []);

  return canvasRef;
}

export default function ContractorDashboard({ activePage }) {
  const { user } = useAuth();
  const [bids, setBids] = useState([]);
  const [projects, setProjects] = useState([]);
  const [reports, setReports] = useState([
    { id: "r1", projectId: "p1", date: "2024-03-15", note: "Foundation work 60% complete", stage: "Foundation" },
    { id: "r2", projectId: "p5", date: "2024-03-12", note: "Wall construction started", stage: "Construction" },
  ]);
  const connectWallet = async () => {
  try {
    if (!window.ethereum) {
      alert("Install MetaMask ❌");
      return;
    }

    const accounts = await window.ethereum.request({
      method: "eth_requestAccounts"
    });

    const wallet = accounts[0];

    console.log("Wallet connected:", wallet);

    await updateDoc(doc(db, "users", user.uid), {
      wallet: wallet
    });

  } catch (err) {
    console.error(err);
  }
};
 useEffect(() => {
  if (user) {
    connectWallet(); 
  }
  // bids
  const unsubBids = onSnapshot(collection(db, "bids"), (snapshot) => {
    const data = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    setBids(data);
  });

  // 🔥 projects (ADD THIS)
  const unsubProjects = onSnapshot(collection(db, "projects"), (snapshot) => {
    const data = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    setProjects(data);
  });

  return () => {
    unsubBids();
    unsubProjects();
  };
}, [user]);
  const [showBidForm, setShowBidForm] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [newBid, setNewBid] = useState({ amount: "", timeline: "", note: "" });
  const [bidSubmitted, setBidSubmitted] = useState("");
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportProject, setReportProject] = useState(null);
  const [selectedUploadProject, setSelectedUploadProject] = useState(null);


  const [newReport, setNewReport] = useState({ note: "", stage: "Foundation" });

  const myprojects = projects.filter(p => p.contractor === user?.uid);
  useEffect(() => {
  if (myprojects.length > 0 && !selectedUploadProject) {
    setSelectedUploadProject(myprojects[0]);
  }
}, [myprojects]);
  const openForBid = projects.filter(p => p.status === "Tendered" || p.status === "Approved");
  const myBids = bids.filter(b => b.contractorId === user?.uid);

  const submitBid = async () => {
  if (!newBid.amount) {
  alert("Enter amount");
  return;
}

if (!selectedProject) {
  alert("Project not selected ❌");
  return;
}

if (!user) {
  alert("User not loaded ❌");
  return;
}

  try {
    await addDoc(collection(db, "bids"), {
      projectId: selectedProject.id,
      contractorId: user.uid,
      amount: Number(newBid.amount) * 100000,
      timeline: newBid.timeline + " days",
      status: "Pending",
      submitted: new Date().toISOString().split("T")[0],
      note: newBid.note
    });

    console.log("Bid saved ✅");

    setNewBid({ amount: "", timeline: "", note: "" });
    setShowBidForm(false);
    setSelectedProject(null);
    setBidSubmitted(selectedProject.title);

    setTimeout(() => setBidSubmitted(""), 4000);

  } catch (err) {
    console.error("Bid error ❌", err);
  }
};

 const submitReport = async () => {
  if (!newReport.note || !reportProject) return;

  try {
    await addDoc(collection(db, "progress_reports"), {
      projectId: reportProject.id,
      contractorId: user.uid,

      // 🔥 IMPORTANT DATA
      title: reportProject.title,
      ward: reportProject.ward,
      budget: reportProject.budget,
      category: reportProject.category,

      progress: reportProject.progress || 0,
      status: "Pending",

      lat: 28.635,  // temporary if no GPS
      lng: 77.224,

      note: newReport.note,
      stage: newReport.stage,

      createdAt: new Date()
    });

    alert("Report submitted ✅");

    setNewReport({ note: "", stage: "Foundation" });
    setShowReportForm(false);
    setReportProject(null);

  } catch (err) {
    console.error(err);
  }
};

  // Chart for my project progress
  function ChartProgress({ data }) {
  const ref = useChart(() => ({
    type: "bar",
    data: {
      labels: data.map(p => p.title.slice(0, 18) + "..."),
      datasets: [{
        label: "Progress %",
        data: data.map(p => p.progress || 0),
        backgroundColor: "#1a5c3a"
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: "y"
    }
  }));

  return <canvas ref={ref} />;
}

  if (activePage === "map") return (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Project Map</h2>
      <p className="text-muted" style={{ marginBottom: 20 }}>Active project locations with geo-coordinates</p>
      <div className="card"><ProjectMap height={520} /></div>
    </div>
  );

  if (activePage === "upload") return (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Progress Photo Report</h2>
      <p className="text-muted" style={{ marginBottom: 20 }}>Upload timestamped, geo-tagged site photos for AI inspection</p>
      {myprojects.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <label className="form-label">Select Project</label>
          <select
  className="form-select"
  style={{ maxWidth: 400 }}
  onChange={(e) => {
    const proj = myprojects.find(p => p.id === e.target.value);
    setSelectedUploadProject(proj);
  }}
>
  <option value="">Select Project</option>
  {myprojects.map(p => (
    <option key={p.id} value={p.id}>
      {p.title}
    </option>
  ))}
</select>
        </div>
      )}
      <div className="card"> {selectedUploadProject ? (
  <ImageUpload 
    project={selectedUploadProject}
    projectId={selectedUploadProject.id}
    mode="contractor"
  />
) : (
  <p>Select a project first</p>
)}</div>
    </div>
  );

  if (activePage === "blockchain") return (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Blockchain Verification</h2>
      <p className="text-muted" style={{ marginBottom: 20 }}>Immutable records of bid submissions, progress reports & fund releases</p>
      <BlockchainPanel role="contractor" projects={myprojects} bids={myBids} />
    </div>
  );

  if (activePage === "bids") return (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Bidding Portal</h2>
      <p className="text-muted" style={{ marginBottom: 20 }}>Submit bids for open tenders and track your bid status</p>

      {bidSubmitted && (
        <div style={{ background: "var(--success-light)", color: "var(--success)", padding: "10px 16px", borderRadius: 8, marginBottom: 20, fontWeight: 600, fontSize: 13 }}>
          Bid submitted for "{bidSubmitted}" — Admin will review shortly.
        </div>
      )}

      {/* Open for Bidding */}
      <div className="card mb-24">
        <div className="card-title">Open Tenders</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {openForBid.map(p => {
            const alreadyBid = myBids.find(b => b.projectId === p.id);
            return (
              <div key={p.id} style={{ border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: 16, display: "flex", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6, flexWrap: "wrap" }}>
                    <span style={{ fontWeight: 700, fontSize: 14 }}>{p.title}</span>
                    <span className={`badge ${p.status === "Tendered" ? "badge-info" : "badge-neutral"}`}>{p.status}</span>
                  </div>
                  <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
                    <span className="text-muted text-sm">Ward: {p.ward}</span>
                    <span className="text-muted text-sm">Category: {p.category}</span>
                    <span style={{ fontSize: 13, fontWeight: 700, color: "var(--primary)" }}>Budget: ₹{(p.budget / 100000).toFixed(1)}L</span>
                    <span className="text-muted text-sm">End: {p.endDate}</span>
                    <span className="text-muted text-sm">Bids received: {p.bids}</span>
                  </div>
                </div>
                {alreadyBid ? (
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <span className={`badge ${alreadyBid.status === "Pending" ? "badge-warn" : alreadyBid.status === "Under Review" ? "badge-info" : "badge-success"}`}>
                      Bid {alreadyBid.status}
                    </span>
                    <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>₹{(alreadyBid.amount / 100000).toFixed(2)}L · {alreadyBid.timeline}</div>
                  </div>
                ) : (
                  <button className="btn btn-primary btn-sm" onClick={() => { setSelectedProject(p); setShowBidForm(true); }}>
                    Submit Bid
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* My Bids */}
      <div className="card">
        <div className="card-title">My Bid History</div>
        {myBids.length === 0 ? (
          <p className="text-muted" style={{ textAlign: "center", padding: "20px 0" }}>No bids submitted yet</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Project</th><th>Bid Amount</th><th>Timeline</th><th>Submitted</th><th>Note</th><th>Status</th></tr></thead>
              <tbody>
                {myBids.map(b => {
                  const proj = projects.find(p => p.id === b.projectId);
                  return (
                    <tr key={b.id}>
                      <td style={{ fontWeight: 600 }}>{proj?.title || b.projectId}</td>
                      <td style={{ fontWeight: 700, color: "var(--primary)" }}>₹{(b.amount / 100000).toFixed(2)}L</td>
                      <td>{b.timeline}</td>
                      <td className="text-muted text-sm">{b.submitted}</td>
                      <td style={{ maxWidth: 160, fontSize: 12, color: "var(--text-muted)" }}>{b.note}</td>
                      <td><span className={`badge ${b.status === "Pending" ? "badge-warn" : b.status === "Under Review" ? "badge-info" : b.status === "Accepted" ? "badge-success" : "badge-neutral"}`}>{b.status}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Bid Modal */}
      {showBidForm && selectedProject && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowBidForm(false)}>
          <div className="modal-box">
            <div className="modal-title">Submit Bid</div>
            <div style={{ background: "var(--primary-light)", borderRadius: 8, padding: "10px 14px", marginBottom: 20 }}>
              <div style={{ fontWeight: 700, fontSize: 13 }}>{selectedProject.title}</div>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>Budget: ₹{(selectedProject.budget / 100000).toFixed(1)}L · Ward: {selectedProject.ward}</div>
            </div>
            <div className="grid-2" style={{ gap: 12 }}>
              <div className="form-group">
                <label className="form-label">Your Bid Amount (₹ Lakhs) *</label>
                <input className="form-input" type="number" value={newBid.amount} onChange={e => setNewBid(p => ({ ...p, amount: e.target.value }))} placeholder={`Max ₹${(selectedProject.budget / 100000).toFixed(1)}L`} />
              </div>
              <div className="form-group">
                <label className="form-label">Timeline (days) *</label>
                <input className="form-input" type="number" value={newBid.timeline} onChange={e => setNewBid(p => ({ ...p, timeline: e.target.value }))} placeholder="e.g. 120" />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Technical Note / Proposal</label>
              <textarea className="form-textarea" value={newBid.note} onChange={e => setNewBid(p => ({ ...p, note: e.target.value }))} placeholder="Describe your approach, materials, team strength..." />
            </div>
            <div style={{ background: "#fafbfa", borderRadius: 8, padding: "10px 14px", marginBottom: 16, fontSize: 12, color: "var(--text-muted)" }}>
              This bid will be digitally signed and recorded on-chain upon submission.
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button className="btn btn-primary" onClick={submitBid}>Submit Bid</button>
              <button className="btn btn-outline" onClick={() => setShowBidForm(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  // ── MAIN CONTRACTOR DASHBOARD ──
  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Welcome, {user?.name?.split(" ")[0]}!</h2>
        <p className="text-muted">Your contractor portal for projects, bids, and progress reporting</p>
      </div>

      <div className="stats-grid">
        {[
          ["Active projects", myprojects.filter(p => p.status === "In Progress").length, "in progress", "green"],
          ["Pending Bids", myBids.filter(b => b.status === "Pending").length, "awaiting decision", "warn"],
          ["Total Bids", myBids.length, "submitted", "blue"],
          ["Completed", myprojects.filter(p => p.status === "Completed").length, "projects done", ""],
        ].map(([l, v, s, c]) => (
          <div key={l} className={`stat-card ${c === "warn" ? "accent" : c}`}>
            <div className="label">{l}</div>
            <div className="value">{v}</div>
            <div className="sub">{s}</div>
          </div>
        ))}
      </div>

      {/* My projects */}
      <div className="card mb-24">
        <div className="flex-between" style={{ marginBottom: 16 }}>
          <div className="card-title" style={{ marginBottom: 0 }}>My projects</div>
          <button className="btn btn-primary btn-sm" onClick={() => { setReportProject(myprojects[0]); setShowReportForm(true); }}>
            + Submit Progress Report
          </button>
        </div>
        {myprojects.length === 0 ? (
          <p className="text-muted" style={{ textAlign: "center", padding: "20px 0" }}>No projects assigned yet — submit bids to get started</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {myprojects.map(p => (
              <div key={p.id} style={{ border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: 16 }}>
                <div className="flex-between" style={{ marginBottom: 10, flexWrap: "wrap", gap: 8 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{p.title}</div>
                    <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>Ward: {p.ward} · End: {p.endDate}</div>
                  </div>
                  <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: "var(--primary)" }}>₹{(p.budget / 100000).toFixed(1)}L</span>
                    <span className={`badge ${p.status === "Completed" ? "badge-success" : "badge-warn"}`}>{p.status}</span>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div className="progress-bar" style={{ flex: 1, height: 10 }}>
                    <div className="progress-fill" style={{ width: `${p.progress}%` }} />
                  </div>
                  <span style={{ fontWeight: 700, color: "var(--primary)", minWidth: 36 }}>{p.progress}%</span>
                  <button className="btn btn-outline btn-sm" onClick={() => { setReportProject(p); setShowReportForm(true); }}>
                    Report
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Budget visibility (read-only) */}
      <div className="grid-2 mb-24">
        <div className="card">
          <div className="card-title">Budget Overview</div>
          {myprojects.length === 0 ? (
  <p className="text-muted">No project data available</p>
) : (
  <div style={{ height: 200 }}>
    <ChartProgress data={myprojects} />
  </div>
)}
        </div>

        <div className="card">
          <div className="card-title">Recent Progress Reports</div>
          {reports.length === 0 ? (
            <p className="text-muted text-sm">No reports submitted yet</p>
          ) : (
            reports.slice(0, 4).map(r => {
              const proj = projects.find(p => p.id === r.projectId);
              return (
                <div key={r.id} style={{ padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                    <span style={{ fontSize: 12, fontWeight: 600 }}>{proj?.title?.slice(0, 28)}...</span>
                    <span className="badge badge-info" style={{ fontSize: 10 }}>{r.stage}</span>
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{r.note}</div>
                  <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 3 }}>{r.date}</div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Progress Report Modal */}
      {showReportForm && reportProject && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowReportForm(false)}>
          <div className="modal-box">
            <div className="modal-title">Submit Progress Report</div>
            <div style={{ background: "var(--primary-light)", borderRadius: 8, padding: "10px 14px", marginBottom: 20 }}>
              <div style={{ fontWeight: 700, fontSize: 13 }}>{reportProject.title}</div>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>Current progress: {reportProject.progress}%</div>
            </div>
            <div className="form-group">
              <label className="form-label">Work Stage</label>
              <select className="form-select" value={newReport.stage} onChange={e => setNewReport(p => ({ ...p, stage: e.target.value }))}>
                {["Foundation", "Excavation", "Construction", "Finishing", "Inspection", "Completed"].map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Progress Note *</label>
              <textarea className="form-textarea" value={newReport.note} onChange={e => setNewReport(p => ({ ...p, note: e.target.value }))} placeholder="Describe work completed, materials used, next steps..." />
            </div>
            <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 16 }}>
              For photo evidence with GPS + timestamp + AI analysis, use the "Progress Report" section in the sidebar.
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button className="btn btn-primary" onClick={submitReport}>Submit Report</button>
              <button className="btn btn-outline" onClick={() => setShowReportForm(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Blockchain panel component (shared)
function BlockchainPanel({ role, projects, bids }) {
 const [transactions, setTransactions] = useState([]);
 useEffect(() => {
  const unsub = onSnapshot(collection(db, "transactions"), (snapshot) => {
    const data = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    setTransactions(data);
  });

  return () => unsub();
}, []);
  return (
    <div>
      <div style={{ background: "#0f0f1a", borderRadius: "var(--radius-lg)", padding: 24, marginBottom: 24, border: "1px solid #1e1e3a" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
          <div className="chain-pill"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>Ethereum Testnet</div>
          <span style={{ fontSize: 12, color: "#4ade80", fontWeight: 600 }}>● Connected</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px,1fr))", gap: 12 }}>
          {[["Network","Sepolia Testnet"],["Smart Contract","0x4f2a...b8c1"],["Chain ID","11155111"],["Gas Estimate","~0.003 ETH"]].map(([l,v])=>(
            <div key={l} style={{ background: "rgba(255,255,255,0.04)", borderRadius: 8, padding: "10px 14px" }}>
              <div style={{ fontSize: 10, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 4 }}>{l}</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0", fontFamily: "monospace" }}>{v}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="card mb-24">
        <div className="card-title">Recent On-Chain Transactions</div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Tx Hash</th><th>Type</th><th>Project</th><th>Time</th><th>Status</th></tr></thead>
            <tbody>
              {transactions.map(t => (
                <tr key={t.id}>
                  <td style={{ fontFamily: "monospace", fontSize: 12 }}>
  {t.txHash ? (
    <a
      href={`https://sepolia.etherscan.io/tx/${t.txHash}`}
      target="_blank"
      style={{ color: "#60a5fa" }}
    >
      {t.txHash.slice(0, 10)}...
    </a>
  ) : "N/A"}
</td>

<td>
  <span className="badge badge-info">
    {t.type || "Payment"}
  </span>
</td>

<td>
  {projects.find(p => p.id === t.projectId)?.title || t.projectId}
</td>

<td>
  {t.timestamp ? new Date(t.timestamp).toLocaleString() : "-"}
</td>

<td>
  <span className="badge badge-success">
    {t.status || "Confirmed"}
  </span>
</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card" style={{ borderLeft: "3px solid #f59e0b" }}>
        <div className="card-title">Smart Contract Features</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px,1fr))", gap: 12 }}>
          {[
            ["Bid Recording", "All bids permanently recorded on-chain with timestamp and contractor wallet"],
            ["Fund Escrow", "Project budgets locked in smart contract, released on milestone completion"],
            ["Progress Verification", "AI-verified progress reports trigger automatic payment unlocks"],
            ["Audit Trail", "Immutable record of all project updates, approvals, and fund movements"],
          ].map(([t, d]) => (
            <div key={t} style={{ padding: "12px 14px", background: "#fafbfa", borderRadius: 8, border: "1px solid var(--border)" }}>
              <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 6 }}>{t}</div>
              <div style={{ fontSize: 12, color: "var(--text-muted)", lineHeight: 1.6 }}>{d}</div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 16, padding: "12px 14px", background: "var(--warn-light)", borderRadius: 8, fontSize: 12, color: "var(--warn)" }}>
          ⚠ Blockchain features require MetaMask wallet and Sepolia testnet ETH. Connect wallet to enable on-chain recording.
        </div>
        <button className="btn btn-primary" style={{ marginTop: 14 }}>Connect MetaMask Wallet</button>
      </div>
    </div>
  );
}

export { BlockchainPanel };
