import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeModeProvider } from './context/ThemeModeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import Layout from './components/Layout/Layout';
import ProtectedRoute from './components/ProtectedRoute/ProtectedRoute';

// Pages
import Login from './pages/Login/Login';
import Register from './pages/Register/Register';
import EmployeeDashboard from './pages/EmployeeDashboard/EmployeeDashboard';
import SupportDashboard from './pages/SupportDashboard/SupportDashboard';
import CreateTicket from './pages/CreateTicket/CreateTicket';
import MyTickets from './pages/MyTickets/MyTickets';
import TicketDetails from './pages/TicketDetails/TicketDetails';
import Profile from './pages/Profile/Profile';
import Analytics from './pages/Analytics/Analytics';
import NotFound from './pages/NotFound/NotFound';

// Redirect controller that switches between Employee and Support dashboards
const DashboardRedirect = () => {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return user.role === 'Support Engineer' ? (
    <Layout>
      <SupportDashboard />
    </Layout>
  ) : (
    <Layout>
      <EmployeeDashboard />
    </Layout>
  );
};

// Route wrapper that handles rendering inside the Layout for standard pages
const PageWithLayout = ({ children, allowedRoles }) => {
  return (
    <ProtectedRoute allowedRoles={allowedRoles}>
      <Layout>{children}</Layout>
    </ProtectedRoute>
  );
};

const App = () => {
  return (
    <Router>
      <ThemeModeProvider>
        <NotificationProvider>
          <AuthProvider>
            <Routes>
              {/* Public routes (Redirect to dashboard if already logged in) */}
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              {/* Dashboard redirects */}
              <Route path="/" element={<DashboardRedirect />} />
              <Route path="/dashboard" element={<DashboardRedirect />} />

              {/* Employee only routes */}
              <Route
                path="/tickets/create"
                element={
                  <PageWithLayout allowedRoles={['Employee']}>
                    <CreateTicket />
                  </PageWithLayout>
                }
              />

              {/* Shared protected routes */}
              <Route
                path="/tickets/my"
                element={
                  <PageWithLayout allowedRoles={['Employee', 'Support Engineer']}>
                    <MyTickets />
                  </PageWithLayout>
                }
              />
              <Route
                path="/tickets/:id"
                element={
                  <PageWithLayout allowedRoles={['Employee', 'Support Engineer']}>
                    <TicketDetails />
                  </PageWithLayout>
                }
              />
              <Route
                path="/profile"
                element={
                  <PageWithLayout allowedRoles={['Employee', 'Support Engineer']}>
                    <Profile />
                  </PageWithLayout>
                }
              />

              <Route
                path="/analytics"
                element={
                  <PageWithLayout allowedRoles={['Support Engineer']}>
                    <Analytics />
                  </PageWithLayout>
                }
              />

              {/* 404 Pages */}
              <Route path="/404" element={<NotFound />} />
              <Route path="*" element={<Navigate to="/404" replace />} />
            </Routes>
          </AuthProvider>
        </NotificationProvider>
      </ThemeModeProvider>
    </Router>
  );
};

export default App;
