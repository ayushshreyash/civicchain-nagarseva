import { useState, useEffect, useRef } from "react";
import { STATS } from "../utils/mockData";
import ProjectMap from "../components/ProjectMap";
import ImageUpload from "../components/ImageUpload";
import { collection, onSnapshot, addDoc, updateDoc, doc, getDoc } from "firebase/firestore";
import { db } from "../firebase/config";
import { payContractor } from "../utils/blockchain";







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
      if (chartRef.current) {
        chartRef.current.destroy();
      }
    };
  }, []);

  return canvasRef;
}

 function ChartMonthly({ labels, total, resolved }) {
  const ref = useChart(() => ({
    type: "bar",
    data: {
      labels: labels,
      datasets: [
        {
          label: "Budget",
          data: total,
          backgroundColor: "#0284c7"
        },
        {
          label: "Spent",
          data: resolved,
          backgroundColor: "#16a34a"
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
  /*return <canvas ref={ref} role="img" aria-label="Monthly budget chart">Budget data</canvas>;
}*/
function ChartDoughnut({ labels, data }) {
 const ref = useChart(() => ({
  type: "doughnut",
  data: {
    labels: labels,
    datasets: [{
      data: data,
      backgroundColor: [
        "#1a5c3a",
        "#f59e0b",
        "#0284c7",
        "#dc2626",
        "#7c3aed"
      ]
    }]
  },
  options: {
    responsive: true,
    maintainAspectRatio: false
  }
}));

   return <canvas ref={ref} />;
}
function ChartLine({ labels, data }) {
const ref = useChart(() => ({
  type: "line",
  data: {
    labels: labels,
    datasets: [{
      label: "Complaints",
      data: data,
      borderColor: "#dc2626",
      backgroundColor: "rgba(220,38,38,0.08)",
      tension: 0.4,
      fill: true,
      pointRadius: 4
    }]
  },
  options: {
    responsive: true,
    maintainAspectRatio: false
  }
}));

  return <canvas ref={ref} />;
}
function ChartComplaintCat({ labels, data }) {
  const ref = useChart(() => ({
  type: "bar",
  data: {
    labels: labels,
    datasets: [{
      label: "Complaints",
      data: data,
      backgroundColor: ["#dc2626","#f59e0b","#0284c7","#16a34a","#7c3aed"],
      borderRadius: 4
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

export default function AdminDashboard({ activePage }) {
  const [projects, setProjects] = useState([]);
  const [reports, setReports] = useState([]);
const [complaints, setComplaints] = useState([]);
const [ideas, setIdeas] = useState([]);
const [bids, setBids] = useState([]);
const getProgress = (projectId) => {
  const project = projects.find(p => p.id === projectId);
  return project?.progress || 0; // 🔥 USE REAL PROGRESS
};
 useEffect(() => {
    const unsub1 = onSnapshot(collection(db, "complaints"), (snap) => {
      setComplaints(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const unsub2 = onSnapshot(collection(db, "ideas"), (snap) => {
      setIdeas(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const unsub3 = onSnapshot(collection(db, "bids"), (snap) => {
      setBids(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const unsub4 = onSnapshot(collection(db, "projects"), (snap) => {
      
      setProjects(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    const unsub5 = onSnapshot(collection(db, "progress_reports"), (snap) => {
  setReports(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
});

    return () => {
      unsub1();
      unsub2();
      unsub3();
      unsub4();
       unsub5();
    };
  }, []);
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProject, setNewProject] = useState({ title:"",ward:"",budget:"",category:"Road",endDate:"" });
  const [filterStatus, setFilterStatus] = useState("All");

  const totalBudget = projects.reduce((a,p)=>a+(Number(p.budget)||0),0);
const totalSpent = projects.reduce((a,p)=>a+(Number(p.spent)||0),0);
  console.log("BUDGET:", totalBudget);
console.log("SPENT:", totalSpent);
  const pct = totalBudget === 0 
  ? 0 
  : ((totalSpent / totalBudget) * 100).toFixed(2);



const updateComplaint = async (id, status) => {
  await updateDoc(doc(db, "complaints", id), {
    status: status
  });
};
const approveIdea = async (idea) => {
  await updateDoc(doc(db, "ideas", idea.id), {
    status: "Approved"
  });

  // update UI instantly
  setIdeas(prev =>
    prev.map(i =>
      i.id === idea.id ? { ...i, status: "Approved" } : i
    )
  );
};

const rejectIdea = async (idea) => {
  await updateDoc(doc(db, "ideas", idea.id), {
    status: "Rejected"
  });

  setIdeas(prev =>
    prev.map(i =>
      i.id === idea.id ? { ...i, status: "Rejected" } : i
    )
  );
};
  

const addProject = async () => {
  console.log("CREATE CLICKED", newProject);

  if (!newProject.title || !newProject.budget) {
    alert("Fill all required fields");
    return;
  }

  try {
    await addDoc(collection(db, "projects"), {
      ...newProject,
      budget: Number(newProject.budget) * 100000,
      spent: 0,
      contractor: null,
      contractorWallet: null,
      status: "Tendered",
      progress: 0,
      createdAt: new Date()
    });

    alert("Project created ✅");

    setNewProject({
      title: "",
      ward: "",
      budget: "",
      category: "Road",
      endDate: ""
    });

    setShowNewProject(false);

  } catch (error) {
    console.error("ERROR:", error);
    alert("Error: " + error.message);
  }
};


const acceptBid = async (bid) => {
  // 🚨 CHECK IF PROJECT ALREADY HAS CONTRACTOR
const projectDoc = await getDoc(doc(db, "projects", bid.projectId));
const projectData = projectDoc.data();

if (projectData?.contractor) {
  alert("Contractor already assigned ❌");
  return;
}
  // 👇 get contractor user
  const userDoc = await getDoc(doc(db, "users", bid.contractorId));
  const userData = userDoc.data();

  if (!userData) {
  alert("User not found ❌");
  return;
}

// 🔥 FIX (IMPORTANT)
const wallet = userData.wallet || userData.contractorWallet;

if (!wallet) {
  alert("Contractor wallet missing ❌");
  return;
}

  // 👇 update project
  await updateDoc(doc(db, "projects", bid.projectId), {
    contractor: bid.contractorId,
    contractorWallet: wallet, // 🔥 AUTO SET
    status: "Assigned"
  });

  // 👇 update bid
  await updateDoc(doc(db, "bids", bid.id), {
    status: "Accepted"
  });
  // 🚨 REJECT ALL OTHER BIDS
const otherBids = bids.filter(
  b => b.projectId === bid.projectId && b.id !== bid.id
);

for (const b of otherBids) {
  await updateDoc(doc(db, "bids", b.id), {
    status: "Rejected"
  });
}

  alert("Contractor assigned with wallet ✅");
};

 


const rejectBid = async (bid) => {
  await updateDoc(doc(db, "bids", bid.id), {
    status: "Rejected"
  });

  setBids(prev =>
    prev.map(b =>
      b.id === bid.id ? { ...b, status: "Rejected" } : b
    )
  );
};


const approveReport = async (report) => {
  if (!window.confirm("Are you sure to release funds?")) return;
  // 🚨 PREVENT FAKE PROGRESS
const projectRef = doc(db, "projects", report.projectId);
const projectSnap = await getDoc(projectRef, { source: "server" });

const project = {
  id: projectSnap.id,
  ...projectSnap.data()
};

const currentProgress = project.progress || 0;

// ❌ block if already completed
if (currentProgress >= 100) {
  alert("Project already completed ❌");
  return;
}

// ❌ block invalid progress
// ❌ block invalid values only
if (report.progress <= 0 || report.progress > 100) {
  alert("Invalid progress ❌");
  return;
}

// ❌ block overflow
if (currentProgress + report.progress > 100) {
  alert("Progress exceeds 100% ❌");
  return;
}

  // 🚨 PREVENT DOUBLE PAYMENT
  if (report.status === "Approved" || report.txHash) {
   // 🔥 EXTRA FIREBASE CHECK (ANTI DOUBLE PAYMENT)
const freshReportSnap = await getDoc(doc(db, "progress_reports", report.id));

if (freshReportSnap.data()?.txHash) {
  alert("Already paid ❌");
  return;
}
  }

  

  // 🚨 SAFETY
  if (!project) {
    alert("Project not found ❌");
    return;
  }

  if (!project.contractor) {
    alert("No contractor assigned ❌");
    return;
  }

  if (!project.contractorWallet) {
  console.log("Wallet missing, fetching from user...");

  const userDoc = await getDoc(doc(db, "users", project.contractor));
  const userData = userDoc.data();

  const wallet = userData?.wallet || userData?.contractorWallet;

  if (!wallet) {
    alert("Wallet missing ❌");
    return;
  }

  // 🔥 SAVE BACK TO PROJECT
  await updateDoc(doc(db, "projects", project.id), {
    contractorWallet: wallet
  });

  project.contractorWallet = wallet;
}

  // 🔥 BLOCKCHAIN PAYMENT
  const txHash = await payContractor(
    "0x60Df0cFB436D0502cE8e0f2338158E5bC98d29C6",
    project.contractorWallet,
    "0.001"
  );

  // ✅ FIXED SPENT CALCULATION
  const newSpent = Math.min(
    project.budget,
    (project.spent || 0) + (project.budget * report.progress / 100)
  );

  // update report
  await updateDoc(doc(db, "progress_reports", report.id), {
    status: "Approved",
    txHash: txHash
  });

  // update project
  
const newProgress = Math.min(currentProgress + report.progress, 100);

const isCompleted = newProgress >= 100;

await updateDoc(doc(db, "projects", report.projectId), {
  spent: newSpent,
  progress: newProgress, // 🔥 ADD THIS
  status: newProgress >= 100 ? "Completed" : "In Progress"
});
  // save transaction
  const releaseAmount = project.budget * report.progress / 100;

await addDoc(collection(db, "transactions"), {
  projectId: report.projectId,
  amount: releaseAmount, // 🔥 FIXED
  progress: report.progress,
  txHash: txHash,
  status: "Paid",
  timestamp: Date.now()
});

  alert("Payment done on blockchain ✅");
};
const rejectReport = async (report) => {
  await updateDoc(doc(db, "progress_reports", report.id), {
    status: "Rejected"
  });
};
// 🔥 MONTHLY DATA
// 🔥 BUDGET DATA (CORRECT FOR THIS GRAPH)
// ✅ NEW MONTH-WISE LOGIC (CORRECT)
const budgetMap = {};

projects.forEach(p => {
  if (!p.createdAt) return;

  

  // handle all cases
  let date;

if (typeof p.createdAt === "number") {
  date = new Date(p.createdAt);
} 
else if (p.createdAt?.seconds) {
  date = new Date(p.createdAt.seconds * 1000);
} 
else {
  console.log("BAD DATE:", p.createdAt); // debug
  return;
}

if (isNaN(date.getTime())) return; // 🔥 prevents "Invalid Date"

  const monthIndex = date.getMonth(); // 0-11
  const year = date.getFullYear();

  const key = `${year}-${monthIndex}`; // unique

  if (!budgetMap[key]) {
    budgetMap[key] = {
      label: date.toLocaleString("default", { month: "short", year: "numeric" }),
      budget: 0,
      spent: 0,
      monthIndex,
      year
    };
  }

  budgetMap[key].budget += p.budget || 0;
  budgetMap[key].spent += p.spent || 0;
});
// ✅ NOW SORT (CORRECT PLACE)
const sortedMonths = Object.values(budgetMap).sort((a, b) => {
  if (a.year === b.year) {
    return a.monthIndex - b.monthIndex;
  }
  return a.year - b.year;
});

const budgetMonths = sortedMonths.map(m => m.label);
const budgetData = sortedMonths.map(m => m.budget);
const spentData = sortedMonths.map(m => m.spent);


// 🔥 MONTHLY COMPLAINT DATA
const complaintMap = {};

complaints.forEach(c => {
  if (!c.date) return;

  let date;

if (c.date?.seconds) {
  date = new Date(c.date.seconds * 1000);
} else {
  date = new Date(c.date);
}
  if (isNaN(date.getTime())) return;

  const monthIndex = date.getMonth();
  const year = date.getFullYear();

  const key = `${year}-${monthIndex}`;

  if (!complaintMap[key]) {
    complaintMap[key] = {
      label: date.toLocaleString("default", { month: "short" }),
      count: 0,
      monthIndex,
      year
    };
  }

  complaintMap[key].count += 1;
});
const sortedComplaintMonths = Object.values(complaintMap).sort((a, b) => {
  if (a.year === b.year) return a.monthIndex - b.monthIndex;
  return a.year - b.year;
});

const complaintLabels = sortedComplaintMonths.map(m => m.label);
const complaintData = sortedComplaintMonths.map(m => m.count);

const complaintCategoryMap = {};

complaints.forEach(c => {
  if (!c.category) return;

  if (!complaintCategoryMap[c.category]) {
    complaintCategoryMap[c.category] = 0;
  }

  complaintCategoryMap[c.category] += 1;
});

const complaintCategories = Object.keys(complaintCategoryMap);
const complaintCategoryCounts = Object.values(complaintCategoryMap);

const categoryMap = {};

projects.forEach(p => {
  if (!p.category) return;

  if (!categoryMap[p.category]) {
    categoryMap[p.category] = 0;
  }

  categoryMap[p.category] += p.budget || 0;
});

const categories = Object.keys(categoryMap);
const categoryCounts = Object.values(categoryMap);


  const filtered = filterStatus==="All"?projects:projects.filter(p=>p.status===filterStatus);

  if (activePage==="map") return (
    <div>
      <h2 style={{fontSize:18,fontWeight:800,marginBottom:4}}>Project Map</h2>
      <p className="text-muted" style={{marginBottom:20}}>Geo-overview of all infrastructure works</p>
      <div className="card"><ProjectMap height={540} /></div>
    </div>
  );

  if (activePage==="upload") return (
    <div>
      <h2 style={{fontSize:18,fontWeight:800,marginBottom:4}}>AI Image Analysis</h2>
      <p className="text-muted" style={{marginBottom:20}}>Upload survey photos for AI-powered inspection</p>
      <div className="card"><ImageUpload mode="admin" /></div>
    </div>
  );

  if (activePage==="budget") return (
    <div>
      <h2 style={{fontSize:18,fontWeight:800,marginBottom:4}}>Budget Management</h2>
      <p className="text-muted" style={{marginBottom:20}}>Allocate, track and audit all municipal funds</p>
      <div className="stats-grid">
        {[["Total Budget",`₹${(totalBudget/1e5).toFixed(0)}L`,"FY 2023-24","accent"],["Amount Spent",`₹${(totalSpent/1e5).toFixed(1)}L`,`${pct}% utilized`,"green"],["Remaining",`₹${((totalBudget-totalSpent)/1e5).toFixed(1)}L`,"available","blue"],["Pending Bids",bids.filter(b=>b.status==="Pending").length,"awaiting decision","red"]].map(([l,v,s,c])=>(
          <div key={l} className={`stat-card ${c}`}><div className="label">{l}</div><div className="value">{v}</div><div className="sub">{s}</div></div>
        ))}
      </div>
      <div className="card mb-24">
        <div className="flex-between" style={{marginBottom:8}}><div className="card-title" style={{marginBottom:0}}>Overall Utilization</div><span style={{fontSize:13,fontWeight:700,color:"var(--primary)"}}>{pct}%</span></div>
        <div className="progress-bar" style={{height:12}}><div className="progress-fill" style={{width:`${pct}%`}} /></div>
      </div>
      <div className="grid-2 mb-24">
        <div className="card"><div className="card-title">Monthly Budget vs Spending</div><div style={{height:220,position:"relative"}}><ChartMonthly 
  labels={budgetMonths}
  total={budgetData}
  resolved={spentData}
/></div></div>
        <div className="card"><div className="card-title">Category Allocation</div><div style={{height:220,position:"relative"}}><ChartDoughnut 
  labels={categories}
  data={categoryCounts}
/></div></div>
      </div>
      <div className="card mb-24">
        <div className="card-title">Project-wise Budget</div>
        <div className="table-wrap"><table><thead><tr><th>Project</th><th>Allocated</th><th>Spent</th><th>Remaining</th><th>Utilization</th><th>Status</th></tr></thead><tbody>
          {projects.map(p=>{const u = p.budget ? Math.round((p.spent / p.budget) * 100) : 0;return(
            <tr key={p.id}><td style={{fontWeight:600}}>{p.title}</td><td style={{fontWeight:600}}>₹{(p.budget/1e5).toFixed(1)}L</td><td style={{color:"var(--warn)",fontWeight:600}}>₹{(p.spent/1e5).toFixed(1)}L</td><td style={{color:"var(--success)",fontWeight:600}}>₹{((p.budget-p.spent)/1e5).toFixed(1)}L</td>
            <td style={{minWidth:120}}><div style={{display:"flex",alignItems:"center",gap:8}}><div className="progress-bar" style={{flex:1}}><div className={`progress-fill ${u>90?"danger":u>70?"accent":""}`} style={{width:`${u}%`}} /></div><span style={{fontSize:11,fontWeight:600,color:"var(--text-muted)",minWidth:28}}>{u}%</span></div></td>
            <td><span className={`badge ${p.status==="Completed"?"badge-success":p.status==="In Progress"?"badge-warn":p.status==="Tendered"?"badge-info":"badge-neutral"}`}>{p.status}</span></td></tr>
          );})}
        </tbody></table></div>
      </div>
<div className="card mb-24">
  <div className="card-title">Work Approvals (AI + Contractor)</div>


      
 
      
  

  <div className="table-wrap">
    <table>
      <thead>
        <tr>
          <th>Project</th>
          <th>Progress</th>
          <th>Status</th>
          <th>Action</th>
        </tr>
      </thead>

      <tbody>
        
  {Object.values(
  reports.reduce((acc, r) => {
    if (!acc[r.projectId] || acc[r.projectId].timestamp < r.timestamp) {
      acc[r.projectId] = r;
    }
    return acc;
  }, {})
).map(r => {
  const project = projects.find(p => String(p.id) === String(r.projectId));

  return (
    <tr key={r.id}>
      <td>{project?.title || "Unknown Project"}</td>
      <td>
  {r.status === "Approved"
    ? `${r.progress}%`
    : "Pending"}
</td>

      <td>
        <span className={`badge ${
          r.status === "Approved" ? "badge-success" :
          r.status === "Rejected" ? "badge-danger" :
          "badge-warn"
        }`}>
          {r.status}
        </span>

        {r.txHash && (
          <div>
            <a
              href={`https://sepolia.etherscan.io/tx/${r.txHash}`}
              target="_blank"
            >
              View Tx 🔗
            </a>
          </div>
        )}
      </td>

      <td>
        <button
          className="btn btn-primary btn-sm"
          disabled={
            r.status === "Approved" ||
            r.status === "Rejected" ||
            getProgress(r.projectId) >= 100
          }
          onClick={() => approveReport(r)}
        >
          Approve
        </button>

        <button
          className="btn btn-outline btn-sm"
          disabled={
            r.status === "Approved" ||
            r.status === "Rejected" ||
            getProgress(r.projectId) >= 100
          }
          onClick={() => rejectReport(r)}
        >
          Reject
        </button>
      </td>
    </tr>
  );
})}
      </tbody>
    </table>
  </div>
</div>
<div className="card">
  <div className="card-title">Bids Awaiting Approval</div>
        <div className="table-wrap"><table><thead><tr><th>Project</th><th>Bids</th> <th>Bid Amount</th><th>Timeline</th><th>Note</th><th>Status</th><th>Action</th></tr></thead><tbody>
          {bids.map(b=>{const proj = projects.find(p => String(p.id) === String(b.projectId))
          const bidCount = bids.filter(x => x.projectId === proj?.id).length;
          ;return(
            <tr key={b.id}><td style={{fontWeight:600}}>
  {proj?.title || b.projectId}
</td>

<td>
  <span className="badge badge-info">
    {bidCount} bids
  </span>
</td>

<td style={{fontWeight:700,color:"var(--primary)"}}>
  ₹{(b.amount/1e5).toFixed(2)}L
</td><td>{b.timeline}</td><td style={{maxWidth:160,fontSize:12,color:"var(--text-muted)"}}>{b.note}</td>
             <td>
  <span className={`badge ${
    b.status === "Accepted" ? "badge-success" :
    b.status === "Rejected" ? "badge-danger" :
    "badge-warn"
  }`}>
    {b.status}
  </span>
</td>
            <td><div style={{display:"flex",gap:6}}>
              <button 
  className="btn btn-primary btn-sm"
  disabled={
    b.status === "Accepted" ||
    projects.find(p => p.id === b.projectId)?.contractor
  }
  onClick={() => acceptBid(b)}
>Accept</button>
<button 
  className="btn btn-outline btn-sm"
  disabled={
    b.status === "Rejected" ||
    b.status === "Accepted" ||
    projects.find(p => p.id === b.projectId)?.contractor
  }
  onClick={() => rejectBid(b)}
>
  Reject
</button></div></td></tr>
          );})}
        </tbody></table></div>
      </div>
    </div>
  );

  if (activePage==="complaints") return (
    <div>
      <h2 style={{fontSize:18,fontWeight:800,marginBottom:4}}>Complaint Management</h2>
      <p className="text-muted" style={{marginBottom:20}}>Review, prioritize, and resolve citizen complaints</p>
      <div className="stats-grid">{[["Open",complaints.filter(c=>c.status==="Open").length,"red"],["In Review",complaints.filter(c=>c.status==="In Review").length,"accent"],["Resolved",complaints.filter(c=>c.status==="Resolved").length,"green"],["Total",complaints.length,"blue"]].map(([l,v,c])=>(
        <div key={l} className={`stat-card ${c}`}><div className="label">{l}</div><div className="value">{v}</div></div>
      ))}</div>
      <div className="grid-2 mb-24">
        <div className="card"><div className="card-title">Complaints Trend</div><div style={{height:200,position:"relative"}}><ChartLine 
  labels={complaintLabels}
  data={complaintData}
/></div></div>
        <div className="card"><div className="card-title">By Category</div><div style={{height:200,position:"relative"}}><ChartComplaintCat labels={complaintCategories}
  data={complaintCategoryCounts}/></div></div>
      </div>
      <div className="card"><div className="card-title">All Complaints</div>
        <div className="table-wrap"><table><thead><tr><th>Issue</th><th>Ward</th><th>Category</th><th>Priority</th><th>Date</th><th>Votes</th><th>Status</th><th>Action</th></tr></thead><tbody>
          {complaints.map(c=>(
            <tr key={c.id}><td style={{fontWeight:600,maxWidth:200}}>{c.title}</td><td className="text-muted text-sm">{c.ward}</td><td><span className="badge badge-neutral">{c.category}</span></td>
            <td><span className={`badge ${c.priority==="High"?"badge-danger":c.priority==="Medium"?"badge-warn":"badge-neutral"}`}>{c.priority}</span></td>
            <td className="text-muted text-sm">
  {c.date
  ? (c.date.toDate
      ? c.date.toDate().toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata"
        })
      : new Date(c.date).toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata"
        }))
  : "N/A"}
</td>
<td style={{fontWeight:600}}>▲ {c.upvotes}</td>
            <td><span className={`badge ${c.status==="Resolved"?"badge-success":c.status==="In Review"?"badge-warn":"badge-danger"}`}>{c.status}</span></td>
            <td><div style={{display:"flex",gap:5}}>
              {c.status!=="In Review"&&c.status!=="Resolved"&&<button className="btn btn-outline btn-sm" onClick={()=>updateComplaint(c.id,"In Review")}>Review</button>}
              {c.status!=="Resolved"&&<button className="btn btn-primary btn-sm" onClick={()=>updateComplaint(c.id,"Resolved")}>Resolve</button>}
            </div></td></tr>
          ))}
        </tbody></table></div>
      </div>
    </div>
  );

  if (activePage==="ideas") return (
    <div>
      <h2 style={{fontSize:18,fontWeight:800,marginBottom:4}}>Project Suggestions</h2>
      <p className="text-muted" style={{marginBottom:20}}>Citizen ideas ranked by community votes</p>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill, minmax(300px,1fr))",gap:14}}>
        {[...ideas].sort((a,b)=>b.votes-a.votes).map(idea=>(
          <div key={idea.id} className="card">
            <div className="flex-between" style={{marginBottom:10}}><span className="badge badge-info">{idea.category}</span><span className={`badge ${
  idea.status === "Approved" ? "badge-success" :
  idea.status === "Rejected" ? "badge-danger" :
  "badge-warn"
}`}>
  {idea.status}
</span></div>
            <div style={{fontWeight:700,fontSize:14,marginBottom:8}}>{idea.title}</div>
            <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}><span style={{fontSize:18,fontWeight:800,color:"var(--primary)",fontFamily:"Syne,sans-serif"}}>{idea.votes}</span><span style={{fontSize:12,color:"var(--text-muted)"}}>votes</span></div>
            <div style={{display:"flex",gap:8}}>
              <button 
  className="btn btn-primary btn-sm"
  disabled={idea.status === "Approved" || idea.status === "Rejected"}
  onClick={() => approveIdea(idea)}
>
  Approve
</button>

<button 
  className="btn btn-outline btn-sm"
  disabled={idea.status === "Approved" || idea.status === "Rejected"}
  onClick={() => rejectIdea(idea)}
>
  Reject
</button>
</div>
          </div>
        ))}
      </div>
    </div>
  );

  if (activePage==="stats") return (
    <div>
      <h2 style={{fontSize:18,fontWeight:800,marginBottom:4}}>Analytics & Reports</h2>
      <p className="text-muted" style={{marginBottom:20}}>Live platform statistics inspired by MPLADS dashboard</p>
      <div className="stats-grid">{[["Total Budget",`₹${(totalBudget/1e5).toFixed(0)}L`,"","accent"],["Amount Spent",`₹${(totalSpent/1e5).toFixed(1)}L`,`${pct}%`,"green"],["Active Projects",projects.filter(p=>p.status==="Assigned").length,"","blue"],["Open Complaints",complaints.filter(c=>c.status==="Open").length,"","red"],["Avg Progress",
 Math.round(
   projects.reduce((sum, p) => sum + getProgress(p.id), 0) /
   Math.max(1, projects.length)
 ) + "%",
 "",
 ""
      ],["Citizens","4,821","registered",""]].map(([l,v,s,c])=>(
        <div key={l} className={`stat-card ${c}`}><div className="label">{l}</div><div className="value">{v}</div>{s&&<div className="sub">{s}</div>}</div>
      ))}</div>
      <div className="grid-2 mb-24"><div className="card"><div className="card-title">Monthly Budget vs Spending</div><div style={{height:220,position:"relative"}}><ChartMonthly 
  labels={budgetMonths}
  total={budgetData}
  resolved={spentData}/></div></div><div className="card"><div className="card-title">Complaints Trend</div><div style={{height:220,position:"relative"}}> <ChartLine 
  labels={complaintLabels}
  data={complaintData}/></div></div></div>
      <div className="grid-2"><div className="card"><div className="card-title">Budget by Category</div><div style={{height:220,position:"relative"}}><ChartDoughnut 
  labels={categories}
  data={categoryCounts}
/></div></div><div className="card"><div className="card-title">Complaints by Category</div><div style={{height:220,position:"relative"}}><ChartComplaintCat 
  labels={complaintCategories}
  data={complaintCategoryCounts}/></div></div></div>
    </div>
  );

  // Main dashboard
  return (
    <div>
      <h2 style={{fontSize:18,fontWeight:800,marginBottom:4}}>Admin Dashboard</h2>
      <p className="text-muted" style={{marginBottom:20}}>Manage projects, budgets, complaints, and contractor activities</p>
      <div className="stats-grid">{[["Total Budget",`₹${(totalBudget/1e5).toFixed(0)}L`,`${pct}% utilized`,"accent"],["Active Projects",projects.filter(p=>p.status==="In Progress").length,"in progress","green"],["Open Complaints",complaints.filter(c=>c.status==="Open").length,"pending review","red"],["Pending Bids",bids.filter(b=>b.status==="Pending").length,"awaiting decision","blue"]].map(([l,v,s,c])=>(
        <div key={l} className={`stat-card ${c}`}><div className="label">{l}</div><div className="value">{v}</div><div className="sub">{s}</div></div>
      ))}</div>
      <div className="card mb-24">
        <div className="flex-between" style={{marginBottom:16}}>
          <div className="card-title" style={{marginBottom:0}}>Project Tracker</div>
          <div style={{display:"flex",gap:10}}>
            <select className="form-select" style={{width:"auto"}} value={filterStatus} onChange={e=>setFilterStatus(e.target.value)}>
              {["All","In Progress","Tendered","Approved","Completed"].map(s=><option key={s}>{s}</option>)}
            </select>
            <button className="btn btn-primary btn-sm" onClick={()=>setShowNewProject(true)}>+ New Project</button>
          </div>
        </div>
        <div className="table-wrap"><table><thead><tr><th>Title</th><th>Ward</th><th>Budget</th><th>Spent</th><th>Progress</th><th>Contractor</th><th>Status</th></tr></thead><tbody>
          {filtered.map(p=>(
            <tr key={p.id}><td style={{fontWeight:600,maxWidth:200}}>{p.title}</td><td className="text-muted text-sm">{p.ward}</td><td style={{fontWeight:600}}>₹{(p.budget/1e5).toFixed(1)}L</td><td style={{color:"var(--warn)"}}>₹{(p.spent/1e5).toFixed(1)}L</td>
            <td style={{minWidth:110}}><div style={{display:"flex",alignItems:"center",gap:8}}><div className="progress-bar" style={{flex:1}}><div className="progress-fill" style={{width:`${getProgress(p.id)}%`}} /></div><span style={{fontSize:11,fontWeight:600,color:"var(--text-muted)",minWidth:28}}>{getProgress(p.id)}%</span></div></td>
            <td style={{fontSize:12,color:"var(--text-muted)"}}>{p.contractor||<span style={{color:"var(--danger)",fontWeight:600}}>Unassigned</span>}</td>
            <td><span className={`badge ${p.status==="Completed"?"badge-success":p.status==="In Progress"?"badge-warn":p.status==="Tendered"?"badge-info":"badge-neutral"}`}>{p.status}</span></td></tr>
          ))}
        </tbody></table></div>
      </div>
      <div className="grid-2 mb-24">
        <div className="card"><div className="card-title">Monthly Budget</div><div style={{height:200,position:"relative"}}><ChartMonthly 
  labels={budgetMonths}
  total={budgetData}
  resolved={spentData}
/></div></div>
        <div className="card"><div className="card-title">Recent Complaints</div>
          {complaints.slice(0,4).map(c=>(
            <div key={c.id} style={{padding:"10px 0",borderBottom:"1px solid var(--border)",display:"flex",alignItems:"flex-start",gap:10}}>
              <span className={`badge ${c.priority==="High"?"badge-danger":"badge-warn"}`} style={{flexShrink:0,marginTop:2}}>{c.priority}</span>
              <div style={{flex:1}}><div style={{fontSize:13,fontWeight:600}}>{c.title}</div><div style={{fontSize:11.5,color:"var(--text-muted)"}}>{c.ward} · 
                {c.date
  ? (c.date.toDate
      ? c.date.toDate().toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata"
        })
      : new Date(c.date).toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata"
        }))
  : "N/A"}
  </div></div>
              <span className={`badge ${
  c.status === "Resolved" ? "badge-success" :
  c.status === "Rejected" ? "badge-danger" :
  c.status === "In Review" ? "badge-warn" :
  "badge-neutral"
}`}>
  {c.status}
</span>
            </div>
          ))}
        </div>
      </div>
      {showNewProject&&(
        <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&setShowNewProject(false)}>
          <div className="modal-box">
            <div className="modal-title">Create New Project</div>
            <div className="form-group"><label className="form-label">Project Title *</label><input className="form-input" value={newProject.title} onChange={e=>setNewProject(p=>({...p,title:e.target.value}))} placeholder="e.g. Road Widening Phase 3" /></div>
            <div className="grid-2" style={{gap:12}}>
              <div className="form-group"><label className="form-label">Ward / Area</label><input className="form-input" value={newProject.ward} onChange={e=>setNewProject(p=>({...p,ward:e.target.value}))} placeholder="e.g. Sector 12" /></div>
              <div className="form-group"><label className="form-label">Category</label><select className="form-select" value={newProject.category} onChange={e=>setNewProject(p=>({...p,category:e.target.value}))}>{["Road","Drainage","Park","Electricity","Sanitation","Water","Building"].map(c=><option key={c}>{c}</option>)}</select></div>
            </div>
            <div className="grid-2" style={{gap:12}}>
              <div className="form-group"><label className="form-label">Budget (₹ Lakhs) *</label><input className="form-input" type="number" value={newProject.budget} onChange={e=>setNewProject(p=>({...p,budget:e.target.value}))} placeholder="e.g. 15" /></div>
              <div className="form-group"><label className="form-label">Target End Date</label><input className="form-input" type="date" value={newProject.endDate} onChange={e=>setNewProject(p=>({...p,endDate:e.target.value}))} /></div>
            </div>
            <div style={{display:"flex",gap:10}}><button className="btn btn-primary" onClick={addProject}>Create Project</button><button className="btn btn-outline" onClick={()=>setShowNewProject(false)}>Cancel</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
