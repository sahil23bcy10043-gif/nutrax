/**
 * API Client
 * Fetch wrapper with JWT token management and error handling
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

/**
 * Generic fetch wrapper
 */
async function apiRequest(endpoint, options = {}) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('nutrax_token') : null;

  const headers = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('nutrax_token');
      localStorage.removeItem('nutrax_user');
      window.location.href = '/login';
    }
    throw new Error(data.error || `Request failed: ${response.status}`);
  }

  return data;
}

// ── Auth ─────────────────────────────────────────────────
export const auth = {
  signup: (data) => apiRequest('/auth/signup', { method: 'POST', body: JSON.stringify(data) }),
  login: (data) => apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  getMe: () => apiRequest('/auth/me')
};

// ── Profile ──────────────────────────────────────────────
export const profile = {
  get: () => apiRequest('/profile'),
  update: (data) => apiRequest('/profile', { method: 'PUT', body: JSON.stringify(data) }),
  completeOnboarding: (data) => apiRequest('/profile/onboarding', { method: 'POST', body: JSON.stringify(data) })
};

// ── Meals ────────────────────────────────────────────────
export const meals = {
  getToday: () => apiRequest('/meals/today'),
  recommend: (type = 'lunch', count = 3) => apiRequest(`/meals/recommend?type=${type}&count=${count}`),
  log: (data) => apiRequest('/meals/log', { method: 'POST', body: JSON.stringify(data) }),
  skip: (data) => apiRequest('/meals/skip', { method: 'POST', body: JSON.stringify(data) }),
  feedback: (data) => apiRequest('/meals/feedback', { method: 'POST', body: JSON.stringify(data) })
};

// ── Cravings ─────────────────────────────────────────────
export const cravings = {
  swap: (craving) => apiRequest('/cravings/swap', { method: 'POST', body: JSON.stringify({ craving }) }),
  history: (limit = 20) => apiRequest(`/cravings/history?limit=${limit}`),
  accept: (data) => apiRequest('/cravings/accept', { method: 'POST', body: JSON.stringify(data) }),
  stats: () => apiRequest('/cravings/stats')
};

// ── Analytics ────────────────────────────────────────────
export const analytics = {
  weekly: () => apiRequest('/analytics/weekly'),
  streaks: () => apiRequest('/analytics/streaks'),
  insights: () => apiRequest('/analytics/insights')
};
