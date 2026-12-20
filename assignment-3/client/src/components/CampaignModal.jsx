import React, { useState } from 'react';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export function CampaignModal({ initialCampaign, onClose, onSave }) {
  const isEditing = Boolean(initialCampaign);

  const [form, setForm] = useState({
    title: initialCampaign?.title || '',
    organizer: initialCampaign?.organizer || '',
    location: initialCampaign?.location || '',
    date: initialCampaign?.date || '2027-01-20',
    startTime: initialCampaign?.startTime || '09:00',
    endTime: initialCampaign?.endTime || '15:00',
    capacity: initialCampaign?.capacity || 50,
    contact: initialCampaign?.contact || '',
    description: initialCampaign?.description || '',
    requiredBloodGroups: initialCampaign?.requiredBloodGroups || ['O+', 'O-', 'A+', 'B+'],
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function toggleBloodGroup(bg) {
    setForm((prev) => {
      const exists = prev.requiredBloodGroups.includes(bg);
      return {
        ...prev,
        requiredBloodGroups: exists
          ? prev.requiredBloodGroups.filter((item) => item !== bg)
          : [...prev.requiredBloodGroups, bg],
      };
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (form.endTime <= form.startTime) {
      setError('End time must be later than start time.');
      return;
    }
    if (form.requiredBloodGroups.length === 0) {
      setError('Please select at least one required blood group.');
      return;
    }

    setSubmitting(true);
    try {
      await onSave({
        ...form,
        capacity: Number(form.capacity),
      });
    } catch (err) {
      setError(err.message || 'Failed to save campaign.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal">
        <div className="modal-header">
          <h3>{isEditing ? `Edit ${initialCampaign.code}` : 'Create New Campaign'}</h3>
          <button type="button" className="close-btn" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        {error && <div className="form-error">{error}</div>}

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-group full">
            <label htmlFor="camp-title">Campaign Title</label>
            <input
              id="camp-title"
              className="input"
              required
              minLength={3}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label htmlFor="camp-org">Organizer</label>
            <input
              id="camp-org"
              className="input"
              required
              minLength={2}
              value={form.organizer}
              onChange={(e) => setForm({ ...form, organizer: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label htmlFor="camp-loc">Location / Venue</label>
            <input
              id="camp-loc"
              className="input"
              required
              minLength={3}
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label htmlFor="camp-date">Date</label>
            <input
              id="camp-date"
              type="date"
              className="input"
              required
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label htmlFor="camp-cap">Donor Capacity</label>
            <input
              id="camp-cap"
              type="number"
              min={1}
              max={5000}
              className="input"
              required
              value={form.capacity}
              onChange={(e) => setForm({ ...form, capacity: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label htmlFor="camp-start">Start Time</label>
            <input
              id="camp-start"
              type="time"
              className="input"
              required
              value={form.startTime}
              onChange={(e) => setForm({ ...form, startTime: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label htmlFor="camp-end">End Time</label>
            <input
              id="camp-end"
              type="time"
              className="input"
              required
              value={form.endTime}
              onChange={(e) => setForm({ ...form, endTime: e.target.value })}
            />
          </div>

          <div className="form-group full">
            <label htmlFor="camp-contact">Contact (Phone or Email)</label>
            <input
              id="camp-contact"
              className="input"
              required
              minLength={5}
              value={form.contact}
              onChange={(e) => setForm({ ...form, contact: e.target.value })}
            />
          </div>

          <div className="form-group full">
            <label>Required Blood Groups</label>
            <div className="checkbox-grid">
              {BLOOD_GROUPS.map((bg) => (
                <label key={bg} className="checkbox-chip">
                  <input
                    type="checkbox"
                    checked={form.requiredBloodGroups.includes(bg)}
                    onChange={() => toggleBloodGroup(bg)}
                  />
                  <span>{bg}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="form-group full">
            <label htmlFor="camp-desc">Description</label>
            <textarea
              id="camp-desc"
              rows={3}
              className="textarea"
              required
              minLength={10}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="form-group full" style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : isEditing ? 'Update Campaign' : 'Create Campaign'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
