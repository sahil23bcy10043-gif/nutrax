/**
 * API Client
 * Fetch wrapper with JWT token management, error handling, and retry logic
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

/**
 * Generic fetch wrapper with retry logic
 */
async function apiRequest(endpoint, options = {}, retryCount = 0) {
  const maxRetries = 2;
  const token = typeof window !== 'undefined' ? localStorage.getItem('nutrax_token') : null;

  const headers = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers
  };

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    const data = await response.json().catch(() => ({}));

    // Handle 401 - Token expired or invalid
    if (response.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('nutrax_token');
        localStorage.removeItem('nutrax_user');
        window.location.href = '/login';
      }
      throw new Error('Session expired. Please login again.');
    }

    if (!response.ok) {
      const error = new Error(data.error || `Request failed: ${response.status}`);
      error.status = response.status;
      error.details = data.details;
      throw error;
    }

    return data;
  } catch (error) {
    // Retry on network errors (but not on 4xx/5xx responses)
    if (retryCount < maxRetries && (!error.status || error.status >= 500)) {
      console.warn(`Retrying request: ${endpoint} (attempt ${retryCount + 1}/${maxRetries})`);
      await new Promise(resolve => setTimeout(resolve, 1000 * (retryCount + 1))); // Exponential backoff
      return apiRequest(endpoint, options, retryCount + 1);
    }

    console.error(`API Error: ${endpoint}`, error.message);
    throw error;
  }
}

// ── Health Check ─────────────────────────────────────────
export const health = {
  check: () => apiRequest('/health')
};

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
