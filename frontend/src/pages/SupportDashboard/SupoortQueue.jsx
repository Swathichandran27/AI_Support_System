import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  QueueListIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  ChevronDownIcon,
  ArrowPathIcon,
  UserPlusIcon,
  CheckCircleIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  UserIcon,
  DocumentTextIcon,
  TagIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  XMarkIcon,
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
      className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-4 hover:bg-white/10 transition-all duration-300 group cursor-pointer"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-white/50 font-medium">{title}</p>
          <p className="text-2xl font-bold text-white mt-1">{count}</p>
          {subtitle && (
            <p className="text-[10px] text-white/30 mt-0.5">{subtitle}</p>
          )}
        </div>
        <div className={`p-2 rounded-xl ${colorMap[color]} group-hover:scale-110 transition-transform duration-300`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
};

// Ticket Row Component
const TicketRow = ({ ticket, onAssign, onView, isAssigned }) => {
  const [showActions, setShowActions] = useState(false);

  return (
    <tr 
      className="hover:bg-white/5 transition-colors group"
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-sm text-cyan-400 font-mono font-medium">{getDisplayTicketId(ticket)}</span>
          {ticket.priority === 'Critical' && (
            <ExclamationTriangleIcon className="w-4 h-4 text-red-400 animate-pulse" />
          )}
        </div>
      </td>
      <td className="px-4 py-3">
        <div>
          <p className="text-sm text-white/80 font-medium max-w-[200px] truncate">{ticket.title}</p>
          <p className="text-xs text-white/30 truncate max-w-[200px]">{ticket.description}</p>
        </div>
      </td>
      <td className="px-4 py-3 text-sm text-white/50 hidden md:table-cell">
        {ticket.createdBy?.name || 'Unknown'}
      </td>
      <td className="px-4 py-3 text-sm text-white/50 hidden lg:table-cell">
        {ticket.category || 'N/A'}
      </td>
      <td className="px-4 py-3 hidden sm:table-cell">
        <PriorityBadge priority={ticket.priority} />
      </td>
      <td className="px-4 py-3">
        <StatusBadge status={ticket.status} />
      </td>
      <td className="px-4 py-3">
        {showActions && (
          <div className="flex items-center gap-2">
            {!isAssigned ? (
              <button
                onClick={() => onAssign(ticket.id)}
                className="flex items-center gap-1 px-3 py-1.5 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-400 rounded-lg text-xs font-medium transition-colors whitespace-nowrap"
              >
                <UserPlusIcon className="w-3.5 h-3.5" />
                <span>Assign to Me</span>
              </button>
            ) : (
              <span className="text-xs text-emerald-400 flex items-center gap-1">
                <CheckCircleIcon className="w-3.5 h-3.5" />
                <span>Assigned to You</span>
              </span>
            )}
            <button
              onClick={() => onView(ticket.id)}
              className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-white/60 hover:text-white rounded-lg text-xs font-medium transition-colors whitespace-nowrap"
            >
              View
            </button>
          </div>
        )}
      </td>
    </tr>
  );
};

