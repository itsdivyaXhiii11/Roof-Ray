import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import {
  Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis, Legend,
} from "recharts";
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from "react-leaflet";
import L from "leaflet";
import { STATES } from "./india";
import "./gov.css";
import "leaflet/dist/leaflet.css";

const API = import.meta.env.VITE_API_BASE ?? "";

// Fix Leaflet default marker icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const subsidy = (kw) => 30000 * Math.min(kw, 2) + 18000 * Math.max(0, Math.min(kw, 3) - 2);
const inr = (n, d = 0) => (n == null || Number.isNaN(n) ? "\u2014" : Number(n).toLocaleString("en-IN", { maximumFractionDigits: d }));

// Custom gold teardrop icon
const goldIcon = L.divIcon({
  className: "",
  html: `<svg width="36" height="44" viewBox="0 0 36 44" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 2px 8px rgba(0,0,0,0.4));">
    <path d="M18 2C8 2 2 9 2 18c0 13 16 24 16 24s16-11 16-24C34 9 28 2 18 2z" fill="#e8912a"/>
    <circle cx="18" cy="17" r="8" fill="#fff"/>
    <circle cx="18" cy="17" r="4.5" fill="#0a2a1a"/>
  </svg>`,
  iconSize: [36, 44],
  iconAnchor: [18, 44],
});

function LocationMarker({ position, onMove }) {
  useMapEvents({
    click(e) {
      onMove(e.latlng.lat, e.latlng.lng);
    },
  });
  return position ? <Marker position={position} icon={goldIcon} /> : null;
}

function MapBoundsUpdater({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.setView(center, map.getZoom(), { animate: true });
  }, [center]);
  return null;
}

