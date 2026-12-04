// import React from 'react';
// import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
// import { ThemeModeProvider } from './context/ThemeModeContext';
// import { AuthProvider, useAuth } from './context/AuthContext';
// import { NotificationProvider } from './context/NotificationContext';


// import Login from './pages/Login/Login';
// import Register from './pages/Register/Register';
// import EmployeeDashboard from './pages/EmployeeDashboard/EmployeeDashboard';
// import SupportDashboard from './pages/SupportDashboard/SupportDashboard';
// import CreateTicket from './pages/CreateTicket/CreateTicket';
// import MyTickets from './pages/MyTickets/MyTickets';
// import TicketDetails from './pages/TicketDetails/TicketDetails';
// import Profile from './pages/Profile/Profile';
// import Analytics from './pages/Analytics/Analytics';
// import NotFound from './pages/NotFound/NotFound';


// import ProtectedRoute from './components/ProtectedRoute/ProtectedRoute';


// const DashboardRedirect = () => {
//   const { user } = useAuth();

//   if (!user) {
//     return <Navigate to="/login" replace />;
//   }

//   return user.role === 'Support Engineer' ? (
//     <SupportDashboard />
//   ) : (
//     <EmployeeDashboard />
//   );
// };


// const PageWithProtection = ({ children, allowedRoles }) => {
//   return (
//     <ProtectedRoute allowedRoles={allowedRoles}>
//       {children}
//     </ProtectedRoute>
//   );
// };

// const App = () => {
//   return (
//     <Router>
//       <ThemeModeProvider>
//         <NotificationProvider>
//           <AuthProvider>
//             <Routes>
          
//               <Route path="/login" element={<Login />} />
//               <Route path="/register" element={<Register />} />

            
//               <Route path="/" element={<DashboardRedirect />} />
//               <Route path="/dashboard" element={<DashboardRedirect />} />

//               <Route
//                 path="/tickets/create"
//                 element={
//                   <PageWithProtection allowedRoles={['Employee']}>
//                     <CreateTicket />
//                   </PageWithProtection>
//                 }
//               />

             
//               <Route
//                 path="/tickets/my"
//                 element={
//                   <PageWithProtection allowedRoles={['Employee', 'Support Engineer']}>
//                     <MyTickets />
//                   </PageWithProtection>
//                 }
//               />

//               <Route
//                 path="/tickets/:id"
//                 element={
//                   <PageWithProtection allowedRoles={['Employee', 'Support Engineer']}>
//                     <TicketDetails />
//                   </PageWithProtection>
//                 }
//               />

//               <Route
//                 path="/profile"
//                 element={
//                   <PageWithProtection allowedRoles={['Employee', 'Support Engineer']}>
//                     <Profile />
//                   </PageWithProtection>
//                 }
//               />

//               <Route
//                 path="/analytics"
//                 element={
//                   <PageWithProtection allowedRoles={['Support Engineer']}>
//                     <Analytics />
//                   </PageWithProtection>
//                 }
//               />

//               <Route path="/404" element={<NotFound />} />
//               <Route path="*" element={<Navigate to="/404" replace />} />
//             </Routes>
//           </AuthProvider>
//         </NotificationProvider>
//       </ThemeModeProvider>
//     </Router>
//   );
// };

// export default App;

import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeModeProvider } from './context/ThemeModeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';

import Login from './pages/Login/Login';
import Register from './pages/Register/Register';
import EmployeeDashboard from './pages/EmployeeDashboard/EmployeeDashboard';
import SupportDashboard from './pages/SupportDashboard/SupportDashboard';
import MyTickets from './pages/MyTickets/MyTickets';
import CreateTicket from './pages/CreateTicket/CreateTicket';
import TicketDetails from './pages/TicketDetails/TicketDetails';
import TeamOverview from './pages/TeamOverview/TeamOverview';
import NotFound from './pages/NotFound/NotFound';

import ProtectedRoute from './components/ProtectedRoute/ProtectedRoute';
import Layout from './components/Layout/Layout';
import SupportQueue from './pages/SupportDashboard/SupoortQueue';
import Analytics from './pages/Analytics/Analytics';
import Profile from './pages/Profile/Profile';
import Notifications from './pages/Notifications/Notifications';
import KnowledgeBase from './pages/KnowledgeBase/KnowledgeBase';

// Dashboard Redirect Component - Fixed
const DashboardRedirect = () => {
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

  // Redirect based on role
  if (user.role === 'Support Engineer') {
    return <Navigate to="/support-dashboard" replace />;
  }
  
  // Default to employee dashboard
  return <Navigate to="/dashboard" replace />;
};

const App = () => {
  return (
    <Router>
      <ThemeModeProvider>
        <NotificationProvider>
          <AuthProvider>
            <Routes>
              {/* Public Routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              {/* Root Redirect - This handles / path */}
              <Route path="/" element={<DashboardRedirect />} />

              {/* Employee Routes */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['Employee']}>
                    <Layout>
                      <EmployeeDashboard />
                    </Layout>
                  </ProtectedRoute>
                }
              />

              {/* Support Engineer Routes */}
              <Route
                path="/support-dashboard"
                element={
                  <ProtectedRoute allowedRoles={['Support Engineer']}>
                    <Layout>
                      <SupportDashboard />
                    </Layout>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/tickets/queue"
                element={
                  <ProtectedRoute allowedRoles={['Support Engineer']}>
                    <Layout>
                      <SupportQueue/>
                      <div className="text-white">Support Queue - Coming Soon</div>
                    </Layout>
                  </ProtectedRoute>
                }
              />

              {/* Shared Routes - Both Employee and Support Engineer can access */}
              <Route
                path="/tickets/my"
                element={
                  <ProtectedRoute allowedRoles={['Employee', 'Support Engineer']}>
                    <Layout>
                      <MyTickets />
                    </Layout>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/tickets/create"
                element={
                  <ProtectedRoute allowedRoles={['Employee']}>
                    <Layout>
                      <CreateTicket />
                    </Layout>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/tickets/:id"
                element={
                  <ProtectedRoute allowedRoles={['Employee', 'Support Engineer']}>
                    <Layout>
                      <TicketDetails />
                    </Layout>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/notifications"
                element={
                  <ProtectedRoute allowedRoles={['Employee', 'Support Engineer']}>
                    <Layout>
                      <Notifications />
                    </Layout>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/employee/notifications"
                element={
                  <ProtectedRoute allowedRoles={['Employee', 'Support Engineer']}>
                    <Layout>
                      <Notifications />
                    </Layout>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/knowledge-base"
                element={
                  <ProtectedRoute allowedRoles={['Support Engineer']}>
                    <Layout>
                      <KnowledgeBase />
                    </Layout>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/analytics"
                element={
                  <ProtectedRoute allowedRoles={['Support Engineer']}>
                    <Layout>
                      <Analytics/>
                    </Layout>
                  </ProtectedRoute>
                }
              />

                <Route
  path="/profile"
  element={
    <ProtectedRoute allowedRoles={['Employee', 'Support Engineer']}>
      <Layout>
         <Profile/>
      </Layout>
    </ProtectedRoute>
  }
/>
              {/* 404 Not Found */}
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