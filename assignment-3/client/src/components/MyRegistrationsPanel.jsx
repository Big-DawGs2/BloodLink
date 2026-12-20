import React from 'react';

export function MyRegistrationsPanel({
  registrations,
  loading,
  error,
  onCancel,
  onRefresh,
}) {
  return (
    <section aria-label="My Donor Registrations">
      <div className="section-header">
        <div>
          <h2>My Confirmed Registrations</h2>
          <p style={{ color: 'var(--text-medium)', fontSize: '0.92rem' }}>
            View your active blood donation appointments or cancel if your plans change.
          </p>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={onRefresh}>
          Refresh
        </button>
      </div>

      {loading && <div className="state-box">Loading your registrations...</div>}
      {error && <div className="state-box error">{error}</div>}
      {!loading && !error && registrations.length === 0 && (
        <div className="state-box">
          You have no active campaign registrations yet. Browse campaigns to register!
        </div>
      )}

      {!loading && !error && registrations.length > 0 && (
        <div className="reg-list">
          {registrations.map((reg) => (
            <div key={reg.id} className="reg-item">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span className="code-badge">{reg.code}</span>
                  <span className="blood-pill">{reg.bloodGroup}</span>
                  <strong>{reg.campaign?.title || 'Campaign'}</strong>
                </div>
                {reg.campaign && (
                  <div
                    style={{
                      fontSize: '0.86rem',
                      color: 'var(--text-medium)',
                      marginTop: '4px',
                    }}
                  >
                    📍 {reg.campaign.location} • 📅 {reg.campaign.date} (
                    {reg.campaign.startTime}–{reg.campaign.endTime})
                  </div>
                )}
              </div>

              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => onCancel(reg)}
              >
                Cancel Registration
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
