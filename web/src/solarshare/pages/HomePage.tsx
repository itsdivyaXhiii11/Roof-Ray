import { environmentalImpact } from '../data/sampleData';
import type { User } from '../data/sampleData';

interface Props {
  user: User;
  onNavigate: (page: any) => void;
}

export default function HomePage({ user, onNavigate }: Props) {
  const isProvider = user.role === 'provider' || user.role === 'both';
  const isConsumer = user.role === 'consumer' || user.role === 'both';

  return (
    <div className="ss-home">
      {/* ── Hero ── */}
      <section className="ss-hero">
        <div className="ss-hero-content">
          <div className="ss-hero-badge">🌱 Community-powered energy</div>
          <h1 className="ss-hero-title">
            Share the <span className="ss-accent">Sun</span>.<br />
            Power Your <span className="ss-accent">Neighbourhood</span>.
          </h1>
          <p className="ss-hero-subtitle">
            SolarShare connects households with rooftop solar to neighbours who need clean, affordable electricity.
            A community-powered energy marketplace for a sustainable future.
          </p>
          <div className="ss-hero-actions">
            {isProvider && (
              <button className="ss-btn ss-btn-primary ss-btn-lg" onClick={() => onNavigate('share')}>
                ☀️ Share Your Solar Energy
              </button>
            )}
            {isConsumer && (
              <button className="ss-btn ss-btn-secondary ss-btn-lg" onClick={() => onNavigate('request')}>
                ⚡ Request Solar Energy
              </button>
            )}
            <button className="ss-btn ss-btn-outline ss-btn-lg" onClick={() => onNavigate('marketplace')}>
              🏪 Browse Marketplace
            </button>
          </div>
        </div>
        <div className="ss-hero-visual">
          <div className="ss-sun-animation">
            <div className="ss-sun">☀️</div>
            <div className="ss-sun-rays">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="ss-ray" style={{ transform: `rotate(${i * 45}deg)` }} />
              ))}
            </div>
            <div className="ss-house ss-house-1">🏠</div>
            <div className="ss-house ss-house-2">🏠</div>
            <div className="ss-house ss-house-3">🏠</div>
            <div className="ss-bolt">⚡</div>
          </div>
        </div>
      </section>

      {/* ── Impact Stats ── */}
      <section className="ss-section">
        <div className="ss-stats-grid">
          <div className="ss-stat-card">
            <span className="ss-stat-icon">☀️</span>
            <div className="ss-stat-value">{environmentalImpact.totalEnergyShared}</div>
            <div className="ss-stat-label">kWh Shared</div>
          </div>
          <div className="ss-stat-card">
            <span className="ss-stat-icon">🌿</span>
            <div className="ss-stat-value">{environmentalImpact.carbonAvoided}</div>
            <div className="ss-stat-label">kg CO₂ Avoided</div>
          </div>
          <div className="ss-stat-card">
            <span className="ss-stat-icon">🏠</span>
            <div className="ss-stat-value">{environmentalImpact.participatingHouseholds}</div>
            <div className="ss-stat-label">Households</div>
          </div>
          <div className="ss-stat-card">
            <span className="ss-stat-icon">💰</span>
            <div className="ss-stat-value">₹11,700+</div>
            <div className="ss-stat-label">Community Savings</div>
          </div>
        </div>
      </section>

      {/* ── How It Works ── */}
      <section className="ss-section ss-section-alt">
        <h2 className="ss-section-title">How SolarShare Works</h2>
        <div className="ss-steps">
          <div className="ss-step">
            <div className="ss-step-number">1</div>
            <span className="ss-step-icon">☀️</span>
            <h3>Generate Solar Energy</h3>
            <p>Households with rooftop solar panels generate clean energy during the day.</p>
          </div>
          <div className="ss-step">
            <div className="ss-step-number">2</div>
            <span className="ss-step-icon">📡</span>
            <h3>Share Surplus</h3>
            <p>Providers list their excess energy on the SolarShare marketplace with their price and availability.</p>
          </div>
          <div className="ss-step">
            <div className="ss-step-number">3</div>
            <span className="ss-step-icon">🤝</span>
            <h3>Match & Connect</h3>
            <p>Our smart matching system connects energy seekers with the nearest, most suitable providers.</p>
          </div>
          <div className="ss-step">
            <div className="ss-step-number">4</div>
            <span className="ss-step-icon">⚡</span>
            <h3>Power Your Home</h3>
            <p>Consumers receive affordable solar energy. Providers earn money and Solar Credits.</p>
          </div>
        </div>
      </section>

      {/* ── Role Cards ── */}
      <section className="ss-section">
        <h2 className="ss-section-title">Join the Solar Community</h2>
        <div className="ss-roles">
          <div className="ss-role-card ss-role-provider">
            <span className="ss-role-icon">☀️</span>
            <h3>Solar Provider</h3>
            <p>Have rooftop solar panels? Share your excess energy and earn money + Solar Credits.</p>
            <ul className="ss-role-features">
              <li>✓ List your available energy</li>
              <li>✓ Set your own price</li>
              <li>✓ Earn ₹ and Solar Credits</li>
              <li>✓ Track your impact</li>
            </ul>
            {isProvider && (
              <button className="ss-btn ss-btn-primary" onClick={() => onNavigate('share')}>
                Start Sharing
              </button>
            )}
          </div>
          <div className="ss-role-card ss-role-consumer">
            <span className="ss-role-icon">⚡</span>
            <h3>Energy Consumer</h3>
            <p>Need affordable electricity? Request solar energy from nearby households.</p>
            <ul className="ss-role-features">
              <li>✓ Request specific quantities</li>
              <li>✓ Choose your time slot</li>
              <li>✓ Pay less than grid rates</li>
              <li>✓ Support green energy</li>
            </ul>
            {isConsumer && (
              <button className="ss-btn ss-btn-secondary" onClick={() => onNavigate('request')}>
                Request Energy
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ── Environmental Impact ── */}
      <section className="ss-section ss-section-alt">
        <h2 className="ss-section-title">Our Community Impact</h2>
        <div className="ss-impact-chart">
          <div className="ss-impact-bars">
            {environmentalImpact.monthlyStats.map((stat, i) => (
              <div key={i} className="ss-impact-bar-item">
                <div className="ss-impact-bar-label">{stat.month}</div>
                <div className="ss-impact-bar-track">
                  <div
                    className="ss-impact-bar-fill"
                    style={{ height: `${(stat.energy / 500) * 100}%` }}
                  />
                </div>
                <div className="ss-impact-bar-value">{stat.energy} kWh</div>
              </div>
            ))}
          </div>
        </div>
        <p className="ss-impact-note">
          * Carbon savings estimated using an emissions factor of 0.8 kg CO₂ per kWh of grid electricity displaced.
        </p>
      </section>
    </div>
  );
}
