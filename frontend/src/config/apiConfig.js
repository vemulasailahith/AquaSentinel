/**
 * Central API configuration.
 * Keeps base URL, API mode (real vs mock), and endpoint paths configurable
 * without touching UI components.
 */

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

// 'mock' -> uses src/mocks/*; 'api' -> calls Spring Boot (never silently falls back to mocks)
export const API_MODE =
  (import.meta.env.VITE_API_MODE || 'api').toLowerCase() === 'mock' ? 'mock' : 'api';

export const ALLOW_PUBLIC_ROLE_SELECTION =
  String(import.meta.env.VITE_ALLOW_PUBLIC_ROLE_SELECTION || 'true').toLowerCase() === 'true';

export const GEOCODING_URL = import.meta.env.VITE_GEOCODING_URL || '';

export const ENDPOINTS = {
  AUTH: {
    REGISTER: '/api/auth/register',
    LOGIN: '/api/auth/login',
    ME: '/api/auth/me',
    // Placeholder endpoints — confirm exact paths/payloads with backend team
    VERIFY_OTP: '/api/auth/verify-otp',
    RESEND_OTP: '/api/auth/resend-otp',
    FORGOT_PASSWORD: '/api/auth/forgot-password',
  },
  ISSUES: {
    BASE: '/api/issues',
    BY_ID: (id) => `/api/issues/${id}`,
    TRIAGE: (id) => `/api/issues/${id}/triage`,
    ASSIGNMENTS: (id) => `/api/issues/${id}/assignments`,
    FEEDBACK: (id) => `/api/issues/${id}/feedback`,
    // Placeholder endpoint — confirm reopen policy & route with backend team
    REOPEN: (id) => `/api/issues/${id}/reopen`,
  },
  WORK_ORDERS: {
    MY: '/api/work-orders/my',
    STATUS: (id) => `/api/work-orders/${id}/status`,
    RESOLUTION: (id) => `/api/work-orders/${id}/resolution`,
  },
  REPORTS: {
    SERVICE_PERFORMANCE: '/api/reports/service-performance',
  },
  // Placeholder endpoints — confirm exact contracts before enabling in api mode
  USERS: {
    TECHNICIANS: '/api/users?role=TECHNICIAN',
  },
  NOTIFICATIONS: {
    BASE: '/api/notifications',
    MARK_READ: (id) => `/api/notifications/${id}/read`,
  },
  UPLOADS: {
    BASE: '/api/uploads',
  },
};
