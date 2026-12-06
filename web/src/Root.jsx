import { useEffect, useState } from "react";
import App from "./App";
import RoofVisualiser from "./RoofVisualiser";
import Solar3DApp from "./Solar3DApp";
import SolarShareApp from "./solarshare/SolarShareApp";
import ChatWidget from "./ChatWidget";
import HomeImageUpload from "./HomeImageUpload";
import SolarMonitorSim from "./SolarMonitorSim";
import { SiteFooter, SiteHeader, LoginModal, useSession } from "./GovChrome";
import {
  Bar, BarChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis, Legend,
} from "recharts";
import "./RoofVisualiser.css";
import "./gov.css";
import "./solar3d.css";
import "./chat-widget.css";
import "./HomeImageUpload.css";
import "./SolarMonitorSim.css";

const VIEWS = new Set([
  "home", "estimate", "visualise", "solar3d", "solarshare",
  "monitoring", "battery", "fault", "subsidies", "homeupload", "monitorsim",
]);

function viewFromHash() {
  const next = window.location.hash.replace("#", "");
  if (VIEWS.has(next)) return next;
  return "home";
}

export default function Root() {
  const [view, setView] = useState(viewFromHash);
  const { user, login, logout } = useSession();
  const [loginOpen, setLoginOpen] = useState(false);

  useEffect(() => {
    const onHashChange = () => setView(viewFromHash());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const navigate = (nextView) => {
    setView(nextView);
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
        <>
          <div className="gov-main">
            {view === "home" && <HomePage onNavigate={navigate} />}
            {view === "estimate" && <App />}
            {view === "visualise" && <RoofVisualiser />}
            {view === "homeupload" && <HomeImageUpload onNavigate={navigate} />}
            {view === "monitorsim" && <SolarMonitorSim />}
            {view === "monitoring" && <MonitoringPage />}
            {view === "battery" && <BatteryPage />}
            {view === "fault" && <FaultDetectionPage />}
            {view === "subsidies" && <SubsidiesPage />}
          </div>
          <SiteFooter onNavigate={navigate} />
        </>
      )}

      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} onLogin={handleLogin} />
      {!isSpecial && <ChatWidget />}
    </div>
  );
}

/* ==============================
   HOME PAGE – Full Feature Hub
   ============================== */
