import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import {
  Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis, Legend,
} from "recharts";
import { STATES } from "./india";
import "./gov.css";

const API = import.meta.env.VITE_API_BASE ?? "";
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

const subsidy = (kw) => 30000 * Math.min(kw, 2) + 18000 * Math.max(0, Math.min(kw, 3) - 2);
const inr = (n, d = 0) => (n == null || Number.isNaN(n) ? "\u2014" : Number(n).toLocaleString("en-IN", { maximumFractionDigits: d }));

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
  const [showMap, setShowMap] = useState(false);
  const [resultTab, setResultTab] = useState("overview");
  const [downloading, setDownloading] = useState(false);

  // Map state
  const [view, setView] = useState({ lat: 12.9716, lon: 77.5946, z: 13 });
  const [size, setSize] = useState({ w: 800, h: 500 });
  const mapRef = useRef(null);
  const drag = useRef(null);

  const stateObj = STATES.find((s) => s.name === stateName) || STATES[0];
  const districts = stateObj.districts;
  const discoms = stateObj.discoms;

  useEffect(() => {
    if (!districts.includes(district)) setDistrict(districts[0]);
    if (!discoms.includes(discom)) setDiscom(discoms[0]);
  }, [stateName]);

  // Search places
  useEffect(() => {
    if (!search.trim()) { setPlaces([]); setShowDropdown(false); return; }
    const t = setTimeout(() => {
      axios.get(`${API}/api/places`, { params: { q: search } })
        .then((r) => { setPlaces(r.data || []); setShowDropdown(true); })
        .catch(() => { setPlaces([]); setShowDropdown(false); });
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  // Resize observer for map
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

  // Scroll zoom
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

  // Map tiles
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

  // Map interactions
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

  const selectPlace = (p) => {
    setSelected(p);
    setSearch(`${p.name}, ${p.admin1 || ""}`);
    setShowDropdown(false);
    setEst(null);
    setErr("");
    setView({ lat: p.latitude, lon: p.longitude, z: 15 });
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
      setResultTab("overview");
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
    <div style={{ minHeight: "calc(100vh - 64px)", position: "relative" }}>
      {/* ── INLINE MAP PANEL (like Zomato/Swiggy) ── */}
      {showMap && (
        <div style={{
          position: "fixed",
          inset: 0,
          zIndex: 100,
          background: "rgba(10,42,26,0.5)",
          backdropFilter: "blur(4px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
        }} onClick={() => setShowMap(false)}>
          <div style={{
            background: "#fff",
            borderRadius: 20,
            width: "100%",
            maxWidth: 700,
            overflow: "hidden",
            boxShadow: "0 32px 80px rgba(0,0,0,0.3)",
          }} onClick={(e) => e.stopPropagation()}>
            {/* Map header */}
            <div style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "16px 20px",
              borderBottom: "1px solid var(--rr-line)",
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: "var(--rr-forest)" }}>
                  Select Location
                </h3>
                {selected && (
                  <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--rr-muted)" }}>
                    Click on the map to drop the pin at your exact location
                  </p>
                )}
              </div>
              <button onClick={() => setShowMap(false)}
                style={{
                  width: 32, height: 32, borderRadius: 8,
                  background: "var(--rr-paper)", border: "1px solid var(--rr-line)",
                  cursor: "pointer", fontSize: 18, color: "var(--rr-muted)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontFamily: "inherit",
                }}>
                {"\u2715"}
              </button>
            </div>

            {/* Map */}
            <div style={{ position: "relative", height: 400, background: "#0a1628" }}>
              <div
                ref={mapRef}
                style={{
                  width: "100%",
                  height: "100%",
                  cursor: "crosshair",
                  userSelect: "none",
                  touchAction: "none",
                }}
                onPointerDown={(e) => {
                  // Click on map to drop pin
                  const r = mapRef.current.getBoundingClientRect();
                  const mx = e.clientX - r.left;
                  const my = e.clientY - r.top;
                  const n = 2 ** view.z;
                  const cx = lon2x(view.lon, view.z) - size.w / 2 + mx;
                  const cy = lat2y(view.lat, view.z) - size.h / 2 + my;
                  const newLon = x2lon(cx, view.z);
                  const newLat = y2lat(cy, view.z);
                  setSelected((prev) => prev ? {
                    ...prev,
                    latitude: newLat,
                    longitude: newLon,
                  } : { name: "Selected Location", latitude: newLat, longitude: newLon });
                  // Start pan
                  e.currentTarget.setPointerCapture(e.pointerId);
                  const p = { x: mx, y: my };
                  drag.current = { type: "pan", start: p, view: { ...view } };
                }}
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

              {/* Crosshair / Pin at center when no location */}
              {!selected && (
                <div style={{
                  position: "absolute",
                  top: "50%",
                  left: "50%",
                  transform: "translate(-50%, -50%)",
                  pointerEvents: "none",
                  zIndex: 10,
                  color: "rgba(255,255,255,0.3)",
                  fontSize: 14,
                  textAlign: "center",
                }}>
                  Click on the map to set your location
                </div>
              )}

              {/* Draggable Pin */}
              {selected && (() => {
                const n = 2 ** view.z;
                const px = lon2x(selected.longitude, view.z) - (lon2x(view.lon, view.z) - size.w / 2);
                const py = lat2y(selected.latitude, view.z) - (lat2y(view.lat, view.z) - size.h / 2);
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
                        <path d="M20 2C9 2 2 10 2 20c0 15 18 26 18 26s18-11 18-26C38 10 31 2 20 2z" fill="url(#pinGrad)" opacity="0.6"/>
                        <circle cx="20" cy="19" r="9" fill="#fff"/>
                        <circle cx="20" cy="19" r="5" fill="#0a2a1a"/>
                        <defs>
                          <linearGradient id="pinGrad" x1="0" y1="0" x2="0" y2="1">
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
                  </>
                );
              })()}

              {/* Zoom controls */}
              <div style={{
                position: "absolute",
                bottom: 16,
                right: 16,
                zIndex: 20,
                display: "flex",
                flexDirection: "column",
                gap: 4,
              }}>
                <button onClick={(e) => { e.stopPropagation(); setView((v) => ({ ...v, z: Math.min(20, v.z + 1) })); }}
                  style={{
                    width: 36, height: 36, borderRadius: 8,
                    background: "rgba(255,255,255,0.95)", border: "1px solid var(--rr-line)",
                    color: "var(--rr-forest)", fontSize: 16, cursor: "pointer",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontFamily: "inherit", fontWeight: 600,
                  }}>+</button>
                <button onClick={(e) => { e.stopPropagation(); setView((v) => ({ ...v, z: Math.max(10, v.z - 1) })); }}
                  style={{
                    width: 36, height: 36, borderRadius: 8,
                    background: "rgba(255,255,255,0.95)", border: "1px solid var(--rr-line)",
                    color: "var(--rr-forest)", fontSize: 16, cursor: "pointer",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontFamily: "inherit", fontWeight: 600,
                  }}>-</button>
              </div>
            </div>

            {/* Footer with coordinates */}
            <div style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "14px 20px",
              borderTop: "1px solid var(--rr-line)",
              background: "var(--rr-paper)",
            }}>
              {selected ? (
                <div style={{ fontSize: 13, color: "var(--rr-muted)" }}>
                  <span style={{ fontWeight: 600, color: "var(--rr-forest)" }}>{selected.name}</span>
                  <span style={{ margin: "0 8px", opacity: 0.4 }}>{"\u00B7"}</span>
                  {selected.latitude?.toFixed(6)}, {selected.longitude?.toFixed(6)}
                </div>
              ) : (
                <div style={{ fontSize: 13, color: "var(--rr-dim)" }}>
                  Click anywhere on the map to drop a pin
                </div>
              )}
              <button onClick={() => setShowMap(false)}
                style={{
                  fontFamily: "inherit", fontSize: 13, fontWeight: 600,
                  background: "linear-gradient(135deg, #0a2a1a, #14452f)",
                  color: "#fff", border: "none", padding: "8px 20px",
                  borderRadius: 8, cursor: "pointer",
                }}>
                Confirm Location
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MAIN CONTENT ── */}
      <div style={{
        background: "linear-gradient(135deg, #f7f6f2 0%, #e8f0fe 40%, #f0e8ff 100%)",
        minHeight: "calc(100vh - 64px)",
        padding: "40px 24px 60px",
      }}>
        <div style={{ maxWidth: 960, margin: "0 auto" }}>
          {/* Header */}
          <div style={{ marginBottom: 28 }}>
            <h1 style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: 36,
              fontWeight: 700,
              margin: "0 0 8px",
              color: "var(--rr-forest)",
              letterSpacing: "-0.02em",
            }}>
              Solar Estimate
            </h1>
            <p style={{
              color: "var(--rr-muted)",
              fontSize: 15,
              margin: 0,
              maxWidth: 500,
            }}>
              Search your location to get an instant solar potential analysis powered by satellite data.
            </p>
          </div>

          {/* Search Card */}
          <div style={{
            background: "#fff",
            borderRadius: 16,
            padding: "28px",
            boxShadow: "0 2px 16px rgba(0,0,0,0.06)",
            border: "1px solid var(--rr-line)",
            marginBottom: 24,
          }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {/* Location Search */}
              <div style={{ position: "relative" }}>
                <label style={{
                  display: "block",
                  fontSize: 14,
                  fontWeight: 600,
                  color: "var(--rr-forest)",
                  marginBottom: 8,
                }}>
                  Search Location
                </label>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search any city, town, or place in India..."
                    style={{
                      flex: 1,
                      height: 50,
                      padding: "0 16px",
                      fontSize: 15,
                      border: "1.5px solid var(--rr-outline)",
                      borderRadius: 10,
                      fontFamily: "inherit",
                      outline: "none",
                      background: "#fff",
                    }}
                    onFocus={() => places.length > 0 && setShowDropdown(true)}
                    onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
                  />
                  <button onClick={() => { setShowMap(true); if (selected) setView({ lat: selected.latitude, lon: selected.longitude, z: 15 }); }}
                    style={{
                      height: 50,
                      padding: "0 20px",
                      fontSize: 14,
                      fontWeight: 500,
                      fontFamily: "inherit",
                      background: "linear-gradient(135deg, #0a2a1a, #14452f)",
                      color: "#fff",
                      border: "none",
                      borderRadius: 10,
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                    }}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M8 1C5.24 1 3 3.24 3 6c0 3.75 5 9 5 9s5-5.25 5-9c0-2.76-2.24-5-5-5z" fill="currentColor"/>
                      <circle cx="8" cy="6" r="2" fill="#0a2a1a"/>
                    </svg>
                    {selected ? "Adjust on Map" : "View on Map"}
                  </button>
                </div>
                {showDropdown && places.length > 0 && (
                  <ul className="rv-results" style={{ top: "100%", marginTop: 4 }}>
                    {places.slice(0, 8).map((p, i) => (
                      <li key={i} style={{ listStyle: "none" }}>
                        <button type="button" onClick={() => selectPlace(p)}>
                          <b>{p.name}</b>
                          <span>{p.admin1}{p.admin1 && " \u00B7 "}Lat: {p.latitude?.toFixed(4)}, Lon: {p.longitude?.toFixed(4)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {selected && (
                <div style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  background: "var(--rr-leaf-soft)",
                  borderRadius: 10,
                  padding: "12px 16px",
                  border: "1px solid var(--rr-leaf-border)",
                }}>
                  <div>
                    <strong style={{ fontSize: 14, color: "var(--rr-forest)" }}>{selected.name}</strong>
                    <span style={{ color: "var(--rr-muted)", marginLeft: 8, fontSize: 13 }}>
                      {selected.admin1} \u00B7 {selected.latitude?.toFixed(4)}, {selected.longitude?.toFixed(4)}
                    </span>
                  </div>
                  <button onClick={() => { setShowMap(true); setView({ lat: selected.latitude, lon: selected.longitude, z: 15 }); }}
                    style={{
                      fontSize: 12, fontWeight: 500,
                      fontFamily: "inherit",
                      background: "rgba(10,42,26,0.1)", border: "1px solid rgba(10,42,26,0.15)",
                      color: "var(--rr-forest)", padding: "6px 14px", borderRadius: 8,
                      cursor: "pointer",
                    }}>
                    Adjust on Map
                  </button>
                </div>
              )}

              {/* Advanced Settings Collapsible */}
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
                  Advanced Settings
                </summary>
                <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 12 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                    <div>
                      <label style={{ display: "block", fontSize: 13, fontWeight: 500, color: "var(--rr-forest)", marginBottom: 4 }}>State</label>
                      <select value={stateName} onChange={(e) => setStateName(e.target.value)}
                        style={{ width: "100%", height: 40, padding: "0 10px", fontSize: 14, border: "1.5px solid var(--rr-outline)", borderRadius: 8, fontFamily: "inherit", background: "#fff" }}>
                        {STATES.map((s) => <option key={s.name}>{s.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: 13, fontWeight: 500, color: "var(--rr-forest)", marginBottom: 4 }}>District</label>
                      <select value={district} onChange={(e) => setDistrict(e.target.value)}
                        style={{ width: "100%", height: 40, padding: "0 10px", fontSize: 14, border: "1.5px solid var(--rr-outline)", borderRadius: 8, fontFamily: "inherit", background: "#fff" }}>
                        {districts.map((d) => <option key={d}>{d}</option>)}
                      </select>
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: 13, fontWeight: 500, color: "var(--rr-forest)", marginBottom: 4 }}>Discom</label>
                      <select value={discom} onChange={(e) => setDiscom(e.target.value)}
                        style={{ width: "100%", height: 40, padding: "0 10px", fontSize: 14, border: "1.5px solid var(--rr-outline)", borderRadius: 8, fontFamily: "inherit", background: "#fff" }}>
                        {discoms.map((d) => <option key={d}>{d}</option>)}
                      </select>
                    </div>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                    <div>
                      <label style={{ display: "block", fontSize: 13, fontWeight: 500, color: "var(--rr-forest)", marginBottom: 4 }}>Consumer No.</label>
                      <input value={consumerNo} onChange={(e) => setConsumerNo(e.target.value)} placeholder="Optional"
                        style={{ width: "100%", height: 40, padding: "0 10px", fontSize: 14, border: "1.5px solid var(--rr-outline)", borderRadius: 8, fontFamily: "inherit" }} />
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: 13, fontWeight: 500, color: "var(--rr-forest)", marginBottom: 4 }}>Load (kW)</label>
                      <input type="number" min="0.5" step="0.5" value={load} onChange={(e) => setLoad(+e.target.value)}
                        style={{ width: "100%", height: 40, padding: "0 10px", fontSize: 14, border: "1.5px solid var(--rr-outline)", borderRadius: 8, fontFamily: "inherit" }} />
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: 13, fontWeight: 500, color: "var(--rr-forest)", marginBottom: 4 }}>Panel Rating</label>
                      <select value={watt} onChange={(e) => setWatt(+e.target.value)}
                        style={{ width: "100%", height: 40, padding: "0 10px", fontSize: 14, border: "1.5px solid var(--rr-outline)", borderRadius: 8, fontFamily: "inherit", background: "#fff" }}>
                        <option value={450}>450 W</option>
                        <option value={500}>500 W</option>
                        <option value={550}>550 W</option>
                        <option value={600}>600 W</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 13, fontWeight: 500, color: "var(--rr-forest)", marginBottom: 4 }}>Tilt: {tilt}\u00B0</label>
                    <input type="range" min="0" max="30" value={tilt} onChange={(e) => setTilt(+e.target.value)}
                      style={{ width: "100%", accentColor: "var(--rr-amber)" }} />
                  </div>
                </div>
              </details>

              {err && (
                <p style={{
                  color: "#c62828", background: "#fce8e6", borderRadius: 8,
                  padding: "10px 14px", fontSize: 14, margin: 0, borderLeft: "3px solid #dc2626",
                }}>
                  {err}
                </p>
              )}

              <button onClick={runEstimate} disabled={busy || !selected}
                style={{
                  width: "100%",
                  padding: "14px 24px",
                  fontSize: 16,
                  fontWeight: 600,
                  fontFamily: "inherit",
                  border: "none",
                  borderRadius: 10,
                  cursor: selected ? "pointer" : "not-allowed",
                  background: !selected
                    ? "linear-gradient(135deg, #c9ceca, #e6e4df)"
                    : "linear-gradient(135deg, #0a2a1a 0%, #14452f 50%, #2563eb 100%)",
                  color: !selected ? "var(--rr-muted)" : "#fff",
                  boxShadow: selected ? "0 4px 16px rgba(10,42,26,0.3)" : "none",
                  transition: "all 0.2s ease",
                }}>
                {busy ? "Calculating estimate..." : hasResults ? "Recalculate" : "Get Solar Estimate"}
              </button>
            </div>
          </div>

          {/* Loading */}
          {busy && (
            <div style={{
              background: "#fff",
              borderRadius: 16,
              padding: "40px 32px",
              textAlign: "center",
              border: "1px solid var(--rr-line)",
            }}>
              <div style={{
                width: 40, height: 40, border: "3px solid var(--rr-line)",
                borderTopColor: "var(--rr-amber)", borderRadius: "50%",
                margin: "0 auto 16px",
                animation: "spin 0.8s linear infinite",
              }} />
              <div style={{ fontSize: 15, color: "var(--rr-muted)" }}>
                Calculating your solar estimate using PVGIS data...
              </div>
            </div>
          )}

          {/* Results */}
          {est && !busy && (
            <>
              {/* KPI Grid */}
              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                gap: 10,
                marginBottom: 24,
              }}>
                {[
                  { label: "System Size", value: `${kw.toFixed(1)} kW`, sub: `${Math.max(1, Math.round((kw * 1000) / watt))} panels` },
                  { label: "Annual Generation", value: `${inr(generation)} kWh`, sub: `${inr(kw ? generation / kw : 0)} kWh/kW` },
                  { label: "System Cost", value: `\u20B9${inr(totalCost)}`, sub: "@ \u20B965,000/kW" },
                  { label: "Central Subsidy", value: `\u20B9${inr(subsidyAmt)}`, sub: "PM Surya Ghar" },
                  { label: "Your Cost", value: `\u20B9${inr(consumerShare)}`, sub: "after subsidy" },
                  { label: "Payback", value: payback ? `${payback.toFixed(1)} yrs` : "\u2014", sub: "simple payback" },
                  { label: "ROI (IRR)", value: irr != null ? `${irr}%` : "\u2014", sub: "over 25 years" },
                  { label: "CUF", value: cuf ? `${cuf.toFixed(1)}%` : "\u2014", sub: "capacity utilisation" },
                ].map((kpi, i) => (
                  <div key={i} style={{
                    background: "#fff",
                    borderRadius: 10,
                    padding: "14px 16px",
                    borderLeft: `3px solid ${
                      ["var(--rr-leaf)", "var(--rr-amber)", "var(--rr-accent)", "#0d9488",
                       "var(--rr-sky)", "#e11d48", "var(--rr-leaf)", "var(--rr-amber)"][i]
                    }`,
                    border: "1px solid var(--rr-line)",
                    boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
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

              {/* Tabs */}
              <div style={{
                display: "flex",
                gap: 2,
                borderBottom: "1px solid var(--rr-line)",
                marginBottom: 20,
                overflowX: "auto",
                background: "#fff",
                borderRadius: "12px 12px 0 0",
                padding: "0 4px",
              }}>
                {[
                  ["overview", "Overview"],
                  ["savings", "Savings"],
                  ["generation", "Generation"],
                  ["details", "Cost Details"],
                ].map(([id, label]) => (
                  <button key={id}
                    onClick={() => setResultTab(id)}
                    style={{
                      fontFamily: "inherit",
                      fontSize: 14,
                      fontWeight: resultTab === id ? 600 : 400,
                      background: "none",
                      border: "none",
                      borderBottom: `2px solid ${resultTab === id ? "var(--rr-amber)" : "transparent"}`,
                      color: resultTab === id ? "var(--rr-forest)" : "var(--rr-muted)",
                      padding: "12px 18px",
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                      transition: "all 0.15s ease",
                    }}>
                    {label}
                  </button>
                ))}
                <div style={{ flex: 1 }} />
                <button onClick={() => { setEst(null); setSearch(""); setSelected(null); }}
                  style={{
                    fontFamily: "inherit", fontSize: 13, fontWeight: 500,
                    background: "none", border: "1px solid var(--rr-line)",
                    color: "var(--rr-muted)", padding: "6px 14px", borderRadius: 8,
                    cursor: "pointer", whiteSpace: "nowrap", margin: "8px 4px",
                  }}>
                  New Search
                </button>
                <button onClick={download} disabled={downloading}
                  style={{
                    fontFamily: "inherit", fontSize: 13, fontWeight: 500,
                    background: "var(--rr-amber)", border: "none",
                    color: "#0a2a1a", padding: "6px 14px", borderRadius: 8,
                    cursor: "pointer", whiteSpace: "nowrap", margin: "8px 4px",
                  }}>
                  {downloading ? "Preparing..." : "Download PDF"}
                </button>
              </div>

              {/* Tab Content */}
              {resultTab === "overview" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                    <div style={{ background: "#fff", borderRadius: 12, padding: "22px 24px", border: "1px solid var(--rr-line)" }}>
                      <h3 style={{ margin: "0 0 8px", fontSize: 15, fontWeight: 600, color: "var(--rr-forest)" }}>
                        Capital Cost
                      </h3>
                      <div style={{ fontSize: 28, fontWeight: 700, color: "var(--rr-forest)", marginBottom: 8 }}>
                        {'\u20B9'}{inr(totalCost)}
                      </div>
                      <p style={{ margin: 0, fontSize: 14, color: "var(--rr-muted)", lineHeight: 1.5 }}>
                        Your investment after central subsidy: <strong>{'\u20B9'}{inr(consumerShare)}</strong> for a <strong>{kw.toFixed(1)} kW</strong> system.
                      </p>
                      <div style={{ borderTop: "1px dashed var(--rr-line)", marginTop: 14, paddingTop: 12 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, padding: "4px 0", color: "var(--rr-muted)" }}>
                          <span>System cost</span><strong style={{ color: "var(--rr-forest)" }}>{'\u20B9'}{inr(totalCost)}</strong>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, padding: "4px 0", color: "var(--rr-muted)" }}>
                          <span>PM Surya Ghar subsidy</span><strong style={{ color: "var(--rr-leaf)" }}>{'\u20B9'}{inr(subsidyAmt)}</strong>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, padding: "4px 0", color: "var(--rr-muted)", borderTop: "1px solid var(--rr-line)", marginTop: 4, paddingTop: 8 }}>
                          <span>Your share</span><strong style={{ color: "var(--rr-forest)" }}>{'\u20B9'}{inr(consumerShare)}</strong>
                        </div>
                      </div>
                    </div>
                    <div style={{ background: "#fff", borderRadius: 12, padding: "22px 24px", border: "1px solid var(--rr-line)" }}>
                      <h3 style={{ margin: "0 0 8px", fontSize: 15, fontWeight: 600, color: "var(--rr-forest)" }}>
                        Estimated Payback
                      </h3>
                      <div style={{ fontSize: 28, fontWeight: 700, color: "var(--rr-forest)", marginBottom: 8 }}>
                        {payback ? `${payback.toFixed(1)} years` : "\u2014"}
                      </div>
                      <p style={{ margin: 0, fontSize: 14, color: "var(--rr-muted)", lineHeight: 1.5 }}>
                        Yearly bill drops by <strong>{'\u20B9'}{inr(billDrop)}</strong>, about <strong>{'\u20B9'}{inr(billDrop / 12)}</strong> saved every month.
                      </p>
                      <p style={{ fontSize: 13, color: "var(--rr-dim)", margin: "8px 0 0", lineHeight: 1.5 }}>
                        Based on net metering and default tariff assumptions.
                      </p>
                    </div>
                  </div>

                  <div style={{ background: "#fff", borderRadius: 12, padding: "22px 24px", border: "1px solid var(--rr-line)" }}>
                    <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 600, color: "var(--rr-forest)" }}>
                      Monthly Solar Generation & Bill Impact
                    </h3>
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={monthly}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0efeb" />
                        <XAxis dataKey="month" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="solar_kwh" name="Solar kWh" fill="#e8912a" radius={[3,3,0,0]} />
                        <Bar dataKey="used_kwh" name="Consumption kWh" fill="#c7deee" radius={[3,3,0,0]} />
                        <Bar dataKey="bill_with_solar" name="Net bill \u20B9" fill="#2d6a4f" radius={[3,3,0,0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {resultTab === "savings" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <div style={{ background: "#fff", borderRadius: 12, padding: "22px 24px", border: "1px solid var(--rr-line)" }}>
                    <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 600, color: "var(--rr-forest)" }}>
                      Cumulative Net Savings (Lakhs)
                    </h3>
                    <ResponsiveContainer width="100%" height={280}>
                      <LineChart data={cash}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0efeb" />
                        <XAxis dataKey="year" />
                        <YAxis />
                        <Tooltip formatter={(v) => `\u20B9${v} L`} />
                        <Line type="monotone" dataKey="cash" stroke="#2d6a4f" strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  <div style={{ background: "#fff", borderRadius: 12, padding: "22px 24px", border: "1px solid var(--rr-line)" }}>
                    <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 600, color: "var(--rr-forest)" }}>
                      Compare System Sizes
                    </h3>
                    {est?.sizes && (
                      <div style={{ overflowX: "auto" }}>
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                          <thead>
                            <tr>
                              <th style={{ textAlign: "left", padding: "8px 12px", background: "var(--rr-leaf-soft)", color: "var(--rr-forest)", fontWeight: 600, borderBottom: "1px solid var(--rr-line)" }}>Size (kW)</th>
                              <th style={{ textAlign: "right", padding: "8px 12px", background: "var(--rr-leaf-soft)", color: "var(--rr-forest)", fontWeight: 600, borderBottom: "1px solid var(--rr-line)" }}>Cost</th>
                              <th style={{ textAlign: "right", padding: "8px 12px", background: "var(--rr-leaf-soft)", color: "var(--rr-forest)", fontWeight: 600, borderBottom: "1px solid var(--rr-line)" }}>Yr-1 Saving</th>
                              <th style={{ textAlign: "right", padding: "8px 12px", background: "var(--rr-leaf-soft)", color: "var(--rr-forest)", fontWeight: 600, borderBottom: "1px solid var(--rr-line)" }}>Payback</th>
                              <th style={{ textAlign: "right", padding: "8px 12px", background: "var(--rr-leaf-soft)", color: "var(--rr-forest)", fontWeight: 600, borderBottom: "1px solid var(--rr-line)" }}>IRR %</th>
                              <th style={{ textAlign: "right", padding: "8px 12px", background: "var(--rr-leaf-soft)", color: "var(--rr-forest)", fontWeight: 600, borderBottom: "1px solid var(--rr-line)" }}>25-yr Net</th>
                            </tr>
                          </thead>
                          <tbody>
                            {est.sizes.map((r) => (
                              <tr key={r.kw}>
                                <td style={{ padding: "8px 12px", borderBottom: "1px solid var(--rr-line)", fontWeight: 600, color: "var(--rr-forest)" }}>{r.kw}</td>
                                <td style={{ padding: "8px 12px", borderBottom: "1px solid var(--rr-line)", textAlign: "right", color: "var(--rr-muted)" }}>{'\u20B9'}{inr(r.cost_after_subsidy)}</td>
                                <td style={{ padding: "8px 12px", borderBottom: "1px solid var(--rr-line)", textAlign: "right", color: "var(--rr-muted)" }}>{'\u20B9'}{inr(r.year1_saving)}</td>
                                <td style={{ padding: "8px 12px", borderBottom: "1px solid var(--rr-line)", textAlign: "right", color: "var(--rr-muted)" }}>{r.payback ?? "n/a"}</td>
                                <td style={{ padding: "8px 12px", borderBottom: "1px solid var(--rr-line)", textAlign: "right", color: "var(--rr-muted)" }}>{r.irr_pct}</td>
                                <td style={{ padding: "8px 12px", borderBottom: "1px solid var(--rr-line)", textAlign: "right", color: "var(--rr-muted)" }}>{'\u20B9'}{inr(r.net_25y)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {resultTab === "generation" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <div style={{
                    display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10,
                  }}>
                    {[
                      { label: "Annual", value: `${inr(generation)} kWh` },
                      { label: "Daily Average", value: `${inr(generation / 365)} kWh` },
                      { label: "Specific Yield", value: `${inr(kw ? generation / kw : 0)} kWh/kW` },
                      { label: "CO\u2082 Avoided", value: `${co2.toFixed(1)} t/yr` },
                    ].map((kpi, i) => (
                      <div key={i} style={{ background: "#fff", borderRadius: 10, padding: "14px 16px", border: "1px solid var(--rr-line)" }}>
                        <div style={{ fontSize: 11, color: "var(--rr-dim)", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 2 }}>{kpi.label}</div>
                        <div style={{ fontSize: 18, fontWeight: 700, color: "var(--rr-forest)" }}>{kpi.value}</div>
                      </div>
                    ))}
                  </div>
                  <div style={{ background: "#fff", borderRadius: 12, padding: "22px 24px", border: "1px solid var(--rr-line)" }}>
                    <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 600, color: "var(--rr-forest)" }}>
                      Monthly Generation (kWh)
                    </h3>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={monthly}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0efeb" />
                        <XAxis dataKey="month" />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="solar_kwh" name="Solar kWh" fill="#e8912a" radius={[3,3,0,0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div style={{ background: "#fff", borderRadius: 12, padding: "22px 24px", border: "1px solid var(--rr-line)" }}>
                    <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 600, color: "var(--rr-forest)" }}>
                      Monthly Breakdown
                    </h3>
                    <div style={{ overflowX: "auto" }}>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                        <thead>
                          <tr>
                            <th style={{ textAlign: "left", padding: "8px 12px", background: "var(--rr-leaf-soft)", color: "var(--rr-forest)", fontWeight: 600, borderBottom: "1px solid var(--rr-line)" }}>Month</th>
                            <th style={{ textAlign: "right", padding: "8px 12px", background: "var(--rr-leaf-soft)", color: "var(--rr-forest)", fontWeight: 600, borderBottom: "1px solid var(--rr-line)" }}>Consumption</th>
                            <th style={{ textAlign: "right", padding: "8px 12px", background: "var(--rr-leaf-soft)", color: "var(--rr-forest)", fontWeight: 600, borderBottom: "1px solid var(--rr-line)" }}>Bill Before</th>
                            <th style={{ textAlign: "right", padding: "8px 12px", background: "var(--rr-leaf-soft)", color: "var(--rr-forest)", fontWeight: 600, borderBottom: "1px solid var(--rr-line)" }}>Solar</th>
                            <th style={{ textAlign: "right", padding: "8px 12px", background: "var(--rr-leaf-soft)", color: "var(--rr-forest)", fontWeight: 600, borderBottom: "1px solid var(--rr-line)" }}>Net Bill</th>
                          </tr>
                        </thead>
                        <tbody>
                          {monthly.map((m) => (
                            <tr key={m.month}>
                              <td style={{ padding: "8px 12px", borderBottom: "1px solid var(--rr-line)", color: "var(--rr-forest)", fontWeight: 500 }}>{m.month}</td>
                              <td style={{ padding: "8px 12px", borderBottom: "1px solid var(--rr-line)", textAlign: "right", color: "var(--rr-muted)" }}>{inr(m.used_kwh)}</td>
                              <td style={{ padding: "8px 12px", borderBottom: "1px solid var(--rr-line)", textAlign: "right", color: "var(--rr-muted)" }}>{inr(m.bill_now)}</td>
                              <td style={{ padding: "8px 12px", borderBottom: "1px solid var(--rr-line)", textAlign: "right", color: "var(--rr-amber)", fontWeight: 500 }}>{inr(m.solar_kwh)}</td>
                              <td style={{ padding: "8px 12px", borderBottom: "1px solid var(--rr-line)", textAlign: "right", color: "var(--rr-leaf)", fontWeight: 500 }}>{inr(m.bill_with_solar)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {resultTab === "details" && (
                <div style={{ background: "#fff", borderRadius: 12, padding: "22px 24px", border: "1px solid var(--rr-line)" }}>
                  <h3 style={{ margin: "0 0 8px", fontSize: 15, fontWeight: 600, color: "var(--rr-forest)" }}>
                    Costing Parameters
                  </h3>
                  <p style={{ fontSize: 13, color: "var(--rr-dim)", margin: "0 0 16px" }}>
                    Indicative defaults used for this estimate.
                  </p>
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                      <tbody>
                        {[
                          ["Module (\u20B9/W)", "27"],
                          ["Inverter (\u20B9/W)", "8"],
                          ["Mounting structure (\u20B9/W)", "7"],
                          ["BoS \u2014 cabling, auxiliaries (\u20B9/W)", "6"],
                          ["Degradation rate (%/yr)", "0.8"],
                          ["O&M cost (% of capital)", "1.0"],
                          ["Inverter life (years)", "10"],
                          ["Plant life (years)", "25"],
                          ["Debt financing (%)", "60"],
                          ["Loan term (years)", "10"],
                          ["Interest rate (%)", "9.5"],
                          ["Retail tariff (\u20B9/kWh)", "5.8"],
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
                color: "var(--rr-dim)",
                marginTop: 24,
                lineHeight: 1.5,
                textAlign: "center",
              }}>
                Estimate only \u2014 not a quote and not financial advice. Verify with a registered vendor before installing.
              </p>
            </>
          )}

          {/* Bottom CTA when no results */}
          {!hasResults && !busy && (
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 16,
              marginTop: 32,
            }}>
              {[
                { title: "Search", desc: "Type any city or town in India to locate your property" },
                { title: "Analyze", desc: "Get instant solar potential, cost, and savings" },
                { title: "Decide", desc: "Compare system sizes, subsidies, and payback" },
              ].map((item) => (
                <div key={item.title} style={{
                  padding: "20px",
                  borderRadius: 12,
                  background: "#fff",
                  border: "1px solid var(--rr-line)",
                  textAlign: "center",
                }}>
                  <div style={{
                    width: 36, height: 36, borderRadius: "50%",
                    background: "var(--rr-leaf-soft)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    margin: "0 auto 10px",
                    color: "var(--rr-forest)", fontSize: 14, fontWeight: 700,
                  }}>
                    {["1", "2", "3"][["Search", "Analyze", "Decide"].indexOf(item.title)]}
                  </div>
                  <h3 style={{ margin: "0 0 4px", fontSize: 15, fontWeight: 600, color: "var(--rr-forest)" }}>
                    {item.title}
                  </h3>
                  <p style={{ margin: 0, fontSize: 13, color: "var(--rr-dim)", lineHeight: 1.5 }}>
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Animations */}
      <style>{`
        @keyframes pinBounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-6px); }
        }
        @keyframes pinPulse {
          0% { transform: scale(1); opacity: 0.6; }
          100% { transform: scale(2.5); opacity: 0; }
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .rv-results {
          position: absolute;
          left: 0;
          right: 0;
          z-index: 10;
          background: #fff;
          border: 1px solid var(--rr-line);
          border-radius: 10px;
          box-shadow: 0 8px 32px rgba(0,0,0,0.15);
          max-height: 320px;
          overflow-y: auto;
          padding: 4px;
        }
        .rv-results li button {
          width: 100%;
          text-align: left;
          padding: 10px 12px;
          background: none;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          font-family: inherit;
          display: flex;
          flex-direction: column;
          gap: 2px;
          transition: background 0.15s ease;
        }
        .rv-results li button:hover {
          background: var(--rr-leaf-soft);
        }
        .rv-results li button b {
          font-size: 14px;
          color: var(--rr-forest);
        }
        .rv-results li button span {
          font-size: 12px;
          color: var(--rr-dim);
        }
      `}</style>
    </div>
  );
}
