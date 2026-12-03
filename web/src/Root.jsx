import { useEffect, useRef, useState } from "react";
import App from "./App";
import RoofVisualiser from "./RoofVisualiser";
import Solar3DApp from "./Solar3DApp";
import SolarShareApp from "./solarshare/SolarShareApp";
import ChatWidget from "./ChatWidget";
import { SiteFooter, SiteHeader, LoginModal, useSession } from "./GovChrome";
import {
  Bar, BarChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis, Legend,
} from "recharts";
import "./RoofVisualiser.css";
import "./gov.css";
import "./solar3d.css";
import "./chat-widget.css";

const VIEWS = new Set([
  "home", "estimate", "visualise", "solar3d", "solarshare",
  "monitoring", "battery", "fault", "subsidies",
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
   HOME PAGE – Modern Clean Design
   ============================== */
function HomePage({ onNavigate }) {
  const [showChat, setShowChat] = useState(false);
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.play().catch(() => {});
    }
  }, []);

  const features = [
    {
      icon: "📞", title: "AI Call Assistant",
      desc: "Call our toll-free number. Our AI asks about your home & energy needs, then auto-fills your estimate online.",
      color: "#7c3aed", bg: "#f0e8ff",
      onClick: () => setShowChat(true),
    },
    {
      icon: "☀️", title: "Instant Solar Estimate",
      desc: "Enter your address and get an instant rooftop solar analysis — no signup needed.",
      color: "#e8912a", bg: "#fef3e2",
      onClick: () => onNavigate("visualise"),
    },
    {
      icon: "📊", title: "Energy Analyzer",
      desc: "Compare your energy usage vs solar generation. Know exactly how much you'll save.",
      color: "#2563eb", bg: "#e8f0fe",
      onClick: () => onNavigate("estimate"),
    },
    {
      icon: "🔍", title: "Rooftop Sunlight Evaluation",
      desc: "3D analysis of your roof's solar potential — shading, tilt, orientation, and more.",
      color: "#0d9488", bg: "#eefbf8",
      onClick: () => onNavigate("solar3d"),
    },
    {
      icon: "💰", title: "Local Subsidies & Schemes",
      desc: "Find every subsidy, scheme, and tax benefit available in your state and district.",
      color: "#2d6a4f", bg: "#e8f5ee",
      onClick: () => onNavigate("subsidies"),
    },
    {
      icon: "📱", title: "Real-Time Monitoring",
      desc: "Track your solar generation, consumption, and real savings — updated live.",
      color: "#0891b2", bg: "#ecfeff",
      onClick: () => onNavigate("monitoring"),
    },
    {
      icon: "🔋", title: "Battery Optimizer",
      desc: "Add a battery to store excess energy. Optimize your usage and cut grid dependence.",
      color: "#7c3aed", bg: "#f0e8ff",
      onClick: () => onNavigate("battery"),
    },
    {
      icon: "⚡", title: "Share Extra Electricity",
      desc: "Sell your surplus solar power to neighbours or export it to the grid for credits.",
      color: "#e8912a", bg: "#fef3e2",
      onClick: () => onNavigate("solarshare"),
    },
    {
      icon: "🛠️", title: "Fault Detection & Service",
      desc: "AI detects faults instantly and auto-connects you with an authorized service centre near you.",
      color: "#dc2626", bg: "#fce8e6",
      onClick: () => onNavigate("fault"),
    },
  ];

  return (
    <div>
      {/* ── FULL-SCREEN VIDEO HERO ── */}
      <section style={{
        position: "relative",
        width: "100%",
        height: "100vh",
        overflow: "hidden",
        display: "flex",
        alignItems: "center",
      }}>
        {/* Video Background - fills entire viewport */}
        <video
          ref={videoRef}
          autoPlay
          muted
          loop
          playsInline
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            filter: "brightness(0.4) saturate(1.2)",
          }}
        >
          <source src="/hero-solar.mp4" type="video/mp4" />
        </video>

        {/* Dark gradient overlay over full video */}
        <div style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(135deg, rgba(10,42,26,0.85) 0%, rgba(20,69,47,0.6) 50%, rgba(13,31,60,0.4) 100%)",
          zIndex: 1,
        }} />

        {/* Centered text content */}
        <div style={{
          position: "relative",
          zIndex: 2,
          maxWidth: 800,
          margin: "0 auto",
          padding: "40px 32px",
          width: "100%",
          textAlign: "center",
        }}>
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 8,
            background: "rgba(255,255,255,0.1)", backdropFilter: "blur(12px)",
            border: "1px solid rgba(255,255,255,0.15)",
            borderRadius: 20, padding: "6px 16px 6px 6px", marginBottom: 28,
            fontSize: 13, color: "rgba(255,255,255,0.75)",
          }}>
            <span style={{
              background: "linear-gradient(135deg, #e8912a, #f59e0b)",
              color: "#0a2a1a", borderRadius: 14, padding: "2px 10px",
              fontSize: 11, fontWeight: 700,
            }}>NEW</span>
            AI-powered solar assistant is now live
          </div>

          <h1 style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: 56, fontWeight: 700, lineHeight: 1.15,
            margin: "0 0 20px",
            color: "#fff",
            letterSpacing: "-0.03em",
            textShadow: "0 2px 30px rgba(0,0,0,0.4)",
          }}>
            Your Solar Journey,<br />
            <span style={{
              background: "linear-gradient(135deg, #fbbf24, #e8912a, #f59e0b)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}>Simplified</span>
          </h1>

          <p style={{
            fontSize: 18, lineHeight: 1.7,
            color: "rgba(255,255,255,0.7)",
            maxWidth: 560, margin: "0 auto 36px",
          }}>
            From AI call assistant to real-time monitoring — everything you need to go solar, all in one place. No jargon, no pressure.
          </p>

          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <button onClick={() => onNavigate("visualise")}
              style={{
                padding: "16px 36px", fontSize: 16, fontWeight: 600,
                fontFamily: "inherit",
                background: "linear-gradient(135deg, #e8912a, #f59e0b)",
                color: "#0a2a1a", border: "none", borderRadius: 12,
                cursor: "pointer",
                boxShadow: "0 4px 24px rgba(232,145,42,0.35)",
                transition: "all 0.2s ease",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = "0 8px 32px rgba(232,145,42,0.5)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "0 4px 24px rgba(232,145,42,0.35)"; }}>
              ☀️ Get Your Solar Estimate
            </button>
            <button onClick={() => setShowChat(true)}
              style={{
                padding: "16px 36px", fontSize: 16, fontWeight: 500,
                fontFamily: "inherit",
                background: "rgba(255,255,255,0.1)", color: "#fff",
                border: "1px solid rgba(255,255,255,0.2)", borderRadius: 12,
                cursor: "pointer",
                backdropFilter: "blur(8px)",
                transition: "all 0.2s ease",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(255,255,255,0.18)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(255,255,255,0.1)"; }}>
              📞 Talk to AI Assistant
            </button>
          </div>

          {/* Trust indicators */}
          <div style={{
            display: "flex", gap: 28, marginTop: 48,
            color: "rgba(255,255,255,0.35)", fontSize: 13,
            flexWrap: "wrap", justifyContent: "center",
          }}>
            <span>⚡ No signup required</span>
            <span>🔒 Your data is private</span>
            <span>🇮🇳 Built for Indian homes</span>
            <span>📊 Powered by PVGIS</span>
          </div>
        </div>

        {/* Scroll hint at bottom */}
        <div style={{
          position: "absolute",
          bottom: 24,
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 3,
          color: "rgba(255,255,255,0.3)",
          fontSize: 12,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 4,
          animation: "bounce 2s infinite",
        }}>
          <span>Scroll down</span>
          <span style={{ fontSize: 18 }}>↓</span>
        </div>
      </section>

      {/* ── Styled Illustration Section Below Video ── */}
      <section style={{
        background: "linear-gradient(180deg, #0a2a1a 0%, #14452f 100%)",
        padding: "80px 32px",
        position: "relative",
        overflow: "hidden",
      }}>
        {/* Decorative glow */}
        <div style={{
          position: "absolute", top: "-30%", right: "-10%",
          width: 500, height: 500,
          background: "radial-gradient(circle, rgba(232,145,42,0.08) 0%, transparent 70%)",
          borderRadius: "50%", pointerEvents: "none",
        }} />
        <div style={{
          position: "absolute", bottom: "-20%", left: "-10%",
          width: 400, height: 400,
          background: "radial-gradient(circle, rgba(37,99,235,0.06) 0%, transparent 70%)",
          borderRadius: "50%", pointerEvents: "none",
        }} />

        <div style={{
          maxWidth: 960,
          margin: "0 auto",
          display: "flex",
          alignItems: "center",
          gap: 48,
          flexWrap: "wrap",
          position: "relative",
          zIndex: 1,
        }}>
          {/* Left: Image */}
          <div style={{ flex: "1 1 380px" }}>
            <div style={{
              position: "relative",
              width: "100%",
              maxWidth: 440,
              aspectRatio: "1",
              borderRadius: 24,
              overflow: "hidden",
              boxShadow: "0 24px 80px rgba(0,0,0,0.4)",
              border: "1px solid rgba(255,255,255,0.08)",
              margin: "0 auto",
            }}>
              <div style={{
                position: "absolute",
                inset: 0,
                background: `url('/hero-illustration.jpg') center/cover no-repeat`,
                filter: "hue-rotate(5deg) saturate(1.2) brightness(1.05) contrast(1.05)",
              }} />
              <div style={{
                position: "absolute",
                inset: 0,
                background: "linear-gradient(135deg, rgba(232,145,42,0.12) 0%, rgba(37,99,235,0.08) 50%, rgba(10,42,26,0.15) 100%)",
                mixBlendMode: "overlay",
              }} />
              <div style={{
                position: "absolute",
                top: "-15%",
                right: "-15%",
                width: "70%",
                height: "70%",
                background: "radial-gradient(circle, rgba(251,191,36,0.12) 0%, transparent 70%)",
                borderRadius: "50%",
                pointerEvents: "none",
              }} />
              <div style={{
                position: "absolute",
                inset: 0,
                borderRadius: 24,
                border: "1px solid rgba(255,255,255,0.06)",
                pointerEvents: "none",
              }} />
            </div>
          </div>

          {/* Right: Text */}
          <div style={{ flex: "1 1 380px" }}>
            <h2 style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: 34, fontWeight: 700, lineHeight: 1.2,
              margin: "0 0 16px",
              color: "#fff",
            }}>
              Solar Power Made<br />
              <span style={{
                background: "linear-gradient(135deg, #fbbf24, #e8912a)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}>Simple & Accessible</span>
            </h2>
            <p style={{
              fontSize: 15, lineHeight: 1.7,
              color: "rgba(255,255,255,0.65)",
              margin: "0 0 24px",
            }}>
              Whether you're a homeowner looking to reduce bills or just curious about solar —
              RoofRay gives you instant answers, real estimates, and a complete solar companion.
            </p>
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
              {[
                { icon: "⚡", label: "Instant Estimates" },
                { icon: "💰", label: "Subsidy Finder" },
                { icon: "📊", label: "Live Monitoring" },
              ].map((item) => (
                <div key={item.label} style={{
                  display: "flex", alignItems: "center", gap: 8,
                  background: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 10, padding: "10px 16px",
                  color: "rgba(255,255,255,0.8)", fontSize: 13,
                }}>
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats Bar ── */}
      <section style={{
        background: "#fff",
        borderBottom: "1px solid var(--rr-line)",
        padding: "28px 32px",
      }}>
        <div style={{
          maxWidth: 960, margin: "0 auto",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
          gap: 24, textAlign: "center",
        }}>
          {[
            { num: "10,000+", label: "Estimates Generated" },
            { num: "₹50Cr+", label: "Potential Savings" },
            { num: "2,500+", label: "Homes Analyzed" },
            { num: "95%", label: "Satisfaction Rate" },
          ].map((s) => (
            <div key={s.label}>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--rr-forest)" }}>
                {s.num}
              </div>
              <div style={{ fontSize: 13, color: "var(--rr-dim)", marginTop: 2 }}>
                {s.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Feature Cards ── */}
      <section style={{
        maxWidth: 960, margin: "0 auto",
        padding: "56px 32px 64px",
      }}>
        <div style={{ textAlign: "center", marginBottom: 40 }}>
          <h2 style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: 30, fontWeight: 700, margin: "0 0 8px",
            color: "var(--rr-forest)",
          }}>
            Everything You Need
          </h2>
          <p style={{ color: "var(--rr-muted)", fontSize: 15, maxWidth: 500, margin: "0 auto" }}>
            From your first inquiry to daily monitoring — we've got you covered at every step of your solar journey.
          </p>
        </div>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
          gap: 16,
        }}>
          {features.map((f, i) => (
            <button key={i} onClick={f.onClick}
              style={{
                background: "#fff",
                border: "1px solid var(--rr-line)",
                borderRadius: 14,
                padding: "20px",
                textAlign: "left",
                cursor: "pointer",
                fontFamily: "inherit",
                transition: "all 0.2s ease",
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = "translateY(-3px)";
                e.currentTarget.style.boxShadow = "0 12px 28px rgba(0,0,0,0.06)";
                e.currentTarget.style.borderColor = f.color;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "translateY(0)";
                e.currentTarget.style.boxShadow = "none";
                e.currentTarget.style.borderColor = "var(--rr-line)";
              }}>
              <div style={{
                width: 40, height: 40, borderRadius: 10,
                background: f.bg, display: "flex", alignItems: "center",
                justifyContent: "center", fontSize: 20,
              }}>
                {f.icon}
              </div>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: "var(--rr-forest)" }}>
                {f.title}
              </h3>
              <p style={{
                margin: 0, fontSize: 13, color: "var(--rr-muted)",
                lineHeight: 1.55, flex: 1,
              }}>
                {f.desc}
              </p>
              <span style={{
                color: f.color, fontSize: 13, fontWeight: 500,
                marginTop: 4,
              }}>
                {f.title.includes("Call") ? "Try now →" :
                 f.title.includes("Estimate") ? "Get started →" :
                 f.title.includes("Analyzer") ? "Analyze →" :
                 f.title.includes("Sunlight") ? "Evaluate →" :
                 f.title.includes("Subsidies") ? "Explore →" :
                 f.title.includes("Monitoring") ? "View dashboard →" :
                 f.title.includes("Battery") ? "Optimize →" :
                 f.title.includes("Share") ? "Start sharing →" :
                 "Check now →"}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* ── How It Works ── */}
      <section style={{
        background: "linear-gradient(135deg, #f7f6f2 0%, #e8f0fe 100%)",
        borderTop: "1px solid var(--rr-line)",
        borderBottom: "1px solid var(--rr-line)",
        padding: "56px 32px",
      }}>
        <div style={{ maxWidth: 960, margin: "0 auto" }}>
          <h2 style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: 28, fontWeight: 700, margin: "0 0 36px", textAlign: "center",
            color: "var(--rr-forest)",
          }}>
            How It Works
          </h2>
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 20,
          }}>
            {[
              { step: "01", icon: "📞", title: "Call or Click", desc: "Call our toll-free number or search your address online." },
              { step: "02", icon: "🤖", title: "AI Analyzes", desc: "Our AI evaluates your roof, energy use, and local schemes." },
              { step: "03", icon: "☀️", title: "Get Your Estimate", desc: "Instant solar potential, cost, savings & payback." },
              { step: "04", icon: "📊", title: "Monitor & Save", desc: "Track generation, optimize with battery, share excess." },
            ].map((item) => (
              <div key={item.step} style={{
                textAlign: "center",
                padding: "28px 20px",
                background: "#fff",
                borderRadius: 14,
                border: "1px solid var(--rr-line)",
                position: "relative",
              }}>
                <div style={{
                  position: "absolute", top: -12, left: "50%",
                  transform: "translateX(-50%)",
                  width: 28, height: 28, borderRadius: "50%",
                  background: "linear-gradient(135deg, #0a2a1a, #14452f)",
                  color: "#fff", display: "flex", alignItems: "center",
                  justifyContent: "center", fontSize: 12, fontWeight: 700,
                }}>
                  {item.step}
                </div>
                <div style={{ fontSize: 36, marginTop: 8, marginBottom: 12 }}>{item.icon}</div>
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

      {/* ── CTA Section ── */}
      <section style={{
        background: "linear-gradient(135deg, #0a2a1a 0%, #14452f 50%, #0d1f3c 100%)",
        padding: "64px 32px",
        textAlign: "center",
      }}>
        <div style={{ maxWidth: 600, margin: "0 auto" }}>
          <div style={{
            width: 64, height: 64, borderRadius: "50%",
            background: "rgba(232,145,42,0.2)",
            display: "flex", alignItems: "center", justifyContent: "center",
            margin: "0 auto 16px", fontSize: 28,
          }}>
            📞
          </div>
          <h2 style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: 28, fontWeight: 700, margin: "0 0 8px",
            color: "#fff",
          }}>
            Not Sure Where to Start?
          </h2>
          <p style={{
            color: "rgba(255,255,255,0.6)", fontSize: 15, lineHeight: 1.6,
            margin: "0 0 24px",
          }}>
            Call our toll-free number. Our AI will ask about your home and energy needs,
            then auto-fill everything online for you.
          </p>
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 16,
            background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)",
            borderRadius: 16, padding: "20px 28px",
          }}>
            <span style={{ fontSize: 28 }}>📞</span>
            <div style={{ textAlign: "left" }}>
              <div style={{ fontSize: 22, fontWeight: 700, color: "#fff", letterSpacing: "0.02em" }}>
                1800-XXX-XXXX
              </div>
              <div style={{ fontSize: 13, color: "rgba(255,255,255,0.5)", marginTop: 2 }}>
                Toll-free · 24/7 · Hindi, English & regional languages
              </div>
            </div>
          </div>
          <div style={{ marginTop: 20 }}>
            <button onClick={() => setShowChat(true)}
              style={{
                padding: "12px 24px", fontSize: 15, fontWeight: 500,
                fontFamily: "inherit",
                background: "rgba(255,255,255,0.1)", color: "#fff",
                border: "1px solid rgba(255,255,255,0.2)", borderRadius: 10,
                cursor: "pointer",
              }}>
              💬 Chat with AI instead
            </button>
          </div>
        </div>
      </section>

      {/* ── Chat Overlay ── */}
      {showChat && (
        <div style={{
          position: "fixed", inset: 0, zIndex: 99999,
          background: "rgba(10,42,26,0.6)", backdropFilter: "blur(6px)",
          display: "flex", alignItems: "center", justifyContent: "center",
          padding: 24,
        }} onClick={() => setShowChat(false)}>
          <div style={{
            background: "#fff", borderRadius: 20,
            maxWidth: 440, width: "100%", padding: 32,
            boxShadow: "0 40px 100px rgba(0,0,0,0.3)",
            position: "relative",
          }} onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setShowChat(false)}
              style={{
                position: "absolute", top: 14, right: 18,
                background: "none", border: "none", fontSize: 22,
                color: "var(--rr-muted)", cursor: "pointer",
                width: 32, height: 32, borderRadius: 8,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "var(--rr-line)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "none"; }}>
              ×
            </button>
            <div style={{ textAlign: "center", marginBottom: 20 }}>
              <div style={{
                width: 56, height: 56, borderRadius: "50%",
                background: "linear-gradient(135deg, #e8912a, #f59e0b)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 28, margin: "0 auto 12px",
              }}>
                🤖
              </div>
              <h3 style={{ margin: 0, fontSize: 18, color: "var(--rr-forest)" }}>
                AI Solar Assistant
              </h3>
              <p style={{ margin: "4px 0 0", fontSize: 14, color: "var(--rr-muted)" }}>
                Tell us about your home and energy needs
              </p>
            </div>
            <div style={{
              background: "linear-gradient(135deg, var(--rr-leaf-soft), #e8f0fe)",
              borderRadius: 12, padding: 16, marginBottom: 16,
              fontSize: 14, color: "var(--rr-forest)", lineHeight: 1.6,
            }}>
              <b>📞 Call 1800-XXX-XXXX</b> or chat below. Our AI will ask:
              <ul style={{ margin: "8px 0 0", paddingLeft: 20, display: "flex", flexDirection: "column", gap: 4 }}>
                <li>🏠 Your home type &amp; location</li>
                <li>💡 Monthly electricity bill</li>
                <li>🏗️ Roof type &amp; size</li>
                <li>🎯 Energy needs &amp; goals</li>
              </ul>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                placeholder="Describe your home & energy needs..."
                style={{
                  flex: 1, height: 48, borderRadius: 10,
                  border: "1.5px solid var(--rr-outline)",
                  padding: "0 14px", fontSize: 14, outline: "none",
                  fontFamily: "inherit",
                }}
              />
              <button className="gov-btn" style={{ padding: "0 20px", fontSize: 14, borderRadius: 10 }}>
                Send →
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
    <div style={{ maxWidth: 960, margin: "0 auto", padding: "32px 24px 56px" }}>
      <div style={{
        display: "flex", justifyContent: "space-between", alignItems: "flex-start",
        gap: 16, flexWrap: "wrap", marginBottom: 24,
      }}>
        <div>
          <h1 style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: 28, fontWeight: 700, margin: "0 0 4px",
            color: "var(--rr-forest)",
          }}>
            📊 Live Monitoring
          </h1>
          <p style={{ color: "var(--rr-muted)", fontSize: 14, margin: 0 }}>
            Real-time solar generation, consumption & savings
          </p>
        </div>
        <div style={{ display: "flex", gap: 4, background: "var(--rr-paper)", borderRadius: 10, padding: 3 }}>
          {["day", "week", "month", "year"].map((t) => (
            <button key={t} onClick={() => setTimeframe(t)}
              style={{
                padding: "6px 14px", borderRadius: 8, fontSize: 13,
                border: "none",
                background: timeframe === t ? "#fff" : "transparent",
                color: timeframe === t ? "var(--rr-forest)" : "var(--rr-muted)",
                fontWeight: timeframe === t ? 600 : 400,
                cursor: "pointer", fontFamily: "inherit",
                boxShadow: timeframe === t ? "0 1px 4px rgba(0,0,0,0.06)" : "none",
              }}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Live Status Bar */}
      <div style={{
        background: "linear-gradient(135deg, #0a2a1a, #14452f)",
        borderRadius: 16, padding: "24px 28px", marginBottom: 20,
        color: "#fff",
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
        gap: 16,
      }}>
        <div>
          <div style={{ fontSize: 11, opacity: 0.5, marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.08em" }}>Status</div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{
              width: 8, height: 8, borderRadius: "50%",
              background: "#34d399", display: "inline-block",
            }} />
            <span style={{ fontSize: 15, fontWeight: 600 }}>System Active</span>
          </div>
        </div>
        <div>
          <div style={{ fontSize: 11, opacity: 0.5, marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.08em" }}>Generating Now</div>
          <div style={{ fontSize: 24, fontWeight: 700 }}>3.2 kW</div>
        </div>
        <div>
          <div style={{ fontSize: 11, opacity: 0.5, marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.08em" }}>Today's Gen</div>
          <div style={{ fontSize: 24, fontWeight: 700 }}>{todayGen} kWh</div>
        </div>
        <div>
          <div style={{ fontSize: 11, opacity: 0.5, marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.08em" }}>Today's Usage</div>
          <div style={{ fontSize: 24, fontWeight: 700 }}>{todayUse} kWh</div>
        </div>
      </div>

      {/* KPI Grid */}
      <div style={{
        display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
        gap: 12, marginBottom: 20,
      }}>
        {[
          { label: "Total Generated", value: `${totalGen.toLocaleString()} kWh`, sub: "lifetime" },
          { label: "Total Savings", value: `₹${totalSavings.toLocaleString()}`, sub: "@ ₹7/kWh" },
          { label: "CO₂ Avoided", value: `${co2Saved} tonnes`, sub: "equivalent" },
          { label: "Exported Today", value: `${todayExport} kWh`, sub: "to grid" },
        ].map((kpi) => (
          <div key={kpi.label} style={{
            background: "#fff", border: "1px solid var(--rr-line)",
            borderRadius: 12, padding: "16px 18px",
          }}>
            <div style={{ fontSize: 11, color: "var(--rr-dim)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 4 }}>
              {kpi.label}
            </div>
            <div style={{ fontSize: 20, fontWeight: 700, color: "var(--rr-forest)" }}>
              {kpi.value}
            </div>
            <div style={{ fontSize: 12, color: "var(--rr-dim)", marginTop: 2 }}>
              {kpi.sub}
            </div>
          </div>
        ))}
      </div>

      {/* Chart */}
      <div style={{
        background: "#fff", border: "1px solid var(--rr-line)",
        borderRadius: 14, padding: "24px", marginBottom: 20,
      }}>
        <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 600, color: "var(--rr-forest)" }}>
          Today's Generation vs Consumption
        </h3>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={hours}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0efeb" />
            <XAxis dataKey="time" tick={{ fontSize: 11 }} interval={3} />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="gen" name="Solar (kWh)" fill="#e8912a" radius={[3,3,0,0]} />
            <Bar dataKey="use" name="Usage (kWh)" fill="#2563eb" radius={[3,3,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Bottom Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <div style={{
          background: "#fff", border: "1px solid var(--rr-line)",
          borderRadius: 14, padding: "24px",
        }}>
          <h3 style={{ margin: "0 0 12px", fontSize: 15, fontWeight: 600, color: "var(--rr-forest)" }}>
            Monthly Performance
          </h3>
          <div style={{ fontSize: 32, fontWeight: 700, color: "var(--rr-forest)" }}>
            720 kWh
          </div>
          <p style={{ margin: "4px 0 0", fontSize: 14, color: "var(--rr-muted)" }}>
            This month's generation<br />
            <span style={{ color: "var(--rr-leaf)", fontWeight: 600 }}>↑ 12%</span> vs last month
          </p>
        </div>
        <div style={{
          background: "#fff", border: "1px solid var(--rr-line)",
          borderRadius: 14, padding: "24px",
        }}>
          <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 600, color: "var(--rr-forest)" }}>
            System Health
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {[
              { label: "Inverter", status: "✅ Online", pct: 100 },
              { label: "Panels", status: "✅ Clean", pct: 98 },
              { label: "Battery", status: "✅ 78% charged", pct: 78 },
              { label: "Grid", status: "✅ Active", pct: 100 },
            ].map((item) => (
              <div key={item.label}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
                  <span style={{ color: "var(--rr-muted)" }}>{item.label}</span>
                  <span style={{ color: "var(--rr-leaf)", fontWeight: 500 }}>{item.status}</span>
                </div>
                <div style={{ height: 4, background: "var(--rr-line)", borderRadius: 2, overflow: "hidden" }}>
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

      <p style={{ fontSize: 13, color: "var(--rr-dim)", marginTop: 24, lineHeight: 1.5 }}>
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
    <div style={{ maxWidth: 960, margin: "0 auto", padding: "32px 24px 56px" }}>
      <h1 style={{
        fontFamily: "'Playfair Display', Georgia, serif",
        fontSize: 28, fontWeight: 700, margin: "0 0 4px",
        color: "var(--rr-forest)",
      }}>
        🔋 Battery Optimizer
      </h1>
      <p style={{ color: "var(--rr-muted)", fontSize: 14, margin: "0 0 24px" }}>
        Add a battery to store excess solar energy and reduce grid dependence
      </p>

      {/* Sliders */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
        <div style={{ background: "#fff", border: "1px solid var(--rr-line)", borderRadius: 14, padding: "24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 500, color: "var(--rr-muted)" }}>Battery Size</h3>
            <span style={{ fontSize: 24, fontWeight: 700, color: "var(--rr-forest)" }}>{batterySize} kWh</span>
          </div>
          <input type="range" min="2" max="20" step="1"
            value={batterySize} onChange={(e) => setBatterySize(+e.target.value)}
            style={{ width: "100%", accentColor: "var(--rr-amber)" }} />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--rr-dim)", marginTop: 4 }}>
            <span>2 kWh</span><span>20 kWh</span>
          </div>
        </div>
        <div style={{ background: "#fff", border: "1px solid var(--rr-line)", borderRadius: 14, padding: "24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 500, color: "var(--rr-muted)" }}>Solar System</h3>
            <span style={{ fontSize: 24, fontWeight: 700, color: "var(--rr-forest)" }}>{solarSize} kW</span>
          </div>
          <input type="range" min="1" max="10" step="0.5"
            value={solarSize} onChange={(e) => setSolarSize(+e.target.value)}
            style={{ width: "100%", accentColor: "var(--rr-amber)" }} />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--rr-dim)", marginTop: 4 }}>
            <span>1 kW</span><span>10 kW</span>
          </div>
        </div>
      </div>

      {/* KPI Grid */}
      <div style={{
        display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
        gap: 12, marginBottom: 20,
      }}>
        {[
          { label: "Battery Cost", value: `₹${batteryCost.toLocaleString()}` },
          { label: "Self-Sufficiency", value: `${selfSufficiency}%`, sub: "reduced grid" },
          { label: "Grid Dependence", value: `${gridDepend}%` },
          { label: "Monthly Saving", value: `₹${monthlySaving.toLocaleString()}` },
          { label: "Payback Period", value: `${paybackYears} yrs` },
          { label: "Usable Storage", value: `${dailyStorage} kWh`, sub: "90% DoD" },
        ].map((kpi) => (
          <div key={kpi.label} style={{
            background: "#fff", border: "1px solid var(--rr-line)",
            borderRadius: 12, padding: "14px 16px",
          }}>
            <div style={{ fontSize: 11, color: "var(--rr-dim)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 4 }}>
              {kpi.label}
            </div>
            <div style={{ fontSize: 18, fontWeight: 700, color: "var(--rr-forest)" }}>
              {kpi.value}
            </div>
            {kpi.sub && <div style={{ fontSize: 11, color: "var(--rr-dim)", marginTop: 2 }}>{kpi.sub}</div>}
          </div>
        ))}
      </div>

      {/* Energy Flow */}
      <div style={{
        background: "#fff", border: "1px solid var(--rr-line)",
        borderRadius: 14, padding: "24px", marginBottom: 20,
      }}>
        <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 600, color: "var(--rr-forest)" }}>
          Energy Flow
        </h3>
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "center",
          gap: 20, flexWrap: "wrap",
        }}>
          {[
            { label: "Solar Panels", icon: "☀️", value: `${solarSize} kW`, color: "#e8912a" },
            { label: "Battery Storage", icon: "🔋", value: `${batterySize} kWh`, color: "#2563eb" },
            { label: "Home Usage", icon: "🏠", value: `${nightUsage} kWh/night`, color: "#2d6a4f" },
            { label: "Grid Export", icon: "⚡", value: `${gridDepend}%`, color: "#7c3aed" },
          ].map((item) => (
            <div key={item.label} style={{
              textAlign: "center", padding: "16px 20px",
              background: "var(--rr-paper)", borderRadius: 12,
              border: `1px solid ${item.color}30`, minWidth: 110,
            }}>
              <div style={{ fontSize: 28, marginBottom: 4 }}>{item.icon}</div>
              <div style={{ fontSize: 17, fontWeight: 700, color: item.color }}>{item.value}</div>
              <div style={{ fontSize: 11, color: "var(--rr-dim)", marginTop: 2 }}>{item.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Tips */}
      <div style={{
        background: "#fff", border: "1px solid var(--rr-line)",
        borderRadius: 14, padding: "24px",
      }}>
        <h3 style={{ margin: "0 0 12px", fontSize: 15, fontWeight: 600, color: "var(--rr-forest)" }}>
          Optimization Tips
        </h3>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {[
            "Run heavy appliances (washing machine, AC) during peak solar hours (10 AM - 3 PM)",
            "Set battery to charge during off-peak grid hours if tariff is lower",
            `A ${batterySize}kWh battery covers about ${selfSufficiency}% of your nightly usage`,
            "Consider time-of-day tariffs to maximize savings with battery",
          ].map((tip, i) => (
            <div key={i} style={{
              display: "flex", gap: 10, alignItems: "flex-start",
              padding: "10px 14px", background: "var(--rr-paper)",
              borderRadius: 8, fontSize: 13, color: "var(--rr-muted)",
            }}>
              <span style={{ color: "var(--rr-amber)", flexShrink: 0 }}>💡</span>
              <span>{tip}</span>
            </div>
          ))}
        </div>
      </div>

      <p style={{ fontSize: 13, color: "var(--rr-dim)", marginTop: 20, lineHeight: 1.5 }}>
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
    <div style={{ maxWidth: 960, margin: "0 auto", padding: "32px 24px 56px" }}>
      <h1 style={{
        fontFamily: "'Playfair Display', Georgia, serif",
        fontSize: 28, fontWeight: 700, margin: "0 0 4px",
        color: "var(--rr-forest)",
      }}>
        🛠️ Fault Detection & Service
      </h1>
      <p style={{ color: "var(--rr-muted)", fontSize: 14, margin: "0 0 24px" }}>
        AI detects faults instantly and connects you with authorized service centres
      </p>

      {/* Search Bar */}
      <div style={{
        background: "#fff", border: "1px solid var(--rr-line)",
        borderRadius: 14, padding: "24px", marginBottom: 20,
      }}>
        <div style={{ display: "flex", gap: 12, alignItems: "flex-end", flexWrap: "wrap" }}>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ fontSize: 13, fontWeight: 500, color: "var(--rr-forest)", marginBottom: 6 }}>
              System ID / Consumer No.
            </div>
            <input value={systemId} onChange={(e) => setSystemId(e.target.value)}
              placeholder="Enter your system ID"
              style={{
                width: "100%", height: 44, padding: "0 14px", fontSize: 14,
                border: "1.5px solid var(--rr-outline)", borderRadius: 10,
                fontFamily: "inherit", outline: "none",
              }} />
          </div>
          <button className="gov-btn" onClick={runDiagnostic} disabled={scanning}
            style={{ padding: "10px 24px", height: 44, fontSize: 14 }}>
            {scanning ? "🔍 Scanning..." : "🔍 Run Diagnostic"}
          </button>
        </div>
      </div>

      {scanning && (
        <div style={{
          background: "#fff", border: "1px solid var(--rr-line)",
          borderRadius: 14, padding: "40px 32px", marginBottom: 20,
          textAlign: "center",
        }}>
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
          {/* Status Banner */}
          <div style={{
            background: results.status === "healthy"
              ? "linear-gradient(135deg, #e8f5ee, #f0faf2)"
              : "linear-gradient(135deg, #fef3e2, #fff5e6)",
            borderRadius: 14, padding: "20px 24px", marginBottom: 20,
            border: `1px solid ${results.status === "healthy" ? "var(--rr-leaf-border)" : "var(--rr-amber-border)"}`,
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{
                width: 48, height: 48, borderRadius: "50%",
                background: results.status === "healthy"
                  ? "linear-gradient(135deg, #2d6a4f, #40916c)"
                  : "linear-gradient(135deg, #e8912a, #f59e0b)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 24, flexShrink: 0,
              }}>
                {results.status === "healthy" ? "✅" : "⚠️"}
              </div>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: "var(--rr-forest)" }}>
                  System Health Score: {results.score}/100
                </div>
                <p style={{ margin: "2px 0 0", fontSize: 14, color: "var(--rr-muted)" }}>
                  {results.message}
                </p>
              </div>
            </div>
          </div>

          {/* Check List */}
          <div style={{
            background: "#fff", border: "1px solid var(--rr-line)",
            borderRadius: 14, padding: "24px", marginBottom: 20,
          }}>
            <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 600, color: "var(--rr-forest)" }}>
              Diagnostic Results
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {results.checks.map((check) => (
                <div key={check.name} style={{
                  display: "flex", alignItems: "center", gap: 12,
                  padding: "12px 16px",
                  background: check.status === "pass" ? "var(--rr-leaf-soft)" : "var(--rr-amber-soft)",
                  borderRadius: 10,
                  border: `1px solid ${check.status === "pass" ? "var(--rr-leaf-border)" : "var(--rr-amber-border)"}`,
                }}>
                  <span style={{ fontSize: 18, flexShrink: 0 }}>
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

          {/* Service Centres */}
          <div style={{
            background: "#fff", border: "1px solid var(--rr-line)",
            borderRadius: 14, padding: "24px",
          }}>
            <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 600, color: "var(--rr-forest)" }}>
              🔧 Authorized Service Centres Near You
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {serviceCenters.map((sc) => (
                <div key={sc.name} style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  gap: 12, padding: "14px 16px",
                  background: "var(--rr-paper)", borderRadius: 10,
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

      <p style={{ fontSize: 13, color: "var(--rr-dim)", marginTop: 24, lineHeight: 1.5 }}>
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
    <div style={{ maxWidth: 960, margin: "0 auto", padding: "32px 24px 56px" }}>
      <h1 style={{
        fontFamily: "'Playfair Display', Georgia, serif",
        fontSize: 28, fontWeight: 700, margin: "0 0 4px",
        color: "var(--rr-forest)",
      }}>
        💰 Subsidies & Schemes
      </h1>
      <p style={{ color: "var(--rr-muted)", fontSize: 14, margin: "0 0 24px" }}>
        Find every subsidy, scheme, and tax benefit available in your state and district
      </p>

      {/* Selectors */}
      <div style={{
        background: "#fff", border: "1px solid var(--rr-line)",
        borderRadius: 14, padding: "24px", marginBottom: 20,
      }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 500, color: "var(--rr-forest)", marginBottom: 6 }}>
              Select State
            </div>
            <select value={selectedState} onChange={(e) => setSelectedState(e.target.value)}
              style={{
                width: "100%", height: 44, padding: "0 14px", fontSize: 14,
                border: "1.5px solid var(--rr-outline)", borderRadius: 10,
                fontFamily: "inherit", outline: "none", background: "#fff",
              }}>
              <option>Karnataka</option>
              <option>Maharashtra</option>
            </select>
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 500, color: "var(--rr-forest)", marginBottom: 6 }}>
              Select District
            </div>
            <select value={selectedDistrict} onChange={(e) => setSelectedDistrict(e.target.value)}
              style={{
                width: "100%", height: 44, padding: "0 14px", fontSize: 14,
                border: "1.5px solid var(--rr-outline)", borderRadius: 10,
                fontFamily: "inherit", outline: "none", background: "#fff",
              }}>
              {(districts[selectedState] || []).map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Central */}
      <div style={{
        background: "#fff", border: "1px solid var(--rr-line)",
        borderRadius: 14, padding: "24px", marginBottom: 16,
        borderLeft: "3px solid var(--rr-sky)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
          <span style={{ fontSize: 24 }}>🏛️</span>
          <div>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: "var(--rr-forest)" }}>
              {current.central.name}
            </h3>
            <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--rr-muted)" }}>
              {current.central.details}
            </p>
          </div>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{
            width: "100%", borderCollapse: "collapse", fontSize: 14,
          }}>
            <thead>
              <tr>
                <th style={{ textAlign: "left", padding: "8px 12px", background: "var(--rr-leaf-soft)", color: "var(--rr-forest)", fontWeight: 600, borderBottom: "1px solid var(--rr-line)" }}>System Size</th>
                <th style={{ textAlign: "left", padding: "8px 12px", background: "var(--rr-leaf-soft)", color: "var(--rr-forest)", fontWeight: 600, borderBottom: "1px solid var(--rr-line)" }}>Subsidy Amount</th>
              </tr>
            </thead>
            <tbody>
              {current.central.slabs.map((slab) => (
                <tr key={slab.upto}>
                  <td style={{ padding: "8px 12px", borderBottom: "1px solid var(--rr-line)", color: "var(--rr-muted)" }}>Up to {slab.upto}</td>
                  <td style={{ padding: "8px 12px", borderBottom: "1px solid var(--rr-line)", fontWeight: 600, color: "var(--rr-forest)" }}>{slab.amount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* State */}
      <div style={{
        background: "#fff", border: "1px solid var(--rr-line)",
        borderRadius: 14, padding: "24px", marginBottom: 16,
        borderLeft: "3px solid var(--rr-amber)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
          <span style={{ fontSize: 24 }}>🏗️</span>
          <div>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: "var(--rr-forest)" }}>
              {current.state.name}
            </h3>
            <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--rr-muted)" }}>
              {current.state.details}
            </p>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {current.state.benefits.map((b, i) => (
            <div key={i} style={{
              display: "flex", gap: 8, alignItems: "center",
              fontSize: 14, color: "var(--rr-muted)",
            }}>
              <span style={{ color: "var(--rr-amber)" }}>✓</span>
              <span>{b}</span>
            </div>
          ))}
        </div>
      </div>

      {/* DISCOM */}
      <div style={{
        background: "#fff", border: "1px solid var(--rr-line)",
        borderRadius: 14, padding: "24px", marginBottom: 20,
        borderLeft: "3px solid var(--rr-leaf)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
          <span style={{ fontSize: 24 }}>⚡</span>
          <div>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: "var(--rr-forest)" }}>
              {current.discom.name}
            </h3>
            <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--rr-muted)" }}>
              {current.discom.details}
            </p>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {current.discom.benefits.map((b, i) => (
            <div key={i} style={{
              display: "flex", gap: 8, alignItems: "center",
              fontSize: 14, color: "var(--rr-muted)",
            }}>
              <span style={{ color: "var(--rr-leaf)" }}>✓</span>
              <span>{b}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Tax Benefits */}
      <div style={{
        background: "#fff", border: "1px solid var(--rr-line)",
        borderRadius: 14, padding: "24px", marginBottom: 20,
      }}>
        <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 600, color: "var(--rr-forest)" }}>
          💰 Tax Benefits
        </h3>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {[
            { title: "Accelerated Depreciation", desc: "Businesses can claim 40% depreciation on solar assets in the first year under Income Tax Act.", pct: "40%" },
            { title: "GST Reduction", desc: "Solar panels and inverters attract 5% GST (reduced from 18%).", pct: "5%" },
            { title: "Customs Duty Exemption", desc: "Certain solar components imported for renewable energy projects are exempt from customs duty.", pct: "0%" },
          ].map((benefit) => (
            <div key={benefit.title} style={{
              display: "flex", justifyContent: "space-between", alignItems: "center",
              gap: 16, padding: "12px 16px",
              background: "var(--rr-paper)", borderRadius: 10,
            }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14, color: "var(--rr-forest)" }}>
                  {benefit.title}
                </div>
                <div style={{ fontSize: 13, color: "var(--rr-muted)" }}>
                  {benefit.desc}
                </div>
              </div>
              <span style={{ fontSize: 18, fontWeight: 700, color: "var(--rr-leaf)", whiteSpace: "nowrap" }}>
                {benefit.pct}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div style={{
        background: "linear-gradient(135deg, var(--rr-leaf-soft), rgba(232,245,238,0.5))",
        borderRadius: 14, padding: "24px 28px",
        border: "1px solid var(--rr-leaf-border)",
        textAlign: "center",
      }}>
        <h3 style={{ margin: "0 0 8px", color: "var(--rr-forest)", fontSize: 16 }}>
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

      <p style={{ fontSize: 13, color: "var(--rr-dim)", marginTop: 20, lineHeight: 1.5 }}>
        Subsidy information is indicative. Verify all amounts and eligibility on the official PM Surya Ghar portal and with your local DISCOM.
      </p>
    </div>
  );
}

