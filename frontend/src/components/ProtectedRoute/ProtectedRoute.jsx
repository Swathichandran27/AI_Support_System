// src/components/ProtectedRoute/ProtectedRoute.jsx
import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const normalizeRole = (role) => {
  if (!role) return 'Employee';
  const r = String(role).toUpperCase().replace(/^ROLE_/, '').replace(/\s+/g, '_');
  if (r === 'SUPPORT' || r === 'SUPPORT_ENGINEER' || r === 'SUPPORTENGINEER') return 'Support Engineer';
  return 'Employee';
};

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  // Show loading while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen bg-[#111827] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-white/60">Loading...</p>
        </div>
      </div>
    );
  }

  // If not logged in, redirect to login
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const userRole = normalizeRole(user.role);
  const hasAccess = !allowedRoles || allowedRoles.some(r => normalizeRole(r) === userRole);

  // Check if user has required role
  if (!hasAccess) {
    // Redirect based on role
    if (userRole === 'Support Engineer') {
      return <Navigate to="/support-dashboard" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default ProtectedRoute;