import { useEffect, useMemo, useState } from "react";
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

const fmt = (n) => (n == null || Number.isNaN(n) ? "n/a" : Math.round(n).toLocaleString("en-IN"));
const money = (n) => (n == null || Number.isNaN(n) ? "n/a" : `₹${Math.round(n).toLocaleString("en-IN")}`);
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

  if (!p) {
    return (
      <div className="app">
        <aside>
          <h2>Location</h2>
          <label className="f">Search any place in India
            <input value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          {places.length > 0 && (
            <label className="f">Match
              <select value={pi} onChange={(e) => setPi(+e.target.value)}>
                {places.map((x, i) => <option key={i} value={i}>{x.name}, {x.admin1 || ""}</option>)}
              </select>
            </label>
          )}
          {!q.trim() && <p className="muted">Type a city to begin.</p>}
        </aside>
        <main>
          <header className="brand">
            <div><h1>Solar Estimate</h1><p className="sub">Editable assumptions & tools</p></div>
            <span className="badge">Independent estimate</span>
          </header>
          <p>Search for a place to see your estimate.</p>
        </main>
      </div>
    );
  }

  return (
    <div className="app">
      <aside>
        <h2>Location</h2>
        <label className="f">Search any place in India
          <input value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <label className="f">Match
          <select value={pi} onChange={(e) => setPi(+e.target.value)}>
            {places.map((x, i) => <option key={i} value={i}>{x.name}, {x.admin1 || ""}</option>)}
          </select>
        </label>

        <h2>System</h2>
        <label className="f">Size (kW)
          <input type="number" value={s.kw} step={0.5} min={1} max={10}
            onChange={(e) => set("kw")(parseFloat(e.target.value))} />
        </label>
        <label className="f">Cost ₹/kW
          <input type="number" value={s.cost_kw} step={1000}
            onChange={(e) => set("cost_kw")(parseFloat(e.target.value))} />
        </label>
        <label className="f row"><input type="checkbox" checked={autoTilt} onChange={(e) => setAutoTilt(e.target.checked)} /> Auto tilt</label>
        {!autoTilt && (
          <label className="f">Tilt°
            <input type="number" value={tilt} min={0} max={40}
              onChange={(e) => setTilt(parseFloat(e.target.value))} />
          </label>
        )}
        <label className="f">Azimuth° (180 = south)
          <input type="range" value={s.azim} min={90} max={270}
            onChange={(e) => set("azim")(+e.target.value)} />
          <span className="slabel"><b>{s.azim}°</b></span>
        </label>
        <label className="f">Other losses %
          <input type="range" value={s.loss} min={0} max={30}
            onChange={(e) => set("loss")(+e.target.value)} />
          <span className="slabel"><b>{s.loss}%</b></span>
        </label>
        <label className="f">Shading %
          <input type="range" value={s.shade} min={0} max={40}
            onChange={(e) => set("shade")(+e.target.value)} />
          <span className="slabel"><b>{s.shade}%</b></span>
        </label>

        <h2>Tariff</h2>
        <label className="f">₹/unit
          <input type="number" value={s.rate} step={0.1} min={0} max={30}
            onChange={(e) => set("rate")(parseFloat(e.target.value))} />
        </label>
        <label className="f">Fixed ₹/kW/month
          <input type="number" value={s.fixed} step={10} min={0}
            onChange={(e) => set("fixed")(parseFloat(e.target.value))} />
        </label>
        <label className="f">Sanctioned load (kW)
          <input type="number" value={s.sload} step={0.5} min={0.5}
            onChange={(e) => set("sload")(parseFloat(e.target.value))} />
        </label>

        <h2>Monthly bills (₹)</h2>
        {MONTHS.map((m, i) => (
          <label key={m} className="f">{m}
            <input type="number" value={bills[i]} step={100}
              onChange={(e) => setBills((b) => b.map((x, j) => j === i ? parseFloat(e.target.value) : x))} />
          </label>
        ))}
      </aside>

      <main>
        <header className="brand">
          <div><h1>Solar Estimate</h1><p className="sub">Editable assumptions & tools</p></div>
          <span className="badge">Independent estimate</span>
        </header>

        {err && <div className="notice err">{err}</div>}
        {busy === "estimate" && <p className="muted">Calculating estimate…</p>}

        <nav className="tabs">
          {[
            ["overview", "Overview"],
            ["savings", "Savings"],
            ["generation", "Generation"],
            ["details", "Details"],
          ].map(([id, label]) => (
            <button key={id} className={tab === id ? "active" : ""} onClick={() => setTab(id)}>{label}</button>
          ))}
        </nav>

        {tab === "overview" && (
          <>
            {!est ? <p className="muted">Loading estimate…</p> : (
              <>
                <div className="metrics">
                  <div><span>Generation/yr</span><b>{fmt(generation)} kWh</b><small>{fmt(est.generation_per_kw)} kWh/kW</small></div>
                  <div><span>Savings/yr</span><b>₹{fmt(billDrop)}</b></div>
                  <div><span>Cost after subsidy</span><b>₹{fmt(consumerShare)}</b></div>
                  <div><span>Payback</span><b>{est.payback_years ? `${one(est.payback_years)} yrs` : "n/a"}</b></div>
                </div>
                <div className="two">
                  <div><h3>Solar vs usage (kWh)</h3>
                    <ResponsiveContainer width="100%" height={260}>
                      <BarChart data={monthly}>
                        <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" /><YAxis /><Tooltip /><Legend />
                        <Bar dataKey="used_kwh" name="Used kWh" fill="#c7deee" />
                        <Bar dataKey="solar_kwh" name="Solar kWh" fill="#2d6a4f" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div><h3>Bill before vs after (₹)</h3>
                    <ResponsiveContainer width="100%" height={260}>
                      <BarChart data={monthly}>
                        <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" /><YAxis /><Tooltip /><Legend />
                        <Bar dataKey="bill_now" name="Bill now ₹" fill="#e8912a" />
                        <Bar dataKey="bill_with_solar" name="Bill with solar ₹" fill="#2563eb" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="actions">
                  <button onClick={downloadPdf} disabled={!!busy}>
                    {busy === "pdf" ? "Building PDF…" : "Download PDF report"}
                  </button>
                </div>
              </>
            )}
          </>
        )}

        {tab === "savings" && (
          <>
            {!est ? <p className="muted">Loading estimate…</p> : (
              <>
                <h3>25-year cumulative cash (₹ Lakhs)</h3>
                <ResponsiveContainer width="100%" height={280}>
                  <LineChart data={cash}>
                    <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="year" /><YAxis /><Tooltip />
                    <Line dataKey="cash" stroke="#e8912a" dot={false} strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>

                <h3>Compare sizes (25 years)</h3>
                {est?.sizes && (
                  <div className="tbl">
                    <table>
                      <thead>
                        <tr><th>kW</th><th>Cost ₹</th><th>Yr-1 saving ₹</th><th>Payback</th><th>IRR %</th><th>25-yr net ₹</th></tr>
                      </thead>
                      <tbody>
                        {est.sizes.map((r) => (
                          <tr key={r.kw}>
                            <td><b>{r.kw}</b></td>
                            <td>{fmt(r.cost_after_subsidy)}</td>
                            <td>{fmt(r.year1_saving)}</td>
                            <td>{r.payback ?? "n/a"}</td>
                            <td>{r.irr_pct}</td>
                            <td>{fmt(r.net_25y)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </>
        )}

        {tab === "generation" && (
          <>
            {!est ? <p className="muted">Loading estimate…</p> : (
              <>
                <div className="metrics" style={{ gridTemplateColumns: "repeat(4, 1fr)" }}>
                  <div><span>Annual</span><b>{fmt(generation)} kWh</b></div>
                  <div><span>Daily avg</span><b>{fmt(generation / 365)} kWh</b></div>
                  <div><span>Specific yield</span><b>{fmt(est.generation_per_kw)} kWh/kW</b></div>
                  <div><span>CO₂ avoided</span><b>{(generation * 0.82 / 1000).toFixed(1)} t/yr</b></div>
                </div>
                <h3>Monthly Generation (kWh)</h3>
                <ResponsiveContainer width="100%" height={320}>
                  <BarChart data={monthly}>
                    <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" /><YAxis /><Tooltip />
                    <Bar dataKey="solar_kwh" name="Solar kWh" fill="#e8912a" />
                  </BarChart>
                </ResponsiveContainer>
                <div className="tbl">
                  <table>
                    <thead>
                      <tr><th>Month</th><th>Consumption (kWh)</th><th>Bill before (₹)</th><th>Solar (kWh)</th><th>Net bill (₹)</th></tr>
                    </thead>
                    <tbody>
                      {monthly.map((m) => (
                        <tr key={m.month}>
                          <td>{m.month}</td><td>{fmt(m.used_kwh)}</td><td>{fmt(m.bill_now)}</td>
                          <td>{fmt(m.solar_kwh)}</td><td>{fmt(m.bill_with_solar)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </>
        )}

        {tab === "details" && (
          <>
            {!est ? <p className="muted">Loading estimate…</p> : (
              <div className="panel">
                <h3>Costing Parameters</h3>
                <p className="muted">Indicative defaults used for this estimate.</p>
                <div className="tbl">
                  <table>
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
            )}
          </>
        )}

        <p className="muted" style={{ marginTop: 24, fontSize: 13, color: "#8a918d" }}>
          Independent estimate — not a quote and not financial advice. Verify with a registered installer.
        </p>
      </main>
    </div>
  );
}