const SupportQueue = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showNotification } = useNotification();

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [showFilters, setShowFilters] = useState(false);
  const [sortField, setSortField] = useState('createdDate');
  const [sortOrder, setSortOrder] = useState('desc');
  const [assigning, setAssigning] = useState(null);

  const STATUSES = ['Open', 'Assigned', 'In Progress', 'Resolved', 'Closed'];
  const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const data = await ticketService.getAll();
      setTickets(data);
    } catch (err) {
      showNotification(err.message || 'Failed to fetch tickets', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAssignTicket = async (ticketId) => {
    setAssigning(ticketId);
    try {
      await ticketService.assign(ticketId, user.id);
      showNotification('Ticket assigned to you successfully!', 'success');
      fetchTickets(); // Refresh the list
    } catch (err) {
      showNotification(err.message || 'Failed to assign ticket', 'error');
    } finally {
      setAssigning(null);
    }
  };

  const handleViewTicket = (ticketId) => {
    navigate(`/tickets/${ticketId}`);
  };

  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const getFilteredAndSortedTickets = () => {
    let filtered = [...tickets];

    // Filter by search
    if (searchTerm) {
      filtered = filtered.filter(ticket =>
        ticket.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ticket.id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ticket.description?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filter by status
    if (filterStatus !== 'all') {
      filtered = filtered.filter(ticket => ticket.status === filterStatus);
    }

    // Filter by priority
    if (filterPriority !== 'all') {
      filtered = filtered.filter(ticket => ticket.priority === filterPriority);
    }

    // Sort
    filtered.sort((a, b) => {
      let fieldA = a[sortField] || '';
      let fieldB = b[sortField] || '';

      // Handle nested objects
      if (sortField === 'createdBy') {
        fieldA = a.createdBy?.name || '';
        fieldB = b.createdBy?.name || '';
      }

      if (typeof fieldA === 'string') {
        fieldA = fieldA.toLowerCase();
        fieldB = fieldB.toLowerCase();
      }

      if (fieldA < fieldB) return sortOrder === 'asc' ? -1 : 1;
      if (fieldA > fieldB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return filtered;
  };

  const displayedTickets = getFilteredAndSortedTickets();

  // Calculate stats
  const stats = {
    total: tickets.length,
    open: tickets.filter(t => t.status === 'Open').length,
    assigned: tickets.filter(t => t.status === 'Assigned').length,
    inProgress: tickets.filter(t => t.status === 'In Progress').length,
    critical: tickets.filter(t => t.priority === 'Critical').length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-white/60">Loading support queue...</p>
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
            <QueueListIcon className="w-8 h-8 text-cyan-400" />
            Support Queue
          </h1>
          <p className="text-white/50 mt-1">
            View and assign tickets from the support queue
          </p>
        </div>
        <button
          onClick={fetchTickets}
          className="flex items-center gap-2 px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white/60 hover:text-white hover:bg-white/10 transition-colors"
        >
          <ArrowPathIcon className="w-5 h-5" />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <StatCard
          title="Total Tickets"
          count={stats.total}
          icon={QueueListIcon}
          color="cyan"
          subtitle="In queue"
        />
        <StatCard
          title="Open"
          count={stats.open}
          icon={ClockIcon}
          color="yellow"
          subtitle="Awaiting assignment"
        />
        <StatCard
          title="Assigned"
          count={stats.assigned}
          icon={UserIcon}
          color="indigo"
          subtitle="Being worked on"
        />
        <StatCard
          title="Critical"
          count={stats.critical}
          icon={ExclamationTriangleIcon}
          color="red"
          subtitle="Urgent attention"
        />
      </div>

      {/* Search and Filters */}
      <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-4 mb-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
            <input
              type="text"
              placeholder="Search by ID, title, or description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-transparent"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white/60 hover:text-white hover:bg-white/10 transition-colors"
          >
            <FunnelIcon className="w-5 h-5" />
            <span>Filters</span>
            <ChevronDownIcon className={`w-4 h-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
          </button>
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
                {STATUSES.map(status => (
                  <option key={status} value={status} className="bg-[#111827]">{status}</option>
                ))}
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
                {PRIORITIES.map(priority => (
                  <option key={priority} value={priority} className="bg-[#111827]">{priority}</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Results Count */}
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-white/40">
          Showing {displayedTickets.length} ticket{displayedTickets.length !== 1 ? 's' : ''}
        </p>
        {(filterStatus !== 'all' || filterPriority !== 'all' || searchTerm) && (
          <button
            onClick={() => {
              setSearchTerm('');
              setFilterStatus('all');
              setFilterPriority('all');
            }}
            className="text-sm text-cyan-400 hover:text-cyan-300 transition-colors"
          >
            Clear all filters
          </button>
        )}
      </div>

      {/* Tickets Table */}
      {displayedTickets.length === 0 ? (
        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-12 text-center">
          <QueueListIcon className="w-16 h-16 text-white/20 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-white mb-2">No tickets in queue</h3>
          <p className="text-white/40 text-sm">
            {searchTerm || filterStatus !== 'all' || filterPriority !== 'all'
              ? 'Try adjusting your filters or search terms'
              : 'All tickets have been assigned or resolved. Great job!'}
          </p>
        </div>
      ) : (
        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-white/5">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider cursor-pointer hover:text-white/60 transition-colors" onClick={() => handleSort('id')}>
                    <div className="flex items-center gap-1">
                      Ticket ID
                      {sortField === 'id' && (
                        sortOrder === 'asc' ? <ArrowUpIcon className="w-3 h-3" /> : <ArrowDownIcon className="w-3 h-3" />
                      )}
                    </div>
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider cursor-pointer hover:text-white/60 transition-colors" onClick={() => handleSort('title')}>
                    <div className="flex items-center gap-1">
                      Title
                      {sortField === 'title' && (
                        sortOrder === 'asc' ? <ArrowUpIcon className="w-3 h-3" /> : <ArrowDownIcon className="w-3 h-3" />
                      )}
                    </div>
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider hidden md:table-cell cursor-pointer hover:text-white/60 transition-colors" onClick={() => handleSort('createdBy')}>
                    <div className="flex items-center gap-1">
                      Creator
                      {sortField === 'createdBy' && (
                        sortOrder === 'asc' ? <ArrowUpIcon className="w-3 h-3" /> : <ArrowDownIcon className="w-3 h-3" />
                      )}
                    </div>
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider hidden lg:table-cell cursor-pointer hover:text-white/60 transition-colors" onClick={() => handleSort('category')}>
                    <div className="flex items-center gap-1">
                      Category
                      {sortField === 'category' && (
                        sortOrder === 'asc' ? <ArrowUpIcon className="w-3 h-3" /> : <ArrowDownIcon className="w-3 h-3" />
                      )}
                    </div>
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider hidden sm:table-cell cursor-pointer hover:text-white/60 transition-colors" onClick={() => handleSort('priority')}>
                    <div className="flex items-center gap-1">
                      Priority
                      {sortField === 'priority' && (
                        sortOrder === 'asc' ? <ArrowUpIcon className="w-3 h-3" /> : <ArrowDownIcon className="w-3 h-3" />
                      )}
                    </div>
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider cursor-pointer hover:text-white/60 transition-colors" onClick={() => handleSort('status')}>
                    <div className="flex items-center gap-1">
                      Status
                      {sortField === 'status' && (
                        sortOrder === 'asc' ? <ArrowUpIcon className="w-3 h-3" /> : <ArrowDownIcon className="w-3 h-3" />
                      )}
                    </div>
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {displayedTickets.map((ticket) => {
                  const isAssigned = ticket.assignedTo?.id === user.id;
                  return (
                    <TicketRow
                      key={ticket.id}
                      ticket={ticket}
                      onAssign={handleAssignTicket}
                      onView={handleViewTicket}
                      isAssigned={isAssigned}
                      assigning={assigning === ticket.id}
                    />
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Footer Stats */}
          <div className="px-4 sm:px-6 py-3 border-t border-white/10 bg-white/5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/30">
              <div className="flex items-center gap-4">
                <span>Total: {tickets.length} tickets</span>
                <span>•</span>
                <span>Showing: {displayedTickets.length}</span>
                <span>•</span>
                <span className="text-cyan-400">Open: {stats.open}</span>
              </div>
              <div>
                Last updated: {new Date().toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SupportQueue;