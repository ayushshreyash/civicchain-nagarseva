import { PROJECTS, BIDS } from "../utils/mockData";
import { useState, useEffect } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../firebase/config";






export default function BlockchainPage() {
  const [transactions, setTransactions] = useState([]);
  const [projects, setProjects] = useState([]);
const [bids, setBids] = useState([]);
const [reports, setReports] = useState([]);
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

useEffect(() => {
  const unsubProjects = onSnapshot(collection(db, "projects"), snap => {
    setProjects(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  });

  const unsubBids = onSnapshot(collection(db, "bids"), snap => {
    setBids(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  });

  const unsubReports = onSnapshot(collection(db, "progress_reports"), snap => {
    setReports(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  });

  return () => {
    unsubProjects();
    unsubBids();
    unsubReports();
  };
}, []);
  

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Blockchain Ledger</h2>
        <p className="text-muted">Immutable on-chain record of all CivicChain transactions — powered by Ethereum</p>
      </div>

     
      

      {/* Stats */}
      <div className="stats-grid" style={{ marginBottom: 24 }}>
        {[
 ["Projects On-Chain", projects.length , "all verified", "green"],

 ["Bids Recorded",
  bids.length,
  "contractor submissions",
  "blue"
 ],

 ["Fund Releases",
  transactions.filter(t => t.status === "Paid").length,
  "milestone-based",
  "accent"
 ],

 ["Reports Verified",
  reports.filter(r => r.status === "Approved").length,
  "AI + blockchain",
  ""
 ]
].map(([l,v,s,c]) => (
          <div key={l} className={`stat-card ${c}`}>
            <div className="label">{l}</div>
            <div className="value">{v}</div>
            <div className="sub">{s}</div>
          </div>
        ))}
      </div>

      {/* Transaction Table */}
      <div className="card mb-24">
        <div className="card-title">Transaction History</div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Tx Hash</th><th>Type</th><th>Project</th><th>Actor</th><th>Block</th><th>Time</th><th>Status</th></tr></thead>
            <tbody>
              {transactions.map(t => (
                <tr key={t.id}>
  <td style={{ fontFamily: "monospace", fontSize: 11.5, color: "#0284c7" }}>
    {t.txHash ? t.txHash.slice(0, 10) + "..." : "N/A"}
  </td>

  <td>
    <span className="badge badge-info">
      {t.type || "Payment"}
    </span>
  </td>

  <td>
  {projects.find(p => p.id === t.projectId)?.title || "Unknown"}
</td>

  <td className="text-muted text-sm">
    {t.actor || "Admin"}
  </td>

  <td>—</td>

  <td className="text-muted text-sm">
    {t.timestamp
      ? new Date(t.timestamp).toLocaleString()
      : "—"}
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

      

     
    </div>
  );
}
