import { createContext, useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';

const AuthContext = createContext(null);

// Default list of departments
export const DEPARTMENTS = ['IT', 'HR', 'Finance', 'Engineering', 'Sales', 'Operations'];

const normalizeRole = (role) => {
  if (!role) return role;
  const upper = typeof role === 'string' ? role.toUpperCase() : role.name?.toUpperCase?.();
  if (upper === 'SUPPORT' || upper === 'SUPPORT_ENGINEER') return 'Support Engineer';
  if (upper === 'EMPLOYEE') return 'Employee';
  return role;
};

// Simple JWT decoder helper (since we might use mock JWTs or real JWTs)
const decodeToken = (token) => {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Load user from localStorage on mount
  useEffect(() => {
    const initializeAuth = async () => {
      const token = localStorage.getItem('token');
      const savedUser = localStorage.getItem('user');

      if (token && savedUser) {
        try {
          // In real application, we would call /api/users/me here
          // For now, let's verify if the token is expired if it's a real JWT
          const decoded = decodeToken(token);
          if (decoded && decoded.exp * 1000 < Date.now()) {
            // Expired!
            handleLogout();
          } else {
            const saved = JSON.parse(savedUser);
            setUser({ ...saved, role: normalizeRole(saved.role) });
          }
        } catch (e) {
          handleLogout();
        }
      }
      setLoading(false);
    };

    initializeAuth();
  }, []);

  // Setup auto-logout timer on token change
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;

    const decoded = decodeToken(token);
    if (!decoded || !decoded.exp) return;

    const timeout = decoded.exp * 1000 - Date.now();
    if (timeout <= 0) {
      handleLogout();
      return;
    }

    const timer = setTimeout(() => {
      handleLogout();
      alert('Your session has expired. Please login again.');
    }, timeout);

    return () => clearTimeout(timer);
  }, [user]);

  const handleLogin = (userData, token) => {
    const normalizedUser = { ...userData, role: normalizeRole(userData.role) };
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(normalizedUser));
    setUser(normalizedUser);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    navigate('/login');
  };

  const handleProfileUpdate = (updatedUser) => {
    const normalizedUser = { ...updatedUser, role: normalizeRole(updatedUser.role) };
    localStorage.setItem('user', JSON.stringify(normalizedUser));
    setUser(normalizedUser);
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
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
