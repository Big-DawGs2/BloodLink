import React from 'react';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export function CampaignFilters({ filters, onChange, onReset }) {
  return (
    <div className="filter-bar" role="search" aria-label="Filter campaigns">
      <input
        type="search"
        className="input"
        placeholder="Search title, organizer, or location..."
        value={filters.search}
        onChange={(e) => onChange({ ...filters, search: e.target.value })}
        aria-label="Search campaigns"
      />

      <select
        className="select"
        value={filters.bloodGroup}
        onChange={(e) => onChange({ ...filters, bloodGroup: e.target.value })}
        aria-label="Filter by blood group"
      >
        <option value="">All Blood Groups</option>
        {BLOOD_GROUPS.map((bg) => (
          <option key={bg} value={bg}>
            {bg}
          </option>
        ))}
      </select>

      <select
        className="select"
        value={filters.status}
        onChange={(e) => onChange({ ...filters, status: e.target.value })}
        aria-label="Filter by status"
      >
        <option value="">All Statuses</option>
        <option value="Upcoming">Upcoming</option>
        <option value="Full">Full</option>
        <option value="Completed">Completed</option>
      </select>

      <input
        type="date"
        className="input"
        value={filters.date}
        onChange={(e) => onChange({ ...filters, date: e.target.value })}
        aria-label="Filter by date"
      />

      <select
        className="select"
        value={filters.sort}
        onChange={(e) => onChange({ ...filters, sort: e.target.value })}
        aria-label="Sort campaigns"
      >
        <option value="soonest">Sort: Soonest Date</option>
        <option value="slots">Sort: Most Open Slots</option>
        <option value="registered">Sort: Most Registered</option>
      </select>

      <button type="button" className="btn btn-outline btn-sm" onClick={onReset}>
        Reset
      </button>
    </div>
  );
}
