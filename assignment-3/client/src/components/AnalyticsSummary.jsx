import React from 'react';

export function AnalyticsSummary({ summary, selectedBloodGroup, onSelectBloodGroup }) {
  if (!summary) return null;

  const maxCampaigns = Math.max(
    1,
    ...summary.bloodGroupDemand.map((item) => item.activeCampaigns)
  );

  return (
    <section className="analytics-panel" aria-label="Blood Group Demand Analytics">
      <div className="section-header">
        <div>
          <h2>Blood Group Demand &amp; Capacity Summary</h2>
          <p style={{ color: 'var(--text-medium)', fontSize: '0.92rem' }}>
            Click any blood group card below to filter matching upcoming campaigns.
          </p>
        </div>
        {selectedBloodGroup && (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => onSelectBloodGroup('')}
          >
            Clear Blood Group Filter ({selectedBloodGroup})
          </button>
        )}
      </div>

      <div className="analytics-top">
        <div className="mini-metric">
          <strong>{summary.upcomingCount}</strong>
          <span>Upcoming Drives</span>
        </div>
        <div className="mini-metric">
          <strong>{summary.fullCount}</strong>
          <span>At Full Capacity</span>
        </div>
        <div className="mini-metric">
          <strong>{summary.completedCount}</strong>
          <span>Completed Drives</span>
        </div>
        <div className="mini-metric">
          <strong>
            {summary.totalRegistered} / {summary.totalCapacity}
          </strong>
          <span>Total Slots Filled ({summary.fillRatePercent}%)</span>
        </div>
      </div>

      <div className="demand-bars">
        {summary.bloodGroupDemand.map((item) => {
          const pct = Math.round((item.activeCampaigns / maxCampaigns) * 100);
          const isSelected = selectedBloodGroup === item.bloodGroup;
          return (
            <button
              key={item.bloodGroup}
              type="button"
              className={`demand-item ${isSelected ? 'selected' : ''}`}
              onClick={() =>
                onSelectBloodGroup(isSelected ? '' : item.bloodGroup)
              }
            >
              <div className="demand-head">
                <span style={{ color: 'var(--primary)' }}>{item.bloodGroup}</span>
                <span>{item.activeCampaigns} active</span>
              </div>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${pct}%` }} />
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-medium)' }}>
                {item.openSlots} open donor slots
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
