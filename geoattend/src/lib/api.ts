// API client — talks to the GeoAttend backend

// Change this to your deployed URL when going live (e.g., https://geoattend-api.onrender.com/api)
const API_URL = 'http://localhost:4000/api';

const TOKEN_KEY = 'geoattend_token';
const USER_KEY = 'geoattend_user';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function setStoredUser(user: any) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function getStoredUser(): any | null {
  const raw = localStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
}

async function request(endpoint: string, options: RequestInit = {}) {
  const token = getToken();
  const res = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    }
  });

  let data: any = null;
  try {
    data = await res.json();
  } catch {

    // empty body
  }
  if (!res.ok) {
    const message = data?.error || `Request failed (${res.status})`;
    const error: any = new Error(message);
    error.status = res.status;
    error.data = data;
    throw error;
  }
  return data;
}

export const api = {
  login: (studentId: string, password: string) =>
  request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ studentId, password })
  }),

  register: (payload: {
    studentId: string;
    name: string;
    email: string;
    password: string;
    department?: string;
  }) =>
  request('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload)
  }),

  getTodayClasses: () => request('/classes/today'),

  markAttendance: (classId: string, latitude: number, longitude: number) =>
  request('/attendance/mark', {
    method: 'POST',
    body: JSON.stringify({ classId, latitude, longitude })
  }),

  getHistory: () => request('/attendance/history'),

  getAnalytics: () => request('/attendance/analytics')
};