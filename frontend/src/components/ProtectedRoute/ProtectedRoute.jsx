import React from 'react';
import { Navigate } from 'react-router-dom';

import { useAuth } from '../../context/AuthContext';

import {
  normalizeRole,
  getDashboardPath,
} from '../../services/authService';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#111827] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin mx-auto mb-4" />

          <p className="text-white/60">
            Checking authentication...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const userRole = normalizeRole(user.role);

  if (!userRole) {
    return <Navigate to="/login" replace />;
  }

  const hasAccess =
    !allowedRoles ||
    allowedRoles.some(
      (role) => normalizeRole(role) === userRole
    );

  if (!hasAccess) {
    return (
      <Navigate
        to={getDashboardPath(userRole)}
        replace
      />
    );
  }

  return children;
};

export default ProtectedRoute;