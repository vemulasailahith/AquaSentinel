import axios from 'axios';

export const api = axios.create({ baseURL: '/api', timeout: 20000 });
export const sessionKey = 'aquasentinel-session';
api.interceptors.request.use(config => {
  const token = sessionStorage.getItem(sessionKey);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
api.interceptors.response.use(response => response, error => {
  if (error.response?.status === 401 && !error.config.url.startsWith('/auth/')) {
    sessionStorage.removeItem(sessionKey);
    window.dispatchEvent(new Event('session-expired'));
  }
  return Promise.reject(error);
});

export function errorMessage(error) {
  const body = error.response?.data;
  if (body?.errors) return Object.values(body.errors).join('. ');
  return body?.detail || (typeof body === 'string' && body) || (!error.isAxiosError && error.message) || 'We could not connect. Please try again.';
}

export const label = value => value ? value.toLowerCase().replaceAll('_', ' ').replace(/^./, c => c.toUpperCase()) : 'Not set';
export const date = value => value ? new Date(value).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Not set';
export const localNow = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
