import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis, Legend,
} from "recharts";
import { STATES } from "./india";
import "./gov.css";

const API = import.meta.env.VITE_API_BASE ?? "";

const subsidy = (kw) => 30000 * Math.min(kw, 2) + 18000 * Math.max(0, Math.min(kw, 3) - 2);
const inr = (n, d = 0) => (n == null || Number.isNaN(n) ? "—" : Number(n).toLocaleString("en-IN", { maximumFractionDigits: d }));

/* ── Animated sun icon ── */
function SunIcon() {
  return (
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none" style={{ animation: "spin 20s linear infinite" }}>
      <circle cx="24" cy="24" r="10" fill="url(#sunGrad)" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
        const rad = (a * Math.PI) / 180;
        return (
          <line key={a} x1={24 + 14 * Math.cos(rad)} y1={24 + 14 * Math.sin(rad)}
            x2={24 + 18 * Math.cos(rad)} y2={24 + 18 * Math.sin(rad)}
            stroke="#e8912a" strokeWidth="2.5" strokeLinecap="round"
            style={{ animation: "pulseRay 2s ease-in-out infinite", animationDelay: `${a * 0.02}s` }} />
        );
      })}
      <defs>
        <radialGradient id="sunGrad" cx="50%" cy="50%">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#e8912a" />
        </radialGradient>
      </defs>
    </svg>
  );
}

/* ── Floating particle background ── */
function Particles() {
  return (
    <div style={{ position: "fixed", inset: 0, pointerEvents: "none", overflow: "hidden", zIndex: 0 }}>
      {Array.from({ length: 15 }).map((_, i) => (
        <div key={i} style={{
          position: "absolute",
          width: Math.random() * 6 + 3,
          height: Math.random() * 6 + 3,
          borderRadius: "50%",
          background: i % 3 === 0 ? "rgba(232, 145, 42, 0.2)" : i % 3 === 1 ? "rgba(37, 99, 235, 0.15)" : "rgba(124, 58, 237, 0.12)",
          left: `${Math.random() * 100}%`,
          top: `${Math.random() * 100}%`,
          animation: `float${i % 3} ${6 + Math.random() * 8}s ease-in-out infinite`,
          animationDelay: `${Math.random() * 5}s`,
        }} />
      ))}
      <style>{`
        @keyframes float0 { 0%,100% { transform: translateY(0) translateX(0); } 50% { transform: translateY(-30px) translateX(10px); } }
        @keyframes float1 { 0%,100% { transform: translateY(0) translateX(0); } 50% { transform: translateY(20px) translateX(-15px); } }
        @keyframes float2 { 0%,100% { transform: translateY(0) translateX(0); } 50% { transform: translateY(-15px) translateX(-8px); } }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes pulseRay { 0%,100% { opacity: 0.4; } 50% { opacity: 1; } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes glow { 0%,100% { box-shadow: 0 0 20px rgba(232,145,42,0.2); } 50% { box-shadow: 0 0 40px rgba(232,145,42,0.4); } }
        .animate-in { animation: slideUp 0.6s ease-out both; }
        .stagger-1 { animation-delay: 0.1s; }
        .stagger-2 { animation-delay: 0.2s; }
        .stagger-3 { animation-delay: 0.3s; }
        .stagger-4 { animation-delay: 0.4s; }
      `}</style>
    </div>
  );
}

