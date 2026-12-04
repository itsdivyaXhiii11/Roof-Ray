import { useState, useEffect } from 'react';
import { getActiveListings, getOpenRequests, getOffersByRequest, addOffer, updateRequest, generateId, addNotification, getCurrentUser } from '../utils/store';
import type { User, EnergyListing, EnergyRequest } from '../data/sampleData';

interface Props { user: User }

export default function MarketplacePage({ user }: Props) {
  const [listings, setListings] = useState(getActiveListings());
  const [requests, setRequests] = useState(getOpenRequests());
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'price' | 'nearest' | 'capacity'>('price');
  const [filterPrice, setFilterPrice] = useState(20);
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [selectedListing, setSelectedListing] = useState<EnergyListing | null>(null);
  const [offerForm, setOfferForm] = useState({ kwh: 0, price: 0, message: '' });

  const isConsumer = user.role === 'consumer' || user.role === 'both';
  const isProvider = user.role === 'provider' || user.role === 'both';

  const filteredListings = listings
    .filter(l => l.status === 'active')
    .filter(l => l.pricePerKwh <= filterPrice)
    .filter(l => !search || l.location.toLowerCase().includes(search.toLowerCase()) || l.providerName.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === 'price') return a.pricePerKwh - b.pricePerKwh;
      if (sortBy === 'capacity') return b.capacityKwh - a.capacityKwh;
      return 0;
    });

  const handleRequestEnergy = (listing: EnergyListing) => {
    setSelectedListing(listing);
    setOfferForm({ kwh: listing.minQuantityKwh, price: listing.pricePerKwh, message: '' });
    setShowRequestForm(true);
  };

  const handleSubmitOffer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedListing) return;
    // This creates a request + offer flow
    const newRequest: EnergyRequest = {
      id: generateId('r'),
      consumerId: user.id,
      consumerName: user.fullName,
      requiredKwh: offerForm.kwh,
      date: selectedListing.availableDate,
      startTime: selectedListing.startTime,
      endTime: selectedListing.endTime,
      maxPricePerKwh: offerForm.price,
      pinCode: user.pinCode,
      location: user.address.split(',')[0],
      urgency: 'medium',
      message: offerForm.message,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    addRequest(newRequest);

    // Auto-create offer from provider
    const offer = {
      id: generateId('o'),
      requestId: newRequest.id,
      providerId: selectedListing.providerId,
      providerName: selectedListing.providerName,
      consumerId: user.id,
      consumerName: user.fullName,
      offeredKwh: offerForm.kwh,
      offeredPrice: offerForm.price,
      message: `I see you're interested in my energy listing. I can provide ${offerForm.kwh} kWh at ₹${offerForm.price}/kWh.`,
      status: 'pending' as const,
      createdAt: new Date().toISOString(),
    };
    addOffer(offer);

    addNotification({
      id: generateId('n'),
      userId: selectedListing.providerId,
      title: 'Energy Request Received',
      message: `${user.fullName} wants ${offerForm.kwh} kWh from your listing at ₹${offerForm.price}/kWh`,
      type: 'request',
      read: false,
      createdAt: new Date().toISOString(),
    });

    setShowRequestForm(false);
    setSelectedListing(null);
    setRequests(getOpenRequests());
  };

  return (
    <div className="ss-page">
      <div className="ss-page-header">
        <h1>🏪 Neighbourhood Energy Marketplace</h1>
        <p>Discover available solar energy from nearby households.</p>
      </div>

      {/* Filters */}
      <div className="ss-marketplace-filters">
        <div className="ss-search-bar">
          <span className="ss-search-icon">🔍</span>
          <input
            type="text"
            placeholder="Search by location or provider name..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="ss-search-input"
          />
        </div>
        <div className="ss-filter-group">
          <label>Sort by:</label>
          <select value={sortBy} onChange={e => setSortBy(e.target.value as any)}>
            <option value="price">Lowest Price</option>
            <option value="capacity">Highest Capacity</option>
          </select>
        </div>
        <div className="ss-filter-group">
          <label>Max price: ₹{filterPrice}/kWh</label>
          <input type="range" min="1" max="20" step="0.5" value={filterPrice} onChange={e => setFilterPrice(parseFloat(e.target.value))} />
        </div>
      </div>

      {/* Map View (simulated) */}
      <div className="ss-map-container">
        <div className="ss-map-placeholder">
          <div className="ss-map-grid">
            {filteredListings.slice(0, 6).map((l, i) => (
              <div key={l.id} className="ss-map-marker" style={{
                top: `${20 + (i % 3) * 30}%`,
                left: `${10 + Math.floor(i / 3) * 40}%`,
              }}>
                <div className="ss-map-dot" />
                <div className="ss-map-tooltip">
                  <strong>{l.providerName}</strong>
                  <span>{l.capacityKwh} kWh · ₹{l.pricePerKwh}/kWh</span>
                  <span>{l.location}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="ss-map-overlay-text">📍 Interactive Map — {filteredListings.length} providers nearby</div>
        </div>
      </div>

      {/* Listings */}
      <div className="ss-marketplace-grid">
        {filteredListings.map(l => (
          <div key={l.id} className="ss-marketplace-card">
            <div className="ss-mp-card-header">
              <div className="ss-mp-provider">
                <div className="ss-mp-avatar">{l.providerName.charAt(0)}</div>
                <div>
                  <strong>{l.providerName}</strong>
                  <div className="ss-mp-rating">⭐ {l.providerRating}</div>
                </div>
              </div>
              <span className="ss-mp-distance">📍 {l.location}</span>
            </div>
            <div className="ss-mp-card-body">
              <div className="ss-mp-energy">
                <span className="ss-mp-energy-value">{l.capacityKwh} kWh</span>
                <span className="ss-mp-energy-label">Available</span>
              </div>
              <div className="ss-mp-price">
                <span className="ss-mp-price-value">₹{l.pricePerKwh}</span>
                <span className="ss-mp-price-label">per kWh</span>
              </div>
            </div>
            <div className="ss-mp-card-time">
              📅 {l.availableDate} · 🕐 {l.startTime} - {l.endTime}
            </div>
            {isConsumer && (
              <button className="ss-btn ss-btn-primary ss-btn-full" onClick={() => handleRequestEnergy(l)}>
                Request Energy
              </button>
            )}
          </div>
        ))}
        {filteredListings.length === 0 && (
          <div className="ss-empty ss-full-width">
            <p>No energy listings match your filters.</p>
          </div>
        )}
      </div>

      {/* Active Requests Board */}
      {isProvider && (
        <div className="ss-section-card">
          <h2>📋 Open Energy Requests in Your Area</h2>
          <div className="ss-request-list">
            {requests.filter(r => r.pinCode.startsWith(user.pinCode.substring(0, 3))).length === 0 ? (
              <p className="ss-empty">No open requests nearby.</p>
            ) : (
              requests.filter(r => r.pinCode.startsWith(user.pinCode.substring(0, 3))).map(req => (
                <ProviderRequestCard key={req.id} request={req} providerId={user.id} />
              ))
            )}
          </div>
        </div>
      )}

      {/* Request Modal */}
      {showRequestForm && selectedListing && (
        <div className="ss-modal-overlay" onClick={() => setShowRequestForm(false)}>
          <div className="ss-modal" onClick={e => e.stopPropagation()}>
            <div className="ss-modal-header">
              <h2>Request Energy from {selectedListing.providerName}</h2>
              <button className="ss-modal-close" onClick={() => setShowRequestForm(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmitOffer} className="ss-modal-body">
              <div className="ss-form-group">
                <label>Energy Required (kWh)</label>
                <input type="number" step="0.5" min={selectedListing.minQuantityKwh} max={selectedListing.capacityKwh} value={offerForm.kwh} onChange={e => setOfferForm({ ...offerForm, kwh: parseFloat(e.target.value) })} required />
                <small>Available: {selectedListing.capacityKwh} kWh · Min: {selectedListing.minQuantityKwh} kWh</small>
              </div>
              <div className="ss-form-group">
                <label>Your Price per kWh (₹)</label>
                <input type="number" step="0.5" min="1" max={selectedListing.pricePerKwh + 5} value={offerForm.price} onChange={e => setOfferForm({ ...offerForm, price: parseFloat(e.target.value) })} required />
                <small>Listed price: ₹{selectedListing.pricePerKwh}/kWh</small>
              </div>
              <div className="ss-form-group">
                <label>Message (optional)</label>
                <textarea value={offerForm.message} onChange={e => setOfferForm({ ...offerForm, message: e.target.value })} placeholder="Add a note to the provider..." rows={3} />
              </div>
              <div className="ss-pricing-breakdown">
                <h4>Payment Summary</h4>
                <div className="ss-pricing-row"><span>Energy</span><span>{offerForm.kwh} kWh × ₹{offerForm.price}</span></div>
                <div className="ss-pricing-row"><span>Total Amount</span><span>₹{(offerForm.kwh * offerForm.price).toFixed(2)}</span></div>
                <div className="ss-pricing-row"><span>Platform Fee (5%)</span><span>₹{(offerForm.kwh * offerForm.price * 0.05).toFixed(2)}</span></div>
                <div className="ss-pricing-row ss-pricing-total"><span>Seller Earns</span><span>₹{(offerForm.kwh * offerForm.price * 0.95).toFixed(2)}</span></div>
              </div>
              <div className="ss-form-actions">
                <button type="submit" className="ss-btn ss-btn-primary">Send Request</button>
                <button type="button" className="ss-btn ss-btn-outline" onClick={() => setShowRequestForm(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function ProviderRequestCard({ request, providerId }: { request: EnergyRequest; providerId: string }) {
  const [offered, setOffered] = useState(false);
  const [offerForm, setOfferForm] = useState({ kwh: request.requiredKwh, price: request.maxPricePerKwh, message: '' });

  const handleMakeOffer = (e: React.FormEvent) => {
    e.preventDefault();
    const offer = {
      id: generateId('o'),
      requestId: request.id,
      providerId,
      providerName: getCurrentUser().fullName,
      consumerId: request.consumerId,
      consumerName: request.consumerName,
      offeredKwh: offerForm.kwh,
      offeredPrice: offerForm.price,
      message: offerForm.message,
      status: 'pending' as const,
      createdAt: new Date().toISOString(),
    };
    addOffer(offer);
    addNotification({
      id: generateId('n'),
      userId: request.consumerId,
      title: 'Offer Received!',
      message: `${getCurrentUser().fullName} offered ${offerForm.kwh} kWh at ₹${offerForm.price}/kWh for your request`,
      type: 'offer',
      read: false,
      createdAt: new Date().toISOString(),
    });
    setOffered(true);
  };

  return (
    <div className="ss-request-card">
      <div className="ss-request-card-header">
        <strong>{request.consumerName}</strong>
        <span className={`ss-urgency ss-urgency-${request.urgency}`}>{request.urgency}</span>
      </div>
      <div className="ss-request-card-details">
        <span>⚡ {request.requiredKwh} kWh</span>
        <span>📅 {request.date}</span>
        <span>🕐 {request.startTime} - {request.endTime}</span>
        <span>📍 {request.location}</span>
        <span>💰 Max ₹{request.maxPricePerKwh}/kWh</span>
      </div>
      {request.message && <p className="ss-request-message">"{request.message}"</p>}
      {!offered ? (
        <form onSubmit={handleMakeOffer} className="ss-offer-form">
          <div className="ss-form-row">
            <div className="ss-form-group">
              <label>Offer (kWh)</label>
              <input type="number" step="0.5" value={offerForm.kwh} onChange={e => setOfferForm({ ...offerForm, kwh: parseFloat(e.target.value) })} required />
            </div>
            <div className="ss-form-group">
              <label>Price (₹/kWh)</label>
              <input type="number" step="0.5" value={offerForm.price} onChange={e => setOfferForm({ ...offerForm, price: parseFloat(e.target.value) })} required />
            </div>
          </div>
          <div className="ss-form-group">
            <textarea value={offerForm.message} onChange={e => setOfferForm({ ...offerForm, message: e.target.value })} placeholder="Message to consumer..." rows={2} />
          </div>
          <button type="submit" className="ss-btn ss-btn-sm ss-btn-primary">Make Offer</button>
        </form>
      ) : (
        <p className="ss-success-text">✅ Offer sent! Waiting for {request.consumerName}'s response.</p>
      )}
    </div>
  );
}

