import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';


function ArrowDown() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="arrow-icon">
      <path d="M12 4v14M6 12l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

function SolarArtwork() {
  return (
    <div className="solar-art">
      <svg className="orbit-lines" viewBox="0 0 540 540" fill="none" aria-hidden="true">
        <defs>
          <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="5" result="blur"/>
            <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
          <filter id="halo"><feGaussianBlur stdDeviation="24"/></filter>
        </defs>
        <g className="halo-pulse">
          <circle cx="270" cy="270" r="185" fill="#ebf4fa" fillOpacity=".95" filter="url(#halo)"/>
          <circle cx="285" cy="245" r="125" fill="#ffeede" fillOpacity=".75" filter="url(#halo)"/>
        </g>
        <circle cx="270" cy="270" r="232" stroke="#c7deee" strokeWidth="1.2" strokeOpacity=".85"/>
        <g className="orbit-cw" filter="url(#glow)">
          <path d="M270 38A232 232 0 0 1 488 190" stroke="#d48c1c" strokeWidth="3.5" strokeLinecap="round" strokeOpacity=".65"/>
          <path d="M270 502A232 232 0 0 1 60 368" stroke="#2c6b9e" strokeWidth="3" strokeLinecap="round" strokeOpacity=".55"/>
          <circle cx="488" cy="190" r="5" fill="#d48c1c" fillOpacity=".85"/>
          <circle cx="60" cy="368" r="4" fill="#2c6b9e" fillOpacity=".8"/>
        </g>
        <g className="orbit-ccw" filter="url(#glow)">
          <circle cx="270" cy="270" r="198" stroke="#c2dec8" strokeWidth="1" strokeOpacity=".65"/>
          <path d="M110 152A198 198 0 0 1 395 116" stroke="#e19729" strokeWidth="3" strokeLinecap="round" strokeOpacity=".65"/>
          <path d="M432 386A198 198 0 0 1 168 440" stroke="#2c6b9e" strokeWidth="2.5" strokeLinecap="round" strokeOpacity=".45"/>
          <circle cx="395" cy="116" r="4.5" fill="#e19729" fillOpacity=".9"/>
        </g>
      </svg>
      <img className="hero-island" src="/hero-island.png" alt="Solar panels and wind turbines on a green island" />
    </div>
  );
}

function Header() {
  const [open, setOpen] = useState(false);
  return (
    <header className="header">
      <div className="header-inner">
        <a className="wordmark" href="#">ROOFRAY</a>
        <nav className="desktop-nav" aria-label="Primary navigation">
          <a href="#how-it-works">How it works</a>
          <a href="#why-roofray">Why ROOFRAY</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div className="header-actions">
          <a className="button primary compact" href="#start-estimate">Estimate my solar</a>
          <button className="menu-button" type="button" aria-label="Toggle navigation menu" aria-expanded={open} onClick={() => setOpen(!open)}>
            <span>{open ? '×' : '☰'}</span>
          </button>
        </div>
      </div>
      {open && (
        <nav className="mobile-nav" aria-label="Mobile navigation">
          <a href="#how-it-works" onClick={() => setOpen(false)}>How it works</a>
          <a href="#why-roofray" onClick={() => setOpen(false)}>Why ROOFRAY</a>
          <a href="#faq" onClick={() => setOpen(false)}>FAQ</a>
        </nav>
      )}
    </header>
  );
}

