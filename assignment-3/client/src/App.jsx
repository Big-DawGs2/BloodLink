import React, { useCallback, useEffect, useState } from 'react';
import {
  authApi,
  campaignsApi,
  getStoredToken,
  registrationsApi,
  setStoredToken,
} from './api/client.js';
import { Navbar } from './components/Navbar.jsx';
import { HeroBanner } from './components/HeroBanner.jsx';
import { AnalyticsSummary } from './components/AnalyticsSummary.jsx';
import { CampaignFilters } from './components/CampaignFilters.jsx';
import { CampaignCard } from './components/CampaignCard.jsx';
import { CampaignModal } from './components/CampaignModal.jsx';
import { CampaignDetailModal } from './components/CampaignDetailModal.jsx';
import { DonorRegisterModal } from './components/DonorRegisterModal.jsx';
import { MyRegistrationsPanel } from './components/MyRegistrationsPanel.jsx';
import { AuthModal } from './components/AuthModal.jsx';

const DEFAULT_FILTERS = {
  search: '',
  bloodGroup: '',
  status: '',
  date: '',
  sort: 'soonest',
};

export default function App() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('campaigns');
  const [density, setDensity] = useState(
    () => localStorage.getItem('bloodlink_density') || 'comfortable'
  );

  const [campaigns, setCampaigns] = useState([]);
  const [stats, setStats] = useState({
    totalCampaigns: 0,
    activeCampaigns: 0,
    totalDonors: 0,
  });
  const [analytics, setAnalytics] = useState(null);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [loadingCampaigns, setLoadingCampaigns] = useState(true);
  const [campaignsError, setCampaignsError] = useState('');

  const [myRegistrations, setMyRegistrations] = useState([]);
  const [loadingRegs, setLoadingRegs] = useState(false);
  const [regsError, setRegsError] = useState('');

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [campaignModalData, setCampaignModalData] = useState(null); // null | { mode: 'create' | 'edit', campaign? }
  const [detailCampaign, setDetailCampaign] = useState(null);
  const [registerCampaign, setRegisterCampaign] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const loadCampaigns = useCallback(async () => {
    setLoadingCampaigns(true);
    setCampaignsError('');
    try {
      const [listRes, analyticsRes] = await Promise.all([
        campaignsApi.list(filters),
        campaignsApi.analytics(),
      ]);
      setCampaigns(listRes.campaigns || []);
      setStats(listRes.stats || { totalCampaigns: 0, activeCampaigns: 0, totalDonors: 0 });
      setAnalytics(analyticsRes.summary || null);
    } catch (err) {
      setCampaignsError(err.message || 'Unable to load campaigns.');
    } finally {
      setLoadingCampaigns(false);
    }
  }, [filters]);

  const loadMyRegistrations = useCallback(async () => {
    if (!getStoredToken()) {
      setMyRegistrations([]);
      return;
    }
    setLoadingRegs(true);
    setRegsError('');
    try {
      const res = await registrationsApi.mine();
      setMyRegistrations(res.registrations || []);
    } catch (err) {
      setRegsError(err.message || 'Unable to load your registrations.');
    } finally {
      setLoadingRegs(false);
    }
  }, []);

  // Restore session on mount
  useEffect(() => {
    if (getStoredToken()) {
      authApi
        .me()
        .then((res) => setUser(res.user))
        .catch(() => {
          setStoredToken('');
          setUser(null);
        });
    }
  }, []);

  useEffect(() => {
    loadCampaigns();
  }, [loadCampaigns]);

  useEffect(() => {
    if (user && activeTab === 'registrations') {
      loadMyRegistrations();
    }
  }, [user, activeTab, loadMyRegistrations]);

  function handleToggleDensity() {
    const next = density === 'comfortable' ? 'compact' : 'comfortable';
    setDensity(next);
    localStorage.setItem('bloodlink_density', next);
  }

  async function handleLogin(credentials) {
    const res = await authApi.login(credentials);
    setStoredToken(res.token);
    setUser(res.user);
    setAuthModalOpen(false);
    showToast(`Welcome back, ${res.user.name}!`);
    loadCampaigns();
  }

  async function handleRegister(payload) {
    const res = await authApi.register(payload);
    setStoredToken(res.token);
    setUser(res.user);
    setAuthModalOpen(false);
    showToast(res.message);
    loadCampaigns();
  }

  function handleLogout() {
    setStoredToken('');
    setUser(null);
    setMyRegistrations([]);
    if (activeTab === 'registrations') {
      setActiveTab('campaigns');
    }
    showToast('Signed out successfully.');
    loadCampaigns();
  }

  async function handleSaveCampaign(payload) {
    if (campaignModalData?.mode === 'edit' && campaignModalData.campaign) {
      const res = await campaignsApi.update(campaignModalData.campaign.id, payload);
      showToast(res.message);
    } else {
      const res = await campaignsApi.create(payload);
      showToast(res.message);
    }
    setCampaignModalData(null);
    await loadCampaigns();
  }

  async function handleDeleteCampaign(campaign) {
    if (!window.confirm(`Delete campaign "${campaign.title}" (${campaign.code})?`)) {
      return;
    }
    try {
      const res = await campaignsApi.remove(campaign.id);
      showToast(res.message);
      await loadCampaigns();
    } catch (err) {
      showToast(err.message || 'Delete failed.', 'error');
    }
  }

  async function handleDonorRegister(payload) {
    const res = await registrationsApi.create(payload);
    setRegisterCampaign(null);
    setDetailCampaign(null);
    showToast(res.message);
    await loadCampaigns();
    if (user) {
      loadMyRegistrations();
    }
  }

  async function handleCancelRegistration(reg) {
    if (!window.confirm(`Cancel registration ${reg.code}?`)) {
      return;
    }
    try {
      const res = await registrationsApi.cancel(reg.id);
      showToast(res.message);
      await Promise.all([loadMyRegistrations(), loadCampaigns()]);
    } catch (err) {
      showToast(err.message || 'Could not cancel registration.', 'error');
    }
  }

  return (
    <div>
      <Navbar
        user={user}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        density={density}
        onToggleDensity={handleToggleDensity}
        onOpenNewCampaign={() => setCampaignModalData({ mode: 'create' })}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLogout={handleLogout}
      />

      <HeroBanner
        stats={stats}
        fillRatePercent={analytics?.fillRatePercent ?? 0}
        onBrowseClick={() => {
          setActiveTab('campaigns');
          document.getElementById('campaigns-section')?.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      <main className="container main-content" id="campaigns-section">
        {activeTab === 'analytics' && (
          <AnalyticsSummary
            summary={analytics}
            selectedBloodGroup={filters.bloodGroup}
            onSelectBloodGroup={(bg) => {
              setFilters((prev) => ({ ...prev, bloodGroup: bg }));
              setActiveTab('campaigns');
            }}
          />
        )}

        {activeTab === 'registrations' && user && (
          <MyRegistrationsPanel
            registrations={myRegistrations}
            loading={loadingRegs}
            error={regsError}
            onCancel={handleCancelRegistration}
            onRefresh={loadMyRegistrations}
          />
        )}

        {activeTab === 'campaigns' && (
          <>
            <AnalyticsSummary
              summary={analytics}
              selectedBloodGroup={filters.bloodGroup}
              onSelectBloodGroup={(bg) =>
                setFilters((prev) => ({ ...prev, bloodGroup: bg }))
              }
            />

            <div className="section-header">
              <div>
                <h2>Blood Donation Campaigns</h2>
                <p style={{ color: 'var(--text-medium)', fontSize: '0.92rem' }}>
                  Browse active drives, inspect donor rosters, or register for an open slot.
                </p>
              </div>
            </div>

            <CampaignFilters
              filters={filters}
              onChange={setFilters}
              onReset={() => setFilters(DEFAULT_FILTERS)}
            />

            {loadingCampaigns && (
              <div className="state-box">Loading blood donation campaigns...</div>
            )}

            {!loadingCampaigns && campaignsError && (
              <div className="state-box error">
                <p style={{ marginBottom: '10px' }}>{campaignsError}</p>
                <button type="button" className="btn btn-outline btn-sm" onClick={loadCampaigns}>
                  Retry
                </button>
              </div>
            )}

            {!loadingCampaigns && !campaignsError && campaigns.length === 0 && (
              <div className="state-box">
                <p style={{ marginBottom: '10px' }}>
                  No campaigns match your current search or filter criteria.
                </p>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setFilters(DEFAULT_FILTERS)}
                >
                  Clear All Filters
                </button>
              </div>
            )}

            {!loadingCampaigns && !campaignsError && campaigns.length > 0 && (
              <div className={`campaign-grid ${density === 'compact' ? 'compact' : ''}`}>
                {campaigns.map((camp) => (
                  <CampaignCard
                    key={camp.id}
                    campaign={camp}
                    onViewDetails={setDetailCampaign}
                    onRegister={setRegisterCampaign}
                    onEdit={(c) => setCampaignModalData({ mode: 'edit', campaign: c })}
                    onDelete={handleDeleteCampaign}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {authModalOpen && (
        <AuthModal
          onClose={() => setAuthModalOpen(false)}
          onLogin={handleLogin}
          onRegister={handleRegister}
        />
      )}

      {campaignModalData && (
        <CampaignModal
          initialCampaign={campaignModalData.campaign || null}
          onClose={() => setCampaignModalData(null)}
          onSave={handleSaveCampaign}
        />
      )}

      {detailCampaign && (
        <CampaignDetailModal
          campaign={detailCampaign}
          onClose={() => setDetailCampaign(null)}
          onRegister={(camp) => setRegisterCampaign(camp)}
        />
      )}

      {registerCampaign && (
        <DonorRegisterModal
          campaign={registerCampaign}
          user={user}
          onClose={() => setRegisterCampaign(null)}
          onSubmit={handleDonorRegister}
        />
      )}

      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
