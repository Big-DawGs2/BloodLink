import React from 'react';

export function Navbar({
  user,
  activeTab,
  onSelectTab,
  density,
  onToggleDensity,
  onOpenNewCampaign,
  onOpenAuth,
  onLogout,
}) {
  const canCreate = user && (user.role === 'organizer' || user.role === 'admin');

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <div className="brand">
          <span className="brand-drop" aria-hidden="true">
            🩸
          </span>
          <span>BloodLink</span>
          <span className="brand-tag">MERN v3</span>
        </div>

        <nav className="nav-links" aria-label="Main navigation">
          <button
            type="button"
            className={`nav-btn ${activeTab === 'campaigns' ? 'active' : ''}`}
            onClick={() => onSelectTab('campaigns')}
          >
            Campaigns
          </button>
          <button
            type="button"
            className={`nav-btn ${activeTab === 'analytics' ? 'active' : ''}`}
            onClick={() => onSelectTab('analytics')}
          >
            Demand Analytics
          </button>
          {user && (
            <button
              type="button"
              className={`nav-btn ${activeTab === 'registrations' ? 'active' : ''}`}
              onClick={() => onSelectTab('registrations')}
            >
              My Registrations
            </button>
          )}
        </nav>

        <div className="nav-actions">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={onToggleDensity}
            title="Toggle card layout density"
          >
            {density === 'comfortable' ? 'Compact View' : 'Comfortable View'}
          </button>

          {canCreate && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onOpenNewCampaign}
            >
              + New Campaign
            </button>
          )}

          {user ? (
            <>
              <span className={`role-pill ${user.role}`}>
                {user.role}: {user.name.split(' ')[0]}
              </span>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={onLogout}
              >
                Sign Out
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-accent btn-sm"
              onClick={onOpenAuth}
            >
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
