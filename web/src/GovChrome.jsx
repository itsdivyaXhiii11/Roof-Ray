import { useEffect, useState } from "react";

const NAV = [
  { label: "Home", view: "home" },
  { label: "Solar Estimate", view: "estimate" },
  { label: "3D Visualiser", view: "solar3d" },
  { label: "Monitoring", view: "monitoring" },
  { label: "Simulation", view: "monitorsim" },
  { label: "Battery", view: "battery" },
  { label: "SolarShare", view: "solarshare" },
  { label: "Fault Detection", view: "fault" },
  { label: "Subsidies", view: "subsidies" },
];

/* ------------------------------ Login Modal ------------------------------ */
const USERS_KEY = "roofray_users";
const SESSION_KEY = "roofray_session";

function getUsers() {
  try { return JSON.parse(localStorage.getItem(USERS_KEY) || "{}"); } catch { return {}; }
}
function saveUsers(u) { localStorage.setItem(USERS_KEY, JSON.stringify(u)); }

export function useSession() {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); } catch { return null; }
  });
  const login = (email, displayName) => {
    const users = getUsers();
    const record = users[email];
    const name = displayName || record?.name || email.split("@")[0];
    const u = { email, name };
    localStorage.setItem(SESSION_KEY, JSON.stringify(u));
    setUser(u);
  };
  const logout = () => {
    localStorage.removeItem(SESSION_KEY);
    setUser(null);
  };
  return { user, login, logout };
}

