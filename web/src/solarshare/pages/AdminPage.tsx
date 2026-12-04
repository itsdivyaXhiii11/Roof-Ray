import { useState, useEffect } from 'react';
import { getAllUsers, getListings, getRequests, getTransactions, getCredits } from '../utils/store';
import { adminData, environmentalImpact } from '../data/sampleData';

export default function AdminPage() {
  const [users] = useState(getAllUsers());
  const [listings] = useState(getListings());
  const [requests] = useState(getRequests());
  const [transactions] = useState(getTransactions());
  const [credits] = useState(getCredits());
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'transactions'>('overview');

  const providers = users.filter(u => u.role === 'provider' || u.role === 'both');
  const consumers = users.filter(u => u.role === 'consumer' || u.role === 'both');
  const completedTx = transactions.filter(t => t.status === 'completed');
  const totalValue = transactions.reduce((s, t) => s + t.totalAmount, 0);
  const pendingTx = transactions.filter(t => t.status === 'scheduled' || t.status === 'verified');

  return (
    <div className="ss-page">
      <div className="ss-page-header">
        <h1>🛡️ Admin Dashboard</h1>
        <p>Monitor and manage the SolarShare community.</p>
      </div>

      <div className="ss-tabs">
        <button className={`ss-tab ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')}>Overview</button>
        <button className={`ss-tab ${activeTab === 'users' ? 'active' : ''}`} onClick={() => setActiveTab('users')}>Users</button>
        <button className={`ss-tab ${activeTab === 'transactions' ? 'active' : ''}`} onClick={() => setActiveTab('transactions')}>Transactions</button>
      </div>

      {activeTab === 'overview' && (
        <>
          <div className="ss-dashboard-grid">
            <div className="ss-dash-card ss-dash-green">
              <div className="ss-dash-card-icon">🏠</div>
              <div className="ss-dash-card-value">{adminData.totalHouseholds}</div>
              <div className="ss-dash-card-label">Registered Households</div>
            </div>
            <div className="ss-dash-card ss-dash-amber">
              <div className="ss-dash-card-icon">☀️</div>
              <div className="ss-dash-card-value">{providers.length}</div>
              <div className="ss-dash-card-label">Energy Providers</div>
            </div>
            <div className="ss-dash-card ss-dash-blue">
              <div className="ss-dash-card-icon">⚡</div>
              <div className="ss-dash-card-value">{consumers.length}</div>
              <div className="ss-dash-card-label">Consumers</div>
            </div>
            <div className="ss-dash-card ss-dash-green">
              <div className="ss-dash-card-icon">📤</div>
              <div className="ss-dash-card-value">{adminData.totalEnergyShared} kWh</div>
              <div className="ss-dash-card-label">Energy Shared</div>
            </div>
            <div className="ss-dash-card ss-dash-amber">
              <div className="ss-dash-card-icon">📋</div>
              <div className="ss-dash-card-value">{requests.length}</div>
              <div className="ss-dash-card-label">Total Requests</div>
            </div>
            <div className="ss-dash-card ss-dash-blue">
              <div className="ss-dash-card-icon">✅</div>
              <div className="ss-dash-card-value">{completedTx.length}</div>
              <div className="ss-dash-card-label">Completed Transactions</div>
            </div>
            <div className="ss-dash-card ss-dash-green">
              <div className="ss-dash-card-icon">💰</div>
              <div className="ss-dash-card-value">₹{totalValue.toFixed(2)}</div>
              <div className="ss-dash-card-label">Marketplace Value</div>
            </div>
            <div className="ss-dash-card ss-dash-amber">
              <div className="ss-dash-card-icon">🌍</div>
              <div className="ss-dash-card-value">{adminData.activeNeighbourhoods}</div>
              <div className="ss-dash-card-label">Active Neighbourhoods</div>
            </div>
          </div>

          <div className="ss-section-card">
            <h2>🌿 Environmental Impact</h2>
            <div className="ss-impact-stats">
              <div className="ss-impact-item">
                <span className="ss-impact-value">{environmentalImpact.totalEnergyShared} kWh</span>
                <span className="ss-impact-label">Renewable Energy Shared</span>
              </div>
              <div className="ss-impact-item">
                <span className="ss-impact-value">{environmentalImpact.carbonAvoided} kg</span>
                <span className="ss-impact-label">CO₂ Emissions Avoided*</span>
              </div>
              <div className="ss-impact-item">
                <span className="ss-impact-value">{environmentalImpact.participatingHouseholds}</span>
                <span className="ss-impact-label">Participating Households</span>
              </div>
            </div>
            <p className="ss-impact-note">* Carbon savings are estimates based on 0.8 kg CO₂ per kWh displaced from the grid.</p>
          </div>

          <div className="ss-section-card">
            <h2>⚠️ Pending Items</h2>
            <div className="ss-pending-grid">
              <div className="ss-pending-item">
                <span className="ss-pending-count">{pendingTx.length}</span>
                <span>Pending Transactions</span>
              </div>
              <div className="ss-pending-item">
                <span className="ss-pending-count">{listings.filter(l => l.status === 'active').length}</span>
                <span>Active Listings</span>
              </div>
              <div className="ss-pending-item">
                <span className="ss-pending-count">{requests.filter(r => r.status === 'open').length}</span>
                <span>Open Requests</span>
              </div>
            </div>
          </div>
        </>
      )}

      {activeTab === 'users' && (
        <div className="ss-section-card">
          <h2>All Users ({users.length})</h2>
          <div className="ss-table-wrap">
            <table className="ss-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Rating</th>
                  <th>Transactions</th>
                  <th>Location</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id}>
                    <td><strong>{u.fullName}</strong></td>
                    <td>{u.email}</td>
                    <td><span className={`ss-role-badge ss-role-${u.role}`}>{u.role}</span></td>
                    <td>⭐ {u.rating}</td>
                    <td>{u.totalTransactions}</td>
                    <td>{u.address}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'transactions' && (
        <div className="ss-section-card">
          <h2>All Transactions ({transactions.length})</h2>
          <div className="ss-table-wrap">
            <table className="ss-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Provider</th>
                  <th>Consumer</th>
                  <th>Energy</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Payment</th>
                </tr>
              </thead>
              <tbody>
                {transactions.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).map(t => (
                  <tr key={t.id}>
                    <td><small>{t.id}</small></td>
                    <td>{t.providerName}</td>
                    <td>{t.consumerName}</td>
                    <td>{t.energyKwh} kWh</td>
                    <td>₹{t.totalAmount}</td>
                    <td><span className={`ss-status ss-status-${t.status}`}>{t.status}</span></td>
                    <td><span className={`ss-payment-status ss-payment-${t.paymentStatus}`}>{t.paymentStatus}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}