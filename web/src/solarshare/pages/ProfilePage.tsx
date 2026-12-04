import { useState } from 'react';
import { getTransactionsByUser, getTotalCredits, getListingsByProvider } from '../utils/store';
import type { User } from '../data/sampleData';

interface Props {
  user: User;
  onUpdate: (user: User) => void;
}

export default function ProfilePage({ user, onUpdate }: Props) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ ...user });
  const transactions = getTransactionsByUser(user.id);
  const credits = getTotalCredits(user.id);
  const listings = getListingsByProvider(user.id);

  const isProvider = user.role === 'provider' || user.role === 'both';

  const totalSpent = transactions.filter(t => t.consumerId === user.id).reduce((s, t) => s + t.totalAmount, 0);
  const totalEarned = transactions.filter(t => t.providerId === user.id).reduce((s, t) => s + t.sellerEarnings, 0);
  const totalShared = transactions.filter(t => t.providerId === user.id).reduce((s, t) => s + t.energyKwh, 0);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdate({ ...form });
    setEditing(false);
  };

  return (
    <div className="ss-page">
      <div className="ss-page-header">
        <h1>👤 My Profile</h1>
        <p>Manage your SolarShare account and view your activity.</p>
      </div>

      <div className="ss-profile-grid">
        {/* Profile Card */}
        <div className="ss-profile-card">
          <div className="ss-profile-avatar-large">{user.fullName.charAt(0)}</div>
          {!editing ? (
            <>
              <h2>{user.fullName}</h2>
              <span className={`ss-role-badge ss-role-${user.role}`}>{user.role}</span>
              <div className="ss-profile-details">
                <p>📧 {user.email}</p>
                <p>📱 {user.mobile}</p>
                <p>📍 {user.address}</p>
                <p>📌 PIN: {user.pinCode}</p>
                <p>⭐ Rating: {user.rating}/5.0</p>
                <p>📅 Joined: {user.joinedAt}</p>
              </div>
              <button className="ss-btn ss-btn-primary" onClick={() => setEditing(true)}>Edit Profile</button>
            </>
          ) : (
            <form onSubmit={handleSave} className="ss-form">
              <div className="ss-form-group">
                <label>Full Name</label>
                <input value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} required />
              </div>
              <div className="ss-form-group">
                <label>Email</label>
                <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
              </div>
              <div className="ss-form-group">
                <label>Mobile</label>
                <input value={form.mobile} onChange={e => setForm({ ...form, mobile: e.target.value })} required />
              </div>
              <div className="ss-form-group">
                <label>Address</label>
                <input value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} required />
              </div>
              <div className="ss-form-group">
                <label>PIN Code</label>
                <input value={form.pinCode} onChange={e => setForm({ ...form, pinCode: e.target.value })} required />
              </div>
              <div className="ss-form-actions">
                <button type="submit" className="ss-btn ss-btn-primary">Save</button>
                <button type="button" className="ss-btn ss-btn-outline" onClick={() => setEditing(false)}>Cancel</button>
              </div>
            </form>
          )}
        </div>

        {/* Stats */}
        <div className="ss-profile-stats">
          <div className="ss-stat-card ss-stat-green">
            <div className="ss-stat-value">{transactions.length}</div>
            <div className="ss-stat-label">Transactions</div>
          </div>
          {isProvider && (
            <>
              <div className="ss-stat-card ss-stat-amber">
                <div className="ss-stat-value">{totalShared} kWh</div>
                <div className="ss-stat-label">Energy Shared</div>
              </div>
              <div className="ss-stat-card ss-stat-green">
                <div className="ss-stat-value">₹{totalEarned.toFixed(2)}</div>
                <div className="ss-stat-label">Total Earned</div>
              </div>
              <div className="ss-stat-card ss-stat-blue">
                <div className="ss-stat-value">🪙 {credits}</div>
                <div className="ss-stat-label">Solar Credits</div>
              </div>
              <div className="ss-stat-card ss-stat-amber">
                <div className="ss-stat-value">{listings.length}</div>
                <div className="ss-stat-label">Active Listings</div>
              </div>
            </>
          )}
          <div className="ss-stat-card ss-stat-blue">
            <div className="ss-stat-value">₹{totalSpent.toFixed(2)}</div>
            <div className="ss-stat-label">Total Spent</div>
          </div>
        </div>
      </div>
    </div>
  );
}