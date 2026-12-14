import {
  createContext,
  useState,
  useEffect,
  useContext,
  useCallback,
} from 'react';

import { useNavigate } from 'react-router-dom';

import {
  authService,
  normalizeUser,
} from '../services/authService';

const AuthContext = createContext(null);

export const DEPARTMENTS = [
  'IT',
  'HR',
  'Finance',
  'Engineering',
  'Sales',
  'Operations',
];

const getTokenExpiry = (token) => {
  try {
    const payload = token.split('.')[1]
      .replace(/-/g, '+')
      .replace(/_/g, '/');

    return JSON.parse(atob(payload)).exp * 1000;
  } catch {
    return 0;
  }
};

const clearSession = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const navigate = useNavigate();

  const handleLogout = useCallback(() => {
    clearSession();
    setUser(null);
    navigate('/login', { replace: true });
  }, [navigate]);

  useEffect(() => {
    let cancelled = false;

    const initializeAuth = async () => {
      const token = localStorage.getItem('token');

      try {
        if (!token || !(getTokenExpiry(token) > Date.now())) {
          clearSession();
          return;
        }

        // Verify the session against the actual backend.
        const currentUser = await authService.getMe();

        if (!cancelled) {
          const normalized = normalizeUser(currentUser);

          localStorage.setItem(
            'user',
            JSON.stringify(normalized)
          );

          setUser(normalized);
        }
      } catch {
        if (!cancelled) {
          clearSession();
          setUser(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    initializeAuth();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!user) return;

    const token = localStorage.getItem('token');

    if (!token) {
      handleLogout();
      return;
    }

    const remaining = getTokenExpiry(token) - Date.now();

    if (!(remaining > 0)) {
      handleLogout();
      return;
    }

    const timer = setTimeout(
      handleLogout,
      Math.min(remaining, 2147483647)
    );

    return () => clearTimeout(timer);
  }, [user, handleLogout]);

  const handleLogin = (userData, token) => {
    const normalized = normalizeUser(userData);

    if (!token || !(getTokenExpiry(token) > Date.now())) {
      throw new Error('Invalid authentication token.');
    }

    localStorage.setItem('token', token);

    localStorage.setItem(
      'user',
      JSON.stringify(normalized)
    );

    setUser(normalized);
  };

  const handleProfileUpdate = (updatedUser) => {
    const normalized = normalizeUser({
      ...user,
      ...updatedUser,
      role: user.role,
    });

    localStorage.setItem(
      'user',
      JSON.stringify(normalized)
    );

    setUser(normalized);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login: handleLogin,
        logout: handleLogout,
        updateProfile: handleProfileUpdate,
        departments: DEPARTMENTS,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used within an AuthProvider'
    );
  }

  return context;
};