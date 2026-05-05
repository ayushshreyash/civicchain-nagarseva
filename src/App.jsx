import { useState } from "react";
import { useEffect } from "react";
import { BrowserRouter, Routes, Route, useNavigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Sidebar from "./components/Sidebar";
import Chatbot from "./components/Chatbot";
import LoginPage from "./pages/LoginPage";
import PublicDashboard from "./pages/PublicDashboard";
import CitizenDashboard from "./pages/CitizenDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import ContractorDashboard from "./pages/ContractorDashboard";
import BlockchainPage from "./pages/BlockchainPage";
import ProjectMap from "./components/ProjectMap";
import "./App.css";

function Topbar({ page, role }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const titles = { dashboard:"Dashboard",overview:"Public Overview",map:"Project Map",stats:"Analytics",complaints:"Complaints",ideas:"Project Ideas",projects:"Projects",budget:"Budget Management",bids:"Bidding Portal",upload:"Upload & AI Analysis",blockchain:"Blockchain Ledger" };
  const badgeClass = { citizen:"badge-citizen",admin:"badge-admin",contractor:"badge-contractor",public:"badge-public" };
  
  return (
    <div className="topbar">
      <div className="topbar-title">{titles[page]||"CivicChain NagarSeva"}</div>
      <span className={`topbar-badge ${badgeClass[role]||"badge-public"}`}>{role}</span>
      {!user && (
  <button
    onClick={() => navigate("/login")}
    style={{
      fontSize: 12.5,
      fontWeight: 600,
      color: "var(--primary)",
      border: "none",
      background: "none",
      cursor: "pointer"
    }}
  >
    Sign In →
  </button>
)}
    </div>
  );
}

function AppLayout() {
  const { user, loading } = useAuth();
  const [page, setPage] = useState("overview");
  const [goLogin, setGoLogin] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
  if (goLogin && !user) {
    navigate("/login");
  }
}, [goLogin, user, navigate]);

  if (loading) return (
    <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:"100vh",background:"var(--bg)"}}>
      <div style={{textAlign:"center"}}>
        <div style={{width:40,height:40,border:"3px solid var(--primary-light)",borderTop:"3px solid var(--primary)",borderRadius:"50%",animation:"spin 0.8s linear infinite",margin:"0 auto 16px"}}/>
        <p style={{color:"var(--text-muted)",fontFamily:"Syne,sans-serif",fontWeight:600,fontSize:14}}>CivicChain NagarSeva</p>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    </div>
  );





  const role = user?.role || "public";

  const renderPage = () => {
    if (page==="blockchain") return <BlockchainPage />;
    if (role==="citizen") return <CitizenDashboard activePage={page} />;
    if (role==="admin") return <AdminDashboard activePage={page} />;
    if (role==="contractor") return <ContractorDashboard activePage={page} />;
    if (page==="map") return (
      <div>
        <h2 style={{fontSize:18,fontWeight:800,marginBottom:4}}>Live Project Map</h2>
        <p className="text-muted" style={{marginBottom:20}}>Explore all active infrastructure works across your city</p>
        <div className="card"><ProjectMap height={540} /></div>
      </div>
    );
    return <PublicDashboard setPage={setPage} />;
  };

  return (
    <div className="app-shell">
      <Sidebar activePage={page} setPage={setPage} />
      <div className="main-content">
        <Topbar page={page} role={role} />
        <div className="page-body">{renderPage()}</div>
      </div>
      <Chatbot />
      {!user && (
        <div style={{position:"fixed",bottom:0,left:"var(--sidebar-w)",right:0,background:"var(--primary-dark)",color:"#fff",padding:"10px 24px",display:"flex",alignItems:"center",justifyContent:"space-between",zIndex:90,fontSize:13}}>
          <span>Browsing as guest — sign in to file complaints, submit ideas, or manage projects.</span>
          <button className="btn btn-accent btn-sm" onClick={()=>setGoLogin(true)}>Sign In / Register →</button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<AppLayout />} />
          <Route path="/public" element={<PublicDashboard setPage={() => {}} />} />
          <Route path="/login" element={<LoginPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}