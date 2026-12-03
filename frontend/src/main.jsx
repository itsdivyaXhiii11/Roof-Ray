import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const CITIES = ['Bengaluru', 'Mysuru'];
const SHADING = [
  { label: 'None', loss: '0%' },
  { label: 'Light', loss: '5%' },
  { label: 'Moderate', loss: '12%' },
  { label: 'Heavy', loss: '25%' },
];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const formatNumber = (value) => Number(value).toLocaleString('en-IN', { maximumFractionDigits: 0 });
const formatINR = (value) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
}).format(value);

function PaybackChart({ system }) {
  const samples = system.payback_samples.filter(Number.isFinite);
  if (!samples.length) return <p className="muted">No scenario samples were returned.</p>;

  const minYear = Math.floor(Math.min(...samples));
  const maxYear = Math.ceil(Math.max(...samples));
  const span = Math.max(1, maxYear - minYear);
  const binCount = 12;
  const counts = Array(binCount).fill(0);
  samples.forEach((value) => {
    const index = Math.min(binCount - 1, Math.floor(((value - minYear) / span) * binCount));
    counts[index] += 1;
  });
  const maxCount = Math.max(...counts, 1);
  const left = 42;
  const top = 28;
  const width = 620;
  const height = 145;
  const step = width / binCount;

  return (
    <div className="chart-scroll">
      <svg className="chart" viewBox="0 0 680 230" role="img" aria-label="Payback scenario distribution">
        {[0, 1, 2, 3].map((line) => {
          const y = top + (height / 3) * line;
          return <line key={line} x1={left} y1={y} x2={left + width} y2={y} className="chart-gridline" />;
        })}
        {counts.map((count, index) => {
          const barHeight = (count / maxCount) * (height - 8);
          const x = left + index * step + 4;
          const y = top + height - barHeight;
          return (
            <rect
              key={index}
              x={x}
              y={y}
              width={step - 8}
              height={barHeight}
              rx="3"
              className="histogram-bar"
            />
          );
        })}
        {Object.entries(system.payback).map(([percentile, value]) => {
          const x = left + (Math.max(minYear, Math.min(maxYear, value)) - minYear) / span * width;
          const color = percentile === 'p10' ? '#2c6b9e' : percentile === 'p50' ? '#012d1d' : '#d48c1c';
          return (
            <g key={percentile}>
              <line x1={x} y1={top - 4} x2={x} y2={top + height} stroke={color} strokeWidth="2" strokeDasharray="5 4" />
              <rect x={x - 18} y="4" width="36" height="19" rx="3" fill={color} />
              <text x={x} y="18" textAnchor="middle" className="chart-marker-label">{percentile.toUpperCase()}</text>
            </g>
          );
        })}
        <text x={left} y="202" className="chart-axis-label">{minYear} years</text>
        <text x={left + width} y="202" textAnchor="end" className="chart-axis-label">{maxYear} years</text>
      </svg>
    </div>
  );
}