export default function RoofVisualiser() {
  const [search, setSearch] = useState("");
  const [places, setPlaces] = useState([]);
  const [selected, setSelected] = useState(null);
  const [showDropdown, setShowDropdown] = useState(false);

  const [stateName, setStateName] = useState("Karnataka");
  const [district, setDistrict] = useState("Bengaluru Urban");
  const [discom, setDiscom] = useState("BESCOM");
  const [consumerNo, setConsumerNo] = useState("DEMO12345678");
  const [load, setLoad] = useState(3);
  const [watt, setWatt] = useState(500);
  const [tilt, setTilt] = useState(15);

  const [est, setEst] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [tab, setTab] = useState("overview");
  const [downloading, setDownloading] = useState(false);

  const stateObj = STATES.find((s) => s.name === stateName) || STATES[0];
  const districts = stateObj.districts;
  const discoms = stateObj.discoms;

  useEffect(() => {
    if (!districts.includes(district)) setDistrict(districts[0]);
    if (!discoms.includes(discom)) setDiscom(discoms[0]);
  }, [stateName]);

  useEffect(() => {
    if (!search.trim()) { setPlaces([]); setShowDropdown(false); return; }
    const t = setTimeout(() => {
      axios.get(`${API}/api/places`, { params: { q: search } })
        .then((r) => { setPlaces(r.data || []); setShowDropdown(true); })
        .catch(() => { setPlaces([]); setShowDropdown(false); });
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const selectPlace = (p) => {
    setSelected(p);
    setSearch(`${p.name}, ${p.admin1 || ""}`);
    setShowDropdown(false);
    setEst(null);
    setErr("");
  };

  const runEstimate = async () => {
    if (!selected) { setErr("Please search and select a location first."); return; }
    setBusy(true);
    setErr("");
    setEst(null);
    try {
      const { data } = await axios.post(`${API}/api/estimate`, {
        name: district,
        admin1: stateName,
        lat: selected.latitude,
        lon: selected.longitude,
        kw: Math.max(1, Math.min(load * 1.2, 10)),
        tilt,
        azim: 180,
        sload: load || 3,
        rate: 8,
        bills: Array(12).fill(Math.round(Math.max(1, load || 3) * 120 * 8)),
      });
      setEst(data);
      setTab("overview");
    } catch (e) {
      setErr(e.response?.data?.detail || e.message);
    } finally {
      setBusy(false);
    }
  };

  const download = async () => {
    if (!selected || !est) return;
    setDownloading(true);
    try {
      const r = await axios.post(`${API}/api/report`, {
        name: district, admin1: stateName,
        lat: selected.latitude, lon: selected.longitude,
        kw: est.kw || Math.max(1, Math.min(load * 1.2, 10)),
        tilt, azim: 180, sload: load || 3,
        rate: 8, bills: Array(12).fill(Math.round(Math.max(1, load || 3) * 120 * 8)),
      }, { responseType: "blob" });
      const url = URL.createObjectURL(r.data);
      const a = document.createElement("a");
      a.href = url; a.download = "roofray_estimate.pdf";
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setErr(e.message);
    } finally {
      setDownloading(false);
    }
  };

  const kw = Math.max(1, Math.min(load * 1.2, 10));
  const totalCost = kw * 65000;
  const subsidyAmt = subsidy(kw);
  const consumerShare = Math.max(0, totalCost - subsidyAmt);
  const generation = est?.generation_kwh || 0;
  const cuf = kw > 0 ? (generation / (kw * 8760)) * 100 : 0;
  const co2 = (generation * 0.82) / 1000;
  const payback = est?.payback_years;
  const monthly = est?.monthly || [];
  const cash = (est?.cash_25y || []).map((v, i) => ({ year: i, cash: +(v / 100000).toFixed(2) }));
  const billDrop = est?.savings_per_year || 0;
  const nearestSize = est?.sizes?.length
    ? est.sizes.reduce((a, b) => (Math.abs(b.kw - kw) < Math.abs(a.kw - kw) ? b : a), est.sizes[0])
    : null;
  const irr = nearestSize?.irr_pct;

  const hasResults = est && !busy;

  return (
    <div style={{ position: "relative" }}>
      <Particles />

      <div className="gov-page" style={{ maxWidth: 960, position: "relative", zIndex: 1 }}>

        {/* ── Creative Hero Section ── */}
        {!hasResults && (
          <div className="animate-in" style={{
            textAlign: "center",
            padding: "40px 0 32px",
          }}>
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
              <SunIcon />
            </div>
            <h1 style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: 42,
              fontWeight: 700,
              lineHeight: 1.15,
              margin: "0 0 12px",
              background: "linear-gradient(135deg, #0a2a1a 0%, #14452f 40%, #2563eb 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
              letterSpacing: "-0.03em",
            }}>
              Your Solar Estimate,<br />Instantly
            </h1>
            <p style={{
              color: "var(--rr-muted)",
              fontSize: 17,
              lineHeight: 1.6,
              maxWidth: 520,
              margin: "0 auto 32px",
            }}>
              Search your location and get a clear, honest solar estimate — no signup, no pressure.
            </p>
          </div>
        )}

        {/* ── Results Header ── */}
        {hasResults && (
          <div className="animate-in" style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
            marginBottom: 24,
            flexWrap: "wrap",
          }}>
            <div>
              <h1 style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: 30,
                fontWeight: 700,
                margin: "0 0 4px",
                background: "linear-gradient(135deg, #0a2a1a 0%, #14452f 40%, #2563eb 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}>
                Your Solar Estimate
              </h1>
              <p style={{ color: "var(--rr-muted)", fontSize: 14, margin: 0 }}>
                {selected?.name}, {district} · {kw.toFixed(1)} kW system
              </p>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="gov-btn-outline" onClick={() => { setEst(null); setSearch(""); setSelected(null); }}
                style={{ fontSize: 13, padding: "8px 16px" }}>
                ← New search
              </button>
              <button className="gov-btn" onClick={download} disabled={downloading}
                style={{ fontSize: 13, padding: "8px 16px" }}>
                {downloading ? "Preparing…" : "📄 PDF"}
              </button>
            </div>
          </div>
        )}

        {/* ── Search & Input Card ── */}
        <div className={`gov-card animate-in ${!hasResults ? "stagger-1" : ""}`} style={{
          marginBottom: hasResults ? 24 : 0,
          border: hasResults ? "1px solid var(--rr-line)" : "1px solid var(--rr-leaf-border)",
          background: hasResults
            ? "var(--grad-card)"
            : "linear-gradient(145deg, rgba(255,255,255,0.95), rgba(255,255,255,0.85))",
          boxShadow: hasResults
            ? "0 1px 3px rgba(0,0,0,0.04), 0 8px 32px rgba(0,0,0,0.04)"
            : "0 4px 24px rgba(10,42,26,0.06), 0 12px 48px rgba(37,99,235,0.04)",
          animation: hasResults ? "none" : "glow 3s ease-in-out infinite",
          transition: "all 0.3s ease",
        }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {/* Location search */}
            <div className="gov-field" style={{ position: "relative" }}>
              <span style={{ fontSize: 15, fontWeight: 600, color: "var(--rr-forest)" }}>
                🔍 Where is your property?
              </span>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search any city, town, or place in India…"
                style={{
                  height: 52,
                  fontSize: 16,
                  paddingLeft: 18,
                  borderRadius: 12,
                  border: "2px solid var(--rr-outline)",
                  transition: "all 0.2s ease",
                }}
                onFocus={() => places.length > 0 && setShowDropdown(true)}
                onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
              />
              {showDropdown && places.length > 0 && (
                <ul className="rv-results" style={{ top: "100%", marginTop: 4 }}>
                  {places.slice(0, 8).map((p, i) => (
                    <li key={i} style={{ listStyle: "none" }}>
                      <button type="button" onClick={() => selectPlace(p)}
                        style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 2 }}>
                        <b>{p.name}</b>
                        <span>{p.admin1}{p.admin1 && " · "}Lat: {p.latitude?.toFixed(4)}, Lon: {p.longitude?.toFixed(4)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {selected && (
              <div className="animate-in" style={{
                background: "linear-gradient(135deg, var(--rr-leaf-soft), rgba(232,245,238,0.5))",
                borderRadius: 10,
                padding: "12px 16px",
                border: "1px solid var(--rr-leaf-border)",
                display: "flex",
                alignItems: "center",
                gap: 12,
                fontSize: 14,
              }}>
                <span style={{ fontSize: 24 }}>📍</span>
                <div>
                  <b style={{ color: "var(--rr-forest)" }}>{selected.name}</b>
                  <span style={{ color: "var(--rr-muted)", marginLeft: 8 }}>
                    {selected.admin1} · {selected.latitude?.toFixed(4)}, {selected.longitude?.toFixed(4)}
                  </span>
                </div>
              </div>
            )}

            {/* Collapsible details */}
            <details style={{
              border: "1px solid var(--rr-line)",
              borderRadius: 10,
              padding: "12px 16px",
              background: "rgba(247,246,242,0.5)",
            }}>
              <summary style={{
                cursor: "pointer",
                fontWeight: 500,
                fontSize: 14,
                color: "var(--rr-muted)",
                userSelect: "none",
              }}>
                ⚙️ Advanced settings (optional)
              </summary>
              <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                  <div className="gov-field">
                    <span>State</span>
                    <select value={stateName} onChange={(e) => setStateName(e.target.value)}>
                      {STATES.map((s) => <option key={s.name}>{s.name}</option>)}
                    </select>
                  </div>
                  <div className="gov-field">
                    <span>District</span>
                    <select value={district} onChange={(e) => setDistrict(e.target.value)}>
                      {districts.map((d) => <option key={d}>{d}</option>)}
                    </select>
                  </div>
                  <div className="gov-field">
                    <span>Discom</span>
                    <select value={discom} onChange={(e) => setDiscom(e.target.value)}>
                      {discoms.map((d) => <option key={d}>{d}</option>)}
                    </select>
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                  <div className="gov-field">
                    <span>Consumer No.</span>
                    <input value={consumerNo} onChange={(e) => setConsumerNo(e.target.value)} placeholder="Optional" maxLength={20} />
                  </div>
                  <div className="gov-field">
                    <span>Load (kW)</span>
                    <input type="number" min="0.5" step="0.5" value={load} onChange={(e) => setLoad(+e.target.value)} />
                  </div>
                  <div className="gov-field">
                    <span>Panel Rating</span>
                    <select value={watt} onChange={(e) => setWatt(+e.target.value)}>
                      <option value={450}>450 W</option>
                      <option value={500}>500 W</option>
                      <option value={550}>550 W</option>
                      <option value={600}>600 W</option>
                    </select>
                  </div>
                </div>
                <div className="gov-field">
                  <span>Tilt: {tilt}°</span>
                  <input type="range" min="0" max="30" value={tilt} onChange={(e) => setTilt(+e.target.value)} />
                </div>
              </div>
            </details>

            {err && <p className="gov-error">{err}</p>}

            <button className="gov-btn" onClick={runEstimate} disabled={busy || !selected}
              style={{
                width: "100%",
                justifyContent: "center",
                padding: "16px 24px",
                fontSize: 17,
                fontWeight: 600,
                borderRadius: 12,
                background: !selected
                  ? "linear-gradient(135deg, #c9ceca, #e6e4df)"
                  : "linear-gradient(135deg, #0a2a1a 0%, #14452f 50%, #2563eb 100%)",
                boxShadow: selected ? "0 4px 20px rgba(10,42,26,0.3)" : "none",
                cursor: selected ? "pointer" : "not-allowed",
                opacity: selected ? 1 : 0.6,
                transition: "all 0.3s ease",
              }}>
              {busy ? (
                <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{
                    width: 18, height: 18, border: "2px solid rgba(255,255,255,0.3)",
                    borderTopColor: "#fff", borderRadius: "50%",
                    animation: "spin 0.8s linear infinite",
                  }} />
                  Calculating your estimate…
                </span>
              ) : hasResults ? (
                "🔄 Recalculate"
              ) : (
                "☀️ Get My Solar Estimate"
              )}
            </button>

            {!hasResults && (
              <p style={{
                textAlign: "center",
                color: "var(--rr-dim)",
                fontSize: 13,
                margin: 0,
                lineHeight: 1.5,
              }}>
                Search for a location above, then click to get your instant estimate.
              </p>
            )}
          </div>
        </div>

        {/* ── Loading State ── */}
        {busy && (
          <div className="gov-card animate-in stagger-2" style={{
            textAlign: "center",
            padding: "48px 32px",
            marginTop: 24,
          }}>
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
              <SunIcon />
            </div>
            <div style={{ fontSize: 15, color: "var(--rr-muted)", lineHeight: 1.6 }}>
              <b style={{ color: "var(--rr-forest)" }}>Crunching the numbers…</b><br />
              Using PVGIS sunlight data for your location
            </div>
          </div>
        )}

        {/* ── Results ── */}
        {est && !busy && (
          <>
            <div className="rtse-kpis animate-in stagger-1" style={{ marginBottom: 24 }}>
              <div style={{ borderLeft: "3px solid var(--rr-leaf)" }}>
                <span>Recommended size</span>
                <b>{kw.toFixed(1)} kW</b>
                <small>{Math.max(1, Math.round((kw * 1000) / watt))} panels</small>
              </div>
              <div style={{ borderLeft: "3px solid var(--rr-amber)" }}>
                <span>Annual generation</span>
                <b>{inr(generation)} kWh</b>
                <small>{inr(kw ? generation / kw : 0)} kWh/kW</small>
              </div>
              <div style={{ borderLeft: "3px solid var(--rr-accent)" }}>
                <span>System cost</span>
                <b>₹{inr(totalCost)}</b>
                <small>@ ₹65,000/kW</small>
              </div>
              <div style={{ borderLeft: "3px solid #0d9488" }}>
                <span>Central subsidy</span>
                <b>₹{inr(subsidyAmt)}</b>
                <small>PM Surya Ghar</small>
              </div>
              <div style={{ borderLeft: "3px solid var(--rr-sky)" }}>
                <span>Your cost</span>
                <b>₹{inr(consumerShare)}</b>
                <small>after subsidy</small>
              </div>
              <div style={{ borderLeft: "3px solid #e11d48" }}>
                <span>Payback period</span>
                <b>{payback ? `${payback.toFixed(1)} yrs` : "—"}</b>
                <small>simple payback</small>
              </div>
              <div style={{ borderLeft: "3px solid var(--rr-leaf)" }}>
                <span>ROI (IRR)</span>
                <b>{irr != null ? `${irr}%` : "—"}</b>
                <small>over 25 years</small>
              </div>
              <div style={{ borderLeft: "3px solid var(--rr-amber)" }}>
                <span>CUF</span>
                <b>{cuf ? `${cuf.toFixed(1)}%` : "—"}</b>
                <small>capacity utilisation</small>
              </div>
            </div>

            <div className="rtse-tabs animate-in stagger-2">
              {[
                ["overview", "📊 Overview"],
                ["savings", "💰 Savings"],
                ["generation", "☀️ Generation"],
                ["details", "🔧 Details"],
              ].map(([id, label]) => (
                <button key={id} className={tab === id ? "on" : ""} onClick={() => setTab(id)}>
                  {label}
                </button>
              ))}
            </div>

            {tab === "overview" && (
              <div className="animate-in stagger-3">
                <div className="rtse-panels">
                  <div className="gov-card">
                    <h3>Capital Cost</h3>
                    <div className="rtse-big">₹{inr(totalCost)}</div>
                    <p>Your investment after central subsidy: <b>₹{inr(consumerShare)}</b> for a <b>{kw.toFixed(1)} kW</b> system.</p>
                    <div className="rtse-cost-rows">
                      <div><span>System cost</span><b>₹{inr(totalCost)}</b></div>
                      <div><span>PM Surya Ghar subsidy</span><b className="green">− ₹{inr(subsidyAmt)}</b></div>
                      <div><span>Your share</span><b>₹{inr(consumerShare)}</b></div>
                    </div>
                  </div>
                  <div className="gov-card">
                    <h3>Estimated Payback</h3>
                    <div className="rtse-big">{payback ? `${payback.toFixed(1)} years` : "—"}</div>
                    <p>Yearly bill drops by <b>₹{inr(billDrop)}</b>, about <b>₹{inr(billDrop / 12)}</b> saved every month.</p>
                    <p className="gov-hint">Based on net metering and default tariff assumptions.</p>
                  </div>
                </div>

                <div className="gov-card">
                  <h3>Monthly Solar Generation & Bill Impact</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={monthly}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="solar_kwh" name="Solar kWh" fill="#e8912a" />
                      <Bar dataKey="used_kwh" name="Consumption kWh" fill="#c7deee" />
                      <Bar dataKey="bill_with_solar" name="Net bill ₹" fill="#2d6a4f" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {tab === "savings" && (
              <div className="animate-in stagger-3">
                <div className="gov-card">
                  <h3>Cumulative Net Savings (₹ Lakhs)</h3>
                  <ResponsiveContainer width="100%" height={280}>
                    <LineChart data={cash}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="year" />
                      <YAxis />
                      <Tooltip formatter={(v) => `₹${v} L`} />
                      <Line type="monotone" dataKey="cash" stroke="#2d6a4f" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="gov-card">
                  <h3>Compare System Sizes</h3>
                  {est?.sizes && (
                    <div className="gov-table-wrap">
                      <table className="gov-table">
                        <thead>
                          <tr><th>Size (kW)</th><th>Cost after subsidy</th><th>Year-1 saving</th><th>Payback</th><th>IRR %</th><th>25-yr net</th></tr>
                        </thead>
                        <tbody>
                          {est.sizes.map((r) => (
                            <tr key={r.kw}>
                              <td><b>{r.kw}</b></td>
                              <td>₹{inr(r.cost_after_subsidy)}</td>
                              <td>₹{inr(r.year1_saving)}</td>
                              <td>{r.payback ?? "n/a"}</td>
                              <td>{r.irr_pct}</td>
                              <td>₹{inr(r.net_25y)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === "generation" && (
              <div className="animate-in stagger-3">
                <div className="rtse-kpis small">
                  <div><span>Annual</span><b>{inr(generation)} kWh</b></div>
                  <div><span>Daily average</span><b>{inr(generation / 365)} kWh</b></div>
                  <div><span>Specific yield</span><b>{inr(kw ? generation / kw : 0)} kWh/kW</b></div>
                  <div><span>CO₂ avoided</span><b>{co2.toFixed(1)} t/yr</b></div>
                </div>
                <div className="gov-card">
                  <h3>Monthly Generation (kWh)</h3>
                  <ResponsiveContainer width="100%" height={320}>
                    <BarChart data={monthly}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="solar_kwh" name="Solar kWh" fill="#e8912a" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="gov-card">
                  <h3>Monthly Breakdown</h3>
                  <div className="gov-table-wrap">
                    <table className="gov-table">
                      <thead>
                        <tr><th>Month</th><th>Consumption (kWh)</th><th>Bill before (₹)</th><th>Solar (kWh)</th><th>Net bill (₹)</th></tr>
                      </thead>
                      <tbody>
                        {monthly.map((m) => (
                          <tr key={m.month}>
                            <td>{m.month}</td><td>{inr(m.used_kwh)}</td><td>{inr(m.bill_now)}</td>
                            <td>{inr(m.solar_kwh)}</td><td>{inr(m.bill_with_solar)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {tab === "details" && (
              <div className="animate-in stagger-3">
                <div className="gov-card">
                  <h3>Costing Parameters</h3>
                  <p className="gov-hint">Indicative defaults used for this estimate.</p>
                  <div className="gov-table-wrap">
                    <table className="gov-table">
                      <tbody>
                        {[
                          ["Module (₹/W)", "27"],
                          ["Inverter (₹/W)", "8"],
                          ["Mounting structure (₹/W)", "7"],
                          ["BoS — cabling, auxiliaries (₹/W)", "6"],
                          ["Degradation rate (%/yr)", "0.8"],
                          ["O&M cost (% of capital)", "1.0"],
                          ["Inverter life (years)", "10"],
                          ["Plant life (years)", "25"],
                          ["Debt financing (%)", "60"],
                          ["Loan term (years)", "10"],
                          ["Interest rate (%)", "9.5"],
                          ["Retail tariff (₹/kWh)", "5.8"],
                        ].map(([k, v]) => (
                          <tr key={k}><td>{k}</td><td><b>{v}</b></td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            <p className="gov-disclaimer animate-in stagger-4">
              Estimate only — not a quote and not financial advice. Tariff, cost, subsidy and generation figures are
              assumptions; verify them with a registered vendor before installing.
            </p>
          </>
        )}

        {/* ── Bottom CTA when no results ── */}
        {!hasResults && !busy && (
          <div className="animate-in stagger-3" style={{
            textAlign: "center",
            marginTop: 48,
            padding: "32px 0",
            borderTop: "1px solid var(--rr-line)",
          }}>
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 24,
              maxWidth: 720,
              margin: "0 auto",
            }}>
              {[
                { icon: "🔍", title: "Search", desc: "Type any city or town in India" },
                { icon: "☀️", title: "Instant Estimate", desc: "Get solar potential in seconds" },
                { icon: "📊", title: "Clear Results", desc: "Cost, savings, payback & more" },
              ].map((item) => (
                <div key={item.title} style={{
                  padding: 20,
                  borderRadius: 12,
                  background: "rgba(255,255,255,0.6)",
                  border: "1px solid var(--rr-line)",
                }}>
                  <div style={{ fontSize: 28, marginBottom: 8 }}>{item.icon}</div>
                  <h3 style={{ margin: "0 0 4px", fontSize: 15, fontWeight: 600, color: "var(--rr-forest)" }}>
                    {item.title}
                  </h3>
                  <p style={{ margin: 0, fontSize: 13, color: "var(--rr-muted)", lineHeight: 1.5 }}>
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}