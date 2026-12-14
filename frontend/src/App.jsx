import React from 'react';

import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom';

import { ThemeModeProvider } from './context/ThemeModeContext';

import {
  AuthProvider,
  useAuth,
} from './context/AuthContext';

import { NotificationProvider } from './context/NotificationContext';

import { getDashboardPath } from './services/authService';

import Login from './pages/Login/Login';
import Register from './pages/Register/Register';

import EmployeeDashboard from './pages/EmployeeDashboard/EmployeeDashboard';
import SupportDashboard from './pages/SupportDashboard/SupportDashboard';
import AdminDashboard from './pages/AdminDashboard/AdminDashboard';

import MyTickets from './pages/MyTickets/MyTickets';
import CreateTicket from './pages/CreateTicket/CreateTicket';
import TicketDetails from './pages/TicketDetails/TicketDetails';

import DeviceManagement from './pages/DeviceManagement/DeviceManagement';

import SupportQueue from './pages/SupportDashboard/SupoortQueue';

import Analytics from './pages/Analytics/Analytics';
import Profile from './pages/Profile/Profile';
import Notifications from './pages/Notifications/Notifications';
import KnowledgeBase from './pages/KnowledgeBase/KnowledgeBase';

import NotFound from './pages/NotFound/NotFound';

import ProtectedRoute from './components/ProtectedRoute/ProtectedRoute';
import Layout from './components/Layout/Layout';

const EMPLOYEE = ['Employee'];

const SUPPORT = ['Support Engineer'];

const SHARED = [
  'Employee',
  'Support Engineer',
];

const ADMIN = ['Admin'];

const DashboardRedirect = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#111827] flex items-center justify-center">

        <div className="text-center">

          <div className="w-16 h-16 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin mx-auto mb-4" />

          <p className="text-white/60">
            Loading...
          </p>

        </div>

      </div>
    );
  }

  return (
    <Navigate
      to={user ? getDashboardPath(user.role) : '/login'}
      replace
    />
  );
};

const PortalRoute = ({ roles, children }) => (
  <ProtectedRoute allowedRoles={roles}>

    <Layout>
      {children}
    </Layout>

  </ProtectedRoute>
);

const App = () => {
  return (
    <Router>

      <ThemeModeProvider>

        <NotificationProvider>

          <AuthProvider>

            <Routes>

              {/* PUBLIC ROUTES */}

              <Route
                path="/login"
                element={<Login />}
              />

              <Route
                path="/register"
                element={<Register />}
              />

              <Route
                path="/"
                element={<DashboardRedirect />}
              />

              {/* ADMIN PORTAL */}

              <Route
                path="/admin-dashboard"
                element={
                  <ProtectedRoute allowedRoles={ADMIN}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />

              {/* EMPLOYEE PORTAL */}

              <Route
                path="/dashboard"
                element={
                  <PortalRoute roles={EMPLOYEE}>
                    <EmployeeDashboard />
                  </PortalRoute>
                }
              />

              <Route
                path="/tickets/create"
                element={
                  <PortalRoute roles={EMPLOYEE}>
                    <CreateTicket />
                  </PortalRoute>
                }
              />

              <Route
                path="/devices"
                element={
                  <PortalRoute roles={EMPLOYEE}>
                    <DeviceManagement />
                  </PortalRoute>
                }
              />

              {/* SUPPORT ENGINEER PORTAL */}

              <Route
                path="/support-dashboard"
                element={
                  <PortalRoute roles={SUPPORT}>
                    <SupportDashboard />
                  </PortalRoute>
                }
              />

              <Route
                path="/tickets/queue"
                element={
                  <PortalRoute roles={SUPPORT}>
                    <SupportQueue />
                  </PortalRoute>
                }
              />

              <Route
                path="/knowledge-base"
                element={
                  <PortalRoute roles={SUPPORT}>
                    <KnowledgeBase />
                  </PortalRoute>
                }
              />

              <Route
                path="/analytics"
                element={
                  <PortalRoute roles={SUPPORT}>
                    <Analytics />
                  </PortalRoute>
                }
              />

              {/* SHARED EMPLOYEE AND ENGINEER ROUTES */}

              <Route
                path="/tickets/my"
                element={
                  <PortalRoute roles={SHARED}>
                    <MyTickets />
                  </PortalRoute>
                }
              />

              <Route
                path="/tickets/:id"
                element={
                  <PortalRoute roles={SHARED}>
                    <TicketDetails />
                  </PortalRoute>
                }
              />

              <Route
                path="/notifications"
                element={
                  <PortalRoute roles={SHARED}>
                    <Notifications />
                  </PortalRoute>
                }
              />

              <Route
                path="/employee/notifications"
                element={
                  <PortalRoute roles={SHARED}>
                    <Notifications />
                  </PortalRoute>
                }
              />

              <Route
                path="/profile"
                element={
                  <PortalRoute roles={SHARED}>
                    <Profile />
                  </PortalRoute>
                }
              />

              {/* FALLBACK ROUTES */}

              <Route
                path="/404"
                element={<NotFound />}
              />

              <Route
                path="*"
                element={<Navigate to="/404" replace />}
              />

            </Routes>

          </AuthProvider>

        </NotificationProvider>

      </ThemeModeProvider>

    </Router>
  );
};

export default App;