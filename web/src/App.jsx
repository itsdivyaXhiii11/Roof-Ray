import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import {
  Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis, Legend,
} from "recharts";
import "./App.css";

const API = import.meta.env.VITE_API_BASE ?? "";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const BENGALURU = {
  id: 1277333, name: "Bengaluru", admin1: "Karnataka",
  latitude: 12.97194, longitude: 77.59369,
};
const TILE = 256;
const IMAGERY = (z, x, y) =>
  `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;

const lon2x = (lon, z) => ((lon + 180) / 360) * 2 ** z * TILE;
const lat2y = (lat, z) => {
  const r = (lat * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z * TILE;
};
const x2lon = (x, z) => (x / (2 ** z * TILE)) * 360 - 180;
const y2lat = (y, z) => {
  const n = Math.PI - (2 * Math.PI * y) / (2 ** z * TILE);
  return (180 / Math.PI) * Math.atan(Math.sinh(n));
};

const fmt = (n) => (n == null || Number.isNaN(n) ? "n/a" : Math.round(n).toLocaleString("en-IN"));
const money = (n) => (n == null || Number.isNaN(n) ? "n/a" : `\u20B9${Math.round(n).toLocaleString("en-IN")}`);
const one = (n) => (n == null || Number.isNaN(n) ? "n/a" : Number(n).toFixed(1));

export default function App() {
  const [q, setQ] = useState("Bengaluru");
  const [places, setPlaces] = useState([BENGALURU]);
  const [pi, setPi] = useState(0);
  const [tab, setTab] = useState("overview");
  const [s, setS] = useState({
    kw: 3, cost_kw: 65000, azim: 180, loss: 10, shade: 0,
    rate: 5.8, fixed: 150, sload: 3, growth: 0.03, disc: 0.08,
  });
  const [autoTilt, setAutoTilt] = useState(true);
  const [tilt, setTilt] = useState(15);
  const [bills, setBills] = useState(Array(12).fill(2000));
  const [est, setEst] = useState(null);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Map state
  const [view, setView] = useState({ lat: 12.9716, lon: 77.5946, z: 13 });
  const [size, setSize] = useState({ w: 800, h: 500 });
  const mapRef = useRef(null);
  const drag = useRef(null);

  const set = (k) => (v) => setS((o) => ({ ...o, [k]: v }));
  const p = places[pi];
  const body = useMemo(() => (p ? {
    name: p.name, admin1: p.admin1 || "", lat: p.latitude, lon: p.longitude,
    ...s, tilt: autoTilt ? null : tilt,
    bills,
  } : null), [p, s, autoTilt, tilt, bills]);
  const key = JSON.stringify(body || {});

  useEffect(() => {
    const t = setTimeout(() => {
      if (!q.trim()) { setPlaces([]); return; }
      axios.get(`${API}/api/places`, { params: { q } })
        .then((r) => { setPlaces(r.data || []); setPi(0); })
        .catch(() => setPlaces([]));
    }, 400);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    if (!body) { setEst(null); return; }
    const t = setTimeout(() => {
      setBusy("estimate"); setErr("");
      axios.post(`${API}/api/estimate`, body)
        .then((r) => setEst(r.data))
        .catch((e) => {
          const detail = e.response?.data?.detail;
          setErr(typeof detail === "string" ? detail : detail ? JSON.stringify(detail) : e.message);
        })
        .finally(() => setBusy(""));
    }, 450);
    return () => clearTimeout(t);
  }, [key]);

  // Update map view when place changes
  useEffect(() => {
    if (p) {
      setView({ lat: p.latitude, lon: p.longitude, z: 14 });
    }
  }, [pi, q]);

  const downloadPdf = async () => {
    setBusy("pdf"); setErr("");
    try {
      const r = await axios.post(`${API}/api/report`, body, { responseType: "blob" });
      const url = URL.createObjectURL(r.data);
      const a = document.createElement("a");
      a.href = url; a.download = "roofray_report.pdf";
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      const detail = e.response?.data?.detail;
      setErr(typeof detail === "string" ? detail : detail ? JSON.stringify(detail) : e.message);
    } finally { setBusy(""); }
  };

  const subsidy = (kw) => 30000 * Math.min(kw, 2) + 18000 * Math.max(0, Math.min(kw, 3) - 2);
  const totalCost = s.kw * s.cost_kw;
  const subsidyAmt = subsidy(s.kw);
  const consumerShare = Math.max(0, totalCost - subsidyAmt);
  const generation = est?.generation_kwh || 0;
  const billDrop = est?.savings_per_year || 0;
  const monthly = est?.monthly || [];
  const cash = (est?.cash_25y || []).map((v, i) => ({ year: i, cash: +(v / 100000).toFixed(2) }));
  const nearestSize = est?.sizes?.length
    ? est.sizes.reduce((a, b) => (Math.abs(b.kw - s.kw) < Math.abs(a.kw - s.kw) ? b : a), est.sizes[0])
    : null;

  // Map interactions
  useEffect(() => {
    const el = mapRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const cr = entries[0].contentRect;
      setSize({ w: Math.max(1, cr.width), h: Math.max(1, cr.height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = mapRef.current;
    if (!el) return;
    const onWheel = (e) => {
      e.preventDefault();
      setView((v) => ({ ...v, z: Math.max(10, Math.min(20, v.z + (e.deltaY < 0 ? 1 : -1))) }));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const map = useMemo(() => {
    const n = 2 ** view.z;
    const cx = lon2x(view.lon, view.z);
    const cy = lat2y(view.lat, view.z);
    const left = cx - size.w / 2;
    const top = cy - size.h / 2;
    const x0 = Math.floor(left / TILE);
    const x1 = Math.floor((left + size.w) / TILE);
    const y0 = Math.max(0, Math.floor(top / TILE));
    const y1 = Math.min(n - 1, Math.floor((top + size.h) / TILE));
    const tiles = [];
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        tiles.push({
          key: `${view.z}/${x}/${y}`,
          src: IMAGERY(view.z, ((x % n) + n) % n, y),
          left: x * TILE - left,
          top: y * TILE - top,
        });
      }
    }
    return { left, top, tiles };
  }, [view, size]);

  const localPoint = (e) => {
    const r = mapRef.current.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = localPoint(e);
    drag.current = { type: "pan", start: p, view: { ...view } };
  };

  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d) return;
    const p = localPoint(e);
    const cx = lon2x(d.view.lon, d.view.z) - (p.x - d.start.x);
    const cy = lat2y(d.view.lat, d.view.z) - (p.y - d.start.y);
    setView({
      lat: y2lat(cy, d.view.z),
      lon: x2lon(cx, d.view.z),
      z: d.view.z,
    });
  };

  const onPointerUp = () => { drag.current = null; };

  return (
    <div style={{
      minHeight: "calc(100vh - 64px)",
      position: "relative",
      display: "flex",
    }}>
      {/* Map Background */}
      <div style={{
        position: "fixed",
        top: 64,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 0,
        overflow: "hidden",
        background: "#0a1628",
      }}>
        <div
          ref={mapRef}
          style={{
            width: "100%",
            height: "100%",
            cursor: "grab",
            userSelect: "none",
            touchAction: "none",
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerUp}
        >
          {map.tiles.map((t) => (
            <img
              key={t.key}
              src={t.src}
              alt=""
              draggable={false}
              style={{
                position: "absolute",
                left: t.left,
                top: t.top,
                width: TILE,
                height: TILE,
                pointerEvents: "none",
              }}
            />
          ))}
        </div>
        <div style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(180deg, rgba(10,42,26,0.4) 0%, rgba(10,22,40,0.2) 40%, rgba(10,22,40,0.1) 60%, rgba(10,42,26,0.3) 100%)",
          pointerEvents: "none",
        }} />

        {/* Location Pin */}
        {p && (() => {
          const n = 2 ** view.z;
          const px = lon2x(p.longitude, view.z) - (lon2x(view.lon, view.z) - size.w / 2);
          const py = lat2y(p.latitude, view.z) - (lat2y(view.lat, view.z) - size.h / 2);
          const isVisible = px > -50 && px < size.w + 50 && py > -50 && py < size.h + 50;
          if (!isVisible) return null;
          return (
            <>
              <div style={{
                position: "absolute",
                left: px - 20,
                top: py - 48,
                pointerEvents: "none",
                animation: "pinBounce 2s ease-in-out infinite",
                zIndex: 10,
                filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.5))",
              }}>
                <svg width="40" height="48" viewBox="0 0 40 48" fill="none">
                  <path d="M20 2C9 2 2 10 2 20c0 15 18 26 18 26s18-11 18-26C38 10 31 2 20 2z" fill="#e8912a"/>
                  <path d="M20 2C9 2 2 10 2 20c0 15 18 26 18 26s18-11 18-26C38 10 31 2 20 2z" fill="url(#pinGrad2)" opacity="0.6"/>
                  <circle cx="20" cy="19" r="9" fill="#fff"/>
                  <circle cx="20" cy="19" r="5" fill="#0a2a1a"/>
                  <defs>
                    <linearGradient id="pinGrad2" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f59e0b"/>
                      <stop offset="100%" stopColor="#e8912a"/>
                    </linearGradient>
                  </defs>
                </svg>
              </div>
              <div style={{
                position: "absolute",
                left: px - 20,
                top: py - 20,
                width: 40,
                height: 40,
                borderRadius: "50%",
                border: "3px solid rgba(232,145,42,0.4)",
                pointerEvents: "none",
                animation: "pinPulse 2s ease-out infinite",
                zIndex: 9,
              }} />
              <div style={{
                position: "absolute",
                left: px - 60,
                top: py - 68,
                pointerEvents: "none",
                zIndex: 10,
                background: "rgba(10,42,26,0.9)",
                backdropFilter: "blur(8px)",
                color: "#fff",
                fontSize: 12,
                fontWeight: 500,
                padding: "4px 12px",
                borderRadius: 8,
                whiteSpace: "nowrap",
                maxWidth: 200,
                textOverflow: "ellipsis",
                overflow: "hidden",
              }}>
                {p.name}
              </div>
            </>
          );
        })()}
      </div>

      {/* Sidebar Toggle (mobile) */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        style={{
          position: "fixed",
          bottom: 24,
          left: 24,
          zIndex: 100,
          width: 48,
          height: 48,
          borderRadius: "50%",
          background: "linear-gradient(135deg, #0a2a1a, #14452f)",
          border: "none",
          color: "#fff",
          fontSize: 20,
          cursor: "pointer",
          boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
          display: "none",
          alignItems: "center",
          justifyContent: "center",
        }}
        id="sidebar-toggle"
      >
        {sidebarOpen ? "\u2715" : "\u2699"}
      </button>

      {/* Sidebar */}
      <aside style={{
        position: "relative",
        zIndex: 2,
        width: 320,
        minWidth: 320,
        background: "rgba(255,255,255,0.88)",
        backdropFilter: "blur(24px)",
        WebkitBackdropFilter: "blur(24px)",
        borderRight: "1px solid rgba(0,0,0,0.06)",
        overflowY: "auto",
        maxHeight: "calc(100vh - 64px)",
        padding: "24px 20px 32px",
        transition: "transform 0.3s ease",
      }}
        className="analyzer-sidebar"
      >
        <div style={{ marginBottom: 24 }}>
          <h2 style={{
            margin: "0 0 4px",
            fontSize: 18,
            fontWeight: 700,
            color: "var(--rr-forest)",
            fontFamily: "'Playfair Display', Georgia, serif",
          }}>
            Energy Analyzer
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: "var(--rr-dim)" }}>
            Adjust parameters to refine your estimate
          </p>
        </div>

        {/* Location */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: "var(--rr-dim)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>
            Location
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <input value={q} onChange={(e) => setQ(e.target.value)}
              placeholder="Search place in India"
              style={{ width: "100%", height: 40, padding: "0 12px", fontSize: 14, border: "1.5px solid var(--rr-outline)", borderRadius: 8, fontFamily: "inherit", outline: "none" }} />
            {places.length > 0 && (
              <select value={pi} onChange={(e) => setPi(+e.target.value)}
                style={{ width: "100%", height: 40, padding: "0 12px", fontSize: 14, border: "1.5px solid var(--rr-outline)", borderRadius: 8, fontFamily: "inherit", outline: "none", background: "#fff" }}>
                {places.map((x, i) => <option key={i} value={i}>{x.name}, {x.admin1 || ""}</option>)}
              </select>
            )}
          </div>
        </div>

        {/* System */}
        <details open style={{ border: "1px solid var(--rr-line)", borderRadius: 10, marginBottom: 12, padding: "12px 14px", background: "rgba(247,246,242,0.4)" }}>
          <summary style={{ cursor: "pointer", fontWeight: 600, fontSize: 13, color: "var(--rr-forest)", userSelect: "none" }}>
            System
          </summary>
          <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, color: "var(--rr-muted)", marginBottom: 3, display: "block" }}>Size (kW)</label>
              <input type="number" value={s.kw} step={0.5} min={1} max={10}
                onChange={(e) => set("kw")(parseFloat(e.target.value))}
                style={{ width: "100%", height: 36, padding: "0 10px", fontSize: 14, border: "1.5px solid var(--rr-outline)", borderRadius: 8, fontFamily: "inherit", outline: "none" }} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, color: "var(--rr-muted)", marginBottom: 3, display: "block" }}>Cost per kW</label>
              <input type="number" value={s.cost_kw} step={1000}
                onChange={(e) => set("cost_kw")(parseFloat(e.target.value))}
                style={{ width: "100%", height: 36, padding: "0 10px", fontSize: 14, border: "1.5px solid var(--rr-outline)", borderRadius: 8, fontFamily: "inherit", outline: "none" }} />
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input type="checkbox" checked={autoTilt} onChange={(e) => setAutoTilt(e.target.checked)}
                style={{ accentColor: "var(--rr-leaf)" }} />
              <label style={{ fontSize: 13, color: "var(--rr-muted)", cursor: "pointer" }}>Auto tilt</label>
            </div>
            {!autoTilt && (
              <div>
                <label style={{ fontSize: 12, fontWeight: 500, color: "var(--rr-muted)", marginBottom: 3, display: "block" }}>Tilt (degrees)</label>
                <input type="number" value={tilt} min={0} max={40}
                  onChange={(e) => setTilt(parseFloat(e.target.value))}
                  style={{ width: "100%", height: 36, padding: "0 10px", fontSize: 14, border: "1.5px solid var(--rr-outline)", borderRadius: 8, fontFamily: "inherit", outline: "none" }} />
              </div>
            )}
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, color: "var(--rr-muted)", marginBottom: 3, display: "block" }}>Azimuth: {s.azim}&deg; (180 = south)</label>
              <input type="range" value={s.azim} min={90} max={270}
                onChange={(e) => set("azim")(+e.target.value)}
                style={{ width: "100%", accentColor: "var(--rr-amber)" }} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, color: "var(--rr-muted)", marginBottom: 3, display: "block" }}>Other losses: {s.loss}%</label>
              <input type="range" value={s.loss} min={0} max={30}
                onChange={(e) => set("loss")(+e.target.value)}
                style={{ width: "100%", accentColor: "var(--rr-amber)" }} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, color: "var(--rr-muted)", marginBottom: 3, display: "block" }}>Shading: {s.shade}%</label>
              <input type="range" value={s.shade} min={0} max={40}
                onChange={(e) => set("shade")(+e.target.value)}
                style={{ width: "100%", accentColor: "var(--rr-amber)" }} />
            </div>
          </div>
        </details>

        {/* Tariff */}
        <details style={{ border: "1px solid var(--rr-line)", borderRadius: 10, marginBottom: 12, padding: "12px 14px", background: "rgba(247,246,242,0.4)" }}>
          <summary style={{ cursor: "pointer", fontWeight: 600, fontSize: 13, color: "var(--rr-forest)", userSelect: "none" }}>
            Tariff
          </summary>
          <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, color: "var(--rr-muted)", marginBottom: 3, display: "block" }}>Rate per unit</label>
              <input type="number" value={s.rate} step={0.1} min={0} max={30}
                onChange={(e) => set("rate")(parseFloat(e.target.value))}
                style={{ width: "100%", height: 36, padding: "0 10px", fontSize: 14, border: "1.5px solid var(--rr-outline)", borderRadius: 8, fontFamily: "inherit", outline: "none" }} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, color: "var(--rr-muted)", marginBottom: 3, display: "block" }}>Fixed charge per kW/month</label>
              <input type="number" value={s.fixed} step={10} min={0}
                onChange={(e) => set("fixed")(parseFloat(e.target.value))}
                style={{ width: "100%", height: 36, padding: "0 10px", fontSize: 14, border: "1.5px solid var(--rr-outline)", borderRadius: 8, fontFamily: "inherit", outline: "none" }} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, color: "var(--rr-muted)", marginBottom: 3, display: "block" }}>Sanctioned load (kW)</label>
              <input type="number" value={s.sload} step={0.5} min={0.5}
                onChange={(e) => set("sload")(parseFloat(e.target.value))}
                style={{ width: "100%", height: 36, padding: "0 10px", fontSize: 14, border: "1.5px solid var(--rr-outline)", borderRadius: 8, fontFamily: "inherit", outline: "none" }} />
            </div>
          </div>
        </details>

        {/* Monthly Bills */}
        <details style={{ border: "1px solid var(--rr-line)", borderRadius: 10, marginBottom: 12, padding: "12px 14px", background: "rgba(247,246,242,0.4)" }}>
          <summary style={{ cursor: "pointer", fontWeight: 600, fontSize: 13, color: "var(--rr-forest)", userSelect: "none" }}>
            Monthly Bills
          </summary>
          <div style={{ marginTop: 12, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {MONTHS.map((m, i) => (
              <div key={m}>
                <label style={{ fontSize: 11, fontWeight: 500, color: "var(--rr-dim)", marginBottom: 2, display: "block" }}>{m}</label>
                <input type="number" value={bills[i]} step={100}
                  onChange={(e) => setBills((b) => b.map((x, j) => j === i ? parseFloat(e.target.value) : x))}
                  style={{ width: "100%", height: 32, padding: "0 8px", fontSize: 13, border: "1.5px solid var(--rr-outline)", borderRadius: 6, fontFamily: "inherit", outline: "none" }} />
              </div>
            ))}
          </div>
        </details>

        <p style={{ fontSize: 11, color: "var(--rr-dim)", margin: "16px 0 0", lineHeight: 1.5 }}>
          Changes update the estimate automatically.
        </p>
      </aside>

      {/* Main Content */}
      <main style={{
        position: "relative",
        zIndex: 2,
        flex: 1,
        padding: "32px 32px 60px",
        maxWidth: 900,
        overflowY: "auto",
        maxHeight: "calc(100vh - 64px)",
      }}>
        {/* Header */}
        <div style={{ marginBottom: 28 }}>
          <h1 style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: 32,
            fontWeight: 700,
            margin: "0 0 6px",
            color: "#fff",
            letterSpacing: "-0.02em",
          }}>
            Solar Estimate
          </h1>
          <p style={{ margin: 0, fontSize: 14, color: "rgba(255,255,255,0.55)", maxWidth: 500 }}>
            {p ? `${p.name}, ${p.admin1 || ""} — Adjust parameters in the sidebar to refine your analysis.` : "Search for a location to begin."}
          </p>
        </div>

        {err && (
          <div style={{
            background: "rgba(252,232,230,0.95)", border: "1px solid #f5c6c2",
            borderRadius: 10, padding: "12px 16px", marginBottom: 16,
            fontSize: 14, color: "#93000a", borderLeft: "3px solid #dc2626",
          }}>
            {err}
          </div>
        )}

        {busy === "estimate" && (
          <div style={{
            background: "rgba(255,255,255,0.95)", borderRadius: 14,
            padding: "40px 32px", textAlign: "center", boxShadow: "0 4px 24px rgba(0,0,0,0.15)",
          }}>
            <div style={{
              width: 36, height: 36, border: "3px solid var(--rr-line)",
              borderTopColor: "var(--rr-amber)", borderRadius: "50%",
              margin: "0 auto 14px",
              animation: "spin 0.8s linear infinite",
            }} />
            <div style={{ fontSize: 15, color: "var(--rr-muted)" }}>
              Calculating estimate...
            </div>
          </div>
        )}

        {!p && !busy && (
          <div style={{
            background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: 14, padding: "40px 32px", textAlign: "center",
          }}>
            <p style={{ color: "rgba(255,255,255,0.5)", fontSize: 15, margin: 0 }}>
              Type a city name in the sidebar to get started.
            </p>
          </div>
        )}

        {est && !busy && (
          <>
            {/* Tabs */}
            <div style={{
              display: "flex",
              gap: 2,
              borderBottom: "1px solid rgba(255,255,255,0.15)",
              marginBottom: 20,
              overflowX: "auto",
            }}>
              {[
                ["overview", "Overview"],
                ["savings", "Savings"],
                ["generation", "Generation"],
                ["details", "Details"],
              ].map(([id, label]) => (
                <button key={id}
                  onClick={() => setTab(id)}
                  style={{
                    fontFamily: "inherit",
                    fontSize: 14,
                    fontWeight: tab === id ? 600 : 400,
                    background: "none",
                    border: "none",
                    borderBottom: `2px solid ${tab === id ? "var(--rr-amber)" : "transparent"}`,
                    color: tab === id ? "#fff" : "rgba(255,255,255,0.55)",
                    padding: "10px 18px",
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                    transition: "all 0.15s ease",
                  }}>
                  {label}
                </button>
              ))}
              <div style={{ flex: 1 }} />
              <button onClick={downloadPdf} disabled={!!busy}
                style={{
                  fontFamily: "inherit", fontSize: 13, fontWeight: 500,
                  background: "var(--rr-amber)", border: "none",
                  color: "#0a2a1a", padding: "8px 16px", borderRadius: 8,
                  cursor: "pointer", whiteSpace: "nowrap",
                }}>
                {busy === "pdf" ? "Building PDF..." : "Download PDF"}
              </button>
            </div>

            {/* Overview Tab */}
            {tab === "overview" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {/* KPI Grid */}
                <div style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                  gap: 10,
                }}>
                  {[
                    { label: "Annual Generation", value: `${fmt(generation)} kWh`, sub: `${fmt(est.generation_per_kw)} kWh/kW` },
                    { label: "Yearly Savings", value: money(billDrop), sub: `on electricity bills` },
                    { label: "Cost After Subsidy", value: money(consumerShare), sub: `for ${s.kw} kW system` },
                    { label: "Payback Period", value: est.payback_years ? `${one(est.payback_years)} yrs` : "n/a", sub: "simple payback" },
                  ].map((kpi, i) => (
                    <div key={i} style={{
                      background: "rgba(255,255,255,0.95)",
                      borderRadius: 10,
                      padding: "14px 16px",
                      borderLeft: `3px solid ${["var(--rr-leaf)", "var(--rr-amber)", "var(--rr-sky)", "#0d9488"][i]}`,
                      boxShadow: "0 2px 12px rgba(0,0,0,0.08)",
                    }}>
                      <div style={{ fontSize: 11, color: "var(--rr-dim)", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 2 }}>
                        {kpi.label}
                      </div>
                      <div style={{ fontSize: 18, fontWeight: 700, color: "var(--rr-forest)" }}>
                        {kpi.value}
                      </div>
                      <div style={{ fontSize: 11, color: "var(--rr-muted)", marginTop: 1 }}>
                        {kpi.sub}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Charts */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div style={{ background: "rgba(255,255,255,0.95)", borderRadius: 12, padding: "20px", boxShadow: "0 2px 12px rgba(0,0,0,0.08)" }}>
                    <h3 style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 600, color: "var(--rr-forest)" }}>
                      Solar vs Usage (kWh)
                    </h3>
                    <ResponsiveContainer width="100%" height={240}>
                      <BarChart data={monthly}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0efeb" />
                        <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="used_kwh" name="Usage kWh" fill="#c7deee" radius={[3,3,0,0]} />
                        <Bar dataKey="solar_kwh" name="Solar kWh" fill="#2d6a4f" radius={[3,3,0,0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div style={{ background: "rgba(255,255,255,0.95)", borderRadius: 12, padding: "20px", boxShadow: "0 2px 12px rgba(0,0,0,0.08)" }}>
                    <h3 style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 600, color: "var(--rr-forest)" }}>
                      Bill Before vs After
                    </h3>
                    <ResponsiveContainer width="100%" height={240}>
                      <BarChart data={monthly}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0efeb" />
                        <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="bill_now" name="Current bill" fill="#e8912a" radius={[3,3,0,0]} />
                        <Bar dataKey="bill_with_solar" name="With solar" fill="#2563eb" radius={[3,3,0,0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}

            {/* Savings Tab */}
            {tab === "savings" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div style={{ background: "rgba(255,255,255,0.95)", borderRadius: 12, padding: "20px", boxShadow: "0 2px 12px rgba(0,0,0,0.08)" }}>
                  <h3 style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 600, color: "var(--rr-forest)" }}>
                    25-Year Cumulative Net Savings (Lakhs)
                  </h3>
                  <ResponsiveContainer width="100%" height={280}>
                    <LineChart data={cash}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0efeb" />
                      <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v) => `\u20B9${v} L`} />
                      <Line type="monotone" dataKey="cash" stroke="#2d6a4f" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div style={{ background: "rgba(255,255,255,0.95)", borderRadius: 12, padding: "20px", boxShadow: "0 2px 12px rgba(0,0,0,0.08)" }}>
                  <h3 style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 600, color: "var(--rr-forest)" }}>
                    Compare System Sizes
                  </h3>
                  {est?.sizes && (
                    <div style={{ overflowX: "auto" }}>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                        <thead>
                          <tr>
                            <th style={{ textAlign: "left", padding: "8px 10px", background: "var(--rr-leaf-soft)", color: "var(--rr-forest)", fontWeight: 600, borderBottom: "1px solid var(--rr-line)" }}>kW</th>
                            <th style={{ textAlign: "right", padding: "8px 10px", background: "var(--rr-leaf-soft)", color: "var(--rr-forest)", fontWeight: 600, borderBottom: "1px solid var(--rr-line)" }}>Cost</th>
                            <th style={{ textAlign: "right", padding: "8px 10px", background: "var(--rr-leaf-soft)", color: "var(--rr-forest)", fontWeight: 600, borderBottom: "1px solid var(--rr-line)" }}>Yr-1 Saving</th>
                            <th style={{ textAlign: "right", padding: "8px 10px", background: "var(--rr-leaf-soft)", color: "var(--rr-forest)", fontWeight: 600, borderBottom: "1px solid var(--rr-line)" }}>Payback</th>
                            <th style={{ textAlign: "right", padding: "8px 10px", background: "var(--rr-leaf-soft)", color: "var(--rr-forest)", fontWeight: 600, borderBottom: "1px solid var(--rr-line)" }}>IRR %</th>
                            <th style={{ textAlign: "right", padding: "8px 10px", background: "var(--rr-leaf-soft)", color: "var(--rr-forest)", fontWeight: 600, borderBottom: "1px solid var(--rr-line)" }}>25-yr Net</th>
                          </tr>
                        </thead>
                        <tbody>
                          {est.sizes.map((r) => (
                            <tr key={r.kw}>
                              <td style={{ padding: "8px 10px", borderBottom: "1px solid var(--rr-line)", fontWeight: 600, color: "var(--rr-forest)" }}>{r.kw}</td>
                              <td style={{ padding: "8px 10px", borderBottom: "1px solid var(--rr-line)", textAlign: "right", color: "var(--rr-muted)" }}>{fmt(r.cost_after_subsidy)}</td>
                              <td style={{ padding: "8px 10px", borderBottom: "1px solid var(--rr-line)", textAlign: "right", color: "var(--rr-muted)" }}>{fmt(r.year1_saving)}</td>
                              <td style={{ padding: "8px 10px", borderBottom: "1px solid var(--rr-line)", textAlign: "right", color: "var(--rr-muted)" }}>{r.payback ?? "n/a"}</td>
                              <td style={{ padding: "8px 10px", borderBottom: "1px solid var(--rr-line)", textAlign: "right", color: "var(--rr-muted)" }}>{r.irr_pct}</td>
                              <td style={{ padding: "8px 10px", borderBottom: "1px solid var(--rr-line)", textAlign: "right", color: "var(--rr-muted)" }}>{fmt(r.net_25y)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Generation Tab */}
            {tab === "generation" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                  gap: 10,
                }}>
                  {[
                    { label: "Annual", value: `${fmt(generation)} kWh` },
                    { label: "Daily Avg", value: `${fmt(generation / 365)} kWh` },
                    { label: "Specific Yield", value: `${fmt(est.generation_per_kw)} kWh/kW` },
                    { label: "CO\u2082 Avoided", value: `${(generation * 0.82 / 1000).toFixed(1)} t/yr` },
                  ].map((kpi, i) => (
                    <div key={i} style={{
                      background: "rgba(255,255,255,0.95)", borderRadius: 10,
                      padding: "14px 16px", boxShadow: "0 2px 12px rgba(0,0,0,0.08)",
                    }}>
                      <div style={{ fontSize: 11, color: "var(--rr-dim)", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 2 }}>
                        {kpi.label}
                      </div>
                      <div style={{ fontSize: 18, fontWeight: 700, color: "var(--rr-forest)" }}>
                        {kpi.value}
                      </div>
                    </div>
                  ))}
                </div>

                <div style={{ background: "rgba(255,255,255,0.95)", borderRadius: 12, padding: "20px", boxShadow: "0 2px 12px rgba(0,0,0,0.08)" }}>
                  <h3 style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 600, color: "var(--rr-forest)" }}>
                    Monthly Generation (kWh)
                  </h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={monthly}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0efeb" />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="solar_kwh" name="Solar kWh" fill="#e8912a" radius={[3,3,0,0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div style={{ background: "rgba(255,255,255,0.95)", borderRadius: 12, padding: "20px", boxShadow: "0 2px 12px rgba(0,0,0,0.08)" }}>
                  <h3 style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 600, color: "var(--rr-forest)" }}>
                    Monthly Breakdown
                  </h3>
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                      <thead>
                        <tr>
                          <th style={{ textAlign: "left", padding: "8px 10px", background: "var(--rr-leaf-soft)", color: "var(--rr-forest)", fontWeight: 600, borderBottom: "1px solid var(--rr-line)" }}>Month</th>
                          <th style={{ textAlign: "right", padding: "8px 10px", background: "var(--rr-leaf-soft)", color: "var(--rr-forest)", fontWeight: 600, borderBottom: "1px solid var(--rr-line)" }}>Consumption</th>
                          <th style={{ textAlign: "right", padding: "8px 10px", background: "var(--rr-leaf-soft)", color: "var(--rr-forest)", fontWeight: 600, borderBottom: "1px solid var(--rr-line)" }}>Bill Before</th>
                          <th style={{ textAlign: "right", padding: "8px 10px", background: "var(--rr-leaf-soft)", color: "var(--rr-forest)", fontWeight: 600, borderBottom: "1px solid var(--rr-line)" }}>Solar</th>
                          <th style={{ textAlign: "right", padding: "8px 10px", background: "var(--rr-leaf-soft)", color: "var(--rr-forest)", fontWeight: 600, borderBottom: "1px solid var(--rr-line)" }}>Net Bill</th>
                        </tr>
                      </thead>
                      <tbody>
                        {monthly.map((m) => (
                          <tr key={m.month}>
                            <td style={{ padding: "8px 10px", borderBottom: "1px solid var(--rr-line)", color: "var(--rr-forest)", fontWeight: 500 }}>{m.month}</td>
                            <td style={{ padding: "8px 10px", borderBottom: "1px solid var(--rr-line)", textAlign: "right", color: "var(--rr-muted)" }}>{fmt(m.used_kwh)}</td>
                            <td style={{ padding: "8px 10px", borderBottom: "1px solid var(--rr-line)", textAlign: "right", color: "var(--rr-muted)" }}>{fmt(m.bill_now)}</td>
                            <td style={{ padding: "8px 10px", borderBottom: "1px solid var(--rr-line)", textAlign: "right", color: "var(--rr-amber)", fontWeight: 500 }}>{fmt(m.solar_kwh)}</td>
                            <td style={{ padding: "8px 10px", borderBottom: "1px solid var(--rr-line)", textAlign: "right", color: "var(--rr-leaf)", fontWeight: 500 }}>{fmt(m.bill_with_solar)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* Details Tab */}
            {tab === "details" && (
              <div style={{ background: "rgba(255,255,255,0.95)", borderRadius: 12, padding: "20px", boxShadow: "0 2px 12px rgba(0,0,0,0.08)" }}>
                <h3 style={{ margin: "0 0 8px", fontSize: 14, fontWeight: 600, color: "var(--rr-forest)" }}>
                  Costing Parameters
                </h3>
                <p style={{ fontSize: 13, color: "var(--rr-dim)", margin: "0 0 16px" }}>
                  Indicative defaults used for this estimate.
                </p>
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                    <tbody>
                      {[
                        ["Module per W", "27"],
                        ["Inverter per W", "8"],
                        ["Mounting structure per W", "7"],
                        ["BoS (cabling, aux) per W", "6"],
                        ["Degradation rate per year", "0.8%"],
                        ["O&M cost (% of capital)", "1.0%"],
                        ["Inverter life", "10 years"],
                        ["Plant life", "25 years"],
                        ["Debt financing", "60%"],
                        ["Loan term", "10 years"],
                        ["Interest rate", "9.5%"],
                        ["Retail tariff per kWh", "5.8"],
                      ].map(([k, v]) => (
                        <tr key={k}>
                          <td style={{ padding: "8px 12px", borderBottom: "1px solid var(--rr-line)", color: "var(--rr-muted)" }}>{k}</td>
                          <td style={{ padding: "8px 12px", borderBottom: "1px solid var(--rr-line)", textAlign: "right", fontWeight: 600, color: "var(--rr-forest)" }}>{v}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <p style={{
              fontSize: 13,
              color: "rgba(255,255,255,0.35)",
              marginTop: 24,
              lineHeight: 1.5,
              textAlign: "center",
            }}>
              Independent estimate &mdash; not a quote and not financial advice. Verify with a registered installer.
            </p>
          </>
        )}
      </main>

      {/* Mobile sidebar overlay */}
      <style>{`
        @media (max-width: 900px) {
          .analyzer-sidebar {
            position: fixed !important;
            top: 64px;
            left: 0;
            bottom: 0;
            z-index: 50;
            transform: translateX(-100%);
            width: 300px !important;
            min-width: 300px !important;
            box-shadow: 4px 0 24px rgba(0,0,0,0.2);
          }
          .analyzer-sidebar.open {
            transform: translateX(0);
          }
          #sidebar-toggle {
            display: flex !important;
          }
          main {
            padding: 24px 20px 60px !important;
          }
        }
        @media (max-width: 640px) {
          main {
            padding: 20px 16px 60px !important;
          }
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes pinBounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-6px); }
        }
        @keyframes pinPulse {
          0% { transform: scale(1); opacity: 0.6; }
          100% { transform: scale(2.5); opacity: 0; }
        }
      `}</style>

      {/* Mobile sidebar toggle logic */}
      <script
        dangerouslySetInnerHTML={{
          __html: `
            document.addEventListener('click', function(e) {
              const sidebar = document.querySelector('.analyzer-sidebar');
              const toggle = document.getElementById('sidebar-toggle');
              if (window.innerWidth <= 900) {
                if (toggle && toggle.contains(e.target)) {
                  sidebar.classList.toggle('open');
                } else if (sidebar && !sidebar.contains(e.target) && !toggle.contains(e.target)) {
                  sidebar.classList.remove('open');
                }
              }
            });
          `
        }}
      />
    </div>
  );
}
