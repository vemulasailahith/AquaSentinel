import api from './api';
import { API_MODE, ENDPOINTS } from '../config/apiConfig';
import { mockStore } from '../mocks/mockStore';

/**
 * Modular notification service.
 * Uses mock notifications in mock mode, or when the optional backend
 * notification contract is not yet available (explicitly flagged to the UI).
 */
export async function getNotifications(role) {
  if (API_MODE === 'mock') {
    const filtered = mockStore.notifications.filter(
      (n) => !role || !n.roles || n.roles.includes(role)
    );
    return { items: filtered, source: 'mock' };
  }

  try {
    const response = await api.get(ENDPOINTS.NOTIFICATIONS.BASE);
    const items = Array.isArray(response.data) ? response.data : response.data?.content || [];
    return { items, source: 'api' };
  } catch (err) {
    // Only notifications explicitly permit modular placeholder fallback when backend endpoint is unavailable
    if (err.status === 404 || err.status === 501) {
      const filtered = mockStore.notifications.filter(
        (n) => !role || !n.roles || n.roles.includes(role)
      );
      return { items: filtered, source: 'placeholder' };
    }
    throw err;
  }
}

export async function markNotificationRead(notificationId) {
  if (API_MODE === 'mock') {
    const target = mockStore.notifications.find((n) => n.id === notificationId);
    if (target) target.read = true;
    return target;
  }

  try {
    const response = await api.patch(ENDPOINTS.NOTIFICATIONS.MARK_READ(notificationId));
    return response.data;
  } catch (err) {
    if (err.status === 404 || err.status === 501) {
      const target = mockStore.notifications.find((n) => n.id === notificationId);
      if (target) target.read = true;
      return target;
    }
    throw err;
  }
}
