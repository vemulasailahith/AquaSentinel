import { createContext, useCallback, useEffect, useState } from 'react';
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../services/api';
import {
  fetchCurrentUser,
  loginUser,
  normalizeRole,
  registerUser,
} from '../services/authService';
import { ROLE_HOME_ROUTES } from '../utils/constants';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(USER_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY) || null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)));

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const activeToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!activeToken) {
      setLoading(false);
      return null;
    }
    try {
      const current = await fetchCurrentUser();
      setUser(current);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(current));
      return current;
    } catch {
      logout();
      return null;
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const onUnauthorized = () => logout();
    window.addEventListener('aquasentinel:unauthorized', onUnauthorized);
    return () => window.removeEventListener('aquasentinel:unauthorized', onUnauthorized);
  }, [logout]);

  const login = useCallback(async ({ email, password }) => {
    const { token: newToken, user: authenticatedUser } = await loginUser({ email, password });
    if (!newToken || !authenticatedUser) {
      throw new Error('Authentication response did not contain a valid session.');
    }
    localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(authenticatedUser));
    setToken(newToken);
    setUser(authenticatedUser);
    return authenticatedUser;
  }, []);

  const register = useCallback(async (payload) => {
    return registerUser(payload);
  }, []);

  const role = normalizeRole(user?.role);
  const homeRoute = ROLE_HOME_ROUTES[role] || '/login';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        role,
        homeRoute,
        isAuthenticated: Boolean(token && user),
        loading,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
