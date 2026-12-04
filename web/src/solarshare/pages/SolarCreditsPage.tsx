import { useState, useEffect } from 'react';
import { getCreditsByUser, getTotalCredits, getTransactionsByUser } from '../utils/store';
import { environmentalImpact } from '../data/sampleData';
import type { User, SolarCredit } from '../data/sampleData';

interface Props { user: User }

export default function SolarCreditsPage({ user }: Props) {
  const [credits, setCredits] = useState(getCreditsByUser(user.id));
  const [total, setTotal] = useState(getTotalCredits(user.id));
  const [transactions] = useState(getTransactionsByUser(user.id).filter(t => t.providerId === user.id));

  useEffect(() => {
    setCredits(getCreditsByUser(user.id));
    setTotal(getTotalCredits(user.id));
  }, [user.id]);

  const totalShared = transactions.reduce((s, t) => s + t.energyKwh, 0);
  const monthlyCredits = credits
    .filter(c => c.type === 'earned' || c.type === 'bonus')
    .reduce((s, c) => s + c.amount, 0);

  return (
    <div className="ss-page">
      <div className="ss-page-header">
        <h1>🪙 Solar Credits</h1>
        <p>Earn Solar Credits every time you share your surplus energy with the community.</p>
      </div>

      <div className="ss-credits-hero">
        <div className="ss-credits-balance">
          <div className="ss-credits-icon">🪙</div>
          <div className="ss-credits-amount">{total}</div>
          <div className="ss-credits-label">Total Solar Credits</div>
        </div>
        <div className="ss-credits-stats">
          <div className="ss-credits-stat">
            <span className="ss-credits-stat-value">{monthlyCredits}</span>
            <span className="ss-credits-stat-label">Earned This Month</span>
          </div>
          <div className="ss-credits-stat">
            <span className="ss-credits-stat-value">{totalShared} kWh</span>
            <span className="ss-credits-stat-label">Energy Shared</span>
          </div>
          <div className="ss-credits-stat">
            <span className="ss-credits-stat-value">{transactions.length}</span>
            <span className="ss-credits-stat-label">Transactions</span>
          </div>
        </div>
      </div>

      {/* How it works */}
      <div className="ss-section-card">
        <h2>How Solar Credits Work</h2>
        <div className="ss-credits-info">
          <div className="ss-credits-info-item">
            <strong>Earn</strong>
            <p>Every 1 kWh you successfully share = 10 Solar Credits</p>
          </div>
          <div className="ss-credits-info-item">
            <strong>Redeem</strong>
            <p>Use credits for platform benefits (featured listings, reduced fees, community recognition)</p>
          </div>
          <div className="ss-credits-info-item">
            <strong>Note</strong>
            <p>Solar Credits are separate from cash earnings. Credits reward your contribution to the community.</p>
          </div>
        </div>
      </div>

      {/* Leaderboard */}
      <div className="ss-section-card">
        <h2>🏆 Community Leaderboard</h2>
        <div className="ss-leaderboard">
          {environmentalImpact.leaderboard.map((entry, i) => (
            <div key={i} className={`ss-leaderboard-item ${i === 0 ? 'gold' : i === 1 ? 'silver' : i === 2 ? 'bronze' : ''}`}>
              <span className="ss-leaderboard-rank">{i + 1}</span>
              <span className="ss-leaderboard-name">{entry.name}</span>
              <span className="ss-leaderboard-energy">{entry.energy} kWh</span>
              <span className="ss-leaderboard-credits">🪙 {entry.credits}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Credit History */}
      <div className="ss-section-card">
        <h2>Credit History</h2>
        {credits.length === 0 ? (
          <p className="ss-empty">No credit activity yet.</p>
        ) : (
          <div className="ss-credits-timeline">
            {credits.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).map(c => (
              <div key={c.id} className="ss-credit-entry">
                <div className="ss-credit-icon">
                  {c.type === 'earned' ? '⚡' : c.type === 'bonus' ? '🎁' : '🔄'}
                </div>
                <div className="ss-credit-info">
                  <strong>{c.description}</strong>
                  <small>{new Date(c.createdAt).toLocaleDateString()}</small>
                </div>
                <span className={`ss-credit-amount ${c.type === 'redeemed' ? 'negative' : 'positive'}`}>
                  {c.type === 'redeemed' ? '-' : '+'}{c.amount}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}