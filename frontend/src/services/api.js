const API_BASE = '/api/v1';

export function getStoredToken() {
  return localStorage.getItem('meetspace_token');
}

export function setStoredSession(token, user) {
  localStorage.setItem('meetspace_token', token);
  localStorage.setItem('meetspace_user', JSON.stringify(user));
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem('meetspace_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearStoredSession() {
  localStorage.removeItem('meetspace_token');
  localStorage.removeItem('meetspace_user');
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const message = payload?.error?.message || `Permintaan gagal (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    error.code = payload?.error?.code;
    error.details = payload?.error?.details;
    throw error;
  }

  return payload?.data;
}

export const api = {
  auth: {
    login: (credentials) =>
      request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
    register: (data) =>
      request('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
    me: () => request('/auth/me'),
  },
  rooms: {
    list: (params = {}) => {
      const qs = new URLSearchParams(
        Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
      ).toString();
      return request(`/rooms${qs ? `?${qs}` : ''}`);
    },
    get: (id) => request(`/rooms/${id}`),
    create: (data) =>
      request('/rooms', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) =>
      request(`/rooms/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    remove: (id) => request(`/rooms/${id}`, { method: 'DELETE' }),
  },
  bookings: {
    summary: () => request('/bookings/summary'),
    schedule: (date) => request(`/bookings/schedule${date ? `?date=${encodeURIComponent(date)}` : ''}`),
    list: (params = {}) => {
      const qs = new URLSearchParams(
        Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
      ).toString();
      return request(`/bookings${qs ? `?${qs}` : ''}`);
    },
    create: (data) =>
      request('/bookings', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) =>
      request(`/bookings/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    cancel: (id) => request(`/bookings/${id}/cancel`, { method: 'PATCH' }),
  },
  health: async () => {
    const res = await fetch('/health');
    if (!res.ok) throw new Error('Unhealthy');
    return res.json();
  },
};
