import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  WrenchScrewdriverIcon,
  QueueListIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  UserIcon,
  ChartBarIcon,
  ArrowPathIcon,
  PlusCircleIcon,
  ExclamationTriangleIcon,
  DocumentTextIcon,
  ChatBubbleLeftRightIcon,
  UserGroupIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  ChevronDownIcon,
  TrashIcon,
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
const StatCard = ({ title, count, icon: Icon, color, subtitle, onClick }) => {
  const colorMap = {
    cyan: 'bg-cyan-500/10 text-cyan-400',
    emerald: 'bg-emerald-500/10 text-emerald-400',
    yellow: 'bg-yellow-500/10 text-yellow-400',
    indigo: 'bg-indigo-500/10 text-indigo-400',
    red: 'bg-red-500/10 text-red-400',
    purple: 'bg-purple-500/10 text-purple-400',
  };

  return (
    <div 
      onClick={onClick}
      className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 hover:bg-white/10 transition-all duration-300 group cursor-pointer"
    >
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
    purple: 'bg-purple-500/10 text-purple-400',
    yellow: 'bg-yellow-500/10 text-yellow-400',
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

// Ticket Row Component
const TicketRow = ({ ticket, onClick, onDelete }) => {
  return (
    <tr
      onClick={() => onClick(ticket.id)}
      className="hover:bg-white/5 transition-colors cursor-pointer"
    >
      <td className="px-4 py-3 text-sm text-cyan-400 font-mono font-medium">
        {getDisplayTicketId(ticket)}
      </td>
      <td className="px-4 py-3 text-sm text-white/80 font-medium max-w-[150px] truncate">
        {ticket.title}
      </td>
      <td className="px-4 py-3 text-sm text-white/50 hidden md:table-cell">
        {ticket.createdBy?.name || 'Unknown'}
      </td>
      <td className="px-4 py-3 text-sm text-white/50 hidden lg:table-cell">
        {ticket.category}
      </td>
      <td className="px-4 py-3 hidden sm:table-cell">
        <PriorityBadge priority={ticket.priority} />
      </td>
      <td className="px-4 py-3">
        <StatusBadge status={ticket.status} />
      </td>
      <td className="px-4 py-3 text-right">
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (onDelete) onDelete(ticket.id);
          }}
          className="p-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 rounded-lg transition-colors border border-transparent hover:border-red-500/30"
          title="Delete Ticket"
        >
          <TrashIcon className="w-4 h-4" />
        </button>
      </td>
    </tr>
  );
};

const SupportDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showNotification } = useNotification();

  const [loading, setLoading] = useState(true);
  const [tickets, setTickets] = useState([]);
  const [assignedTickets, setAssignedTickets] = useState([]);
  const [stats, setStats] = useState({
    assigned: 0,
    open: 0,
    resolved: 0,
    closed: 0,
    inProgress: 0,
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Get all tickets
      const allTickets = await ticketService.getAll();
      setTickets(allTickets);

      // Get tickets assigned ONLY to current engineer
      const assigned = allTickets.filter(t => t.assignedTo?.id === user?.id || String(t.assignedTo?.id) === String(user?.id));
      setAssignedTickets(assigned);

      const now = new Date();
      const todayStr = new Date().toISOString().split('T')[0];

      // Calculate stats specifically for the logged in engineer
      const activeAssigned = assigned.filter(t => t.status !== 'Resolved' && t.status !== 'Closed' && t.status !== 'RESOLVED' && t.status !== 'CLOSED').length;
      const inProgress = assigned.filter(t => t.status === 'In Progress' || t.status === 'IN_PROGRESS').length;
      const resolvedToday = assigned.filter(t => {
        const isRes = t.status === 'Resolved' || t.status === 'RESOLVED';
        if (!isRes) return false;
        const resDate = t.updatedAt ? new Date(t.updatedAt).toISOString().split('T')[0] : '';
        return resDate === todayStr;
      }).length;
      const overdue = assigned.filter(t => {
        const isNotDone = t.status !== 'Resolved' && t.status !== 'Closed' && t.status !== 'RESOLVED' && t.status !== 'CLOSED';
        return isNotDone && t.slaDueAt && new Date(t.slaDueAt) < now;
      }).length;

      setStats({
        assigned: activeAssigned,
        inProgress,
        resolvedToday,
        overdue,
        totalAssigned: assigned.length
      });
    } catch (err) {
      showNotification(err.message || 'Failed to fetch dashboard data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const getFilteredTickets = () => {
    let filtered = [...assignedTickets];

    if (searchTerm) {
      filtered = filtered.filter(ticket =>
        ticket.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ticket.id?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filterStatus !== 'all') {
      filtered = filtered.filter(ticket => ticket.status === filterStatus);
    }

    if (filterPriority !== 'all') {
      filtered = filtered.filter(ticket => ticket.priority === filterPriority);
    }

    return filtered;
  };

  const displayedTickets = getFilteredTickets();

  const handleTicketClick = (ticketId) => {
    navigate(`/tickets/${ticketId}`);
  };

  const handleAssignTicket = () => {
    navigate('/tickets/queue');
  };

  const handleViewAllTickets = () => {
    navigate('/tickets/my');
  };

  const handleDeleteTicket = async (ticketId) => {
    const targetTicket = assignedTickets.find(t => String(t.id) === String(ticketId));
    const displayNum = targetTicket ? getDisplayTicketId(targetTicket) : `#${ticketId}`;
    if (!window.confirm(`Are you sure you want to delete ticket ${displayNum}?`)) {
      return;
    }
    try {
      setLoading(true);
      await ticketService.delete(ticketId);
      showNotification(`Ticket ${displayNum} deleted successfully`, 'success');
      await fetchDashboardData(); // Refresh list
    } catch (err) {
      showNotification(err.message || 'Failed to delete ticket', 'error');
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-white/60">Loading engineer console...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-3">
            <WrenchScrewdriverIcon className="w-8 h-8 text-cyan-400" />
            Engineer Console: {user?.name || 'User'} 🛠️
          </h1>
          <p className="text-white/50 mt-1">
            Manage, triage, and resolve incoming IT support issues.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchDashboardData}
            className="flex items-center gap-2 px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white/60 hover:text-white hover:bg-white/10 transition-colors"
          >
            <ArrowPathIcon className="w-5 h-5" />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Assigned to Me"
          count={stats.assigned}
          icon={UserIcon}
          color="cyan"
          subtitle="Active assigned tickets"
          onClick={handleViewAllTickets}
        />
        <StatCard
          title="In Progress"
          count={stats.inProgress}
          icon={ClockIcon}
          color="indigo"
          subtitle="Currently working on"
          onClick={handleViewAllTickets}
        />
        <StatCard
          title="Resolved Today"
          count={stats.resolvedToday}
          icon={CheckCircleIcon}
          color="emerald"
          subtitle="Completed today"
          onClick={handleViewAllTickets}
        />
        <StatCard
          title="Overdue"
          count={stats.overdue}
          icon={ExclamationTriangleIcon}
          color="red"
          subtitle="Past SLA target"
          onClick={handleViewAllTickets}
        />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <QuickActionCard
          icon={UserIcon}
          title="My Assigned Tickets"
          description="View all tickets assigned to you"
          onClick={handleViewAllTickets}
          color="emerald"
        />
        <QuickActionCard
          icon={ChartBarIcon}
          title="Analytics Dashboard"
          description="View performance metrics and SLA compliance"
          onClick={() => navigate('/analytics')}
          color="indigo"
        />
        <QuickActionCard
          icon={DocumentTextIcon}
          title="Knowledge Base"
          description="Search verified solution articles"
          onClick={() => navigate('/knowledge-base')}
          color="purple"
        />
      </div>

      {/* Your Assigned Tickets Table */}
      <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-white/10">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <DocumentTextIcon className="w-5 h-5 text-cyan-400" />
                Your Assigned Queue
              </h2>
              <p className="text-xs text-white/30 mt-0.5">
                {assignedTickets.length} ticket{assignedTickets.length !== 1 ? 's' : ''} assigned to you
              </p>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              {/* Search */}
              <div className="relative flex-1 sm:flex-none">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                <input
                  type="text"
                  placeholder="Search tickets..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full sm:w-48 pl-9 pr-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/30 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-transparent"
                />
              </div>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center gap-2 px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white/60 hover:text-white hover:bg-white/10 transition-colors text-sm"
              >
                <FunnelIcon className="w-4 h-4" />
                <ChevronDownIcon className={`w-3 h-3 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
              </button>
              <button
                onClick={handleViewAllTickets}
                className="text-sm text-cyan-400 hover:text-cyan-300 font-medium transition-colors whitespace-nowrap"
              >
                View All
                <svg className="w-4 h-4 inline ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>

          {/* Filter Options */}
          {showFilters && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 pt-4 border-t border-white/10">
              <div>
                <label className="block text-sm font-medium text-white/60 mb-1.5">Status</label>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
                >
                  <option value="all" className="bg-[#111827]">All Status</option>
                  <option value="Open" className="bg-[#111827]">Open</option>
                  <option value="Assigned" className="bg-[#111827]">Assigned</option>
                  <option value="In Progress" className="bg-[#111827]">In Progress</option>
                  <option value="Resolved" className="bg-[#111827]">Resolved</option>
                  <option value="Closed" className="bg-[#111827]">Closed</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-white/60 mb-1.5">Priority</label>
                <select
                  value={filterPriority}
                  onChange={(e) => setFilterPriority(e.target.value)}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
                >
                  <option value="all" className="bg-[#111827]">All Priority</option>
                  <option value="Low" className="bg-[#111827]">Low</option>
                  <option value="Medium" className="bg-[#111827]">Medium</option>
                  <option value="High" className="bg-[#111827]">High</option>
                  <option value="Critical" className="bg-[#111827]">Critical</option>
                </select>
              </div>
            </div>
          )}
        </div>

        {displayedTickets.length === 0 ? (
          <div className="p-8 text-center">
            <DocumentTextIcon className="w-12 h-12 text-white/20 mx-auto mb-3" />
            <p className="text-white/60 font-medium">No tickets assigned to you</p>
            <p className="text-white/30 text-sm mt-1">
              {searchTerm || filterStatus !== 'all' || filterPriority !== 'all'
                ? 'Try adjusting your filters or search terms'
                : 'Check the open queue for tickets that need attention'}
            </p>
            <button
              onClick={handleAssignTicket}
              className="mt-4 px-4 py-2 bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-600 hover:to-emerald-600 text-white text-sm font-medium rounded-xl transition-all duration-300"
            >
              View Open Queue
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-white/5">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">Ticket ID</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">Title</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider hidden md:table-cell">Creator</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider hidden lg:table-cell">Category</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider hidden sm:table-cell">Priority</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-white/40 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {displayedTickets.map((ticket) => (
                  <TicketRow
                    key={ticket.id}
                    ticket={ticket}
                    onClick={handleTicketClick}
                    onDelete={handleDeleteTicket}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer Stats */}
        <div className="px-4 sm:px-6 py-3 border-t border-white/10 bg-white/5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/30">
            <div className="flex items-center gap-4">
              <span>Showing {displayedTickets.length} of {assignedTickets.length} assigned tickets</span>
              <span>•</span>
              <span>Open Queue: {stats.open}</span>
            </div>
            <div>
              Last updated: {new Date().toLocaleString()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SupportDashboard;