import React, { useState } from 'react';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export function DonorRegisterModal({ campaign, user, onClose, onSubmit }) {
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    bloodGroup:
      user?.bloodGroup && campaign.requiredBloodGroups.includes(user.bloodGroup)
        ? user.bloodGroup
        : campaign.requiredBloodGroups[0] || 'O+',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onSubmit({
        campaignId: campaign.id,
        ...form,
      });
    } catch (err) {
      setError(err.message || 'Could not complete registration.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal">
        <div className="modal-header">
          <div>
            <h3>Register as Donor</h3>
            <div style={{ fontSize: '0.86rem', color: 'var(--text-medium)' }}>
              {campaign.title} ({campaign.date})
            </div>
          </div>
          <button type="button" className="close-btn" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <p style={{ fontSize: '0.86rem', color: 'var(--text-medium)', marginBottom: '12px' }}>
          Accepted blood groups for this drive:{' '}
          <strong>{campaign.requiredBloodGroups.join(', ')}</strong>
        </p>

        {error && <div className="form-error">{error}</div>}

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-group full">
            <label htmlFor="donor-name">Full Name</label>
            <input
              id="donor-name"
              className="input"
              required
              minLength={2}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label htmlFor="donor-email">Email Address</label>
            <input
              id="donor-email"
              type="email"
              className="input"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label htmlFor="donor-phone">Phone Number</label>
            <input
              id="donor-phone"
              className="input"
              required
              minLength={7}
              placeholder="0300-1234567"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>

          <div className="form-group full">
            <label htmlFor="donor-bg">Blood Group</label>
            <select
              id="donor-bg"
              className="select"
              value={form.bloodGroup}
              onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
            >
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
          </div>

          <div
            className="form-group full"
            style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: '10px' }}
          >
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-accent" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Confirm Registration'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
