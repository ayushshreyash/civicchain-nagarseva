import { useState, useEffect, useRef } from "react";
import { STATS, PROJECTS, COMPLAINTS } from "../utils/mockData";
import ProjectMap from "../components/ProjectMap";

const PAGES = ["overview", "map", "stats"];
function useChart(getData) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);
  const dataRef = useRef(getData);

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

      const stale = window.Chart?.getChart(canvas);
      if (stale) stale.destroy();

      if (!cancelled) {
        chartRef.current = new window.Chart(canvas, dataRef.current());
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
        const poll = setInterval(() => {
          if (window.Chart) {
            clearInterval(poll);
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





function StatCard({ label, value, sub, className }) {
  return (
    <div className={`stat-card ${className || ""}`}>
      <div className="label">{label}</div>
      <div className="value">{value}</div>
      {sub && <div className="sub">{sub}</div>}
    </div>
  );
}

function LiveChart() {
  const ref = useChart(() => ({
    type: "bar",
    data: {
      labels: STATS.monthlyBudget.map(m => m.month),
      datasets: [
        {
          label: "Allocated (₹L)",
          data: STATS.monthlyBudget.map(m => +(m.allocated/1e5).toFixed(1)),
          backgroundColor: "#1a5c3a"
        },
        {
          label: "Spent (₹L)",
          data: STATS.monthlyBudget.map(m => +(m.spent/1e5).toFixed(1)),
          backgroundColor: "#f59e0b"
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false
    }
  }));

  return <canvas ref={ref} />;
}

function PieChart() {
  const ref = useChart(() => ({
    type: "doughnut",
    data: {
      labels: STATS.categoryBudget.map(c => c.cat),
      datasets: [{
        data: STATS.categoryBudget.map(c => +(c.value/1e5).toFixed(1)),
        backgroundColor: ["#1a5c3a","#f59e0b","#0284c7","#dc2626","#7c3aed"]
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false
    }
  }));

  return <canvas ref={ref} />;
}

export default function PublicDashboard({ setPage }) {
  const pct = Math.round((STATS.totalSpent / STATS.totalBudget) * 100);

  return (
    <div>
      <div className="hero-section">
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 20 }}>
          <div>
            <h1><span>CivicChain</span> NagarSeva</h1>
            <p>Real-time transparency for public infrastructure projects. Track your ward's budget, projects, and civic work — powered by blockchain & AI.</p>
            <div style={{ marginTop: 20, display: "flex", gap: 12, flexWrap: "wrap" }}>
              <button className="btn btn-accent" onClick={() => setPage("map")}>View Project Map</button>
              <button className="btn" style={{ background: "rgba(255,255,255,0.15)", color: "#fff", border: "1px solid rgba(255,255,255,0.25)" }} onClick={() => setPage("stats")}>Live Stats</button>
            </div>
          </div>
          <div style={{ display: "flex", gap: 20 }}>
            {[["₹97L", "Total Budget"], ["6", "Active Projects"], ["4,821", "Citizens"]].map(([v, l]) => (
              <div key={l} style={{ textAlign: "center" }}>
                <div style={{ fontSize: 28, fontWeight: 800, color: "#fff", fontFamily: "Syne, sans-serif", lineHeight: 1 }}>{v}</div>
                <div style={{ fontSize: 11, color: "rgba(255,255,255,0.55)", marginTop: 4 }}>{l}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <StatCard label="Total Budget" value="₹97L" sub="FY 2023-24" className="accent" />
        <StatCard label="Amount Spent" value={`₹${(STATS.totalSpent/100000).toFixed(1)}L`} sub={`${pct}% utilized`} className="green" />
        <StatCard label="Active Projects" value={STATS.activeProjects} sub="Across all wards" className="blue" />
        <StatCard label="Open Complaints" value={STATS.openComplaints} sub={`${STATS.resolvedComplaints} resolved`} className="red" />
        <StatCard label="Citizens Engaged" value={STATS.citizensEngaged.toLocaleString()} sub="Registered users" />
        <StatCard label="Contractors" value={STATS.contractorsRegistered} sub="Registered & verified" />
      </div>

      {/* Budget Progress */}
      <div className="card mb-24">
        <div className="card-title">Budget Utilization</div>
        <div style={{ marginBottom: 10 }}>
          <div className="flex-between mb-16" style={{ marginBottom: 8 }}>
            <span style={{ fontSize: 13 }}>Overall Budget: ₹{(STATS.totalBudget/100000).toFixed(0)} Lakhs</span>
            <span style={{ fontSize: 13, fontWeight: 700, color: "var(--primary)" }}>₹{(STATS.totalSpent/100000).toFixed(1)}L spent ({pct}%)</span>
          </div>
          <div className="progress-bar" style={{ height: 10 }}>
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10, marginTop: 16 }}>
          {STATS.categoryBudget.map(c => (
            <div key={c.cat} style={{ background: "#fafbfa", border: "1px solid var(--border)", borderRadius: 8, padding: "10px 12px" }}>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 4 }}>{c.cat}</div>
              <div style={{ fontSize: 15, fontWeight: 700 }}>₹{(c.value/100000).toFixed(1)}L</div>
            </div>
          ))}
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid-2 mb-24">
        <div className="card">
          <div className="card-title">Monthly Budget vs Spending</div>
          <div style={{ height: 220, position: "relative" }}>
            <LiveChart />
          </div>
        </div>
        <div className="card">
          <div className="card-title">Budget by Category</div>
          <div style={{ height: 220, position: "relative" }}>
            <PieChart />
          </div>
        </div>
      </div>

      {/* Projects Table */}
      <div className="card mb-24">
        <div className="flex-between mb-16" style={{ marginBottom: 16 }}>
          <div className="card-title" style={{ marginBottom: 0 }}>Recent Projects</div>
          <button className="btn btn-outline btn-sm" onClick={() => setPage("map")}>View on Map</button>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Project</th><th>Ward</th><th>Category</th><th>Budget</th><th>Progress</th><th>Status</th></tr>
            </thead>
            <tbody>
              {PROJECTS.map(p => (
                <tr key={p.id}>
                  <td style={{ fontWeight: 600, maxWidth: 220 }}>{p.title}</td>
                  <td className="text-muted">{p.ward}</td>
                  <td><span className="badge badge-neutral">{p.category}</span></td>
                  <td style={{ fontWeight: 600 }}>₹{(p.budget/100000).toFixed(1)}L</td>
                  <td style={{ minWidth: 100 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div className="progress-bar" style={{ flex: 1 }}>
                        <div className="progress-fill" style={{ width: `${p.progress}%` }} />
                      </div>
                      <span style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", minWidth: 28 }}>{p.progress}%</span>
                    </div>
                  </td>
                  <td>
                    <span className={`badge ${p.status === "Completed" ? "badge-success" : p.status === "In Progress" ? "badge-warn" : p.status === "Tendered" ? "badge-info" : "badge-neutral"}`}>
                      {p.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Map Preview */}
      <div className="card">
        <div className="flex-between mb-16" style={{ marginBottom: 16 }}>
          <div className="card-title" style={{ marginBottom: 0 }}>Project Locations</div>
          <button className="btn btn-outline btn-sm" onClick={() => setPage("map")}>Full Map View</button>
        </div>
        <ProjectMap height={340} />
      </div>
    </div>
  );
}
