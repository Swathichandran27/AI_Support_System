import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  HomeIcon,
  TicketIcon,
  PlusCircleIcon,
  ChartBarIcon,
  ClockIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  DocumentTextIcon,
  ChatBubbleLeftRightIcon,
  QuestionMarkCircleIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { ticketService } from '../../services/ticketService';
import { getDisplayTicketId } from '../../utils/ticketUtils';

// Status Badge Component
const StatusBadge = ({ status }) => {
  const statusConfig = {
    Open: { color: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20', label: 'Open' },
    Assigned: { color: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20', label: 'Assigned' },
    'In Progress': { color: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20', label: 'In Progress' },
    Resolved: { color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', label: 'Resolved' },
    Closed: { color: 'bg-gray-500/10 text-gray-400 border-gray-500/20', label: 'Closed' },
  };

  const config = statusConfig[status] || statusConfig.Open;
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-medium border ${config.color}`}>
      {config.label}
    </span>
  );
};

// Priority Badge Component
const PriorityBadge = ({ priority }) => {
  const priorityConfig = {
    Low: { color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', label: 'Low' },
    Medium: { color: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20', label: 'Medium' },
    High: { color: 'bg-orange-500/10 text-orange-400 border-orange-500/20', label: 'High' },
    Critical: { color: 'bg-red-500/10 text-red-400 border-red-500/20', label: 'Critical' },
  };

  const config = priorityConfig[priority] || priorityConfig.Medium;
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-medium border ${config.color}`}>
      {config.label}
    </span>
  );
};

// Stat Card Component
const StatCard = ({ title, count, icon: Icon, color, subtitle }) => {
  const colorMap = {
    cyan: 'bg-cyan-500/10 text-cyan-400',
    emerald: 'bg-emerald-500/10 text-emerald-400',
    yellow: 'bg-yellow-500/10 text-yellow-400',
    indigo: 'bg-indigo-500/10 text-indigo-400',
  };

  return (
    <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 hover:bg-white/10 transition-all duration-300 group">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-white/50 font-medium">{title}</p>
          <p className="text-3xl font-bold text-white mt-1">{count}</p>
          {subtitle && (
            <p className="text-xs text-white/30 mt-1">{subtitle}</p>
          )}
        </div>
        <div className={`p-3 rounded-xl ${colorMap[color]} group-hover:scale-110 transition-transform duration-300`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
};

// Quick Action Card Component
const QuickActionCard = ({ icon: Icon, title, description, onClick, color }) => {
  const colorMap = {
    cyan: 'bg-cyan-500/10 text-cyan-400',
    emerald: 'bg-emerald-500/10 text-emerald-400',
    indigo: 'bg-indigo-500/10 text-indigo-400',
    blue: 'bg-blue-500/10 text-blue-400',
  };

  return (
    <div
      onClick={onClick}
      className="p-4 bg-white/5 border border-white/10 rounded-xl cursor-pointer hover:bg-white/10 transition-all duration-300 hover:translate-y-[-2px] group"
    >
      <div className="flex items-start gap-3">
        <div className={`p-2 rounded-lg ${colorMap[color]} group-hover:scale-110 transition-transform duration-300`}>
          <Icon className="w-5 h-5" />
        </div>
        <div className="flex-1">
          <h4 className="text-sm font-semibold text-white">{title}</h4>
          <p className="text-xs text-white/40 mt-0.5">{description}</p>
        </div>
      </div>
    </div>
  );
};

const EmployeeDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showNotification } = useNotification();

  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({
    counts: { Open: 0, Assigned: 0, 'In Progress': 0, Resolved: 0, Closed: 0 },
    recentTickets: [],
  });

  const normalizeStatus = (status) => {
    if (!status) return 'Open';
    const s = String(status).toUpperCase().replace(/[\s_]+/g, '');
    if (s === 'OPEN') return 'Open';
    if (s === 'ASSIGNED') return 'Assigned';
    if (s === 'INPROGRESS') return 'In Progress';
    if (s === 'RESOLVED') return 'Resolved';
    if (s === 'CLOSED') return 'Closed';
    return 'Open';
  };

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        setLoading(true);
        const tickets = await ticketService.getMyTickets();
        const counts = { Open: 0, Assigned: 0, 'In Progress': 0, Resolved: 0, Closed: 0 };
        tickets.forEach(ticket => {
          const key = normalizeStatus(ticket.status);
          counts[key] = (counts[key] || 0) + 1;
        });

        const recentTickets = [...tickets]
          .sort((a, b) => new Date(b.createdAt || b.createdDate || 0) - new Date(a.createdAt || a.createdDate || 0))
          .slice(0, 5);

        setSummary({ counts, recentTickets });
      } catch (err) {
        showNotification(err.message || 'Failed to fetch dashboard data', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchSummary();
  }, []);

  const { counts, recentTickets } = summary;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-white/60">Loading dashboard statistics...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Welcome Section */}
      <div className="mb-6">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">
              Hello, {user?.name || 'User'} 👋
            </h1>
            <p className="text-white/50 mt-1">
              Welcome back to AuraIT. Here is the current status of your submitted IT support requests.
            </p>
          </div>
          <button
            onClick={() => navigate('/tickets/create')}
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-600 hover:to-emerald-600 text-white font-semibold rounded-xl shadow-lg shadow-cyan-500/30 transition-all duration-300 hover:shadow-cyan-500/40"
          >
            <PlusCircleIcon className="w-5 h-5" />
            <span>New Ticket</span>
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Open Tickets"
          count={counts.Open || 0}
          icon={ExclamationTriangleIcon}
          color="cyan"
          subtitle="Waiting for response"
        />
        <StatCard
          title="Assigned"
          count={counts.Assigned || 0}
          icon={ClockIcon}
          color="indigo"
          subtitle="Being reviewed"
        />
        <StatCard
          title="In Progress"
          count={counts['In Progress'] || 0}
          icon={ChartBarIcon}
          color="yellow"
          subtitle="Active work"
        />
        <StatCard
          title="Resolved"
          count={counts.Resolved || 0}
          icon={CheckCircleIcon}
          color="emerald"
          subtitle="Completed"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Tickets Table */}
        <div className="lg:col-span-2">
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl overflow-hidden">
            <div className="p-4 sm:p-6 border-b border-white/10">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h2 className="text-lg font-semibold text-white">Recent Submitted Tickets</h2>
                  <p className="text-xs text-white/30 mt-0.5">Your latest support requests</p>
                </div>
                <button
                  onClick={() => navigate('/tickets/my')}
                  className="text-sm text-cyan-400 hover:text-cyan-300 font-medium transition-colors flex items-center gap-1"
                >
                  View All
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>

            {recentTickets?.length === 0 ? (
              <div className="p-8 text-center">
                <DocumentTextIcon className="w-12 h-12 text-white/20 mx-auto mb-3" />
                <p className="text-white/60 font-medium">No support tickets found</p>
                <p className="text-white/30 text-sm mt-1">Click 'New Ticket' to raise your first request</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-white/5">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">Ticket ID</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">Title</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider hidden sm:table-cell">Category</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider hidden md:table-cell">Priority</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {recentTickets?.slice(0, 5).map((ticket) => (
                      <tr
                        key={ticket.id}
                        onClick={() => navigate(`/tickets/${ticket.id}`)}
                        className="hover:bg-white/5 transition-colors cursor-pointer"
                      >
                        <td className="px-4 py-3 text-sm text-cyan-400 font-mono font-medium">
                          {getDisplayTicketId(ticket)}
                        </td>
                        <td className="px-4 py-3 text-sm text-white/80 font-medium max-w-[150px] truncate">
                          {ticket.title}
                        </td>
                        <td className="px-4 py-3 text-sm text-white/50 hidden sm:table-cell">
                          {ticket.category}
                        </td>
                        <td className="px-4 py-3 hidden md:table-cell">
                          <PriorityBadge priority={ticket.priority} />
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={ticket.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="lg:col-span-1">
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-4 sm:p-6">
            <h2 className="text-lg font-semibold text-white mb-4">Quick Actions</h2>
            
            <div className="space-y-3">
              <QuickActionCard
                icon={PlusCircleIcon}
                title="Create Support Ticket"
                description="File a new hardware, software, or network issue"
                onClick={() => navigate('/tickets/create')}
                color="cyan"
              />
              
              <QuickActionCard
                icon={TicketIcon}
                title="View My Tickets"
                description="Search, filter, and track all your tickets"
                onClick={() => navigate('/tickets/my')}
                color="emerald"
              />
              
              <QuickActionCard
                icon={ChatBubbleLeftRightIcon}
                title="AI Assistant"
                description="Chat with AuraAI for instant troubleshooting"
                onClick={() => navigate('/ai-assistant')}
                color="indigo"
              />
              
              <QuickActionCard
                icon={QuestionMarkCircleIcon}
                title="Help Center"
                description="Browse FAQs and documentation"
                onClick={() => navigate('/help')}
                color="blue"
              />
            </div>

            {/* AI Assistant Preview */}
            <div className="mt-6 p-4 rounded-xl border border-cyan-500/20 bg-cyan-500/5">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                <span className="text-xs font-semibold text-cyan-400 uppercase tracking-wider">AI Assistant Ready</span>
              </div>
              <p className="text-xs text-white/40">
                Need help? Chat with AuraAI to troubleshoot common IT problems instantly.
              </p>
              <button
                onClick={() => navigate('/ai-assistant')}
                className="mt-3 text-sm text-cyan-400 hover:text-cyan-300 font-medium transition-colors flex items-center gap-1"
              >
                Start Chat
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>

            {/* Quick Stats */}
            <div className="mt-4 p-3 rounded-xl bg-white/5 border border-white/5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-white/40">Total Tickets</span>
                <span className="text-white/80 font-semibold">
                  {Object.values(counts).reduce((a, b) => a + b, 0)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-8 pt-4 border-t border-white/5 text-center">
        <p className="text-xs text-white/20">
          © 2024 AuraIT Support System. All rights reserved.
        </p>
      </div>
    </div>
  );
};

export default EmployeeDashboard;