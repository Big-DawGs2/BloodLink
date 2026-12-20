import React from 'react';

export function CampaignCard({
  campaign,
  onViewDetails,
  onRegister,
  onEdit,
  onDelete,
}) {
  const fillPercent =
    campaign.capacity > 0
      ? Math.min(100, Math.round((campaign.registeredCount / campaign.capacity) * 100))
      : 0;
  const openSlots = Math.max(0, campaign.capacity - campaign.registeredCount);

  return (
    <article className="campaign-card">
      <div className="card-top">
        <span className="code-badge">{campaign.code}</span>
        <span className={`status-badge ${campaign.status}`}>{campaign.status}</span>
      </div>

      <div>
        <h3 style={{ fontSize: '1.2rem', marginBottom: '4px' }}>{campaign.title}</h3>
        <div style={{ fontSize: '0.86rem', color: 'var(--text-medium)' }}>
          By {campaign.organizer}
        </div>
      </div>

      <div className="card-meta">
        <span>📍 {campaign.location}</span>
        <span>
          📅 {campaign.date} • {campaign.startTime}–{campaign.endTime}
        </span>
        <span>📞 {campaign.contact}</span>
      </div>

      <div className="blood-pills" aria-label="Required blood groups">
        {campaign.requiredBloodGroups.map((bg) => (
          <span key={bg} className="blood-pill">
            {bg}
          </span>
        ))}
      </div>

      <div className="progress-wrap">
        <div className="progress-label">
          <span>
            {campaign.registeredCount} / {campaign.capacity} donors
          </span>
          <span>{openSlots} slots left</span>
        </div>
        <div className="bar-track">
          <div className="bar-fill" style={{ width: `${fillPercent}%` }} />
        </div>
      </div>

      <div className="card-actions">
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => onViewDetails(campaign)}
        >
          Details
        </button>

        {campaign.status === 'Upcoming' && (
          <button
            type="button"
            className="btn btn-accent btn-sm"
            onClick={() => onRegister(campaign)}
          >
            Register
          </button>
        )}

        {campaign.canManage && (
          <>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onEdit(campaign)}
            >
              Edit
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => onDelete(campaign)}
            >
              Delete
            </button>
          </>
        )}
      </div>
    </article>
  );
}
