import { useAuth } from "../context/AuthContext";

const NAV_ITEMS = {
  public: [
    { icon: "home", label: "Overview", page: "overview" },
    { icon: "map", label: "Project Map", page: "map" },
    { icon: "bar-chart", label: "Live Stats", page: "stats" },
  ],
  citizen: [
    { icon: "home", label: "Dashboard", page: "dashboard" },
    { icon: "alert-circle", label: "My Complaints", page: "complaints" },
    { icon: "lightbulb", label: "Project Ideas", page: "ideas" },
    { icon: "map", label: "Project Map", page: "map" },
    { icon: "camera", label: "Upload Evidence", page: "upload" },
    { icon: "bar-chart", label: "Live Stats", page: "stats" },
  ],
  admin: [
    { icon: "home", label: "Dashboard", page: "dashboard" },
    { icon: "folder", label: "Projects", page: "projects" },
    { icon: "dollar-sign", label: "Budget Mgmt", page: "budget" },
    { icon: "users", label: "Complaints", page: "complaints" },
    { icon: "lightbulb", label: "Project Ideas", page: "ideas" },
    { icon: "map", label: "Project Map", page: "map" },
    { icon: "camera", label: "Image Analysis", page: "upload" },
    { icon: "bar-chart", label: "Analytics", page: "stats" },
    { icon: "zap", label: "Blockchain", page: "blockchain" },
  ],
  contractor: [
    { icon: "home", label: "Dashboard", page: "dashboard" },
    { icon: "briefcase", label: "My Projects", page: "projects" },
    { icon: "dollar-sign", label: "Bidding", page: "bids" },
    { icon: "map", label: "Project Map", page: "map" },
    { icon: "camera", label: "Progress Report", page: "upload" },
    { icon: "zap", label: "Blockchain", page: "blockchain" },
  ],
};

function Icon({ name }) {
  const icons = {
    home: <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />,
    map: (
      <>
        <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" />
        <line x1="8" y1="2" x2="8" y2="18" />
        <line x1="16" y1="6" x2="16" y2="22" />
      </>
    ),
    "bar-chart": (
      <>
        <line x1="18" y1="20" x2="18" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" />
      </>
    ),
    "alert-circle": (
      <>
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
      </>
    ),
    lightbulb: (
      <>
        <path d="M9 18h6" />
        <path d="M10 22h4" />
      </>
    ),
    camera: (
      <>
        <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" />
        <circle cx="12" cy="13" r="4" />
      </>
    ),
    folder: <path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z" />,
    "dollar-sign": (
      <>
        <line x1="12" y1="1" x2="12" y2="23" />
        <path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
      </>
    ),
    users: <circle cx="9" cy="7" r="4" />,
    briefcase: <rect x="2" y="7" width="20" height="14" rx="2" />,
    zap: <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />,
    "log-out": (
      <>
        <polyline points="16 17 21 12 16 7" />
        <line x1="21" y1="12" x2="9" y2="12" />
      </>
    ),
  };

  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      style={{ flexShrink: 0 }}
    >
      {icons[name] || icons.home}
    </svg>
  );
}

export default function Sidebar({ activePage, setPage }) {
  const { user, logout } = useAuth();
  const role = user?.role || "public";
  const items = NAV_ITEMS[role] || NAV_ITEMS.public;

  return (
    <div className="sidebar">
      <div className="sidebar-logo">
        <h1>CivicChain<span>.</span></h1>
        <p>NagarSeva Platform</p>
      </div>

      {/* NAV ITEMS */}
      <nav className="sidebar-nav">
        <div className="nav-section-label">Navigation</div>

        {items.map(item => (
          <button
            key={item.page}
            className={`nav-item ${activePage === item.page ? "active" : ""}`}
            onClick={() => setPage(item.page)}
          >
            <Icon name={item.icon} />
            {item.label}
          </button>
        ))}
      </nav>

      {/* USER INFO */}
      <div className="sidebar-user">
        <div className="avatar">{user?.avatar || "?"}</div>
        <div className="sidebar-user-info">
          <div className="name">{user?.name || "Guest"}</div>
          <div className="role">{role}</div>
        </div>
      </div>

      {/* SIGN OUT BELOW ROLE */}
      {user && (
        <div style={{ padding: "8px 12px 16px" }}>
          <button
            onClick={logout}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "8px 12px",
              borderRadius: 8,
              background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.15)",
              color: "#f87171",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
              whiteSpace: "nowrap"
            }}
          >
            <Icon name="log-out" />
            Sign Out
          </button>
        </div>
      )}
    </div>
  );
}