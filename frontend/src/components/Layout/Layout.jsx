import React, { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import {
  HomeIcon,
  ComputerDesktopIcon,
  TicketIcon,
  PlusCircleIcon,
  UserGroupIcon,
  ArrowRightOnRectangleIcon,
  BellIcon,
  MagnifyingGlassIcon,
  Bars3Icon,
  QueueListIcon,
  ChartBarIcon,
  WrenchScrewdriverIcon,
  UserCircleIcon,
  BookOpenIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';

import { notificationService } from '../../services/notificationService';

const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { showNotification } = useNotification();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Role-based navigation
  const getNavigation = () => {
    const isSupportEngineer = user?.role === 'Support Engineer';
    
    if (isSupportEngineer) {
      return [
        { name: 'Dashboard', icon: WrenchScrewdriverIcon, href: '/support-dashboard' },
        { name: 'My Tickets', icon: TicketIcon, href: '/tickets/my' },
        { name: 'Notifications', icon: BellIcon, href: '/notifications' },
        { name: 'Knowledge Base', icon: BookOpenIcon, href: '/knowledge-base' },
        { name: 'Analytics', icon: ChartBarIcon, href: '/analytics' },
        { name: 'Profile', icon: UserCircleIcon, href: '/profile' },
      ];
    }
    
    // Employee navigation (EXACTLY AS BEFORE)
    return [
      { name: 'Dashboard', icon: HomeIcon, href: '/dashboard' },
      { name: 'My Tickets', icon: TicketIcon, href: '/tickets/my' },
      { name: 'Create Ticket', icon: PlusCircleIcon, href: '/tickets/create' },
      { name: 'My Devices', icon: ComputerDesktopIcon, href: '/devices' },
      { name: 'Notifications', icon: BellIcon, href: '/notifications' },
      { name: 'Profile', icon: UserCircleIcon, href: '/profile' },
    ];
  };

  const navigation = getNavigation();

  const handleLogout = () => {
    logout();
    navigate('/login');
    showNotification('Logged out successfully', 'info');
  };

  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);

  const isActive = (path) => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  return (
    <div className="min-h-screen bg-[#111827]">
      {/* Sidebar */}
      <>
        {/* Mobile overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Sidebar */}
        <div
          className={`fixed top-0 left-0 h-full w-72 bg-[#111827]/95 backdrop-blur-xl border-r border-white/10 z-50 transform transition-transform duration-300 ease-in-out ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          } lg:translate-x-0`}
        >
          <div className="flex flex-col h-full">
            {/* Brand */}
            <div className="p-6 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-emerald-500 flex items-center justify-center shadow-lg shadow-cyan-500/30">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <div>
                  <h1 className="text-xl font-bold text-white">AuraIT</h1>
                  <p className="text-xs text-white/30">
                    {user?.role === 'Support Engineer' ? 'Support Console' : 'Support Operations'}
                  </p>
                </div>
              </div>
            </div>

            {/* User Role Badge */}
            <div className="px-4 py-2">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-white/5 rounded-full">
                <span className="text-xs font-medium text-white/60">Role:</span>
                <span className={`text-xs font-semibold ${
                  user?.role === 'Support Engineer' ? 'text-indigo-400' : 'text-cyan-400'
                }`}>
                  {user?.role || 'Employee'}
                </span>
                {user?.role === 'Support Engineer' && (
                  <span className="ml-auto text-[10px] px-2 py-0.5 bg-indigo-500/20 text-indigo-400 rounded-full border border-indigo-500/20">
                    Elevated Access
                  </span>
                )}
              </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
              {navigation.map((item) => (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
                    isActive(item.href)
                      ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                      : 'text-white/60 hover:text-white hover:bg-white/10'
                  }`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <item.icon className={`w-5 h-5 ${isActive(item.href) ? 'text-cyan-400' : 'group-hover:scale-110 transition-transform'}`} />
                  <span className="font-medium">{item.name}</span>
                  {isActive(item.href) && (
                    <div className="ml-auto w-1.5 h-1.5 rounded-full bg-cyan-400" />
                  )}
                </Link>
              ))}
            </nav>

            {/* User Profile */}
            <div className="p-4 border-t border-white/10">
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/5">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-500 to-emerald-500 flex items-center justify-center">
                  <span className="text-white font-semibold text-sm">
                    {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{user?.name || 'User'}</p>
                  <p className="text-xs text-white/40">{user?.role || 'Employee'}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-lg hover:bg-white/10 transition-colors"
                  title="Logout"
                >
                  <ArrowRightOnRectangleIcon className="w-4 h-4 text-white/40 hover:text-white/60" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </>

      {/* Main Content */}
      <div className="lg:ml-72">
        {/* Navbar */}
        <nav className="sticky top-0 z-30 bg-[#111827]/80 backdrop-blur-xl border-b border-white/10">
          <div className="flex items-center justify-between px-4 sm:px-6 py-3">
            <div className="flex items-center gap-4">
              <button
                onClick={toggleSidebar}
                className="p-2 rounded-lg hover:bg-white/10 transition-colors lg:hidden"
                aria-label="Toggle sidebar"
              >
                <Bars3Icon className="w-6 h-6 text-white/60" />
              </button>
              <div className="relative hidden sm:block">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                <input
                  type="text"
                  placeholder="Search tickets..."
                  className="w-64 pl-9 pr-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/30 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-transparent"
                />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate('/notifications')}
                className="p-2 rounded-lg hover:bg-white/10 transition-colors flex items-center gap-1.5"
                title="Notifications"
              >
                <BellIcon className="w-5 h-5 text-white/60 hover:text-white/80" />
              </button>
              <div className="hidden sm:flex items-center gap-3">
                <div className="w-px h-6 bg-white/10" />
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-white/10 transition-colors text-white/60 hover:text-white/80 text-sm"
                >
                  <ArrowRightOnRectangleIcon className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
              <button className="flex items-center gap-2 p-2 rounded-lg hover:bg-white/10 transition-colors">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-emerald-500 flex items-center justify-center">
                  <span className="text-white font-semibold text-xs">
                    {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                  </span>
                </div>
              </button>
            </div>
          </div>
        </nav>

        {/* Page Content */}
        <div className="p-4 sm:p-6">
          {children}
        </div>
      </div>
    </div>
  );
};

export default Layout;