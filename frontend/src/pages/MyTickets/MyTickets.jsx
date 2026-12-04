import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  TicketIcon,
  FunnelIcon,
  MagnifyingGlassIcon,
  PlusCircleIcon,
  ChevronDownIcon,
  ArrowPathIcon,
  DocumentArrowDownIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { ticketService } from '../../services/ticketService';
import { getDisplayTicketId, getDisplayTicketIdById } from '../../utils/ticketUtils';

// Status Badge Component
const StatusBadge = ({ status }) => {
  const s = (status || '').toLowerCase().replace(/_/g, '').replace(/\s+/g, '');
  const statusConfig = {
    open: { color: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20', label: 'Open' },
    assigned: { color: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20', label: 'Assigned' },
    inprogress: { color: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20', label: 'In Progress' },
    resolved: { color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', label: 'Resolved' },
    closed: { color: 'bg-gray-500/10 text-gray-400 border-gray-500/20', label: 'Closed' },
  };

  const config = statusConfig[s] || statusConfig.open;
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-medium border ${config.color}`}>
      {config.label}
    </span>
  );
};

// Priority Badge Component
const PriorityBadge = ({ priority }) => {
  const p = (priority || '').toLowerCase();
  const priorityConfig = {
    low: { color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', label: 'Low' },
    medium: { color: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20', label: 'Medium' },
    high: { color: 'bg-orange-500/10 text-orange-400 border-orange-500/20', label: 'High' },
    critical: { color: 'bg-red-500/10 text-red-400 border-red-500/20', label: 'Critical' },
  };

  const config = priorityConfig[p] || priorityConfig.medium;
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-medium border ${config.color}`}>
      {config.label}
    </span>
  );
};

// Status Filter Button Component
const StatusFilterButton = ({ status, count, active, onClick }) => {
  const statusColors = {
    all: 'bg-white/5 text-white/60 hover:text-white hover:bg-white/10',
    open: 'bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20',
    assigned: 'bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20',
    inProgress: 'bg-yellow-500/10 text-yellow-400 hover:bg-yellow-500/20',
    resolved: 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20',
    closed: 'bg-gray-500/10 text-gray-400 hover:bg-gray-500/20',
  };

  const activeColors = {
    all: 'bg-white/20 text-white',
    open: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
    assigned: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
    inProgress: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
    resolved: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    closed: 'bg-gray-500/20 text-gray-300 border-gray-500/30',
  };

  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
        active ? activeColors[status] : statusColors[status]
      } border ${active ? 'border-white/20' : 'border-transparent'}`}
    >
      <span className="capitalize">{status === 'all' ? 'All' : status}</span>
      {count > 0 && (
        <span className={`ml-2 text-xs ${active ? 'text-white/70' : 'text-white/30'}`}>
          ({count})
        </span>
      )}
    </button>
  );
};

const MyTickets = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showNotification } = useNotification();

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [showFilters, setShowFilters] = useState(false);
  const [expandedMasters, setExpandedMasters] = useState({});

  const CATEGORIES = ['Hardware', 'Software', 'Network', 'Security', 'Other'];
  const STATUSES = ['open', 'assigned', 'inProgress', 'resolved', 'closed'];
  const PRIORITIES = ['low', 'medium', 'high', 'critical'];

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      let data = [];
      const isSupport = user?.role === 'Support Engineer' || user?.role === 'SUPPORT' || user?.role === 'ROLE_SUPPORT';
      if (isSupport) {
        // Support Engineers see ONLY tickets assigned to them
        const allTickets = await ticketService.getAll();
        data = allTickets.filter(t => t.assignedTo?.id === user?.id || String(t.assignedTo?.id) === String(user?.id));
      } else {
        // Employees see ONLY their own submitted tickets (EXACTLY AS BEFORE)
        data = await ticketService.getMyTickets();
      }
      setTickets(data);
    } catch (err) {
      showNotification(err.message || 'Failed to fetch tickets list', 'error');
    } finally {
      setLoading(false);
    }
  };

  const normalizeStatusKey = (status) => {
    if (!status) return 'open';
    const s = String(status).toUpperCase().replace(/[\s_]+/g, '');
    if (s === 'OPEN') return 'open';
    if (s === 'ASSIGNED') return 'assigned';
    if (s === 'INPROGRESS') return 'inProgress';
    if (s === 'RESOLVED') return 'resolved';
    if (s === 'CLOSED') return 'closed';
    return 'open';
  };

  // Filter tickets
  const getDisplayedTickets = () => {
    let filtered = [...tickets];

    // Apply search
    if (searchTerm) {
      filtered = filtered.filter(ticket =>
        ticket.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        String(ticket.id).toLowerCase().includes(searchTerm.toLowerCase()) ||
        getDisplayTicketId(ticket).toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Apply status filter
    if (filterStatus !== 'all') {
      filtered = filtered.filter(ticket => normalizeStatusKey(ticket.status) === filterStatus);
    }

    // Apply priority filter
    if (filterPriority !== 'all') {
      filtered = filtered.filter(ticket => (ticket.priority || '').toLowerCase() === filterPriority.toLowerCase());
    }

    return filtered;
  };

  const handleDeleteTicket = async (e, id) => {
    e.stopPropagation(); // Prevent row click navigation
    const targetTicket = tickets.find(t => String(t.id) === String(id));
    const displayNum = targetTicket ? getDisplayTicketId(targetTicket) : `#${id}`;
    if (!window.confirm(`Are you sure you want to delete ticket ${displayNum}?`)) {
      return;
    }
    
    try {
      setLoading(true);
      await ticketService.delete(id);
      showNotification(`Ticket ${displayNum} deleted successfully`, 'success');
      await fetchTickets(); // Refresh list
    } catch (err) {
      showNotification(err.message || 'Failed to delete ticket', 'error');
      setLoading(false);
    }
  };

  const displayedTickets = getDisplayedTickets();

  // Get counts for status filters
  const getStatusCounts = () => {
    const counts = { all: tickets.length, open: 0, assigned: 0, inProgress: 0, resolved: 0, closed: 0 };
    tickets.forEach(ticket => {
      const key = normalizeStatusKey(ticket.status);
      if (counts[key] !== undefined) {
        counts[key]++;
      }
    });
    return counts;
  };

  const statusCounts = getStatusCounts();

  const handleExportCSV = () => {
    const headers = ['ID', 'Title', 'Category', 'Priority', 'Status', 'Created Date'];
    const rows = displayedTickets.map((t) => [
      t.id,
      `"${(t.title || '').replace(/"/g, '""')}"`,
      t.category,
      t.priority,
      t.status,
      t.createdDate ? new Date(t.createdDate).toLocaleDateString() : '',
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `my_tickets_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showNotification(`Exported ${displayedTickets.length} tickets to CSV`, 'success');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#111827] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-white/60">Retrieving your support tickets...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#111827] p-4 sm:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-3">
              <TicketIcon className="w-8 h-8 text-cyan-400" />
              My Support Tickets
            </h1>
            <p className="text-white/50 mt-1">
              Track the status and resolution notes of your filed tickets.
            </p>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              onClick={handleExportCSV}
              disabled={displayedTickets.length === 0}
              className="flex items-center gap-2 px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white/60 hover:text-white hover:bg-white/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <DocumentArrowDownIcon className="w-5 h-5" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>
            <button
              onClick={() => navigate('/tickets/create')}
              className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-600 hover:to-emerald-600 text-white font-semibold rounded-xl shadow-lg shadow-cyan-500/30 transition-all duration-300 hover:shadow-cyan-500/40 whitespace-nowrap"
            >
              <PlusCircleIcon className="w-5 h-5" />
              <span>New Ticket</span>
            </button>
          </div>
        </div>

        {/* Status Filter Bar */}
        <div className="flex flex-wrap gap-2 mb-4">
          <StatusFilterButton
            status="all"
            count={statusCounts.all}
            active={filterStatus === 'all'}
            onClick={() => setFilterStatus('all')}
          />
          {STATUSES.map(status => (
            <StatusFilterButton
              key={status}
              status={status}
              count={statusCounts[status] || 0}
              active={filterStatus === status}
              onClick={() => setFilterStatus(status)}
            />
          ))}
        </div>

        {/* Search and Filters */}
        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-4 mb-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
              <input
                type="text"
                placeholder="Search by title or ticket ID..."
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
            <button
              onClick={fetchTickets}
              className="flex items-center gap-2 px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white/60 hover:text-white hover:bg-white/10 transition-colors"
            >
              <ArrowPathIcon className="w-5 h-5" />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>

          {/* Filter Options */}
          {showFilters && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 pt-4 border-t border-white/10">
              <div>
                <label className="block text-sm font-medium text-white/60 mb-1.5">Priority</label>
                <select
                  value={filterPriority}
                  onChange={(e) => setFilterPriority(e.target.value)}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
                >
                  <option value="all" className="bg-[#111827]">All Priorities</option>
                  {PRIORITIES.map(priority => (
                    <option key={priority} value={priority} className="bg-[#111827] capitalize">
                      {priority}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-white/60 mb-1.5">Category</label>
                <select
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
                >
                  <option value="all" className="bg-[#111827]">All Categories</option>
                  {CATEGORIES.map(category => (
                    <option key={category} value={category} className="bg-[#111827]">
                      {category}
                    </option>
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
          {filterStatus !== 'all' && (
            <button
              onClick={() => setFilterStatus('all')}
              className="text-sm text-cyan-400 hover:text-cyan-300 transition-colors"
            >
              Clear filters
            </button>
          )}
        </div>

        {/* Tickets Table */}
        {displayedTickets.length === 0 ? (
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-12 text-center">
            <TicketIcon className="w-16 h-16 text-white/20 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">No tickets found</h3>
            <p className="text-white/40 text-sm">
              {searchTerm || filterStatus !== 'all' || filterPriority !== 'all'
                ? 'Try adjusting your filters or search terms'
                : 'You haven\'t created any tickets yet. Click "New Ticket" to get started'}
            </p>
          </div>
        ) : (
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-white/5">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">Ticket ID</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">Title</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider hidden sm:table-cell">Category</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider hidden md:table-cell">Priority</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider hidden lg:table-cell">SLA Target</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider hidden xl:table-cell">AI Conf / Review</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-white/40 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {displayedTickets.map((ticket) => {
                    const isMaster = ticket.isMasterIncident || (ticket.affectedUsersCount && ticket.affectedUsersCount > 1);
                    const childDuplicates = displayedTickets.filter(t => t.isDuplicate && t.duplicateOfTicketId === ticket.id);
                    const isExpanded = expandedMasters[ticket.id];
                    const isOverdue = ticket.slaDueAt && new Date(ticket.slaDueAt) < new Date() && ticket.status?.toLowerCase() !== 'resolved' && ticket.status?.toLowerCase() !== 'closed';

                    return (
                      <React.Fragment key={ticket.id}>
                        <tr
                          onClick={() => navigate(`/tickets/${ticket.id}`)}
                          className={`hover:bg-white/5 transition-colors cursor-pointer ${isMaster ? 'bg-amber-500/5' : ''}`}
                        >
                          <td className="px-4 py-3 text-sm text-cyan-400 font-mono font-medium flex items-center gap-2">
                            {childDuplicates.length > 0 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setExpandedMasters(prev => ({ ...prev, [ticket.id]: !prev[ticket.id] }));
                                }}
                                className="text-white/60 hover:text-white p-0.5 rounded"
                              >
                                {isExpanded ? '▼' : '▶'}
                              </button>
                            )}
                            {getDisplayTicketId(ticket)}
                          </td>
                          <td className="px-4 py-3 text-sm text-white/80 font-medium max-w-[240px]">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="truncate font-semibold">{ticket.title}</span>
                              {ticket.assignedTo && (
                                <span className="w-full text-xs text-emerald-400/90 font-mono flex items-center gap-1 mt-0.5">
                                  👤 Assigned to: <strong className="text-emerald-300 font-semibold">{ticket.assignedTo.name}</strong>
                                </span>
                              )}
                              {isMaster && (
                                <span className="bg-red-500/20 text-red-300 text-[11px] px-2 py-0.5 rounded-full font-bold border border-red-500/30">
                                  🔥 Master ({ticket.affectedUsersCount || (childDuplicates.length + 1)} affected)
                                </span>
                              )}
                              {isOverdue && (
                                <span className="bg-red-600/30 text-red-300 border border-red-500/50 text-[10px] px-2 py-0.5 rounded-full font-extrabold animate-pulse">
                                  ⏰ OVERDUE
                                </span>
                              )}
                            </div>
                            {ticket.isDuplicate && (
                              <div className="text-xs text-amber-400 mt-1 flex flex-col gap-0.5">
                                <span className="font-semibold">⚠️ Duplicate of {getDisplayTicketIdById(ticket.duplicateOfTicketId, tickets)}</span>
                                {ticket.duplicateReasoning && (
                                  <span className="text-[11px] text-amber-300/80 italic font-normal">{ticket.duplicateReasoning}</span>
                                )}
                              </div>
                            )}
                            {!ticket.isDuplicate && ticket.possibleDuplicateOfTicketId && (
                              <div className="text-xs text-yellow-400 mt-1 flex flex-col gap-0.5">
                                <span className="font-semibold">🔍 Possible Dup of {getDisplayTicketIdById(ticket.possibleDuplicateOfTicketId, tickets)}</span>
                                {ticket.duplicateReasoning && (
                                  <span className="text-[11px] text-yellow-300/80 italic font-normal">{ticket.duplicateReasoning}</span>
                                )}
                              </div>
                            )}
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
                          <td className="px-4 py-3 text-xs hidden lg:table-cell">
                            {ticket.slaDueAt ? (
                              <div className="flex flex-col">
                                <span className={isOverdue ? 'text-red-400 font-bold' : 'text-cyan-300'}>
                                  {new Date(ticket.slaDueAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                </span>
                                {isOverdue ? (
                                  <span className="text-[10px] text-red-400 font-extrabold uppercase">⏰ Overdue</span>
                                ) : (
                                  <span className="text-[10px] text-white/30 uppercase">SLA Target</span>
                                )}
                              </div>
                            ) : (
                              <span className="text-white/30">N/A</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs hidden xl:table-cell">
                            <div className="flex flex-col gap-1 items-start">
                              {ticket.classificationConfidence !== null && ticket.classificationConfidence !== undefined ? (
                                <span className="text-emerald-400 font-mono text-[11px]">
                                  🧠 {(ticket.classificationConfidence * 100).toFixed(0)}% Conf
                                </span>
                              ) : (
                                <span className="text-white/30 text-[11px]">AI Analyzed</span>
                              )}
                              {ticket.needsHumanReview && (
                                <span className="bg-orange-500/20 text-orange-300 border border-orange-500/30 text-[10px] px-2 py-0.5 rounded font-bold">
                                  🔍 Review Needed
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={(e) => handleDeleteTicket(e, ticket.id)}
                              className="p-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 rounded-lg transition-colors border border-transparent hover:border-red-500/30"
                              title="Delete Ticket"
                            >
                              <TrashIcon className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>

                        {/* Collapsible Linked Duplicate Rows */}
                        {isExpanded && childDuplicates.map(child => (
                          <tr
                            key={`child-${child.id}`}
                            onClick={() => navigate(`/tickets/${child.id}`)}
                            className="bg-white/[0.02] hover:bg-white/5 transition-colors cursor-pointer text-xs"
                          >
                            <td className="pl-10 pr-4 py-2 text-cyan-300/70 font-mono">
                              └─ {getDisplayTicketId(child)}
                            </td>
                            <td className="px-4 py-2 text-white/60">
                              <span className="font-medium">{child.title}</span>
                              <span className="ml-2 text-amber-400/80">(Linked Duplicate)</span>
                            </td>
                            <td className="px-4 py-2 text-white/40 hidden sm:table-cell">{child.category}</td>
                            <td className="px-4 py-2 hidden md:table-cell"><PriorityBadge priority={child.priority} /></td>
                            <td className="px-4 py-2"><StatusBadge status={child.status} /></td>
                            <td className="px-4 py-2 text-white/40 hidden lg:table-cell">{child.createdAt ? new Date(child.createdAt).toLocaleDateString() : 'N/A'}</td>
                            <td className="px-4 py-2 text-right">
                              <button
                                onClick={(e) => handleDeleteTicket(e, child.id)}
                                className="p-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded transition-colors"
                              >
                                <TrashIcon className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Footer Stats */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-white/30">
          <div className="flex items-center gap-6">
            <span>Total: {tickets.length} tickets</span>
            <span>•</span>
            <span>Showing: {displayedTickets.length}</span>
          </div>
          <div>
            Last updated: {new Date().toLocaleString()}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MyTickets;