export default function RoofVisualiser() {
  const [search, setSearch] = useState("");
  const [places, setPlaces] = useState([]);
  const [selected, setSelected] = useState(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [searching, setSearching] = useState(false);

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
  const [mapCenter, setMapCenter] = useState([12.9716, 77.5946]);

  // Manual entry mode
  const [showManual, setShowManual] = useState(false);
  const [manualLat, setManualLat] = useState("");
  const [manualLon, setManualLon] = useState("");
  const [manualName, setManualName] = useState("");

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
      setSearching(true);
      axios.get(`${API}/api/places`, { params: { q: search } })
        .then((r) => {
          const results = r.data || [];
          setPlaces(results);
          setShowDropdown(results.length > 0);
        })
        .catch(() => { setPlaces([]); setShowDropdown(false); })
        .finally(() => setSearching(false));
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const selectPlace = (p) => {
    setSelected(p);
    setSearch(`${p.name}, ${p.admin1 || ""}`);
    setShowDropdown(false);
    setEst(null);
    setErr("");
    setMapCenter([p.latitude, p.longitude]);
  };

  const handleMapMove = (lat, lng) => {
    setSelected((prev) => prev
      ? { ...prev, latitude: lat, longitude: lng }
      : { name: "Selected Location", latitude: lat, longitude: lng, admin1: "" });
  };

  // Manual entry
  const applyManualCoords = () => {
    const lat = parseFloat(manualLat);
    const lon = parseFloat(manualLon);
    if (isNaN(lat) || isNaN(lon)) {
      setErr("Please enter valid latitude and longitude values.");
      return;
    }
    if (lat < -90 || lat > 90) { setErr("Latitude must be between -90 and 90."); return; }
    if (lon < -180 || lon > 180) { setErr("Longitude must be between -180 and 180."); return; }
    const loc = {
      name: manualName.trim() || `Manual (${lat.toFixed(4)}, ${lon.toFixed(4)})`,
      latitude: lat,
      longitude: lon,
      admin1: manualName.trim() ? "" : undefined,
    };
    setSelected(loc);
    setSearch(loc.name);
    setMapCenter([lat, lon]);
    setShowManual(false);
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
      setResultTab("overview");
    } catch (e) {
      setErr(e.response?.data?.detail || e.message || "Failed to get estimate. Please try again.");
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
      {/* ── MAP MODAL (Leaflet) ── */}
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
            {/* Header */}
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
                <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--rr-muted)" }}>
                  Click anywhere on the map to drop the pin
                </p>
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
            <div style={{ height: 400, position: "relative" }}>
              <MapContainer
                center={mapCenter}
                zoom={selected ? 15 : 5}
                style={{ height: "100%", width: "100%", zIndex: 1 }}
                zoomControl={false}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <LocationMarker
                  position={selected ? [selected.latitude, selected.longitude] : null}
                  onMove={handleMapMove}
                />
                <MapBoundsUpdater center={mapCenter} />
              </MapContainer>
            </div>

            {/* Footer */}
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

      {/* ── MANUAL ENTRY MODAL ── */}
      {showManual && (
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
        }} onClick={() => setShowManual(false)}>
          <div style={{
            background: "#fff",
            borderRadius: 20,
            width: "100%",
            maxWidth: 480,
            overflow: "hidden",
            boxShadow: "0 32px 80px rgba(0,0,0,0.3)",
          }} onClick={(e) => e.stopPropagation()}>
            <div style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "20px 24px",
              borderBottom: "1px solid var(--rr-line)",
            }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: "var(--rr-forest)" }}>
                Enter Coordinates Manually
              </h3>
              <button onClick={() => setShowManual(false)}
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
            <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 500, color: "var(--rr-forest)", marginBottom: 6 }}>
                  Location Name <span style={{ color: "var(--rr-dim)", fontWeight: 400 }}>(optional)</span>
                </label>
                <input
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  placeholder="e.g. My Rooftop, Delhi"
                  style={{
                    width: "100%", height: 44, padding: "0 14px", fontSize: 14,
                    border: "1.5px solid var(--rr-outline)", borderRadius: 10,
                    fontFamily: "inherit", outline: "none",
                  }}
                />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 500, color: "var(--rr-forest)", marginBottom: 6 }}>
                    Latitude
                  </label>
                  <input
                    value={manualLat}
                    onChange={(e) => setManualLat(e.target.value)}
                    placeholder="e.g. 12.9716"
                    style={{
                      width: "100%", height: 44, padding: "0 14px", fontSize: 14,
                      border: "1.5px solid var(--rr-outline)", borderRadius: 10,
                      fontFamily: "inherit", outline: "none",
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 500, color: "var(--rr-forest)", marginBottom: 6 }}>
                    Longitude
                  </label>
                  <input
                    value={manualLon}
                    onChange={(e) => setManualLon(e.target.value)}
                    placeholder="e.g. 77.5946"
                    style={{
                      width: "100%", height: 44, padding: "0 14px", fontSize: 14,
                      border: "1.5px solid var(--rr-outline)", borderRadius: 10,
                      fontFamily: "inherit", outline: "none",
                    }}
                  />
                </div>
              </div>
              <p style={{ margin: 0, fontSize: 12, color: "var(--rr-dim)", lineHeight: 1.5 }}>
                You can find coordinates from Google Maps — right-click anywhere and select "What's here?"
              </p>
              <button onClick={applyManualCoords}
                style={{
                  width: "100%", padding: "12px", fontSize: 15, fontWeight: 600,
                  fontFamily: "inherit", border: "none", borderRadius: 10,
                  background: "linear-gradient(135deg, #0a2a1a, #14452f)",
                  color: "#fff", cursor: "pointer",
                }}>
                Apply Location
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
              Search your location or enter coordinates manually for an instant solar potential analysis.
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
                  <div style={{ flex: 1, position: "relative" }}>
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search any city, town, or place in India..."
                      style={{
                        width: "100%",
                        height: 50,
                        padding: "0 16px",
                        fontSize: 15,
                        border: "1.5px solid var(--rr-outline)",
                        borderRadius: 10,
                        fontFamily: "inherit",
                        outline: "none",
                        background: "#fff",
                        boxSizing: "border-box",
                      }}
                      onFocus={() => places.length > 0 && setShowDropdown(true)}
                      onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
                    />
                    {searching && (
                      <div style={{
                        position: "absolute", right: 12, top: "50%",
                        transform: "translateY(-50%)",
                        width: 20, height: 20,
                        border: "2px solid var(--rr-line)",
                        borderTopColor: "var(--rr-amber)",
                        borderRadius: "50%",
                        animation: "spin 0.8s linear infinite",
                      }} />
                    )}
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
                    {showDropdown && places.length === 0 && !searching && search.trim() && (
                      <div style={{
                        position: "absolute", top: "100%", marginTop: 4, left: 0, right: 0,
                        background: "#fff", border: "1px solid var(--rr-line)", borderRadius: 10,
                        padding: "16px", textAlign: "center", fontSize: 13, color: "var(--rr-dim)",
                        boxShadow: "0 8px 32px rgba(0,0,0,0.15)",
                      }}>
                        No locations found. Try a different search or{" "}
                        <button onClick={() => { setShowDropdown(false); setShowManual(true); }}
                          style={{
                            background: "none", border: "none", color: "var(--rr-amber)",
                            cursor: "pointer", fontFamily: "inherit", fontSize: 13,
                            fontWeight: 600, textDecoration: "underline", padding: 0,
                          }}>
                          enter coordinates manually
                        </button>
                      </div>
                    )}
                  </div>
                  <button onClick={() => { setShowMap(true); if (selected) setMapCenter([selected.latitude, selected.longitude]); }}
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
              </div>

              {/* Manual entry link */}
              <div style={{ textAlign: "center" }}>
                <button onClick={() => setShowManual(true)}
                  style={{
                    background: "none", border: "none", color: "var(--rr-muted)",
                    fontSize: 13, cursor: "pointer", fontFamily: "inherit",
                    display: "inline-flex", alignItems: "center", gap: 6,
                    padding: "6px 12px", borderRadius: 8,
                    transition: "background 0.15s ease",
                  }}
                  onMouseEnter={(e) => e.target.style.background = "rgba(10,42,26,0.05)"}
                  onMouseLeave={(e) => e.target.style.background = "none"}
                >
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                  Enter coordinates manually
                </button>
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
                      {selected.admin1 ? `${selected.admin1} \u00B7 ` : ""}
                      {selected.latitude?.toFixed(4)}, {selected.longitude?.toFixed(4)}
                    </span>
                  </div>
                  <button onClick={() => { setShowMap(true); setMapCenter([selected.latitude, selected.longitude]); }}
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

      <style>{`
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