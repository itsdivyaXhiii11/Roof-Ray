import { useState, useEffect } from 'react';
import { getProviderDashboard, getListingsByProvider, getOffersByProvider, getOpenRequests } from '../utils/store';
import type { User, EnergyListing, Offer, EnergyRequest } from '../data/sampleData';

interface Props { user: User }

export default function DashboardPage({ user }: Props) {
  const [dashboard, setDashboard] = useState(getProviderDashboard(user.id));
  const [listings, setListings] = useState(getListingsByProvider(user.id));
  const [offers, setOffers] = useState(getOffersByProvider(user.id));
  const [requests, setRequests] = useState(getOpenRequests());

  // Refresh on mount
  useEffect(() => {
    setDashboard(getProviderDashboard(user.id));
    setListings(getListingsByProvider(user.id));
    setOffers(getOffersByProvider(user.id));
    setRequests(getOpenRequests());
  }, [user.id]);

  return (
    <div className="ss-page">
      <div className="ss-page-header">
        <h1>Provider Dashboard</h1>
        <p>Welcome back, {user.fullName}! Here's your energy sharing overview.</p>
      </div>

      {/* Stats Cards */}
      <div className="ss-dashboard-grid">
        <div className="ss-dash-card ss-dash-green">
          <div className="ss-dash-card-icon">☀️</div>
          <div className="ss-dash-card-value">{dashboard.totalGeneration}</div>
          <div className="ss-dash-card-label">Total Generation (kWh)</div>
        </div>
        <div className="ss-dash-card ss-dash-blue">
          <div className="ss-dash-card-icon">🏠</div>
          <div className="ss-dash-card-value">{dashboard.householdConsumption}</div>
          <div className="ss-dash-card-label">Household Consumption (kWh)</div>
        </div>
        <div className="ss-dash-card ss-dash-amber">
          <div className="ss-dash-card-icon">⚡</div>
          <div className="ss-dash-card-value">{dashboard.surplusEnergy}</div>
          <div className="ss-dash-card-label">Available Surplus (kWh)</div>
        </div>
        <div className="ss-dash-card ss-dash-green">
          <div className="ss-dash-card-icon">📤</div>
          <div className="ss-dash-card-value">{dashboard.energyShared}</div>
          <div className="ss-dash-card-label">Energy Shared (kWh)</div>
        </div>
        <div className="ss-dash-card ss-dash-amber">
          <div className="ss-dash-card-icon">💰</div>
          <div className="ss-dash-card-value">₹{dashboard.totalEarnings}</div>
          <div className="ss-dash-card-label">Total Earnings</div>
        </div>
        <div className="ss-dash-card ss-dash-blue">
          <div className="ss-dash-card-icon">🪙</div>
          <div className="ss-dash-card-value">{dashboard.rewardCredits}</div>
          <div className="ss-dash-card-label">Solar Credits</div>
        </div>
      </div>

      {/* Active Requests in Area */}
      <div className="ss-section-card">
        <h2>📋 Active Requests in Your Area</h2>
        <div className="ss-request-list">
          {requests.filter(r => r.pinCode.startsWith(user.pinCode.substring(0, 3))).length === 0 ? (
            <p className="ss-empty">No active requests in your area right now.</p>
          ) : (
            requests.filter(r => r.pinCode.startsWith(user.pinCode.substring(0, 3))).map(req => (
              <div key={req.id} className="ss-request-card">
                <div className="ss-request-card-header">
                  <strong>{req.consumerName}</strong>
                  <span className={`ss-urgency ss-urgency-${req.urgency}`}>{req.urgency}</span>
                </div>
                <div className="ss-request-card-details">
                  <span>⚡ {req.requiredKwh} kWh needed</span>
                  <span>📅 {req.date}</span>
                  <span>🕐 {req.startTime} - {req.endTime}</span>
                  <span>📍 {req.location}</span>
                  <span>💰 Max ₹{req.maxPricePerKwh}/kWh</span>
                </div>
                <p className="ss-request-message">"{req.message}"</p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* My Listings */}
      <div className="ss-section-card">
        <h2>📋 My Energy Listings</h2>
        {listings.length === 0 ? (
          <p className="ss-empty">You haven't listed any energy yet. Go to "Share Energy" to get started!</p>
        ) : (
          <div className="ss-table-wrap">
            <table className="ss-table">
              <thead>
                <tr>
                  <th>Capacity</th>
                  <th>Price</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {listings.map(l => (
                  <tr key={l.id}>
                    <td>{l.capacityKwh} kWh</td>
                    <td>₹{l.pricePerKwh}/kWh</td>
                    <td>{l.availableDate}</td>
                    <td>{l.startTime} - {l.endTime}</td>
                    <td><span className={`ss-status ss-status-${l.status}`}>{l.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Offers */}
      <div className="ss-section-card">
        <h2>📋 Recent Offers Made</h2>
        {offers.length === 0 ? (
          <p className="ss-empty">No offers made yet.</p>
        ) : (
          <div className="ss-table-wrap">
            <table className="ss-table">
              <thead>
                <tr>
                  <th>Consumer</th>
                  <th>Quantity</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {offers.map(o => (
                  <tr key={o.id}>
                    <td>{o.consumerName}</td>
                    <td>{o.offeredKwh} kWh</td>
                    <td>₹{o.offeredPrice}/kWh</td>
                    <td><span className={`ss-status ss-status-${o.status}`}>{o.status}</span></td>
                    <td>{new Date(o.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}