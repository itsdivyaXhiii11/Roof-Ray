import { useEffect, useMemo, useState } from "react";
import App from "./App";
import Solar3DApp from "./Solar3DApp";
import SolarShareApp from "./solarshare/SolarShareApp";
import ChatWidget from "./ChatWidget";
import SolarMonitorSim from "./SolarMonitorSim";
import { SiteFooter, SiteHeader, LoginModal, useSession } from "./GovChrome";
import {
  Bar, BarChart, CartesianGrid, ResponsiveContainer,
  Tooltip, XAxis, YAxis, Legend,
} from "recharts";
import "./gov.css";
import "./solar3d.css";
import "./chat-widget.css";
import "./SolarMonitorSim.css";

const VIEWS = new Set([
  "home", "estimate", "solar3d", "solarshare",
  "monitoring", "battery", "fault", "subsidies", "monitorsim",
]);

function viewFromHash() {
  const next = window.location.hash.replace("#", "");
  if (VIEWS.has(next)) return next;
  return "home";
}

const VIEW_TITLES = {
  home: "RoofRay — Independent rooftop solar estimates",
  estimate: "Solar Estimate · RoofRay",
  solar3d: "3D Visualiser · RoofRay",
  solarshare: "SolarShare · RoofRay",
  monitoring: "Live Monitoring · RoofRay",
  monitorsim: "Solar Monitor Simulation · RoofRay",
  battery: "Battery Optimizer · RoofRay",
  fault: "Fault Detection & Service · RoofRay",
  subsidies: "Subsidies & Schemes · RoofRay",
};

