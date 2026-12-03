import { useState, useEffect } from 'react';
import { getListingsByProvider, addListing, updateListing, deleteListing, generateId, addNotification } from '../utils/store';
import type { User, EnergyListing } from '../data/sampleData';

interface Props { user: User }

export default function ShareEnergyPage({ user }: Props) {
  const [listings, setListings] = useState(getListingsByProvider(user.id));
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({
    capacityKwh: 5,
    minQuantityKwh: 1,
    pricePerKwh: 5,
    availableDate: new Date().toISOString().split('T')[0],
    startTime: '09:00',
    endTime: '15:00',
    radius: 3,
    conditions: '',
  });

  const refresh = () => setListings(getListingsByProvider(user.id));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editId) {
      const existing = listings.find(l => l.id === editId);
      if (existing) {
        updateListing({ ...existing, ...form });
      }
    } else {
      const listing: EnergyListing = {
        id: generateId('l'),
        providerId: user.id,
        providerName: user.fullName,
        providerRating: user.rating,
        ...form,
        location: user.address.split(',')[0],
        pinCode: user.pinCode,
        status: 'active',
        createdAt: new Date().toISOString(),
      };
      addListing(listing);
      addNotification({
        id: generateId('n'),
        userId: user.id,
        title: 'Energy Listed',
        message: `Your ${form.capacityKwh} kWh solar energy listing is now live on the marketplace.`,
        type: 'system',
        read: false,
        createdAt: new Date().toISOString(),
      });
    }
    setShowForm(false);
    setEditId(null);
    refresh();
  };

  const handleEdit = (listing: EnergyListing) => {
    setForm({
      capacityKwh: listing.capacityKwh,
      minQuantityKwh: listing.minQuantityKwh,
      pricePerKwh: listing.pricePerKwh,
      availableDate: listing.availableDate,
      startTime: listing.startTime,
      endTime: listing.endTime,
      radius: listing.radius,
      conditions: listing.conditions,
    });
    setEditId(listing.id);
    setShowForm(true);
  };

  const handleToggleStatus = (listing: EnergyListing) => {
    updateListing({
      ...listing,
      status: listing.status === 'active' ? 'paused' : 'active',
    });
    refresh();
  };

  const handleDelete = (listing: EnergyListing) => {
    if (confirm('Are you sure you want to cancel this listing?')) {
      deleteListing(listing.id);
      refresh();
    }
  };

  return (
    <div className="ss-page">
      <div className="ss-page-header">
        <h1>☀️ Share Your Surplus Solar Energy</h1>
        <p>List your available solar energy so nearby households can request it.</p>
      </div>

      {!showForm ? (
        <button className="ss-btn ss-btn-primary ss-btn-lg ss-mb" onClick={() => { setEditId(null); setForm({ capacityKwh: 5, minQuantityKwh: 1, pricePerKwh: 5, availableDate: new Date().toISOString().split('T')[0], startTime: '09:00', endTime: '15:00', radius: 3, conditions: '' }); setShowForm(true); }}>
          ➕ Make Energy Available
        </button>
      ) : (
        <div className="ss-form-card">
          <h2>{editId ? 'Edit Energy Listing' : 'New Energy Listing'}</h2>
          <form onSubmit={handleSubmit} className="ss-form">
            <div className="ss-form-row">
              <div className="ss-form-group">
                <label>Available Energy Capacity (kWh)</label>
                <input type="number" step="0.5" min="0.5" max="50" value={form.capacityKwh} onChange={e => setForm({ ...form, capacityKwh: parseFloat(e.target.value) })} required />
              </div>
              <div className="ss-form-group">
                <label>Minimum Quantity (kWh)</label>
                <input type="number" step="0.5" min="0.5" value={form.minQuantityKwh} onChange={e => setForm({ ...form, minQuantityKwh: parseFloat(e.target.value) })} required />
              </div>
            </div>
            <div className="ss-form-row">
              <div className="ss-form-group">
                <label>Price per kWh (₹)</label>
                <input type="number" step="0.5" min="1" max="20" value={form.pricePerKwh} onChange={e => setForm({ ...form, pricePerKwh: parseFloat(e.target.value) })} required />
              </div>
              <div className="ss-form-group">
                <label>Sharing Radius (km)</label>
                <input type="number" min="1" max="20" value={form.radius} onChange={e => setForm({ ...form, radius: parseInt(e.target.value) })} required />
              </div>
            </div>
            <div className="ss-form-row">
              <div className="ss-form-group">
                <label>Available Date</label>
                <input type="date" value={form.availableDate} onChange={e => setForm({ ...form, availableDate: e.target.value })} required />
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
            <div className="ss-form-group">
              <label>Energy-Sharing Conditions (optional)</label>
              <textarea value={form.conditions} onChange={e => setForm({ ...form, conditions: e.target.value })} placeholder="e.g., Available for residential use only, prefer weekly arrangement..." rows={3} />
            </div>
            <div className="ss-form-actions">
              <button type="submit" className="ss-btn ss-btn-primary">
                {editId ? 'Update Listing' : 'Make Energy Available'}
              </button>
              <button type="button" className="ss-btn ss-btn-outline" onClick={() => { setShowForm(false); setEditId(null); }}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* My Listings */}
      <div className="ss-section-card">
        <h2>My Energy Listings</h2>
        {listings.length === 0 ? (
          <p className="ss-empty">You haven't listed any energy yet.</p>
        ) : (
          <div className="ss-listing-grid">
            {listings.map(l => (
              <div key={l.id} className={`ss-listing-card ${l.status}`}>
                <div className="ss-listing-header">
                  <span className="ss-listing-capacity">{l.capacityKwh} kWh</span>
                  <span className={`ss-status ss-status-${l.status}`}>{l.status}</span>
                </div>
                <div className="ss-listing-details">
                  <p>💰 ₹{l.pricePerKwh}/kWh · 📅 {l.availableDate}</p>
                  <p>🕐 {l.startTime} - {l.endTime} · 📍 {l.radius} km radius</p>
                  {l.conditions && <p className="ss-listing-conditions">📋 {l.conditions}</p>}
                </div>
                <div className="ss-listing-actions">
                  <button className="ss-btn ss-btn-sm ss-btn-outline" onClick={() => handleEdit(l)}>Edit</button>
                  <button className="ss-btn ss-btn-sm ss-btn-outline" onClick={() => handleToggleStatus(l)}>
                    {l.status === 'active' ? 'Pause' : 'Resume'}
                  </button>
                  <button className="ss-btn ss-btn-sm ss-btn-danger" onClick={() => handleDelete(l)}>Cancel</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}