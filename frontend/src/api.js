import axios from 'axios';

export const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');
export const apiOrigin = apiBaseUrl.endsWith('/api') ? apiBaseUrl.slice(0, -4) || '/' : apiBaseUrl;
export const api = axios.create({ baseURL: apiBaseUrl, timeout: 20000 });
export const sessionKey = 'aquasentinel-session';
api.interceptors.request.use(config => {
  const token = sessionStorage.getItem(sessionKey);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
api.interceptors.response.use(response => response, error => {
  if (error.response?.status === 401 && !error.config?.url?.startsWith('/auth/') && error.config?.url !== '/v3/api-docs') {
    sessionStorage.removeItem(sessionKey);
    window.dispatchEvent(new Event('session-expired'));
  }
  return Promise.reject(error);
});

export function errorMessage(error) {
  if (error.response?.status === 413) return 'This upload is too large for the service. Choose a smaller image.';
  if (error.response?.status === 415) return 'This file type is not accepted. Choose a JPEG, PNG, or WebP image.';
  if (error.response?.status === 403) return error.response?.data?.detail || 'Your account cannot access this record or action.';
  const body = error.response?.data;
  if (body?.errors) return Object.values(body.errors).join('. ');
  return body?.detail || (typeof body === 'string' && body) || (!error.isAxiosError && error.message) || 'We could not connect. Please try again.';
}

export const label = value => value ? value.toLowerCase().replaceAll('_', ' ').replace(/^./, c => c.toUpperCase()) : 'Not set';
export const date = value => value && Number.isFinite(new Date(value).getTime()) ? new Date(value).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Not recorded';
export const localNow = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