export default function Root() {
  const [view, setView] = useState(viewFromHash);
  const { user, login, logout } = useSession();
  const [loginOpen, setLoginOpen] = useState(false);

  useEffect(() => {
    document.title = VIEW_TITLES[view] || VIEW_TITLES.home;
  }, [view]);

  useEffect(() => {
    const onHashChange = () => {
      setView(viewFromHash());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const navigate = (nextView) => {
    setView(nextView);
    window.scrollTo(0, 0);
    const hash = nextView === "home" ? "" : `#${nextView}`;
    if (window.location.hash !== hash) {
      window.history.replaceState(null, "", hash || window.location.pathname + window.location.search);
    }
  };

  const handleLogin = (email, displayName) => {
    if (email) login(email, displayName);
    else logout();
  };

  const isSolar3D = view === "solar3d";
  const isSolarShare = view === "solarshare";
  const isSpecial = isSolar3D || isSolarShare;

  return (
    <div className="gov-root">
      <SiteHeader view={view} onNavigate={navigate} session={user} onLogin={handleLogin} onLoginOpen={setLoginOpen} />

      {isSolar3D ? (
        <div className="gov-main gov-main-full">
          <Solar3DApp />
        </div>
      ) : isSolarShare ? (
        <div className="gov-main gov-main-full">
          <SolarShareApp />
        </div>
      ) : (
        <div className="gov-main">
          {view === "home" && <HomePage onNavigate={navigate} />}
          {view === "estimate" && <App />}
          {view === "monitorsim" && <SolarMonitorSim />}
          {view === "monitoring" && <MonitoringPage />}
          {view === "battery" && <BatteryPage />}
          {view === "fault" && <FaultDetectionPage />}
          {view === "subsidies" && <SubsidiesPage />}
        </div>
      )}

      <SiteFooter onNavigate={navigate} />

      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} onLogin={handleLogin} />
      {!isSpecial && view !== "home" && <ChatWidget />}
    </div>
  );
}

/* ==============================
   HOME PAGE – Full Feature Hub
   ============================== */
function HomePage({ onNavigate }) {
  return (
    <>
    <section className="home-video-hero">
      <video
        className="home-video"
        src="/hero-video.mp4"
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
      >
        Your browser does not support the video tag.
      </video>

      <div className="home-video-overlay">
        <span className="home-video-eyebrow">RoofRay · Independent solar estimates</span>
        <h1>Sunlight,<br />made simple.</h1>
        <p>See your roof's solar potential, savings and payback — no signup needed.</p>
        <button className="home-video-cta" onClick={() => onNavigate("estimate")}>
          Get your solar estimate
        </button>
      </div>
    </section>

    <section className="home-how-it-works">
      <div className="home-how-scroll">
        <img
          src="/how-it-works.jpg"
          alt="How RoofRay works: location analysis, weather, roof area, shading, solar potential, cost, battery, prediction, sizing, usage, subsidies, savings, simulator, AI chat and community solar"
        />
      </div>
      <p className="home-how-hint">Swipe to explore the full flow</p>
    </section>
    </>
  );
}

/* ==============================
   MONITORING PAGE
   ============================== */
function MonitoringPage() {
  const [timeframe, setTimeframe] = useState("day");

  // Stable demo series (no random values, so the chart doesn't jump on re-render)
  const hours = useMemo(() => Array.from({ length: 24 }, (_, i) => {
    const solar = Math.max(0, Math.sin(((i - 6) / 12) * Math.PI)) * 2.9 + 0.1;
    const use = 0.6 + Math.abs(Math.sin(i / 2.6)) * 1.3;
    return {
      time: `${String(i).padStart(2, "0")}:00`,
      gen: +solar.toFixed(2),
      use: +use.toFixed(2),
    };
  }), []);

  const todayGen = 24.7;
  const todayUse = 18.2;
  const todayExport = 6.5;
  const totalGen = 8420;
  const totalSavings = 58940;
  const co2Saved = 6.9;

  return (
    <div className="gov-page">
      <div style={{
        display: "flex", justifyContent: "space-between", alignItems: "flex-start",
        gap: 16, flexWrap: "wrap", marginBottom: 24,
      }}>
        <div>
          <div className="gov-page-title" style={{ fontSize: 28, marginBottom: 4 }}>
            Real-Time Monitoring
          </div>
          <p className="gov-page-sub" style={{ margin: 0 }}>
            Live solar generation, consumption & savings
          </p>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          {["day", "week", "month", "year"].map((t) => (
            <button key={t}
              onClick={() => setTimeframe(t)}
              style={{
                padding: "6px 14px", borderRadius: 8, fontSize: 13,
                border: `1.5px solid ${timeframe === t ? "var(--rr-sky)" : "var(--rr-outline)"}`,
                background: timeframe === t ? "var(--rr-sky-soft)" : "transparent",
                color: timeframe === t ? "var(--rr-sky)" : "var(--rr-muted)",
                fontWeight: timeframe === t ? 600 : 400,
                cursor: "pointer", fontFamily: "inherit",
              }}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Live Status */}
      <div style={{
        background: "linear-gradient(135deg, #0a2a1a, #14452f)",
        borderRadius: 16, padding: "24px 28px", marginBottom: 20,
        color: "#fff", display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
        gap: 20,
      }}>
        <div>
          <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 4 }}>CURRENT STATUS</div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{
              width: 10, height: 10, borderRadius: "50%",
              background: "#34d399", display: "inline-block",
              animation: "pulse 2s infinite",
            }} />
            <span style={{ fontSize: 16, fontWeight: 600 }}>System Active</span>
          </div>
        </div>
        <div>
          <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 4 }}>GENERATING NOW</div>
          <div style={{ fontSize: 22, fontWeight: 700 }}>3.2 kW</div>
        </div>
        <div>
          <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 4 }}>TODAY'S GENERATION</div>
          <div style={{ fontSize: 22, fontWeight: 700 }}>{todayGen} kWh</div>
        </div>
        <div>
          <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 4 }}>TODAY'S USAGE</div>
          <div style={{ fontSize: 22, fontWeight: 700 }}>{todayUse} kWh</div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="rtse-kpis" style={{ marginBottom: 20 }}>
        <div><span>Total generated</span><b>{totalGen.toLocaleString()} kWh</b><small>lifetime</small></div>
        <div><span>Total savings</span><b>₹{totalSavings.toLocaleString()}</b><small>@ ₹7/kWh</small></div>
        <div><span>CO₂ avoided</span><b>{co2Saved} tonnes</b><small>equivalent</small></div>
        <div><span>Exported today</span><b>{todayExport} kWh</b><small>to grid</small></div>
      </div>

      {/* Hourly Chart */}
      <div className="gov-card" style={{ marginBottom: 20 }}>
        <h3>Today's Generation vs Consumption</h3>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={hours}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="time" tick={{ fontSize: 11 }} interval={3} />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="gen" name="Solar generation (kWh)" fill="#e8912a" />
            <Bar dataKey="use" name="Consumption (kWh)" fill="#2d6a4f" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Stats Grid */}
      <div className="rtse-panels">
        <div className="gov-card">
          <h3>Monthly Performance</h3>
          <div style={{ fontSize: 30, fontWeight: 700, color: "var(--rr-forest)" }}>
            720 kWh
          </div>
          <p style={{ margin: "4px 0 18px" }}>
            This month's generation
            <span style={{ color: "var(--rr-leaf)", marginLeft: 8, fontWeight: 600 }}>↑ 12%</span>
            <span style={{ color: "var(--rr-dim)" }}> vs last month</span>
          </p>
          <div className="mon-metrics">
            <div>
              <span>Best day</span>
              <b>26.4 kWh</b>
            </div>
            <div>
              <span>Daily average</span>
              <b>23.2 kWh</b>
            </div>
            <div>
              <span>Peak output</span>
              <b>3.2 kW</b>
            </div>
          </div>
        </div>
        <div className="gov-card">
          <h3>System Health</h3>
          <div className="mon-health">
            {[
              { label: "Inverter", status: "Online", pct: 100 },
              { label: "Panels", status: "Clean", pct: 98 },
              { label: "Battery", status: "78% charged", pct: 78 },
              { label: "Grid connection", status: "Active", pct: 100 },
            ].map((item) => (
              <div key={item.label} className="mon-health-row">
                <div className="mon-health-top">
                  <span>{item.label}</span>
                  <span className="mon-health-status">
                    <i aria-hidden="true" />
                    {item.status}
                  </span>
                </div>
                <div className="mon-health-track">
                  <div style={{ width: `${item.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className="gov-disclaimer">
        Monitoring data is for demo purposes. Connect your actual inverter for real-time tracking.
      </p>
    </div>
  );
}

/* ==============================
   BATTERY OPTIMIZER PAGE
   ============================== */
function BatteryPage() {
  const [batterySize, setBatterySize] = useState(5);
  const [solarSize, setSolarSize] = useState(3);

  const batteryCost = batterySize * 30000;
  const dailyStorage = batterySize * 0.9;
  const nightUsage = 8;
  const selfSufficiency = Math.min(100, Math.round((dailyStorage / nightUsage) * 100));
  const gridDepend = 100 - selfSufficiency;
  const monthlySaving = Math.round(batterySize * 180);
  const paybackYears = (batteryCost / (monthlySaving * 12)).toFixed(1);

  return (
    <div className="gov-page">
      <div className="gov-page-title" style={{ fontSize: 28, marginBottom: 4 }}>
        Battery Optimizer
      </div>
      <p className="gov-page-sub">
        Size a home battery, see how much grid power it can offset, and understand the payback.
      </p>

      <div className="rtse-panels" style={{ marginBottom: 20 }}>
        <div className="gov-card">
          <h3>Battery Size</h3>
          <div style={{ fontSize: 36, fontWeight: 700, color: "var(--rr-forest)" }}>
            {batterySize} kWh
          </div>
          <input type="range" min="2" max="20" step="1"
            value={batterySize}
            onChange={(e) => setBatterySize(+e.target.value)}
            style={{ width: "100%", marginTop: 8, accentColor: "var(--rr-amber)" }}
          />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--rr-dim)" }}>
            <span>2 kWh</span>
            <span>20 kWh</span>
          </div>
        </div>
        <div className="gov-card">
          <h3>Solar System Size</h3>
          <div style={{ fontSize: 36, fontWeight: 700, color: "var(--rr-forest)" }}>
            {solarSize} kW
          </div>
          <input type="range" min="1" max="10" step="0.5"
            value={solarSize}
            onChange={(e) => setSolarSize(+e.target.value)}
            style={{ width: "100%", marginTop: 8, accentColor: "var(--rr-amber)" }}
          />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--rr-dim)" }}>
            <span>1 kW</span>
            <span>10 kW</span>
          </div>
        </div>
      </div>

      <div className="rtse-kpis" style={{ marginBottom: 20 }}>
        <div><span>Battery cost</span><b>₹{batteryCost.toLocaleString()}</b></div>
        <div><span>Self-sufficiency</span><b>{selfSufficiency}%</b><small>reduced grid dependence</small></div>
        <div><span>Grid dependence</span><b>{gridDepend}%</b></div>
        <div><span>Monthly saving</span><b>₹{monthlySaving.toLocaleString()}</b></div>
        <div><span>Payback</span><b>{paybackYears} yrs</b></div>
        <div><span>Usable storage</span><b>{dailyStorage} kWh</b><small>90% DoD</small></div>
      </div>

      <div className="gov-card" style={{ marginBottom: 20 }}>
        <h3>Energy Flow</h3>
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "center",
          gap: 24, padding: "20px 0", flexWrap: "wrap",
        }}>
          {[
            { label: "Solar Panels", icon: "☀️", value: `${solarSize} kW`, color: "#e8912a" },
            { label: "Battery Storage", icon: "🔋", value: `${batterySize} kWh`, color: "#2f7d63" },
            { label: "Home Usage", icon: "🏠", value: `${nightUsage} kWh/night`, color: "#2d6a4f" },
            { label: "Grid Export", icon: "⚡", value: `${gridDepend}%`, color: "#b45309" },
          ].map((item) => (
            <div key={item.label} style={{
              textAlign: "center", padding: 16,
              background: "rgba(247,246,242,0.8)",
              borderRadius: 12, border: `2px solid ${item.color}20`,
              minWidth: 120,
            }}>
              <div style={{ fontSize: 28, marginBottom: 4 }}>{item.icon}</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: item.color }}>{item.value}</div>
              <div style={{ fontSize: 11, color: "var(--rr-dim)", marginTop: 2 }}>{item.label}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="gov-card">
        <h3>Optimization Tips</h3>
        <ul style={{ color: "var(--rr-muted)", fontSize: 14, lineHeight: 2, paddingLeft: 20 }}>
          <li>Run heavy appliances (washing machine, AC) during peak solar hours (10 AM - 3 PM)</li>
          <li>Set battery to charge during off-peak grid hours if tariff is lower</li>
          <li>A {batterySize}kWh battery covers about {selfSufficiency}% of your nightly usage</li>
          <li>Consider time-of-day tariffs to maximize savings with battery</li>
        </ul>
      </div>

      <p className="gov-disclaimer">
        Battery economics depend on your local tariff structure, usage pattern, and available subsidies.
      </p>
    </div>
  );
}

/* ==============================
   FAULT DETECTION PAGE
   ============================== */
function FaultDetectionPage() {
  const [systemId, setSystemId] = useState("RR-DEMO-001");
  const [scanning, setScanning] = useState(false);
  const [results, setResults] = useState(null);

  const runDiagnostic = () => {
    setScanning(true);
    setTimeout(() => {
      setScanning(false);
      setResults({
        status: "healthy",
        checks: [
          { name: "Inverter", status: "pass", detail: "Operating normally · 97.2% efficiency" },
          { name: "Solar Panels", status: "pass", detail: "All 12 panels generating · 3.1 kW current output" },
          { name: "Battery", status: "warn", detail: "Charge level at 78% · Consider charging during peak sun" },
          { name: "Grid Connection", status: "pass", detail: "Net meter active · Exporting 0.8 kW" },
          { name: "Wiring & Connections", status: "pass", detail: "All connections secure · No voltage drops" },
          { name: "Communication", status: "pass", detail: "WiFi signal strong · Data syncing in real-time" },
        ],
        score: 96,
        message: "Your system is running well! Minor optimization suggested for battery charging schedule.",
      });
    }, 2000);
  };

  const serviceCenters = [
    { name: "SolarTech Solutions", dist: "2.3 km", rating: 4.5, phone: "+91-98765-43210", authorized: true },
    { name: "Green Energy Services", dist: "3.8 km", rating: 4.2, phone: "+91-98765-43211", authorized: true },
    { name: "EcoPower Repairs", dist: "5.1 km", rating: 4.0, phone: "+91-98765-43212", authorized: false },
  ];

  return (
    <div className="gov-page">
      <div className="gov-page-title" style={{ fontSize: 28, marginBottom: 4 }}>
        Fault Detection & Service
      </div>
      <p className="gov-page-sub">
        Run a diagnostic check on your rooftop system and find authorized service support near you.
      </p>

      <div className="gov-card" style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", gap: 16, alignItems: "flex-end", flexWrap: "wrap" }}>
          <div className="gov-field" style={{ flex: 1, minWidth: 200 }}>
            <span>System ID / Consumer No.</span>
            <input value={systemId} onChange={(e) => setSystemId(e.target.value)}
              placeholder="Enter your system ID" />
          </div>
          <button className="gov-btn" onClick={runDiagnostic} disabled={scanning}
            style={{ padding: "10px 24px", height: 44 }}>
            {scanning ? "Running diagnostic…" : "Run diagnostic"}
          </button>
        </div>
      </div>

      {scanning && (
        <div className="gov-card" style={{ textAlign: "center", padding: "40px 32px", marginBottom: 20 }}>
          <div style={{ fontSize: 15, color: "var(--rr-muted)" }}>
            Running full system diagnostic…
          </div>
          <div style={{
            width: "100%", maxWidth: 300, height: 4,
            background: "var(--rr-line)", borderRadius: 2,
            margin: "16px auto 0", overflow: "hidden",
          }}>
            <div style={{
              width: "60%", height: "100%",
              background: "linear-gradient(90deg, var(--rr-leaf), var(--rr-amber))",
              borderRadius: 2,
              animation: "pulse 1.5s ease-in-out infinite",
            }} />
          </div>
        </div>
      )}

      {results && (
        <>
          {/* Overall Status */}
          <div style={{
            background: results.status === "healthy"
              ? "linear-gradient(135deg, #e8f5ee, #f0faf2)"
              : "linear-gradient(135deg, #fef3e2, #fff5e6)",
            borderRadius: 16, padding: "24px 28px", marginBottom: 20,
            border: `1px solid ${results.status === "healthy" ? "var(--rr-leaf-border)" : "var(--rr-amber-border)"}`,
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
              <div style={{
                width: 56, height: 56, borderRadius: "50%",
                background: results.status === "healthy"
                  ? "linear-gradient(135deg, #2d6a4f, #40916c)"
                  : "linear-gradient(135deg, #e8912a, #f59e0b)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 26, color: "#fff", fontWeight: 700,
              }}>
                {results.status === "healthy" ? "✓" : "!"}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 18, fontWeight: 700, color: "var(--rr-forest)" }}>
                  System Health Score: {results.score}/100
                </div>
                <p style={{ margin: "4px 0 0", fontSize: 14, color: "var(--rr-muted)" }}>
                  {results.message}
                </p>
              </div>
            </div>
          </div>

          {/* Check List */}
          <div className="gov-card" style={{ marginBottom: 20 }}>
            <h3>Diagnostic Results</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {results.checks.map((check) => (
                <div key={check.name} style={{
                  display: "flex", alignItems: "center", gap: 12,
                  padding: "12px 16px",
                  background: check.status === "pass"
                    ? "rgba(232,245,238,0.6)"
                    : "rgba(254,243,226,0.6)",
                  borderRadius: 10,
                  border: `1px solid ${
                    check.status === "pass" ? "var(--rr-leaf-border)" : "var(--rr-amber-border)"
                  }`,
                }}>
                  <span style={{
                    fontSize: 14, fontWeight: 700,
                    color: check.status === "pass" ? "var(--rr-leaf)" : "var(--rr-amber)",
                    width: 20, textAlign: "center", flex: "none",
                  }}>
                    {check.status === "pass" ? "✓" : "!"}
                  </span>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14, color: "var(--rr-forest)" }}>
                      {check.name}
                    </div>
                    <div style={{ fontSize: 13, color: "var(--rr-muted)" }}>
                      {check.detail}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Service Centers */}
          <div className="gov-card">
            <h3>Authorized service centres near you</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {serviceCenters.map((sc) => (
                <div key={sc.name} style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  gap: 12, padding: "14px 16px",
                  background: "rgba(247,246,242,0.8)",
                  borderRadius: 10,
                  border: `1px solid ${sc.authorized ? "var(--rr-leaf-border)" : "var(--rr-line)"}`,
                  flexWrap: "wrap",
                }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ fontWeight: 600, fontSize: 14, color: "var(--rr-forest)" }}>
                        {sc.name}
                      </span>
                      {sc.authorized && (
                        <span style={{
                          fontSize: 10, background: "var(--rr-leaf-soft)",
                          color: "var(--rr-leaf)", padding: "1px 6px",
                          borderRadius: 4, fontWeight: 600,
                        }}>
                          AUTHORIZED
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 13, color: "var(--rr-muted)", marginTop: 2 }}>
                      {sc.dist} · {sc.rating} rating · {sc.phone}
                    </div>
                  </div>
                  <button className="gov-btn" style={{ padding: "8px 16px", fontSize: 13 }}
                    onClick={() => window.open(`tel:${sc.phone}`)}>
                    Call
                  </button>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      <div className="gov-card" style={{ marginTop: 20 }}>
        <h3>What the diagnostic checks</h3>
        <p style={{ margin: "0 0 18px", fontSize: 14, color: "var(--rr-muted)", maxWidth: "68ch" }}>
          A six-point inspection of the equipment, wiring and data connection that keeps your system running safely.
        </p>
        <div className="fault-grid">
          {[
            ["Inverter", "Efficiency and fault codes"],
            ["Solar panels", "Output and soiling"],
            ["Battery", "Charge level and health"],
            ["Grid connection", "Net metering status"],
            ["Wiring", "Connections and voltage"],
            ["Communication", "Monitoring data sync"],
          ].map(([name, detail]) => (
            <div key={name} className="fault-item">
              <span className="fault-check" aria-hidden="true">✓</span>
              <div>
                <b>{name}</b>
                <span>{detail}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <p className="gov-disclaimer">
        Fault detection is for demo purposes. Always consult a certified technician for actual system issues.
      </p>
    </div>
  );
}

/* ==============================
   SUBSIDIES PAGE
   ============================== */
function SubsidiesPage() {
  const [selectedState, setSelectedState] = useState("Karnataka");
  const [selectedDistrict, setSelectedDistrict] = useState("Bengaluru Urban");

  const stateSubsidies = {
    "Karnataka": {
      central: {
        name: "PM Surya Ghar: Muft Bijli Yojana",
        details: "Central subsidy for residential rooftop solar",
        slabs: [
          { upto: "2 kW", amount: "₹30,000" },
          { upto: "3 kW", amount: "₹48,000" },
          { upto: "10 kW", amount: "₹78,000 (max)" },
        ],
      },
      state: {
        name: "Karnataka Solar Policy 2022-27",
        details: "Additional state-level incentives",
        benefits: [
          "Net metering for up to 10 kW",
          "Exemption from electricity tax for solar users",
          "Priority in subsidy disbursement",
        ],
      },
      discom: {
        name: "BESCOM Schemes",
        details: "Bengaluru-specific benefits",
        benefits: [
          "Simplified net meter application online",
          "Subsidy directly credited to bank account",
          "Free system inspection post-installation",
        ],
      },
    },
    "Maharashtra": {
      central: {
        name: "PM Surya Ghar: Muft Bijli Yojana",
        details: "Central subsidy for residential rooftop solar",
        slabs: [
          { upto: "2 kW", amount: "₹30,000" },
          { upto: "3 kW", amount: "₹48,000" },
          { upto: "10 kW", amount: "₹78,000 (max)" },
        ],
      },
      state: {
        name: "Maharashtra Solar Policy",
        details: "State-level solar incentives",
        benefits: [
          "Net metering for residential up to 10 kW",
          "50% subsidy on net meter installation",
          "Solar park development for community solar",
        ],
      },
      discom: {
        name: "MSEDCL / Tata Power / Adani",
        details: "DISCOM-specific benefits",
        benefits: [
          "Online application portal for net metering",
          "Bi-monthly billing with solar adjustment",
          "Dedicated solar helpline",
        ],
      },
    },
  };

  const districts = {
    "Karnataka": ["Bengaluru Urban", "Bengaluru Rural", "Mysuru", "Hubli", "Mangaluru"],
    "Maharashtra": ["Mumbai", "Pune", "Nagpur", "Thane", "Nashik"],
  };

  const current = stateSubsidies[selectedState] || stateSubsidies["Karnataka"];

  return (
    <div className="gov-page">
      <div className="gov-page-title" style={{ fontSize: 28, marginBottom: 4 }}>
        Local Subsidies & Schemes
      </div>
      <p className="gov-page-sub">
        Explore central and state incentives available for residential rooftop solar in your area.
      </p>

      <div className="gov-card" style={{ marginBottom: 20 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div className="gov-field">
            <span>Select State</span>
            <select value={selectedState} onChange={(e) => setSelectedState(e.target.value)}>
              <option>Karnataka</option>
              <option>Maharashtra</option>
            </select>
          </div>
          <div className="gov-field">
            <span>Select District</span>
            <select value={selectedDistrict} onChange={(e) => setSelectedDistrict(e.target.value)}>
              {(districts[selectedState] || []).map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Central Subsidy */}
      <div className="gov-card" style={{ marginBottom: 16, borderLeft: "3px solid var(--rr-sky)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
          <span className="subsidy-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 10h18M5 10v8m4-8v8m6-8v8m4-8v8M3 20h18M12 3l9 5H3z" />
            </svg>
          </span>
          <div>
            <h3 style={{ margin: 0 }}>{current.central.name}</h3>
            <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--rr-muted)" }}>
              {current.central.details}
            </p>
          </div>
        </div>
        <div className="gov-table-wrap">
          <table className="gov-table">
            <thead>
              <tr><th>System Size</th><th>Subsidy Amount</th></tr>
            </thead>
            <tbody>
              {current.central.slabs.map((slab) => (
                <tr key={slab.upto}>
                  <td>Up to {slab.upto}</td>
                  <td><b>{slab.amount}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* State Subsidy */}
      <div className="gov-card" style={{ marginBottom: 16, borderLeft: "3px solid var(--rr-amber)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
          <span className="subsidy-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M7 3h7l4 4v14H7z" /><path d="M14 3v4h4M10 12h5M10 16h5" />
            </svg>
          </span>
          <div>
            <h3 style={{ margin: 0 }}>{current.state.name}</h3>
            <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--rr-muted)" }}>
              {current.state.details}
            </p>
          </div>
        </div>
        <ul style={{ color: "var(--rr-muted)", fontSize: 14, lineHeight: 2, paddingLeft: 20, margin: 0 }}>
          {current.state.benefits.map((b, i) => (
            <li key={i}>{b}</li>
          ))}
        </ul>
      </div>

      {/* DISCOM Benefits */}
      <div className="gov-card" style={{ marginBottom: 20, borderLeft: "3px solid var(--rr-leaf)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
          <span className="subsidy-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M13 2L4 14h6l-1 8 9-12h-6z" />
            </svg>
          </span>
          <div>
            <h3 style={{ margin: 0 }}>{current.discom.name}</h3>
            <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--rr-muted)" }}>
              {current.discom.details}
            </p>
          </div>
        </div>
        <ul style={{ color: "var(--rr-muted)", fontSize: 14, lineHeight: 2, paddingLeft: 20, margin: 0 }}>
          {current.discom.benefits.map((b, i) => (
            <li key={i}>{b}</li>
          ))}
        </ul>
      </div>

      {/* Tax Benefits */}
      <div className="gov-card" style={{ marginBottom: 20 }}>
        <h3>Tax Benefits</h3>
        <div style={{ display: "grid", gap: 12 }}>
          {[
            {
              title: "Accelerated Depreciation",
              desc: "Businesses can claim 40% depreciation on solar assets in the first year under Income Tax Act.",
              pct: "40%",
            },
            {
              title: "GST Reduction",
              desc: "Solar panels and inverters attract 5% GST (reduced from 18%).",
              pct: "5%",
            },
            {
              title: "Customs Duty Exemption",
              desc: "Certain solar components imported for renewable energy projects are exempt from customs duty.",
              pct: "0%",
            },
          ].map((benefit) => (
            <div key={benefit.title} style={{
              display: "flex", justifyContent: "space-between", alignItems: "center",
              gap: 16, padding: "12px 16px",
              background: "rgba(247,246,242,0.8)", borderRadius: 10,
            }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14, color: "var(--rr-forest)" }}>
                  {benefit.title}
                </div>
                <div style={{ fontSize: 13, color: "var(--rr-muted)" }}>
                  {benefit.desc}
                </div>
              </div>
              <span style={{
                fontSize: 18, fontWeight: 700, color: "var(--rr-leaf)", whiteSpace: "nowrap",
              }}>
                {benefit.pct}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Action CTA */}
      <div style={{
        background: "linear-gradient(135deg, var(--rr-leaf-soft), rgba(232,245,238,0.5))",
        borderRadius: 16, padding: "24px 28px",
        border: "1px solid var(--rr-leaf-border)",
        textAlign: "center",
      }}>
        <h3 style={{ margin: "0 0 8px", color: "var(--rr-forest)" }}>
          Ready to claim your subsidies?
        </h3>
        <p style={{ color: "var(--rr-muted)", fontSize: 14, margin: "0 0 16px" }}>
          Get a complete estimate with all applicable subsidies and schemes for your location.
        </p>
        <button className="gov-btn" onClick={() => window.location.hash = "#estimate"}
          style={{ padding: "12px 24px", fontSize: 15 }}>
          Get your estimate
        </button>
      </div>

      <p className="gov-disclaimer">
        Subsidy information is indicative. Verify all amounts and eligibility on the official PM Surya Ghar portal
        and with your local DISCOM.
      </p>
    </div>
  );
}