function HomePage({ onNavigate }) {
  const [showChat, setShowChat] = useState(false);

  const features = [
    {
      icon: "📞",
      title: "AI Call Assistant",
      desc: "Call our toll-free number. Our AI asks about your home & energy needs, then auto-fills your estimate online.",
      action: "Try voice call",
      tag: "New",
      onClick: () => setShowChat(true),
    },
    {
      icon: "☀️",
      title: "Instant Solar Estimate",
      desc: "Enter your address and get an instant rooftop solar analysis — no signup needed.",
      action: "Get estimate →",
      onClick: () => onNavigate("visualise"),
    },
    {
      icon: "📊",
      title: "Energy Analyzer",
      desc: "Compare your energy usage vs solar generation. Know exactly how much you'll save.",
      action: "Analyze →",
      onClick: () => onNavigate("estimate"),
    },
    {
      icon: "📸",
      title: "Upload Your Home Photo",
      desc: "Take a photo of your house and see solar panels overlaid on your roof with instant savings.",
      action: "Upload photo →",
      tag: "New",
      onClick: () => onNavigate("homeupload"),
    },
    {
      icon: "🔍",
      title: "Rooftop Sunlight Evaluation",
      desc: "3D analysis of your roof's solar potential — shading, tilt, orientation, and more.",
      action: "Evaluate →",
      onClick: () => onNavigate("solar3d"),
    },
    {
      icon: "💰",
      title: "Local Subsidies & Schemes",
      desc: "Find every subsidy, scheme, and tax benefit available in your state and district.",
      action: "View subsidies →",
      onClick: () => onNavigate("subsidies"),
    },
    {
      icon: "📱",
      title: "Real-Time Monitoring",
      desc: "Track your solar generation, consumption, and real savings — updated live.",
      action: "Monitor →",
      onClick: () => onNavigate("monitoring"),
    },
    {
      icon: "🔋",
      title: "Battery Optimizer",
      desc: "Add a battery to store excess energy. Optimize your usage and cut grid dependence.",
      action: "Optimize →",
      onClick: () => onNavigate("battery"),
    },
    {
      icon: "🔌",
      title: "Solar Monitor Simulation",
      desc: "Interactive ESP32-based solar monitoring simulation with live sensor controls, fault detection, and LCD display.",
      action: "Try simulation →",
      tag: "New",
      onClick: () => onNavigate("monitorsim"),
    },
    {
      icon: "⚡",
      title: "Share Extra Electricity",
      desc: "Sell your surplus solar power to neighbours or export it to the grid for credits.",
      action: "Share →",
      onClick: () => onNavigate("solarshare"),
    },
    {
      icon: "🛠️",
      title: "Fault Detection & Service",
      desc: "AI detects faults instantly and auto-connects you with an authorized service centre near you.",
      action: "Check system →",
      onClick: () => onNavigate("fault"),
    },
    {
      icon: "🔄",
      title: "Proactive Callbacks",
      desc: "We call you back automatically with updates on your estimate, savings, and system health.",
      action: "Set reminders →",
      tag: "Coming soon",
      onClick: () => {},
    },
  ];

  return (
    <div>
      {/* ── Hero Section ── */}
      <section style={{
        background: "linear-gradient(160deg, #f7f6f2 0%, #e8f0fe 40%, #f0e8ff 100%)",
        borderBottom: "1px solid var(--rr-line)",
        padding: "60px 32px 48px",
        position: "relative",
        overflow: "hidden",
      }}>
        <div style={{
          position: "absolute", top: "-30%", right: "-10%",
          width: 500, height: 500,
          background: "radial-gradient(circle, rgba(232,145,42,0.08) 0%, transparent 70%)",
          borderRadius: "50%", pointerEvents: "none",
        }} />
        <div style={{ maxWidth: 960, margin: "0 auto", position: "relative", zIndex: 1 }}>
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 8,
            background: "rgba(255,255,255,0.8)", border: "1px solid var(--rr-line)",
            borderRadius: 20, padding: "6px 16px 6px 6px", marginBottom: 20,
            fontSize: 13, color: "var(--rr-muted)",
          }}>
            <span style={{
              background: "linear-gradient(135deg, #e8912a, #2563eb)",
              color: "#fff", borderRadius: 14, padding: "2px 10px",
              fontSize: 11, fontWeight: 600,
            }}>NEW</span>
            AI-powered solar assistant now live
          </div>
          <h1 style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: 44, fontWeight: 700, lineHeight: 1.1,
            margin: "0 0 16px", maxWidth: 700,
            background: "linear-gradient(135deg, #0a2a1a 0%, #14452f 40%, #2563eb 100%)",
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
            backgroundClip: "text",
          }}>
            Your Complete Solar<br />Companion
          </h1>
          <p style={{
            fontSize: 17, lineHeight: 1.6, color: "var(--rr-muted)",
            maxWidth: 560, margin: "0 0 28px",
          }}>
            From AI call assistant to real-time monitoring — everything you need
            to go solar, all in one place.
          </p>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <button className="gov-btn" onClick={() => onNavigate("visualise")}
              style={{ padding: "14px 28px", fontSize: 16 }}>
              ☀️ Get Your Solar Estimate
            </button>
            <button className="gov-btn-outline" onClick={() => setShowChat(true)}
              style={{ padding: "14px 28px", fontSize: 16 }}>
              📞 Talk to AI Assistant
            </button>
          </div>
        </div>

        {/* ── Hero Video ── */}
        <div style={{ maxWidth: 960, margin: "32px auto 0", position: "relative", zIndex: 1 }}>
          <video
            src="/hero-video.mp4"
            controls
            playsInline
            style={{
              width: "100%",
              borderRadius: 16,
              boxShadow: "0 8px 32px rgba(0,0,0,0.12)",
              display: "block",
            }}
          >
            Your browser does not support the video tag.
          </video>
        </div>

        {/* ── Hero Image ── */}
        <div style={{ maxWidth: 960, margin: "20px auto 0", position: "relative", zIndex: 1 }}>
          <img
            src="/hero-image.png"
            alt="RoofRay Solar Platform"
            style={{
              width: "100%",
              borderRadius: 16,
              boxShadow: "0 8px 32px rgba(0,0,0,0.12)",
              display: "block",
            }}
          />
        </div>
      </section>

      {/* ── Feature Grid ── */}
      <section style={{ maxWidth: 1100, margin: "0 auto", padding: "48px 32px 64px" }}>
        <div style={{ textAlign: "center", marginBottom: 40 }}>
          <h2 style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: 30, fontWeight: 700, margin: "0 0 8px",
            background: "linear-gradient(135deg, #0a2a1a 0%, #14452f 40%, #2563eb 100%)",
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
            backgroundClip: "text",
          }}>
            Everything You Need, Under One Roof
          </h2>
          <p style={{ color: "var(--rr-muted)", fontSize: 15, maxWidth: 600, margin: "0 auto" }}>
            From the first call to daily monitoring — we've got you covered at every step.
          </p>
        </div>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
          gap: 20,
        }}>
          {features.map((f, i) => (
            <button key={i} onClick={f.onClick}
              style={{
                background: "var(--grad-card)",
                backdropFilter: "blur(8px)",
                border: "1px solid var(--rr-line)",
                borderRadius: 16,
                padding: "24px 22px",
                textAlign: "left",
                cursor: "pointer",
                fontFamily: "inherit",
                transition: "all 0.25s ease",
                display: "flex",
                flexDirection: "column",
                gap: 10,
                position: "relative",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = "translateY(-4px)";
                e.currentTarget.style.boxShadow = "0 12px 32px rgba(0,0,0,0.08)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "translateY(0)";
                e.currentTarget.style.boxShadow = "none";
              }}>
              {f.tag && (
                <span style={{
                  position: "absolute", top: 12, right: 12,
                  background: f.tag === "New" ? "linear-gradient(135deg, #e8912a, #f59e0b)" : "var(--rr-line)",
                  color: f.tag === "New" ? "#fff" : "var(--rr-muted)",
                  fontSize: 10, fontWeight: 600, padding: "2px 8px",
                  borderRadius: 10, letterSpacing: "0.05em",
                }}>
                  {f.tag}
                </span>
              )}
              <div style={{ fontSize: 32 }}>{f.icon}</div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: "var(--rr-forest)" }}>
                {f.title}
              </h3>
              <p style={{ margin: 0, fontSize: 13.5, color: "var(--rr-muted)", lineHeight: 1.55 }}>
                {f.desc}
              </p>
              <span style={{
                color: "var(--rr-sky)", fontSize: 13, fontWeight: 500,
                marginTop: 4,
              }}>
                {f.action} →
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* ── How It Works ── */}
      <section style={{
        background: "#f7f6f2",
        borderTop: "1px solid var(--rr-line)",
        borderBottom: "1px solid var(--rr-line)",
        padding: "48px 32px",
      }}>
        <div style={{ maxWidth: 960, margin: "0 auto" }}>
          <h2 style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: 26, fontWeight: 700, margin: "0 0 32px", textAlign: "center",
            background: "linear-gradient(135deg, #0a2a1a 0%, #14452f 40%, #2563eb 100%)",
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
            backgroundClip: "text",
          }}>
            How It Works
          </h2>
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: 24,
          }}>
            {[
              { step: "01", title: "Call or Click", desc: "Call our toll-free number or search your address online." },
              { step: "02", title: "AI Analyzes", desc: "Our AI evaluates your roof, energy use, and local schemes." },
              { step: "03", title: "Get Your Estimate", desc: "Instant solar potential, cost, savings & payback." },
              { step: "04", title: "Monitor & Save", desc: "Track generation, optimize with battery, share excess." },
            ].map((item) => (
              <div key={item.step} style={{
                textAlign: "center",
                padding: "24px 16px",
                background: "rgba(255,255,255,0.7)",
                borderRadius: 12,
                border: "1px solid var(--rr-line)",
              }}>
                <div style={{
                  width: 44, height: 44, borderRadius: "50%",
                  background: "linear-gradient(135deg, #0a2a1a, #14452f)",
                  color: "#fff", display: "flex", alignItems: "center",
                  justifyContent: "center", fontSize: 16, fontWeight: 700,
                  margin: "0 auto 12px",
                }}>
                  {item.step}
                </div>
                <h3 style={{ margin: "0 0 6px", fontSize: 15, fontWeight: 600, color: "var(--rr-forest)" }}>
                  {item.title}
                </h3>
                <p style={{ margin: 0, fontSize: 13, color: "var(--rr-muted)", lineHeight: 1.5 }}>
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── AI Chat CTA ── */}
      <section style={{ padding: "48px 32px", textAlign: "center" }}>
        <div style={{ maxWidth: 600, margin: "0 auto" }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>📞</div>
          <h2 style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: 26, fontWeight: 700, margin: "0 0 8px",
            color: "var(--rr-forest)",
          }}>
            Call Our AI Assistant
          </h2>
          <p style={{ color: "var(--rr-muted)", fontSize: 15, lineHeight: 1.6, margin: "0 0 20px" }}>
            Not sure where to start? Call our toll-free number. Our AI will ask about
            your home and energy needs, then auto-fill everything online for you.
          </p>
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 12,
            background: "var(--rr-leaf-soft)", border: "1px solid var(--rr-leaf-border)",
            borderRadius: 12, padding: "16px 24px",
          }}>
            <span style={{ fontSize: 24 }}>📞</span>
            <div>
              <div style={{ fontSize: 20, fontWeight: 700, color: "var(--rr-forest)" }}>
                1800-XXX-XXXX
              </div>
              <div style={{ fontSize: 13, color: "var(--rr-muted)" }}>
                Toll-free · 24/7 · Hindi, English & regional languages
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Chat Widget Overlay ── */}
      {showChat && (
        <div style={{
          position: "fixed", inset: 0, zIndex: 99999,
          background: "rgba(10,42,26,0.5)", backdropFilter: "blur(4px)",
          display: "flex", alignItems: "center", justifyContent: "center",
          padding: 24,
        }} onClick={() => setShowChat(false)}>
          <div style={{
            background: "#fff", borderRadius: 20,
            maxWidth: 480, width: "100%", padding: 32,
            boxShadow: "0 32px 80px rgba(0,0,0,0.25)",
            position: "relative",
          }} onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setShowChat(false)}
              style={{
                position: "absolute", top: 12, right: 16,
                background: "none", border: "none", fontSize: 24,
                color: "var(--rr-muted)", cursor: "pointer",
              }}>
              ×
            </button>
            <div style={{ textAlign: "center", marginBottom: 20 }}>
              <div style={{ fontSize: 40, marginBottom: 8 }}>🤖</div>
              <h3 style={{ margin: 0, fontSize: 18, color: "var(--rr-forest)" }}>
                AI Solar Assistant
              </h3>
              <p style={{ margin: "4px 0 0", fontSize: 14, color: "var(--rr-muted)" }}>
                Tell us about your home and energy needs
              </p>
            </div>
            <div style={{
              background: "var(--rr-leaf-soft)", borderRadius: 12,
              padding: 16, marginBottom: 16, fontSize: 14,
              color: "var(--rr-forest)", lineHeight: 1.6,
            }}>
              <b>📞 Call 1800-XXX-XXXX</b> or chat below. Our AI will ask:
              <ul style={{ margin: "8px 0 0", paddingLeft: 20 }}>
                <li>Your home type & location</li>
                <li>Monthly electricity bill</li>
                <li>Roof type & size</li>
                <li>Energy needs & goals</li>
              </ul>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                placeholder="Describe your home & energy needs..."
                style={{
                  flex: 1, height: 48, borderRadius: 10,
                  border: "1.5px solid var(--rr-outline)",
                  padding: "0 14px", fontSize: 14, outline: "none",
                }}
              />
              <button className="gov-btn" style={{ padding: "0 20px", fontSize: 14 }}>
                Send
              </button>
            </div>
            <p style={{ fontSize: 12, color: "var(--rr-dim)", margin: "12px 0 0", textAlign: "center" }}>
              Your data is private and secure. No signup needed.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ==============================
   MONITORING PAGE
   ============================== */
function MonitoringPage() {
  const [timeframe, setTimeframe] = useState("day");

  // Mock data for demo
  const now = new Date();
  const todayGen = 24.7;
  const todayUse = 18.2;
  const todayExport = 6.5;
  const totalGen = 8420;
  const totalSavings = 58940;
  const co2Saved = 6.9;

  const hours = Array.from({ length: 24 }, (_, i) => ({
    time: `${i}:00`,
    gen: Math.random() * 2.5 + 0.2,
    use: Math.random() * 1.8 + 0.3,
  }));

  return (
    <div className="gov-page">
      <div style={{
        display: "flex", justifyContent: "space-between", alignItems: "flex-start",
        gap: 16, flexWrap: "wrap", marginBottom: 24,
      }}>
        <div>
          <div className="gov-page-title" style={{ fontSize: 28, marginBottom: 4 }}>
            📊 Real-Time Monitoring
          </div>
          <p style={{ color: "var(--rr-muted)", fontSize: 14, margin: 0 }}>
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
            <Bar dataKey="gen" name="Solar Generation (kWh)" fill="#e8912a" />
            <Bar dataKey="use" name="Consumption (kWh)" fill="#2563eb" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Stats Grid */}
      <div className="rtse-panels">
        <div className="gov-card">
          <h3>Monthly Performance</h3>
          <div style={{ fontSize: 28, fontWeight: 700, color: "var(--rr-forest)" }}>
            720 kWh
          </div>
          <p>This month's generation<br />
            <span style={{ color: "var(--rr-leaf)" }}>↑ 12%</span> vs last month
          </p>
        </div>
        <div className="gov-card">
          <h3>System Health</h3>
          <div style={{ display: "flex", gap: 12, flexDirection: "column" }}>
            {[
              { label: "Inverter", status: "✅ Online", pct: 100 },
              { label: "Panels", status: "✅ Clean", pct: 98 },
              { label: "Battery", status: "✅ 78% charged", pct: 78 },
              { label: "Grid Connection", status: "✅ Active", pct: 100 },
            ].map((item) => (
              <div key={item.label}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
                  <span>{item.label}</span>
                  <span style={{ color: "var(--rr-leaf)" }}>{item.status}</span>
                </div>
                <div style={{
                  height: 4, background: "var(--rr-line)", borderRadius: 2,
                  overflow: "hidden",
                }}>
                  <div style={{
                    width: `${item.pct}%`, height: "100%",
                    background: "linear-gradient(90deg, var(--rr-leaf), var(--rr-amber))",
                    borderRadius: 2,
                  }} />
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
      <div className="gov-page-title" style={{ fontSize: 28, marginBottom: 24 }}>
        🔋 Battery Optimizer
      </div>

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
            { label: "Battery Storage", icon: "🔋", value: `${batterySize} kWh`, color: "#2563eb" },
            { label: "Home Usage", icon: "🏠", value: `${nightUsage} kWh/night`, color: "#2d6a4f" },
            { label: "Grid Export", icon: "⚡", value: `${gridDepend}%`, color: "#7c3aed" },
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
      <div className="gov-page-title" style={{ fontSize: 28, marginBottom: 24 }}>
        🛠️ Fault Detection & Service
      </div>

      <div className="gov-card" style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", gap: 16, alignItems: "flex-end", flexWrap: "wrap" }}>
          <div className="gov-field" style={{ flex: 1, minWidth: 200 }}>
            <span>System ID / Consumer No.</span>
            <input value={systemId} onChange={(e) => setSystemId(e.target.value)}
              placeholder="Enter your system ID" />
          </div>
          <button className="gov-btn" onClick={runDiagnostic} disabled={scanning}
            style={{ padding: "10px 24px", height: 44 }}>
            {scanning ? "🔍 Scanning..." : "🔍 Run Diagnostic"}
          </button>
        </div>
      </div>

      {scanning && (
        <div className="gov-card" style={{ textAlign: "center", padding: "40px 32px", marginBottom: 20 }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🔍</div>
          <div style={{ fontSize: 15, color: "var(--rr-muted)" }}>
            Running full system diagnostic...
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
                fontSize: 28,
              }}>
                {results.status === "healthy" ? "✅" : "⚠️"}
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
                  <span style={{ fontSize: 20 }}>
                    {check.status === "pass" ? "✅" : "⚠️"}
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
            <h3>🔧 Authorized Service Centres Near You</h3>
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
                      {sc.dist} · ⭐ {sc.rating} · {sc.phone}
                    </div>
                  </div>
                  <button className="gov-btn" style={{ padding: "8px 16px", fontSize: 13 }}
                    onClick={() => window.open(`tel:${sc.phone}`)}>
                    📞 Call Now
                  </button>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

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
      <div className="gov-page-title" style={{ fontSize: 28, marginBottom: 24 }}>
        💰 Local Subsidies & Schemes
      </div>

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
          <span style={{ fontSize: 28 }}>🏛️</span>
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
          <span style={{ fontSize: 28 }}>🏗️</span>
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
          <span style={{ fontSize: 28 }}>⚡</span>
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
        <h3>💰 Tax Benefits</h3>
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
        <button className="gov-btn" onClick={() => window.location.hash = "#visualise"}
          style={{ padding: "12px 24px", fontSize: 15 }}>
          ☀️ Get Your Estimate
        </button>
      </div>

      <p className="gov-disclaimer">
        Subsidy information is indicative. Verify all amounts and eligibility on the official PM Surya Ghar portal
        and with your local DISCOM.
      </p>
    </div>
  );
}

