import { useState, useEffect } from 'react';
import { getRequestsByConsumer, addRequest, getOpenRequests, getOffersByRequest, addOffer, updateRequest, updateOffer, findMatchingProviders, generateId, addNotification, getCurrentUser } from '../utils/store';
import type { User, EnergyRequest, Offer, EnergyListing } from '../data/sampleData';

interface Props { user: User }

export default function RequestEnergyPage({ user }: Props) {
  const [requests, setRequests] = useState(getRequestsByConsumer(user.id));
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    requiredKwh: 5,
    date: new Date().toISOString().split('T')[0],
    startTime: '10:00',
    endTime: '14:00',
    maxPricePerKwh: 6,
    urgency: 'medium' as 'low' | 'medium' | 'high' | 'emergency',
    message: '',
  });

  const refresh = () => setRequests(getRequestsByConsumer(user.id));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newRequest: EnergyRequest = {
      id: generateId('r'),
      consumerId: user.id,
      consumerName: user.fullName,
      ...form,
      pinCode: user.pinCode,
      location: user.address.split(',')[0],
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    addRequest(newRequest);
    setShowForm(false);
    refresh();

    // Notify nearby providers
    const matches = findMatchingProviders(newRequest);
    matches.slice(0, 3).forEach(m => {
      addNotification({
        id: generateId('n'),
        userId: m.provider.id,
        title: 'New Energy Request Nearby',
        message: `${user.fullName} needs ${form.requiredKwh} kWh near ${user.address.split(',')[0]}`,
        type: 'request',
        read: false,
        createdAt: new Date().toISOString(),
      });
    });
  };

  return (
    <div className="ss-page">
      <div className="ss-page-header">
        <h1>⚡ Request Solar Energy</h1>
        <p>Need affordable solar electricity? Post your requirement and nearby providers will respond.</p>
      </div>

      {!showForm ? (
        <button className="ss-btn ss-btn-secondary ss-btn-lg ss-mb" onClick={() => setShowForm(true)}>
          ➕ Post Energy Request
        </button>
      ) : (
        <div className="ss-form-card">
          <h2>New Energy Request</h2>
          <form onSubmit={handleSubmit} className="ss-form">
            <div className="ss-form-group">
              <label>Required Energy Capacity (kWh)</label>
              <input type="number" step="0.5" min="0.5" max="50" value={form.requiredKwh} onChange={e => setForm({ ...form, requiredKwh: parseFloat(e.target.value) })} required />
            </div>
            <div className="ss-form-row">
              <div className="ss-form-group">
                <label>Date</label>
                <select value={form.date} onChange={e => setForm({ ...form, date: e.target.value })}>
                  <option value={new Date().toISOString().split('T')[0]}>Today</option>
                  <option value={new Date(Date.now() + 86400000).toISOString().split('T')[0]}>Tomorrow</option>
                  <option value="custom">Custom date</option>
                </select>
              </div>
              <div className="ss-form-group">
                <label>Custom Date</label>
                <input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
              </div>
            </div>
            <div className="ss-form-row">
              <div className="ss-form-group">
                <label>Starting Time</label>
                <input type="time" value={form.startTime} onChange={e => setForm({ ...form, startTime: e.target.value })} required />
              </div>
              <div className="ss-form-group">
                <label>Ending Time</label>
                <input type="time" value={form.endTime} onChange={e => setForm({ ...form, endTime: e.target.value })} required />
              </div>
            </div>
            <div className="ss-form-row">
              <div className="ss-form-group">
                <label>Maximum Price per kWh (₹)</label>
                <input type="number" step="0.5" min="1" max="20" value={form.maxPricePerKwh} onChange={e => setForm({ ...form, maxPricePerKwh: parseFloat(e.target.value) })} required />
              </div>
              <div className="ss-form-group">
                <label>Urgency Level</label>
                <select value={form.urgency} onChange={e => setForm({ ...form, urgency: e.target.value as any })}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="emergency">Emergency</option>
                </select>
              </div>
            </div>
            <div className="ss-form-group">
              <label>Additional Message</label>
              <textarea value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} placeholder="Describe your requirement..." rows={3} />
            </div>
            <div className="ss-form-actions">
              <button type="submit" className="ss-btn ss-btn-secondary">Post Energy Request</button>
              <button type="button" className="ss-btn ss-btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* My Requests */}
      <div className="ss-section-card">
        <h2>My Energy Requests</h2>
        {requests.length === 0 ? (
          <p className="ss-empty">You haven't made any requests yet.</p>
        ) : (
          <div className="ss-request-list">
            {requests.map(req => (
              <RequestCard key={req.id} request={req} userId={user.id} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function RequestCard({ request, userId }: { request: EnergyRequest; userId: string }) {
  const [offers, setOffers] = useState(getOffersByRequest(request.id));
  const [matchedProviders, setMatchedProviders] = useState<Array<{ listing: EnergyListing; provider: User; matchPercent: number; distance: number }>>([]);
  const [showMatches, setShowMatches] = useState(false);

  useEffect(() => {
    if (request.status === 'open') {
      setMatchedProviders(findMatchingProviders(request));
    }
  }, [request.id, request.status]);

  const handleAcceptOffer = (offer: Offer) => {
    updateOffer({ ...offer, status: 'accepted' });
    updateRequest({ ...request, status: 'accepted' });
    addNotification({
      id: generateId('n'),
      userId: offer.providerId,
      title: 'Offer Accepted!',
      message: `${request.consumerName} accepted your offer of ${offer.offeredKwh} kWh at ₹${offer.offeredPrice}/kWh`,
      type: 'accept',
      read: false,
      createdAt: new Date().toISOString(),
    });
    setOffers(getOffersByRequest(request.id));
  };

  return (
    <div className="ss-request-card">
      <div className="ss-request-card-header">
        <strong>{request.requiredKwh} kWh Required</strong>
        <span className={`ss-status ss-status-${request.status}`}>{request.status}</span>
      </div>
      <div className="ss-request-card-details">
        <span>📅 {request.date}</span>
        <span>🕐 {request.startTime} - {request.endTime}</span>
        <span>💰 Max ₹{request.maxPricePerKwh}/kWh</span>
        <span className={`ss-urgency ss-urgency-${request.urgency}`}>{request.urgency}</span>
      </div>
      {request.message && <p className="ss-request-message">"{request.message}"</p>}

      {/* Offers Received */}
      {offers.length > 0 && (
        <div className="ss-offers-section">
          <h4>Offers Received ({offers.length})</h4>
          {offers.map(o => (
            <div key={o.id} className="ss-offer-card">
              <div className="ss-offer-info">
                <strong>{o.providerName}</strong>
                <span>{o.offeredKwh} kWh at ₹{o.offeredPrice}/kWh</span>
              </div>
              <p className="ss-offer-message">"{o.message}"</p>
              {o.status === 'pending' && (
                <div className="ss-offer-actions">
                  <button className="ss-btn ss-btn-sm ss-btn-primary" onClick={() => handleAcceptOffer(o)}>Accept</button>
                  <button className="ss-btn ss-btn-sm ss-btn-outline" onClick={() => {
                    updateOffer({ ...o, status: 'rejected' });
                    setOffers(getOffersByRequest(request.id));
                  }}>Reject</button>
                </div>
              )}
              <span className={`ss-status ss-status-${o.status}`}>{o.status}</span>
            </div>
          ))}
        </div>
      )}

      {/* Smart Matches */}
      {request.status === 'open' && (
        <div className="ss-matches-section">
          <button className="ss-btn ss-btn-sm ss-btn-outline" onClick={() => setShowMatches(!showMatches)}>
            {showMatches ? 'Hide' : 'Show'} Matching Providers ({matchedProviders.length})
          </button>
          {showMatches && (
            <div className="ss-matches-list">
              {matchedProviders.map(m => (
                <div key={m.listing.id} className="ss-match-card">
                  <div className="ss-match-header">
                    <strong>{m.provider.fullName}</strong>
                    <span className="ss-match-percent">{m.matchPercent}% Match</span>
                  </div>
                  <div className="ss-match-details">
                    <span>⚡ {m.listing.capacityKwh} kWh available</span>
                    <span>💰 ₹{m.listing.pricePerKwh}/kWh</span>
                    <span>📍 {m.distance} km away</span>
                    <span>🕐 {m.listing.startTime} - {m.listing.endTime}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}