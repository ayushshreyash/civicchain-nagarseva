import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase/config";




export default function LoginPage() {
  const { loginWithEmail, loginWithGoogle } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({
  citizens: 0,
  contractors: 0,
  budget: 0
});
  const navigate = useNavigate();
  useEffect(() => {
  const fetchStats = async () => {
    try {
      // USERS
      const usersSnap = await getDocs(collection(db, "users"));

      let citizens = 0;
      let contractors = 0;

      usersSnap.forEach(doc => {
        const data = doc.data();

        if (data.role === "citizen") citizens++;
        if (data.role === "contractor") contractors++;
      });

      // PROJECTS
      const projectsSnap = await getDocs(collection(db, "projects"));

      let totalBudget = 0;

      projectsSnap.forEach(doc => {
        const data = doc.data();
        totalBudget += data.budget || 0;
      });

      setStats({
        citizens,
        contractors,
        budget: totalBudget
      });

      console.log("STATS:", citizens, contractors, totalBudget);

    } catch (err) {
      console.error("Stats error:", err);
    }
  };

  fetchStats();
}, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
  await loginWithEmail(email, password);

  navigate("/"); 

} catch (err) {
  setError(err.message);
}
    setLoading(false);
  };

  const handleGoogle = async () => {
    setError("");
    setLoading(true);
    try {
      await loginWithGoogle();

      navigate("/"); 
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  };

  
  return (
    <div className="login-page">
      <div className="login-left">
        <h1>Transparent<br />Governance<br />for <span>Every Ward</span></h1>
        <p>CivicChain-NagarSeva digitizes municipal project management with blockchain transparency, AI analysis, and real-time citizen engagement.</p>
        <div className="login-features">
          {[
            "Blockchain-verified project records",
            "AI-powered image analysis for site surveys",
            "Real-time budget & progress tracking",
            "Citizen complaints & idea portal",
            "Contractor bidding & transparency",
            "Geotag-enabled progress reporting",
          ].map(f => (
            <div key={f} className="login-feature">
              <div className="login-feature-dot" />
              {f}
            </div>
          ))}
        </div>

        <div style={{ marginTop: 48, display: "flex", gap: 20 }}>
          { [
  [stats.citizens, "Citizens"],
  [stats.contractors, "Contractors"],
  [ `₹${(stats.budget / 100000).toFixed(1)}L`, "Tracked"]].map(([v, l]) => (
            <div key={l}>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#fff", fontFamily: "Syne, sans-serif" }}>{v}</div>
              <div style={{ fontSize: 11, color: "rgba(255,255,255,0.45)", textTransform: "uppercase", letterSpacing: "0.5px" }}>{l}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="login-right">
        <div className="login-box">
          <h2>Welcome back</h2>
          <p className="sub">Sign in to your CivicChain account</p>

          <button className="google-btn" onClick={handleGoogle} disabled={loading}>
            <svg width="18" height="18" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continue with Google
          </button>

          <div className="divider"><span>or sign in with email</span></div>

          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label className="form-label">Email address</label>
              <input className="form-input" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required />
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <input className="form-input" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required />
            </div>
            {error && (
              <div style={{ background: "var(--danger-light)", color: "var(--danger)", padding: "8px 12px", borderRadius: 6, fontSize: 12.5, marginBottom: 14 }}>
                {error}
              </div>
            )}
            <button className="btn btn-primary" type="submit" disabled={loading} style={{ width: "100%", justifyContent: "center", padding: "11px" }}>
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          

          <p style={{ marginTop: 20, fontSize: 11.5, color: "var(--text-muted)", textAlign: "center" }}>
            Public access available without login.{" "}
            <span style={{ color: "var(--primary)", cursor: "pointer", fontWeight: 600 }} onClick={() => navigate("/public")}>
              Browse as Guest →
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
