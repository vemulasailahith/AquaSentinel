import axios from 'axios';

export const api = axios.create({ baseURL: '/api', timeout: 20000 });
export const sessionKey = 'aquasentinel-session';
api.interceptors.request.use(config => {
  const token = sessionStorage.getItem(sessionKey);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
api.interceptors.response.use(response => response, error => {
  const status = error.response?.status;
  const url = error.config?.url || '';
  if (status === 401 && !url.startsWith('/auth/') && url !== '/v3/api-docs') {
    sessionStorage.removeItem(sessionKey);
    window.dispatchEvent(new Event('session-expired'));
  } else if ((status >= 500 || (!error.response && error.code !== 'ERR_CANCELED')) && url !== '/v3/api-docs') {
    window.dispatchEvent(new CustomEvent('api-error', { detail: errorMessage(error) }));
  }
  return Promise.reject(error);
});

export function fieldErrors(error) {
  const errors = error?.response?.data?.errors;
  return errors && typeof errors === 'object' ? errors : {};
}

export function errorMessage(error) {
  if (error.response?.status === 413) return 'This upload is too large for the service. Choose a smaller image.';
  if (error.response?.status === 415) return 'This file type is not accepted. Choose a JPEG, PNG, or WebP image.';
  if (error.response?.status === 403) {
    return error.response?.data?.message || error.response?.data?.detail || 'Your account cannot access this record or action.';
  }
  const body = error.response?.data;
  if (body?.errors && Object.keys(body.errors).length) return Object.values(body.errors).join('. ');
  return body?.message || body?.detail || (typeof body === 'string' && body) || (!error.isAxiosError && error.message) || 'We could not connect. Please try again.';
}

export const label = value => value ? value.toLowerCase().replaceAll('_', ' ').replace(/^./, c => c.toUpperCase()) : 'Not set';
export const date = value => value && Number.isFinite(new Date(value).getTime()) ? new Date(value).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Not recorded';
export const localNow = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
