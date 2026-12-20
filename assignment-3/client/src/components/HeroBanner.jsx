import React from 'react';

export function HeroBanner({ stats, fillRatePercent, onBrowseClick }) {
  return (
    <section className="hero">
      <div className="container hero-grid">
        <div>
          <h1>Connecting Donors. Supporting Lives.</h1>
          <p>
            Coordinate blood donation drives across Pakistan with real-time
            capacity tracking, blood-group demand analytics, and role-aware
            campaign management on the MERN stack.
          </p>
          <button type="button" className="btn btn-outline" onClick={onBrowseClick}>
            Explore Active Campaigns
          </button>
        </div>

        <div className="hero-stats">
          <div className="stat-card">
            <div className="stat-value">{stats.totalCampaigns}</div>
            <div className="stat-label">Total Campaigns</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.activeCampaigns}</div>
            <div className="stat-label">Upcoming Drives</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.totalDonors}</div>
            <div className="stat-label">Confirmed Donors</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{fillRatePercent}%</div>
            <div className="stat-label">Overall Capacity Fill</div>
          </div>
        </div>
      </div>
    </section>
  );
}