function MonthlyChart({ consumption, generation }) {
  const maximum = Math.max(...consumption, ...generation, 1);
  const left = 46;
  const top = 18;
  const width = 610;
  const height = 165;
  const groupWidth = width / MONTHS.length;
  const barWidth = 15;

  return (
    <div className="chart-scroll">
      <svg className="chart" viewBox="0 0 680 230" role="img" aria-label="Monthly electricity use and solar generation in kilowatt-hours">
        {[0, 1, 2, 3].map((line) => {
          const y = top + (height / 3) * line;
          const value = Math.round(maximum * (1 - line / 3));
          return (
            <g key={line}>
              <line x1={left} y1={y} x2={left + width} y2={y} className="chart-gridline" />
              <text x={left - 7} y={y + 4} textAnchor="end" className="chart-axis-label">{formatNumber(value)}</text>
            </g>
          );
        })}
        {MONTHS.map((month, index) => {
          const center = left + index * groupWidth + groupWidth / 2;
          const useHeight = consumption[index] / maximum * height;
          const generationHeight = generation[index] / maximum * height;
          return (
            <g key={month}>
              <rect x={center - barWidth - 2} y={top + height - useHeight} width={barWidth} height={useHeight} rx="2" className="usage-bar" />
              <rect x={center + 2} y={top + height - generationHeight} width={barWidth} height={generationHeight} rx="2" className="generation-bar" />
              <text x={center} y={top + height + 20} textAnchor="middle" className="chart-month-label">{month}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function ResultCard({ system, selected, onSelect }) {
  const { savings, payback } = system;
  return (
    <button
      type="button"
      className={`result-card${selected ? ' selected' : ''}`}
      aria-pressed={selected}
      onClick={onSelect}
    >
      <span className="result-card-heading">
        <span className="result-system">{system.kw} kW system</span>
        <span className={`result-badge${selected ? ' badge-selected' : ''}`}>{selected ? 'Selected' : 'Inspect'}</span>
      </span>
      <span className="result-metric metric-blue">
        <span>Annual generation</span>
        <strong>{formatNumber(system.annual_kwh)} kWh</strong>
      </span>
      <span className="result-metric">
        <span>Cost after subsidy</span>
        <strong>{formatINR(system.net_cost)}</strong>
      </span>
      <span className="result-metric metric-green">
        <span>Annual savings (P10–P90)</span>
        <strong>{formatINR(savings.p10)}–{formatINR(savings.p90)}</strong>
      </span>
      <span className="result-metric metric-amber">
        <span>Payback (P10–P90)</span>
        <strong>{payback.p10.toFixed(1)}–{payback.p90.toFixed(1)} years</strong>
        <small>Typical modeled result (P50): {payback.p50.toFixed(1)} years</small>
      </span>
      <span className="result-probability">
        Chance of payback within 6 years: <strong>{(system.prob_payback_6 * 100).toFixed(0)}%</strong>
      </span>
    </button>
  );
}

function App() {
  const [form, setForm] = useState({
    city: 'Bengaluru',
    winterBill: '',
    summerBill: '',
    shade: 'Light',
  });
  const [results, setResults] = useState(null);
  const [selectedSize, setSelectedSize] = useState(3);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const activeSystem = results?.sizes.find((system) => system.kw === selectedSize) || results?.sizes[1];
  const consumption = results?.consumption_kwh || [];
  const annualUsage = consumption.reduce((total, value) => total + value, 0);

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function submitEstimate(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/estimate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          city: form.city,
          winter_bill: Number(form.winterBill),
          summer_bill: Number(form.summerBill),
          shade: form.shade,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        const detail = Array.isArray(payload.detail)
          ? payload.detail.map((item) => item.msg).join(', ')
          : payload.detail;
        throw new Error(detail || `Request failed (${response.status})`);
      }
      setResults(payload);
      setSelectedSize(3);
      document.getElementById('results-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (requestError) {
      setError(requestError.message || 'Unable to reach the solar calculation service.');
    } finally {
      setLoading(false);
    }
  }

  function loadExample() {
    setForm({ city: 'Bengaluru', winterBill: '2600', summerBill: '4200', shade: 'Light' });
    setResults(null);
    setError('');
  }

  function focusEstimator() {
    document.getElementById('estimate-city')?.focus();
    setMenuOpen(false);
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="header-inner">
          <a className="wordmark" href="#top" aria-label="Roofray home">ROOFRAY</a>
          <nav className="desktop-nav" aria-label="Primary navigation">
            <a href="#estimator">Estimator</a>
            <a href="#assumptions">How it works</a>
            <a href="#about">About</a>
          </nav>
          <div className="header-actions">
            <button type="button" className="button button-primary header-cta" onClick={focusEstimator}>New estimate</button>
            <button
              type="button"
              className="menu-toggle"
              aria-label="Toggle navigation menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span className="material-symbols-outlined" aria-hidden="true">{menuOpen ? 'close' : 'menu'}</span>
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav className="mobile-nav" aria-label="Mobile navigation">
            <a href="#estimator" onClick={() => setMenuOpen(false)}>Estimator</a>
            <a href="#assumptions" onClick={() => setMenuOpen(false)}>How it works</a>
            <a href="#about" onClick={() => setMenuOpen(false)}>About</a>
          </nav>
        )}
      </header>

      <main id="top">
        <section className="intro-band">
          <div className="intro-inner">
            <div className="intro-copy">
              <span className="eyebrow">Rooftop Solar Estimator</span>
              <h1>Explore what rooftop solar could look like for your place.</h1>
              <p>Compare system sizes, estimated generation, possible savings, and payback—with assumptions shown clearly.</p>
              <div className="notice">
                <span className="material-symbols-outlined" aria-hidden="true">info</span>
                <span>Estimates only. Not a guaranteed quote or financial advice.</span>
              </div>
            </div>
            <figure className="intro-image">
              <img src="/Tabletphoto.webp" alt="Solar technician reviewing rooftop solar panels and energy estimates" />
              <figcaption><span>Local sunshine &amp; shading model</span><span className="mono">TMY data</span></figcaption>
            </figure>
          </div>
        </section>

        <section id="estimator" className="workspace">
          <div className="workspace-grid">
            <aside className="input-column" aria-label="Estimator inputs">
              <section className="panel input-panel">
                <div className="panel-heading green-heading">
                  <h2>Your home details</h2>
                  <p>Winter and summer bills estimate your 12-month usage.</p>
                </div>
                <form className="input-form" onSubmit={submitEstimate}>
                  <div className="field-group">
                    <label htmlFor="estimate-city">City</label>
                    <select id="estimate-city" name="city" value={form.city} onChange={updateForm}>
                      {CITIES.map((city) => <option key={city} value={city}>{city}</option>)}
                    </select>
                    <span className="field-hint">Only cities supported by the current solar model are listed.</span>
                  </div>

                  <div className="bill-field bill-winter">
                    <div className="bill-label">
                      <label htmlFor="winter-bill"><span className="material-symbols-outlined" aria-hidden="true">ac_unit</span>Winter monthly bill (₹)</label>
                      <span>Nov–Feb</span>
                    </div>
                    <input
                      id="winter-bill"
                      name="winterBill"
                      type="number"
                      min="0"
                      max="100000"
                      step="100"
                      placeholder="e.g. 2,400"
                      value={form.winterBill}
                      onChange={updateForm}
                      required
                    />
                  </div>

                  <div className="bill-field bill-summer">
                    <div className="bill-label">
                      <label htmlFor="summer-bill"><span className="material-symbols-outlined" aria-hidden="true">wb_sunny</span>Summer monthly bill (₹)</label>
                      <span>Mar–Jun</span>
                    </div>
                    <input
                      id="summer-bill"
                      name="summerBill"
                      type="number"
                      min="0"
                      max="100000"
                      step="100"
                      placeholder="e.g. 3,800"
                      value={form.summerBill}
                      onChange={updateForm}
                      required
                    />
                  </div>

                  <fieldset className="shade-control">
                    <legend>Approximate roof shading</legend>
                    <div className="shade-options">
                      {SHADING.map(({ label, loss }) => (
                        <button
                          key={label}
                          type="button"
                          className={`shade-option${form.shade === label ? ' active' : ''}`}
                          aria-pressed={form.shade === label}
                          onClick={() => setForm((current) => ({ ...current, shade: label }))}
                        >
                          <span>{label}</span><small>{loss} loss</small>
                        </button>
                      ))}
                    </div>
                    <span className="field-hint">Nearby trees or parapets reduce output. This estimate uses the model's existing shading tiers.</span>
                  </fieldset>

                  <div className="form-actions">
                    <button className="button button-primary run-button" type="submit" disabled={loading}>
                      {loading ? 'Calculating…' : 'Run estimate'}
                    </button>
                    <button className="button button-secondary" type="button" onClick={loadExample}>Load example home</button>
                  </div>
                  {error && <p className="error-message" role="alert">{error}</p>}
                </form>
              </section>

              {activeSystem && (
                <section className="panel snapshot-panel">
                  <div className="panel-heading blue-heading">
                    <h2>System snapshot</h2>
                    <span className="mono-pill">{activeSystem.kw} kW</span>
                  </div>
                  <div className="snapshot-items">
                    <div className="snapshot-item green-tint"><span>Annual generation</span><strong>{formatNumber(activeSystem.annual_kwh)} kWh</strong></div>
                    <div className="snapshot-item amber-tint"><span>Central subsidy</span><strong>{formatINR(activeSystem.subsidy)}</strong></div>
                    <div className="snapshot-item blue-tint"><span>Cost after subsidy</span><strong>{formatINR(activeSystem.net_cost)}</strong></div>
                    <div className="snapshot-item neutral-tint"><span>Payback within 6 years</span><strong>{(activeSystem.prob_payback_6 * 100).toFixed(0)}%</strong></div>
                  </div>
                </section>
              )}

              <section className="panel guide-panel" id="about">
                <div className="panel-heading amber-heading"><h2>Model coverage</h2></div>
                <div className="guide-content">
                  <p>Results are available for Bengaluru and Mysuru using the project's configured tariffs and weather data.</p>
                  <p>Inputs, model values, and verification notes from the calculation engine are listed with each estimate.</p>
                </div>
              </section>
            </aside>

            <div className="results-column" id="results-panel">
              {results && activeSystem ? (
                <>
                  <section className="comparison-section" aria-label="System size comparison">
                    <div className="section-title">
                      <h2>Compare system sizes</h2>
                      <span className="context-summary">
                        {form.city} · {form.shade} shading · Estimated 12-month usage: {formatNumber(annualUsage)} kWh
                      </span>
                    </div>
                    <div className="comparison-grid">
                      {results.sizes.map((system) => (
                        <ResultCard
                          key={system.kw}
                          system={system}
                          selected={system.kw === selectedSize}
                          onSelect={() => setSelectedSize(system.kw)}
                        />
                      ))}
                    </div>
                  </section>

                  <section className="charts-section" aria-label="Scenario and monthly generation charts">
                    <div className="chart-section-heading">
                      <div>
                        <h2>Detailed charts for {activeSystem.kw} kW system</h2>
                        <p>Select a system size above to inspect scenario uncertainty and monthly output.</p>
                      </div>
                      <div className="size-tabs" role="group" aria-label="Select system size for charts">
                        {results.sizes.map((system) => (
                          <button
                            key={system.kw}
                            type="button"
                            className={system.kw === selectedSize ? 'size-tab active' : 'size-tab'}
                            aria-pressed={system.kw === selectedSize}
                            onClick={() => setSelectedSize(system.kw)}
                          >
                            {system.kw} kW
                          </button>
                        ))}
                      </div>
                    </div>

                    <article className="panel chart-panel">
                      <div className="chart-heading">
                        <div>
                          <h3>Payback across possible scenarios</h3>
                          <p>P50 is the middle modeled result; P10 and P90 show a wider range of outcomes.</p>
                        </div>
                        <div className="percentile-tags">
                          {Object.entries(activeSystem.payback).map(([key, value]) => (
                            <span className={`percentile-tag ${key}`} key={key}>{key.toUpperCase()}: {value.toFixed(1)}y</span>
                          ))}
                        </div>
                      </div>
                      <PaybackChart system={activeSystem} />
                    </article>

                    <article className="panel chart-panel monthly-panel">
                      <div className="chart-heading">
                        <div>
                          <h3>Monthly electricity use and solar generation</h3>
                          <p>Estimated household consumption compared with modeled solar output (Jan–Dec, kWh).</p>
                        </div>
                        <div className="chart-legend">
                          <span><i className="legend-usage" />Usage (kWh)</span>
                          <span><i className="legend-generation" />Solar output (kWh)</span>
                        </div>
                      </div>
                      <MonthlyChart consumption={consumption} generation={activeSystem.monthly_kwh} />
                    </article>
                  </section>

                  <section className="panel assumptions-panel" id="assumptions">
                    <div className="assumptions-heading">
                      <span className="eyebrow">Model specification</span>
                      <h2>Assumptions &amp; transparency</h2>
                      <p>Calculation inputs, model values, and verification notes returned by the existing Python engine.</p>
                    </div>
                    <div className="assumption-columns" aria-hidden="true">
                      <span>Parameter</span><span>Model value &amp; source</span><span>Status</span>
                    </div>
                    <div className="assumption-list">
                      {results.assumptions.map((item) => (
                        <div className="assumption-row" key={`${item.Assumption}-${item.Value}`}>
                          <strong>{item.Assumption}</strong>
                          <span>{item.Value}</span>
                          <span className={`status-tag ${item.Status.toLowerCase().includes('verify') ? 'status-review' : ''}`}>{item.Status}</span>
                        </div>
                      ))}
                    </div>
                  </section>
                </>
              ) : (
                <section className="empty-results panel" aria-live="polite">
                  <span className="material-symbols-outlined empty-icon" aria-hidden="true">solar_power</span>
                  <h2>Your estimate will appear here</h2>
                  <p>Enter your city and seasonal electricity bills, choose a shading level, then run the estimate. Results will come from the existing Python solar model.</p>
                  <button type="button" className="text-button" onClick={focusEstimator}>Enter your details <span aria-hidden="true">↓</span></button>
                </section>
              )}
            </div>
          </div>
        </section>

        <section className="context-section">
          <div className="context-inner">
            <figure className="context-card">
              <img src="/Agentsolar.jpeg" alt="Technician inspecting rooftop solar panels" />
              <figcaption><strong>Roof &amp; shading check</strong><span>Actual roof pitch and nearby shade are confirmed during a site survey.</span></figcaption>
            </figure>
            <figure className="context-card">
              <img src="/Rooftopsolar.jpeg" alt="Solar professional reviewing a rooftop solar installation" />
              <figcaption><strong>Independent comparison</strong><span>Use modeled ranges to compare options and review every listed assumption.</span></figcaption>
            </figure>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <a className="wordmark" href="#top">ROOFRAY</a>
          <p>Estimates are for general information only. They are not a guaranteed quote or financial advice.</p>
        </div>
      </footer>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
