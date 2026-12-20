import React, { useEffect, useState } from 'react';
import { campaignsApi } from '../api/client.js';

export function CampaignDetailModal({ campaign, onClose, onRegister }) {
  const [detail, setDetail] = useState(null);
  const [donors, setDonors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    campaignsApi
      .getById(campaign.id)
      .then((res) => {
        if (!active) return;
        setDetail(res.campaign);
        setDonors(res.donors || []);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Failed to load campaign details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [campaign.id]);

  const item = detail || campaign;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal">
        <div className="modal-header">
          <div>
            <span className="code-badge">{item.code}</span>
            <h3 style={{ marginTop: '6px' }}>{item.title}</h3>
          </div>
          <button type="button" className="close-btn" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <div className="card-meta" style={{ marginBottom: '14px' }}>
          <span>
            <strong>Organizer:</strong> {item.organizer}
          </span>
          <span>
            <strong>Venue:</strong> {item.location}
          </span>
          <span>
            <strong>Schedule:</strong> {item.date} • {item.startTime}–{item.endTime}
          </span>
          <span>
            <strong>Contact:</strong> {item.contact}
          </span>
          <span>
            <strong>Capacity:</strong> {item.registeredCount} / {item.capacity} registered
          </span>
        </div>

        <p style={{ marginBottom: '14px' }}>{item.description}</p>

        <div style={{ marginBottom: '16px' }}>
          <strong style={{ fontSize: '0.88rem' }}>Accepted Blood Groups:</strong>
          <div className="blood-pills" style={{ marginTop: '6px' }}>
            {item.requiredBloodGroups.map((bg) => (
              <span key={bg} className="blood-pill">
                {bg}
              </span>
            ))}
          </div>
        </div>

        <div style={{ borderTop: '1px solid var(--border)', paddingTop: '14px' }}>
          <h4 style={{ marginBottom: '10px' }}>Confirmed Donors ({donors.length})</h4>
          {loading && <p style={{ color: 'var(--text-medium)' }}>Loading donor list...</p>}
          {error && <div className="form-error">{error}</div>}
          {!loading && !error && donors.length === 0 && (
            <p style={{ color: 'var(--text-medium)', fontSize: '0.9rem' }}>
              No individual donor records attached yet. Be the first to register!
            </p>
          )}
          {!loading && !error && donors.length > 0 && (
            <ul style={{ display: 'grid', gap: '8px' }}>
              {donors.map((d) => (
                <li
                  key={d.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '8px 10px',
                    background: 'var(--bg-off-white)',
                    borderRadius: '8px',
                    fontSize: '0.88rem',
                  }}
                >
                  <span>
                    <strong>{d.name}</strong> ({d.code})
                  </span>
                  <span className="blood-pill">{d.bloodGroup}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '10px',
            marginTop: '18px',
          }}
        >
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Close
          </button>
          {item.status === 'Upcoming' && (
            <button
              type="button"
              className="btn btn-accent"
              onClick={() => onRegister(item)}
            >
              Register as Donor
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
