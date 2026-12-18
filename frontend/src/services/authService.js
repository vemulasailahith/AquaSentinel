import api, { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from './api';
import { API_MODE, ENDPOINTS } from '../config/apiConfig';
import { mockStore } from '../mocks/mockStore';

export function normalizeRole(rawRole) {
  if (!rawRole) return '';
  return String(rawRole).replace(/^ROLE_/i, '').toUpperCase();
}

export function normalizeUser(raw) {
  if (!raw) return null;
  const userObj = raw.user || raw;
  return {
    id: userObj.id ?? userObj.userId,
    name: userObj.name || userObj.fullName || userObj.email || 'AquaSentinel User',
    email: userObj.email || '',
    role: normalizeRole(userObj.role || (Array.isArray(userObj.roles) ? userObj.roles[0] : '')),
    verified: userObj.verified ?? true,
  };
}

export async function loginUser({ email, password }) {
  if (API_MODE === 'mock') {
    const matched = mockStore.users.find(
      (u) => u.email.toLowerCase() === String(email).trim().toLowerCase()
    );
    if (!matched || !password) {
      throw new Error('Invalid email or password.');
    }
    const token = `mock-jwt-token-${matched.role.toLowerCase()}-${matched.id}`;
    return { token, user: matched };
  }

  const response = await api.post(ENDPOINTS.AUTH.LOGIN, { email, password });
  const data = response.data || {};
  const token = data.token || data.accessToken || data.jwt;
  const user = normalizeUser(data.user || data);
  return { token, user };
}

export async function registerUser({ name, email, password, role }) {
  if (API_MODE === 'mock') {
    const exists = mockStore.users.some(
      (u) => u.email.toLowerCase() === String(email).trim().toLowerCase()
    );
    if (exists) {
      throw new Error('An account with this email already exists.');
    }
    const newUser = {
      id: Date.now(),
      name: name.trim(),
      email: email.trim(),
      role: normalizeRole(role || 'REPORTER'),
      verified: false,
    };
    mockStore.users.push(newUser);
    return {
      user: newUser,
      requiresOtp: true,
      message: 'Registration received. Please verify your email using the 6-digit OTP.',
    };
  }

  const payload = { name, email, password };
  if (role) payload.role = normalizeRole(role);

  const response = await api.post(ENDPOINTS.AUTH.REGISTER, payload);
  return response.data;
}

export async function fetchCurrentUser() {
  if (API_MODE === 'mock') {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token || !raw) throw new Error('No active session.');
    return normalizeUser(JSON.parse(raw));
  }

  const response = await api.get(ENDPOINTS.AUTH.ME);
  return normalizeUser(response.data);
}

// Placeholder integrations — confirm exact OTP & reset contracts with backend team
export async function verifyOtpCode({ email, otp }) {
  if (API_MODE === 'mock') {
    if (!/^\d{6}$/.test(String(otp))) {
      throw new Error('Please enter a valid 6-digit verification code.');
    }
    const target = mockStore.users.find(
      (u) => u.email.toLowerCase() === String(email || '').trim().toLowerCase()
    );
    if (target) target.verified = true;
    return { verified: true, message: 'Email verified successfully. You can now sign in.' };
  }

  const response = await api.post(ENDPOINTS.AUTH.VERIFY_OTP, { email, otp });
  return response.data;
}

export async function resendOtpCode({ email }) {
  if (API_MODE === 'mock') {
    return { sent: true, message: 'A new 6-digit OTP has been dispatched (mock mode).' };
  }

  const response = await api.post(ENDPOINTS.AUTH.RESEND_OTP, { email });
  return response.data;
}

export async function requestPasswordReset({ email }) {
  if (API_MODE === 'mock') {
    return {
      sent: true,
      message: 'If this email is registered, password reset instructions have been sent (mock mode).',
    };
  }

  const response = await api.post(ENDPOINTS.AUTH.FORGOT_PASSWORD, { email });
  return response.data;
}
