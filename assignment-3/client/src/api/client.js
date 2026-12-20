const TOKEN_STORAGE_KEY = 'bloodlink_jwt_token';

export function getStoredToken() {
  return sessionStorage.getItem(TOKEN_STORAGE_KEY) || '';
}

export function setStoredToken(token) {
  if (token) {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(path, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({
    success: false,
    message: 'Unexpected server response.',
  }));

  if (!response.ok || data.success === false) {
    const error = new Error(data.message || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }

  return data;
}

export const authApi = {
  me: () => apiRequest('/api/auth/me'),
  login: (payload) =>
    apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  register: (payload) =>
    apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export const campaignsApi = {
  list: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) query.set(k, v);
    });
    const qs = query.toString();
    return apiRequest(`/api/campaigns${qs ? `?${qs}` : ''}`);
  },
  getById: (id) => apiRequest(`/api/campaigns/${id}`),
  analytics: () => apiRequest('/api/campaigns/analytics/summary'),
  create: (payload) =>
    apiRequest('/api/campaigns', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (id, payload) =>
    apiRequest(`/api/campaigns/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  remove: (id) =>
    apiRequest(`/api/campaigns/${id}`, {
      method: 'DELETE',
    }),
};

export const registrationsApi = {
  mine: () => apiRequest('/api/registrations/mine'),
  create: (payload) =>
    apiRequest('/api/registrations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  cancel: (id) =>
    apiRequest(`/api/registrations/${id}`, {
      method: 'DELETE',
    }),
};