/* ------------------------------ SiteHeader ------------------------------ */
export function SiteHeader({ view, onNavigate, session, onLogin, onLoginOpen }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="rr-header">
      <div className="rr-header-in">
        <button className="rr-brand" onClick={() => onNavigate("home")} aria-label="RoofRay home">
          <img src="/logo.png" alt="RoofRay" className="rr-brand-logo" />
        </button>

        <nav className="rr-nav">
          {NAV.map((item) => (
            <button key={item.view} className={view === item.view ? "on" : ""}
              aria-current={view === item.view ? "page" : undefined}
              onClick={() => onNavigate(item.view)}>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="rr-actions">
          {session ? (
            <div className="rr-user-menu">
              <div className="rr-user-avatar">{session.name[0]?.toUpperCase()}</div>
              <span className="rr-user-name">{session.name}</span>
              <button className="rr-signout" onClick={() => onLogin(null)}>Sign out</button>
            </div>
          ) : (
            <button className="rr-signin" onClick={() => onLoginOpen(true)}>Sign in</button>
          )}
        </div>

        <button className="rr-burger" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Menu">
          <span /><span /><span />
        </button>
      </div>

      {mobileOpen && (
        <div className="rr-mobile">
          {NAV.map((item) => (
            <button key={item.view} className={view === item.view ? "on" : ""}
              aria-current={view === item.view ? "page" : undefined}
              onClick={() => { onNavigate(item.view); setMobileOpen(false); }}>
              {item.label}
            </button>
          ))}
          {session ? (
            <div className="rr-mobile-user">
              <div className="rr-mobile-user-avatar">{session.name[0]?.toUpperCase()}</div>
              <span className="rr-mobile-user-name">{session.name}</span>
              <button className="rr-signout" onClick={() => onLogin(null)}>Sign out</button>
            </div>
          ) : (
            <button className="rr-signin-mobile" onClick={() => { onLoginOpen(true); setMobileOpen(false); }}>Sign in</button>
          )}
        </div>
      )}
    </header>
  );
}

/* ------------------------------ SiteFooter ------------------------------ */
export function SiteFooter({ onNavigate }) {
  return (
    <footer className="rr-footer">
      <div className="rr-footer-in">
        <div className="rr-footer-brand">
          <div className="rr-footer-lockup">
            <span className="rr-footer-logo-chip">
              <img src="/logo.png" alt="RoofRay" className="rr-footer-logo" />
            </span>
          </div>
          <p>
            Your personal rooftop solar companion. Clear numbers, transparent
            assumptions, and zero pressure — just honest estimates for your home.
          </p>
          <span className="rr-footer-note">Independent · Transparent · Indian</span>
        </div>
        <div className="rr-footer-col">
          <h4>Tools</h4>
          <div className="rr-footer-links-grid">
            <button onClick={() => onNavigate("home")}>Home</button>
            <button onClick={() => onNavigate("estimate")}>Solar Estimate</button>
            <button onClick={() => onNavigate("solar3d")}>3D Visualiser</button>
            <button onClick={() => onNavigate("monitoring")}>Monitoring</button>
            <button onClick={() => onNavigate("monitorsim")}>Simulation</button>
            <button onClick={() => onNavigate("battery")}>Battery Optimizer</button>
            <button onClick={() => onNavigate("solarshare")}>SolarShare</button>
            <button onClick={() => onNavigate("fault")}>Fault Detection</button>
            <button onClick={() => onNavigate("subsidies")}>Subsidies</button>
          </div>
        </div>
        <div className="rr-footer-col">
          <h4>Resources</h4>
          <a href="https://pmsuryaghar.gov.in" target="_blank" rel="noopener noreferrer">PM Surya Ghar Portal</a>
          <a href="https://re.jrc.ec.europa.eu/pvg_tools/en/" target="_blank" rel="noopener noreferrer">PVGIS Data</a>
          <a href="https://www.cea.nic.in" target="_blank" rel="noopener noreferrer">CEA India</a>
        </div>
        <div className="rr-footer-col">
          <h4>Legal</h4>
          <span style={{ color: "#c4d4ca", fontSize: 14, display: "block", marginBottom: 10 }}>
            Estimates only — not financial advice.
          </span>
          <span style={{ color: "#7d9e8c", fontSize: 13, display: "block" }}>
            Verify all figures with registered installers.
          </span>
        </div>
      </div>
      <div className="rr-footer-base">
        <span>© 2026 RoofRay — Solar estimates, made clear.</span>
        <span>Built for Indian rooftops · Powered by PVGIS data</span>
      </div>
    </footer>
  );
}

/* ------------------------------ LoginModal ------------------------------ */
export function LoginModal({ open, onClose, onLogin }) {
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!open) { setEmail(""); setName(""); setErr(""); setMode("signin"); }
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) { setErr("Enter a valid email address."); return; }
    if (mode === "signup" && !name.trim()) { setErr("Enter your name."); return; }
    const users = getUsers();
    if (mode === "signup") { users[email] = { name: name.trim() }; saveUsers(users); }
    else if (!users[email]) { users[email] = { name: email.split("@")[0] }; saveUsers(users); }
    onLogin(email, name.trim() || undefined);
    onClose();
  };

  return (
    <div className="rr-modal-back" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="rr-modal">
        <button className="rr-modal-close" onClick={onClose}>×</button>
        <div className="rr-modal-head">
          <h2>{mode === "signin" ? "Welcome back" : "Get started"}</h2>
          <p>{mode === "signin" ? "Sign in to save your estimates and track progress." : "Create your free account to save solar estimates."}</p>
        </div>
        <form className="rr-modal-form" onSubmit={handleSubmit}>
          {mode === "signup" && (
            <label className="gov-field">
              <span>Name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoFocus />
            </label>
          )}
          <label className="gov-field">
            <span>Email</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoFocus={mode === "signin"} />
          </label>
          {err && <p className="gov-error" style={{ margin: 0 }}>{err}</p>}
          <button type="submit" className="gov-btn rr-modal-btn">
            {mode === "signin" ? "Sign in" : "Create account"}
          </button>
        </form>
        <p className="rr-modal-switch">
          {mode === "signin" ? "Don't have an account?" : "Already have an account?"}
          <button type="button" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setErr(""); }}>
            {mode === "signin" ? "Create one" : "Sign in"}
          </button>
        </p>
        <p className="rr-modal-note">No password needed — just your email. Data stays in your browser for now.</p>
      </div>
    </div>
  );
}