function App() {
  return (
    <>
      <Header />
      <main>
        <section className="hero">
          <div className="container hero-grid">
            <div className="hero-copy">
              <div className="eyebrow"><span className="amber-dot"/>A clearer way to explore rooftop solar</div>
              <h1>Find a solar system that fits your roof and your life.</h1>
              <p className="hero-lede">ROOFRAY compares system sizes and estimates generation, electricity-bill savings, and payback using your roof, shade, bills, local sunshine, tariffs, export rules, and available subsidies.</p>
              <div className="hero-actions">
                <a className="button primary" href="#start-estimate">Estimate my solar</a>
                <a className="text-link" href="#how-it-works">See how it works <ArrowDown /></a>
              </div>
              <p className="disclaimer">Independent estimates. Clear assumptions. No guaranteed savings.</p>
            </div>
            <SolarArtwork />
          </div>
        </section>

        <section className="learn-section">
          <div className="container section">
            <div className="section-heading">
              <span className="kicker blue">What you'll learn</span>
              <h2>Clear answers before you speak with an installer</h2>
            </div>
            <div className="learn-grid">
              <article className="learn-card blue-border">
                <div className="icon-box amber"><span>☀</span></div>
                <h3>How much your roof may generate</h3>
                <p>Based on local sunshine, roof details, and shade.</p>
              </article>
              <article className="learn-card blue-border">
                <div className="icon-box blue"><span>▥</span></div>
                <h3>Which system sizes to compare</h3>
                <p>See options side by side.</p>
              </article>
              <article className="learn-card green-border">
                <div className="icon-box green"><span>▤</span></div>
                <h3>What savings could look like</h3>
                <p>A range that accounts for local bills and solar rules.</p>
              </article>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="how-section">
          <div className="container section">
            <div className="how-heading">
              <div className="section-heading">
                <span className="kicker green">How it works</span>
                <h2>Three straightforward steps</h2>
              </div>
              <p className="usage-note">Hourly usage data is not required for an initial estimate.</p>
            </div>
            <div className="how-grid">
              <div className="photo-card">
                <img src="Agentsolar.jpeg" alt="Technician inspecting rooftop solar panels on a metal roof with nearby green trees" />
                <p>Estimates account for your roof orientation, panel layout, and nearby tree or building shade.</p>
              </div>
              <ol className="steps">
                <li>
                  <span className="step-tag green-tag">Step 1</span>
                  <h3>Tell us about your roof and location.</h3>
                  <p>Share your address or roof orientation, approximate size, and any nearby tree or building shade.</p>
                </li>
                <li className="blue-border">
                  <span className="step-tag blue-tag">Step 2</span>
                  <h3>Add details from your electricity bills.</h3>
                  <p>Enter your typical monthly or quarterly bill totals—no smart-meter exports or hourly spreadsheets needed.</p>
                </li>
                <li>
                  <span className="step-tag green-tag">Step 3</span>
                  <h3>Compare solar options, estimated savings, and assumptions.</h3>
                  <p>Review realistic output, bill-reduction, and payback ranges side by side with every assumption clearly listed.</p>
                </li>
              </ol>
            </div>
          </div>
        </section>

        <section id="why-roofray" className="transparency-section">
          <div className="container section transparency-grid">
            <div className="transparency-copy">
              <span className="kicker blue">Transparency</span>
              <h2>Understand the estimate, not just the number.</h2>
              <p className="lead">Real-world solar performance depends on many moving parts. Shade, seasonal weather, how and when you use electricity, local utility tariffs, export rules, and available subsidies can all change the outcome.</p>
              <p>Instead of presenting one optimistic result as certain, ROOFRAY calculates realistic ranges and shows the assumptions behind every figure—so you can adjust inputs and see how each factor affects your options.</p>
            </div>
            <div className="range-card">
              <div className="range-heading">
                <h3>Sample 6.6 kW system range</h3>
                <span>Illustrative range</span>
              </div>
              <div className="range-rows">
                <div><span>Estimated annual generation</span><strong>5,400–6,100 kWh</strong></div>
                <div className="green-row"><span>Estimated bill reduction</span><strong>$1,150–$1,420 / yr</strong></div>
                <div><span>Estimated payback range</span><strong>6.5–8.2 years</strong></div>
              </div>
              <div className="assumptions">
                <h4>Visible assumptions included</h4>
                <div className="assumption-grid">
                  <span><i>⌖</i> Roof pitch, tilt &amp; shading</span>
                  <span><i>ϟ</i> Local tariff &amp; export rules</span>
                  <span><i>☁</i> Regional sunshine &amp; weather</span>
                  <span><i>◆</i> Available local subsidies</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="start-estimate" className="cta-section">
          <div className="container section cta-grid">
            <div className="cta-copy">
              <span className="kicker blue">Ready when you are</span>
              <h2>Start with what you know.</h2>
              <p>A few details can help you explore your rooftop solar options—whether for a family home or a small business property.</p>
              <a className="button primary" href="#">Estimate my solar</a>
            </div>
            <div className="sunset-card"><img src="Rooftopsolar.jpeg" alt="Solar engineer and property owner reviewing rooftop solar panels at sunset" /></div>
          </div>
        </section>
      </main>

      <footer id="faq">
        <div className="container footer-inner">
          <div className="footer-top">
            <span className="wordmark">ROOFRAY</span>
            <nav aria-label="Footer navigation">
              <a href="#">About</a><a href="#faq">FAQ</a><a href="#">Privacy</a><a href="#">Contact</a>
            </nav>
          </div>
          <div className="footer-bottom">
            <p>Estimates are for general information only. They are not a guaranteed quote or financial advice.</p>
            <span>Independent rooftop solar estimation</span>
          </div>
        </div>
      </footer>
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
