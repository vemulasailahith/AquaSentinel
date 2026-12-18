import axios from 'axios';
import { API_BASE_URL } from '../config/apiConfig';

export const TOKEN_STORAGE_KEY = 'aquasentinel_token';
export const USER_STORAGE_KEY = 'aquasentinel_user';

let activeRequestCount = 0;
const loadingListeners = new Set();

function notifyLoadingListeners() {
  const isLoading = activeRequestCount > 0;
  loadingListeners.forEach((listener) => listener(isLoading));
}

export function subscribeToApiLoading(listener) {
  loadingListeners.add(listener);
  return () => loadingListeners.delete(listener);
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    activeRequestCount += 1;
    notifyLoadingListeners();

    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    activeRequestCount = Math.max(0, activeRequestCount - 1);
    notifyLoadingListeners();
    return Promise.reject(normalizeApiError(error));
  }
);

api.interceptors.response.use(
  (response) => {
    activeRequestCount = Math.max(0, activeRequestCount - 1);
    notifyLoadingListeners();
    return response;
  },
  (error) => {
    activeRequestCount = Math.max(0, activeRequestCount - 1);
    notifyLoadingListeners();

    const status = error?.response?.status;
    const requestUrl = error?.config?.url || '';
    const isAuthAttempt =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthAttempt) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
      window.dispatchEvent(new CustomEvent('aquasentinel:unauthorized'));
    }

    return Promise.reject(normalizeApiError(error));
  }
);

export function normalizeApiError(error) {
  if (!error?.response) {
    const err = new Error(
      'Unable to reach the AquaSentinel server. Check that Spring Boot is running on ' +
        API_BASE_URL +
        '.'
    );
    err.status = 0;
    return err;
  }

  const { status, data } = error.response;
  let message = 'An unexpected error occurred. Please try again.';

  if (typeof data === 'string' && data.trim()) {
    message = data;
  } else if (data?.message) {
    message = data.message;
  } else if (data?.error) {
    message = data.error;
  } else if (status === 401) {
    message = 'Invalid credentials or your session has expired.';
  } else if (status === 403) {
    message = 'You do not have permission to perform this action.';
  } else if (status === 404) {
    message = 'The requested record or endpoint was not found.';
  } else if (status >= 500) {
    message = 'A server error occurred. Please try again shortly.';
  }

  const normalized = new Error(message);
  normalized.status = status;
  normalized.fieldErrors = data?.errors || data?.fieldErrors || null;
  return normalized;
}

export default api;
