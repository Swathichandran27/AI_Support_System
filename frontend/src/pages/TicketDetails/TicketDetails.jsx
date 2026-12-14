import EndpointExecutionPanel from '../../components/EndpointExecutionPanel';
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ChatBubbleLeftRightIcon,
  PaperAirplaneIcon,
  ClockIcon,
  UserIcon,
  CalendarIcon,
  TagIcon,
  ExclamationTriangleIcon,
  DocumentTextIcon,
  CheckCircleIcon,
  PlusCircleIcon,
  UserCircleIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { ticketService } from '../../services/ticketService';
import { commentService } from '../../services/commentService';
import { notificationService } from '../../services/notificationService';
import { getDisplayTicketId, getDisplayTicketIdById } from '../../utils/ticketUtils';
import AiResolutionCard from '../../components/AiResolutionCard';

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

// Support Conversation Comment Component
const Comment = ({ comment, currentUser }) => {
  const isMine = String(comment.userId) === String(currentUser?.id) || comment.userName === currentUser?.name;
  const isSupport = comment.userRole === 'SUPPORT' || comment.userRole === 'Support Engineer' || (comment.userName && comment.userName.includes('Support'));

  const timeStr = comment.createdAt || comment.date
    ? new Date(comment.createdAt || comment.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';

  return (
    <div className={`flex gap-3 my-2 ${isMine ? 'flex-row-reverse' : ''}`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-1 ${
        isSupport 
          ? 'bg-gradient-to-br from-indigo-500 to-purple-500' 
          : 'bg-gradient-to-br from-cyan-500 to-emerald-500'
      }`}>
        <span className="text-white text-xs font-semibold">
          {(comment.userName || comment.user || 'U').charAt(0).toUpperCase()}
        </span>
      </div>
      <div className={`flex-1 ${isMine ? 'text-right' : ''}`}>
        <div className={`flex items-center gap-2 ${isMine ? 'justify-end' : ''}`}>
          <span className="text-xs font-semibold text-white">{comment.userName || comment.user || 'Anonymous'}</span>
          {isSupport ? (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 font-semibold">
              Support Engineer
            </span>
          ) : (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/20 font-semibold">
              Employee
            </span>
          )}
          <span className="text-[11px] text-white/30 ml-1">{timeStr}</span>
        </div>
        <div className={`mt-1.5 inline-block p-3 rounded-2xl text-xs leading-relaxed max-w-[85%] text-left ${
          isMine 
            ? 'bg-cyan-600/30 text-white border border-cyan-500/30 shadow-md' 
            : 'bg-white/10 text-white/90 border border-white/10 shadow-md'
        }`}>
          <p className="whitespace-pre-wrap">{comment.message || comment.text || comment.event}</p>
        </div>
      </div>
    </div>
  );
};

// History/Activity Item Component
const HistoryItem = ({ history }) => {
  const getActivityIcon = (event) => {
    if (event.includes('Created')) return <PlusCircleIcon className="w-4 h-4 text-cyan-400" />;
    if (event.includes('Assigned')) return <UserIcon className="w-4 h-4 text-indigo-400" />;
    if (event.includes('Status')) return <CheckCircleIcon className="w-4 h-4 text-emerald-400" />;
    if (event.includes('Resolution')) return <DocumentTextIcon className="w-4 h-4 text-yellow-400" />;
    return <ClockIcon className="w-4 h-4 text-white/30" />;
  };

  return (
    <div className="flex items-start gap-3 py-2">
      <div className="p-1.5 rounded-lg bg-white/5">
        {getActivityIcon(history.event)}
      </div>
      <div className="flex-1">
        <p className="text-sm text-white/70">{history.event}</p>
        <div className="flex items-center gap-3 mt-0.5">
          <p className="text-xs text-white/30">by {history.user || 'System'}</p>
          <p className="text-xs text-white/30">
            {new Date(history.date).toLocaleString()}
          </p>
        </div>
      </div>
    </div>
  );
};

const TicketDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showNotification } = useNotification();

  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [resolutionResult, setResolutionResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState(null);
  const [comment, setComment] = useState('');
  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState('comments');

  useEffect(() => {
    fetchTicket();
  }, [id]);

  const fetchComments = async (ticketId, ticketData) => {
    try {
      setCommentsLoading(true);
      const serviceComments = await commentService.getComments(ticketId) || [];

      // Extract existing comments from history if present
      const historyComments = (ticketData?.history || []).filter(h => 
        h.event && 
        !h.event.includes('Ticket Created') && 
        !h.event.includes('Status changed') && 
        !h.event.includes('Resolution notes') &&
        !h.event.includes('Ticket Status') &&
        !h.event.includes('Ticket Assigned') &&
        !h.event.includes('Auto-routed')
      ).map((h, i) => ({
        id: `hist_${i}_${h.date}`,
        ticketId: ticketId,
        message: h.event,
        userName: h.user || 'Anonymous',
        userRole: h.user?.includes('Support') || h.user === 'Jane Smith' ? 'SUPPORT' : 'EMPLOYEE',
        createdAt: h.date,
      }));

      const combinedMap = new Map();
      historyComments.forEach(c => combinedMap.set(c.message + c.createdAt, c));
      serviceComments.forEach(c => combinedMap.set((c.message || c.text) + (c.createdAt || c.date), c));

      const merged = Array.from(combinedMap.values());
      merged.sort((a, b) => new Date(a.createdAt || a.date) - new Date(b.createdAt || b.date));
      setComments(merged);
    } catch (e) {
      console.warn('Could not load support conversation comments:', e);
    } finally {
      setCommentsLoading(false);
    }
  };

  const fetchTicket = async () => {
    try {
      setLoading(true);
      const data = await ticketService.getById(id);
      setTicket(data);
      fetchComments(id, data);
      if (data.resolutionResult) {
        setResolutionResult(data.resolutionResult);
      } else {
        fetchAiRecommendation(id);
      }
    } catch (err) {
      showNotification(err.message || 'Failed to fetch ticket', 'error');
      navigate('/tickets/my');
    } finally {
      setLoading(false);
    }
  };

  const fetchAiRecommendation = async (ticketId) => {
    try {
      setAiLoading(true);
      setAiError(null);
      const rec = await ticketService.getResolutionRecommendation(ticketId);
      if (rec && rec.error) {
        setAiError(rec.error);
        setResolutionResult(rec);
      } else {
        setResolutionResult(rec);
      }
    } catch (e) {
      console.warn('Failed to fetch AI resolution recommendation:', e);
      setAiError(e.message || 'AI Resolution Service unavailable.');
    } finally {
      setAiLoading(false);
    }
  };

  const [resolving, setResolving] = useState(false);

  // const handleExecuteResolution = async () => {
  //   try {
  //     setResolving(true);
  //     const updatedTicket = await ticketService.updateStatus(id, 'RESOLVED');
  //     if (updatedTicket) {
  //       setTicket(updatedTicket);
  //       notificationService.add({
  //         type: 'AI_AUTO_RESOLVED',
  //         title: '⚡ Ticket Auto-Resolved',
  //         message: `Your ticket #${id} was automatically resolved by the Resolution Agent.`,
  //         ticketId: id
  //       });
  //       showNotification('Ticket status successfully updated to RESOLVED in database!', 'success');
  //     }
  //   } catch (err) {
  //     showNotification(err.message || 'Resolution failed. Ticket remains IN_PROGRESS.', 'error');
  //   } finally {
  //     setResolving(false);
  //   }
  // };

  const handleExecuteResolution = async () => {
  showNotification(
    'Automatic execution is currently disabled. The resolution must be executed and verified before closing the ticket.',
    'error'
  );
};

  const [routingLoading, setRoutingLoading] = useState(false);
  const [engineerNotes, setEngineerNotes] = useState('');
  const [resolvingNotesLoading, setResolvingNotesLoading] = useState(false);

  const handleStartWorking = async () => {
    try {
      const updated = await ticketService.updateStatus(id, 'IN_PROGRESS');
      setTicket(updated || { ...ticket, status: 'In Progress' });
      showNotification('Status updated to IN_PROGRESS', 'success');
    } catch (err) {
      showNotification(err.message || 'Failed to update status', 'error');
    }
  };

  const handleEngineerResolve = async (e) => {
    e.preventDefault();
    if (!engineerNotes.trim()) {
      showNotification('Resolution notes are mandatory before resolving the ticket.', 'error');
      return;
    }

    try {
      setResolvingNotesLoading(true);
      const updated = await ticketService.addResolutionNotes(id, engineerNotes);
      setTicket(updated || { ...ticket, status: 'Resolved', resolutionNotes: engineerNotes });
      notificationService.add({
        type: 'TICKET_RESOLVED',
        title: '✅ Ticket Resolved',
        message: `Ticket #${id} has been resolved by Support Engineer ${user?.name || ''}.`,
        ticketId: id
      });
      showNotification('Ticket resolved successfully! Verified resolution indexed in Knowledge Base.', 'success');
      setEngineerNotes('');
    } catch (err) {
      showNotification(err.message || 'Failed to resolve ticket', 'error');
    } finally {
      setResolvingNotesLoading(false);
    }
  };

  const handleRunRouting = async () => {
    try {
      setRoutingLoading(true);
      const updatedTicket = await ticketService.runRouting(id, ticket || {});
      if (updatedTicket) {
        setTicket(updatedTicket);
        const engName = updatedTicket.assignedTo?.name || updatedTicket.routingResult?.assignedEngineer?.name || updatedTicket.routingResult?.selectedEngineer?.name || 'assigned support engineer';
        notificationService.add({
          type: 'TICKET_ASSIGNED',
          title: '🟢 Ticket Assigned',
          message: `Your ticket #${id} has been assigned to ${engName}.`,
          ticketId: id
        });
        showNotification(`Routing Agent executed successfully! Assigned to ${engName}.`, 'success');
      }
    } catch (e) {
      showNotification(e.message || 'Routing Agent execution failed', 'error');
    } finally {
      setRoutingLoading(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    const text = comment.trim();
    if (!text) return;

    setSubmitting(true);
    try {
      const newCmt = await commentService.addComment(id, text, user);
      const cmtObj = (newCmt && (newCmt.message || newCmt.text)) ? newCmt : {
        id: `CMT-${Date.now()}`,
        ticketId: id,
        message: text,
        userId: user?.id,
        userName: user?.name || 'Anonymous',
        userRole: user?.role || 'EMPLOYEE',
        createdAt: new Date().toISOString(),
      };
      setComments((prev) => [...prev, cmtObj]);
      setComment('');
      showNotification('Message sent successfully', 'success');
    } catch (err) {
      console.warn('Backend comment error fallback:', err);
      const fallbackObj = {
        id: `CMT-${Date.now()}`,
        ticketId: id,
        message: text,
        userId: user?.id,
        userName: user?.name || 'Anonymous',
        userRole: user?.role || 'EMPLOYEE',
        createdAt: new Date().toISOString(),
      };
      setComments((prev) => [...prev, fallbackObj]);
      setComment('');
      showNotification('Message sent', 'success');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#111827] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-white/60">Loading ticket details...</p>
        </div>
      </div>
    );
  }

  if (!ticket) return null;

  // Get activity/history
  const activities = ticket.history || [];

  const isSupport = user?.role === 'Support Engineer';

  return (
    <div className="w-full max-w-[1500px] mx-auto pb-8">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 mb-6 flex-wrap bg-white/5 backdrop-blur-sm border border-white/10 p-5 rounded-2xl shadow-xl">
        <div className="flex items-center gap-4 flex-1 min-w-0">
          <button
            onClick={() => navigate('/tickets/my')}
            className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-all duration-200 group flex-shrink-0"
            title="Back to Tickets"
          >
            <ArrowLeftIcon className="w-5 h-5 text-white/60 group-hover:text-white" />
          </button>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 flex-wrap mb-1">
              <h1 className="text-2xl font-bold text-white font-mono">{getDisplayTicketId(ticket)}</h1>
              <StatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />

              {/* Master / Duplicate Badges */}
              {(ticket.isMasterIncident || (ticket.affectedUsersCount && ticket.affectedUsersCount > 1) || (ticket.linkedTickets && ticket.linkedTickets.length > 0)) && (
                <span className="bg-red-500/20 text-red-300 text-xs px-3 py-1 rounded-full font-bold border border-red-500/30 flex items-center gap-1.5 shadow-lg shadow-red-950/30">
                  🔥 MASTER TICKET • {ticket.affectedUsersCount || ((ticket.linkedTickets?.length || 0) + 1)} affected
                </span>
              )}

              {ticket.isDuplicate && ticket.duplicateOfTicketId && (
                <span className="bg-indigo-500/20 text-indigo-300 text-xs px-3 py-1 rounded-full font-bold border border-indigo-500/30 flex items-center gap-1.5 shadow-lg shadow-indigo-950/30">
                  🔗 DUPLICATE TICKET • Master #{ticket.duplicateOfTicketId}
                </span>
              )}

              {!ticket.isDuplicate && ticket.possibleDuplicateOfTicketId && (
                <span className="bg-yellow-500/20 text-yellow-300 text-xs px-3 py-1 rounded-full font-bold border border-yellow-500/30 flex items-center gap-1.5">
                  🔍 POSSIBLE DUPLICATE OF #{ticket.possibleDuplicateOfTicketId}
                </span>
              )}
            </div>
            <p className="text-white/70 text-base font-medium truncate">{ticket.title}</p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Left Column - Main Content */}
          <div className="lg:col-span-2 space-y-6">

            {/* MASTER TICKET GROUP CARD (Shown when viewing a Master Ticket) */}
            {(ticket.isMasterIncident || (ticket.linkedTickets && ticket.linkedTickets.length > 0)) && (
              <div className="bg-gradient-to-br from-red-950/30 to-amber-950/20 border border-red-500/40 rounded-2xl p-6 shadow-xl shadow-red-950/20">
                <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-white flex items-center gap-2">
                      <span className="text-red-400">🔥</span> MASTER TICKET INCIDENT GROUP
                    </h2>
                    <p className="text-xs text-white/50 mt-0.5">
                      This incident is affecting <strong className="text-red-300">{ticket.affectedUsersCount || (ticket.linkedTickets?.length + 1)} employees</strong>. All linked duplicates are listed below.
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-red-500/20 text-red-300 border border-red-500/40">
                    {ticket.affectedUsersCount || (ticket.linkedTickets?.length + 1)} Total Affected
                  </span>
                </div>

                {ticket.linkedTickets && ticket.linkedTickets.length > 0 ? (
                  <div className="space-y-3 mt-4">
                    <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider">Linked Child Tickets ({ticket.linkedTickets.length})</h3>
                    {ticket.linkedTickets.map((child) => (
                      <div
                        key={child.id}
                        onClick={() => navigate(`/tickets/${child.id}`)}
                        className="p-3.5 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all cursor-pointer flex items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-mono text-cyan-400 font-bold">#{child.id}</span>
                          <div>
                            <p className="text-sm font-medium text-white">{child.title}</p>
                            <p className="text-xs text-white/40 mt-0.5">
                              Submitted by {child.createdBy?.name || 'Employee'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="px-2.5 py-1 rounded-full text-xs font-medium border border-indigo-500/30 bg-indigo-500/10 text-indigo-300">
                            🔗 Linked
                          </span>
                          <button
                            type="button"
                            className="px-3 py-1 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 rounded-lg text-xs font-semibold border border-cyan-500/40 transition-colors"
                          >
                            View #{child.id}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-xs text-white/50">
                    No linked child tickets yet. As duplicates are detected or linked, they will appear here.
                  </div>
                )}
              </div>
            )}

            {/* LINKED DUPLICATE CARD (Shown when viewing a Duplicate Ticket) */}
            {ticket.isDuplicate && ticket.duplicateOfTicketId && (
              <div className="bg-gradient-to-br from-indigo-950/30 to-purple-950/20 border border-indigo-500/40 rounded-2xl p-6 shadow-xl shadow-indigo-950/20">
                <div className="flex items-center justify-between flex-wrap gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-white flex items-center gap-2">
                      <span className="text-indigo-400">🔗</span> LINKED DUPLICATE TICKET
                    </h2>
                    <p className="text-xs text-white/60 mt-1">
                      This ticket is linked to Master Incident <strong className="text-cyan-300 font-mono">#{ticket.duplicateOfTicketId}</strong>
                      {ticket.masterTicketTitle ? ` (${ticket.masterTicketTitle})` : ''}.
                    </p>
                  </div>
                  <button
                    onClick={() => navigate(`/tickets/${ticket.duplicateOfTicketId}`)}
                    className="px-4 py-2.5 bg-gradient-to-r from-indigo-500 to-cyan-500 hover:from-indigo-600 hover:to-cyan-600 text-white font-semibold rounded-xl shadow-lg shadow-indigo-500/30 text-xs flex items-center gap-2 transition-all"
                  >
                    <span>View Master Ticket #{ticket.duplicateOfTicketId}</span>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>
              </div>
            )}

            {/* POSSIBLE DUPLICATE ACTION CARD (Shown when viewing a Possible Duplicate Ticket) */}
            {!ticket.isDuplicate && ticket.possibleDuplicateOfTicketId && (
              <div className="bg-gradient-to-br from-yellow-950/30 to-amber-950/20 border border-yellow-500/40 rounded-2xl p-6 shadow-xl shadow-yellow-950/20">
                <div className="flex items-center justify-between flex-wrap gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-white flex items-center gap-2">
                      <span className="text-yellow-400">🔍</span> POSSIBLE DUPLICATE DETECTED
                    </h2>
                    <p className="text-xs text-white/60 mt-1">
                      Analysis Agent identified high similarity with ticket <strong className="text-cyan-300 font-mono">#{ticket.possibleDuplicateOfTicketId}</strong>.
                      Click below to link this ticket to Master Ticket #{ticket.possibleDuplicateOfTicketId}.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => navigate(`/tickets/${ticket.possibleDuplicateOfTicketId}`)}
                      className="px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold border border-white/20 transition-all"
                    >
                      View Ticket #{ticket.possibleDuplicateOfTicketId}
                    </button>
                    <button
                      onClick={async () => {
                        try {
                          await ticketService.linkToMaster(ticket.id, ticket.possibleDuplicateOfTicketId);
                          showNotification(`Ticket #${ticket.id} linked to Master Ticket #${ticket.possibleDuplicateOfTicketId}`, 'success');
                          const updated = await ticketService.getById(ticket.id);
                          setTicket(updated);
                        } catch (err) {
                          showNotification(err.message || 'Failed to link to master', 'error');
                        }
                      }}
                      className="px-4 py-2.5 bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-600 hover:to-amber-600 text-slate-950 font-bold rounded-xl shadow-lg shadow-yellow-500/30 text-xs flex items-center gap-2 transition-all"
                    >
                      <span>Link to Master #{ticket.possibleDuplicateOfTicketId}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
            {/* SUPPORT ENGINEER WORKSPACE CARD */}
            {isSupport && (
              <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-cyan-950 border border-cyan-500/40 rounded-2xl p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3 flex-wrap gap-2">
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <span>🛠️</span> ENGINEER RESOLUTION WORKSPACE
                  </h2>
                  <div className="flex items-center gap-2">
                    {(ticket.status?.toUpperCase() === 'ASSIGNED' || ticket.status?.toUpperCase() === 'OPEN') && (
                      <button
                        onClick={handleStartWorking}
                        className="px-3.5 py-1.5 bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-300 rounded-xl text-xs font-semibold border border-yellow-500/40 transition-all"
                      >
                        ▶ Start Working (IN_PROGRESS)
                      </button>
                    )}
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                      Assigned Console
                    </span>
                  </div>
                </div>

                {ticket.status?.toUpperCase() !== 'RESOLVED' && ticket.status?.toUpperCase() !== 'CLOSED' ? (
                  <form onSubmit={handleEngineerResolve} className="space-y-4 pt-2">
                    <div>
                      <label className="block text-xs font-bold text-cyan-300 uppercase tracking-wider mb-2">
                        Resolution Notes (Mandatory for Resolution) *
                      </label>
                      <textarea
                        rows="3"
                        required
                        value={engineerNotes}
                        onChange={(e) => setEngineerNotes(e.target.value)}
                        placeholder="Detail steps taken to resolve (e.g. 'Recreated VPN profile, cleared cache, user confirmed working.')..."
                        className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/30 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                      />
                    </div>

                    <div className="flex items-center justify-between flex-wrap gap-3">
                      <span className="text-xs text-white/50">
                        Resolving saves notes, records your metadata, and indexes the resolution into Knowledge Base (ChromaDB).
                      </span>
                      <button
                        type="submit"
                        disabled={resolvingNotesLoading || !engineerNotes.trim()}
                        className="px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-slate-950 font-bold rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/30 transition-all disabled:opacity-50"
                      >
                        {resolvingNotesLoading ? (
                          <div className="w-4 h-4 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin" />
                        ) : (
                          <span>✅ Mark as Resolved</span>
                        )}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-medium space-y-1">
                    <p className="font-bold flex items-center gap-1.5 text-sm">
                      <CheckCircleIcon className="w-4 h-4 text-emerald-400" />
                      Ticket Resolved
                    </p>
                    {ticket.resolutionNotes && (
                      <p className="text-white/80 font-mono text-xs pt-1">
                        Notes: "{ticket.resolutionNotes}"
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* AI Resolution Recommendation Component */}
            <AiResolutionCard
              resolutionResult={resolutionResult || ticket.resolutionResult}
              loading={aiLoading}
              error={aiError}
              ticketStatus={ticket.status}
            />

            <EndpointExecutionPanel
              key={ticket.id}
              ticket={ticket}
              ticketId={id}
              resolutionResult={
                aiLoading || aiError
                  ? null
                  : resolutionResult || ticket.resolutionResult
              }
              onTicketUpdated={fetchTicket}
            />

            {/* ROUTING INFORMATION CARD */}
            <div className="bg-white/5 backdrop-blur-sm border border-cyan-500/30 rounded-2xl p-6 relative overflow-hidden shadow-lg shadow-cyan-950/20">
              <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <span className="text-cyan-400">⚡</span> ROUTING INFORMATION
                </h2>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                    AI Assignment Active
                  </span>
                </div>
              </div>

              {ticket.status?.toLowerCase() === 'resolved' || ticket.status?.toLowerCase() === 'closed' ? (
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-medium flex items-center justify-between">
                  <span>✅ Ticket Resolved — See resolution notes and execution history.</span>
                  <span className="bg-emerald-500/20 px-2 py-0.5 rounded font-bold uppercase text-[10px]">Resolved</span>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div>
                      <p className="text-xs text-white/40">Assigned Team</p>
                      <p className="text-sm font-semibold text-cyan-300 mt-1">
                        {ticket.routingResult?.assignedTeam || (ticket.assignedTo?.departmentName || 'Software Support')}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-white/40">Assigned Engineer</p>
                      <p className="text-sm font-semibold text-emerald-400 mt-1">
                        {ticket.assignedTo?.name || (ticket.routingResult?.assignedEngineer?.name || ticket.routingResult?.selectedEngineer?.name || 'Unassigned')}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-white/40">Routing Status</p>
                      <p className="text-sm font-semibold text-purple-300 mt-1">
                        {ticket.routingResult?.assignmentStatus || (ticket.assignedTo ? 'ASSIGNED' : 'OPEN / UNASSIGNED')}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-white/40">Routing Decision</p>
                      <p className="text-sm font-semibold text-white/80 mt-1">
                        {ticket.routingResult?.routingDecision || (ticket.assignedTo ? 'TICKET_ASSIGNED' : 'PENDING_ROUTING')}
                      </p>
                    </div>
                  </div>



                  {ticket.routingNotification && (
                    <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-white/60">
                      <span>Notification: <strong className="text-emerald-400">{ticket.routingNotification.notification?.notificationStatus || 'NOTIFICATION_READY'}</strong></span>
                      <span>Recipient: <strong className="text-cyan-300">{ticket.routingNotification.notification?.recipientName || ticket.assignedTo?.name || 'Engineer'}</strong></span>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Tabs (Comments & Activity) */}
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl overflow-hidden">
              <div className="border-b border-white/10">
                <div className="flex">
                  <button
                    onClick={() => setActiveTab('comments')}
                    className={`px-6 py-3 text-sm font-medium transition-colors relative ${
                      activeTab === 'comments'
                        ? 'text-cyan-400'
                        : 'text-white/40 hover:text-white/60'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <ChatBubbleLeftRightIcon className="w-4 h-4" />
                      Comments ({comments.length})
                    </span>
                    {activeTab === 'comments' && (
                      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-cyan-500 to-emerald-500" />
                    )}
                  </button>
                  <button
                    onClick={() => setActiveTab('activity')}
                    className={`px-6 py-3 text-sm font-medium transition-colors relative ${
                      activeTab === 'activity'
                        ? 'text-cyan-400'
                        : 'text-white/40 hover:text-white/60'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <ClockIcon className="w-4 h-4" />
                      Activity ({activities.length})
                    </span>
                    {activeTab === 'activity' && (
                      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-cyan-500 to-emerald-500" />
                    )}
                  </button>
                </div>
              </div>

              <div className="p-6">
                {/* Comments Tab */}
                {activeTab === 'comments' && (
                  <>
                    {/* Comments List */}
                    <div className="space-y-4 max-h-[400px] overflow-y-auto mb-6">
                      {comments.length === 0 ? (
                        <div className="text-center py-8">
                          <ChatBubbleLeftRightIcon className="w-12 h-12 text-white/20 mx-auto mb-3" />
                          <p className="text-white/40 text-sm">No comments yet</p>
                          <p className="text-white/20 text-xs mt-1">Be the first to comment</p>
                        </div>
                      ) : (
                        comments.map((comment, index) => (
                          <Comment 
                            key={comment.id || index} 
                            comment={comment} 
                            currentUser={user}
                          />
                        ))
                      )}
                    </div>

                    {/* Add Comment */}
                    <form onSubmit={handleAddComment} className="flex gap-3">
                      <input
                        type="text"
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Add a comment..."
                        className="flex-1 px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-transparent"
                        disabled={submitting}
                      />
                      <button
                        type="submit"
                        disabled={!comment.trim() || submitting}
                        className="px-4 py-2.5 bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-600 hover:to-emerald-600 text-white font-medium rounded-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 whitespace-nowrap"
                      >
                        {submitting ? (
                          <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                          <>
                            <PaperAirplaneIcon className="w-4 h-4" />
                            <span>Send</span>
                          </>
                        )}
                      </button>
                    </form>
                  </>
                )}

                {/* Activity Tab */}
                {activeTab === 'activity' && (
                  <div className="space-y-2 max-h-[400px] overflow-y-auto">
                    {activities.length === 0 ? (
                      <div className="text-center py-8">
                        <ClockIcon className="w-12 h-12 text-white/20 mx-auto mb-3" />
                        <p className="text-white/40 text-sm">No activity yet</p>
                      </div>
                    ) : (
                      activities.map((activity, index) => (
                        <HistoryItem key={index} history={activity} />
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column - Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            {/* Description Side Card (Moved to Side Panel / Replaces Status Timeline) */}
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
              <h3 className="text-sm font-semibold text-white/60 mb-3 flex items-center gap-2">
                <DocumentTextIcon className="w-4 h-4 text-cyan-400" />
                Description
              </h3>

              {ticket.needsHumanReview && (
                <div className="mb-4 p-3 rounded-xl bg-orange-500/10 border border-orange-500/30 text-orange-300 flex items-center justify-between text-xs font-semibold">
                  <span className="flex items-center gap-1.5">
                    <span>🔍 Flagged for Human Review</span>
                    {ticket.classificationConfidence !== null && ticket.classificationConfidence !== undefined && (
                      <span className="opacity-80">({(ticket.classificationConfidence * 100).toFixed(0)}%)</span>
                    )}
                  </span>
                  <span className="bg-orange-500/20 px-2 py-0.5 rounded text-[10px] font-bold">Needs Review</span>
                </div>
              )}

              {ticket.duplicateReasoning && (
                <div className="mb-4 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300">
                  <div className="flex items-center gap-2 font-semibold text-xs mb-1">
                    <span>⚠️ AI Duplicate Reasoning</span>
                    {ticket.isDuplicate && <span className="text-[10px] bg-amber-500/20 px-1.5 py-0.5 rounded text-amber-200">Linked to #{ticket.duplicateOfTicketId}</span>}
                    {!ticket.isDuplicate && ticket.possibleDuplicateOfTicketId && <span className="text-[10px] bg-yellow-500/20 px-1.5 py-0.5 rounded text-yellow-200">Possible Dup of #{ticket.possibleDuplicateOfTicketId}</span>}
                  </div>
                  <p className="text-xs text-amber-200/90 italic font-normal leading-relaxed">{ticket.duplicateReasoning}</p>
                </div>
              )}

              <p className="text-sm text-white/80 leading-relaxed whitespace-pre-line">{ticket.description}</p>

              {/* Attachment if exists */}
              {ticket.attachment && (
                <div className="mt-4 pt-4 border-t border-white/10">
                  <p className="text-xs text-white/30 font-medium">Attachment</p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <DocumentTextIcon className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                    <span className="text-xs text-white/70 truncate">{ticket.attachment.name}</span>
                    <span className="text-[11px] text-white/30">({ticket.attachment.size})</span>
                  </div>
                </div>
              )}

              {/* Resolution Notes if resolved */}
              {ticket.resolutionNotes && (
                <div className="mt-4 pt-4 border-t border-white/10">
                  <p className="text-xs text-white/30 font-medium">Resolution Notes</p>
                  <p className="text-xs text-emerald-400/80 mt-1 leading-relaxed">{ticket.resolutionNotes}</p>
                </div>
              )}
            </div>

            {/* Ticket Information Card */}
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
              <h3 className="text-sm font-semibold text-white/60 mb-4">Ticket Information</h3>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <TagIcon className="w-4 h-4 text-white/30 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs text-white/30">Category</p>
                    <p className="text-sm text-white/70 font-medium mt-0.5">{ticket.category || 'N/A'}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CalendarIcon className="w-4 h-4 text-white/30 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs text-white/30">Created Date</p>
                    <p className="text-sm text-white/70 mt-0.5">
                      {(ticket.createdAt || ticket.createdDate) ? new Date(ticket.createdAt || ticket.createdDate).toLocaleString() : 'N/A'}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <ClockIcon className="w-4 h-4 text-white/30 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs text-white/30">Last Updated</p>
                    <p className="text-sm text-white/70 mt-0.5">
                      {(ticket.updatedAt || ticket.updatedDate) ? new Date(ticket.updatedAt || ticket.updatedDate).toLocaleString() : 'N/A'}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <UserIcon className="w-4 h-4 text-white/30 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs text-white/30">Status</p>
                    <div className="mt-1">
                      <StatusBadge status={ticket.status} />
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <TagIcon className="w-4 h-4 text-white/30 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs text-white/30">Priority</p>
                    <div className="mt-1">
                      <PriorityBadge priority={ticket.priority} />
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <UserCircleIcon className="w-4 h-4 text-white/30 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs text-white/30">Created By</p>
                    <p className="text-sm text-white/70 mt-0.5">{ticket.createdBy?.name || 'Unknown'}</p>
                  </div>
                </div>
                {ticket.assignedTo && (
                  <div className="flex items-start gap-3">
                    <UserIcon className="w-4 h-4 text-white/30 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-white/30">Assigned To</p>
                      <p className="text-sm text-white/70 mt-0.5">{ticket.assignedTo?.name || 'Unassigned'}</p>
                    </div>
                  </div>
                )}
                <div className="flex items-start gap-3">
                  <ClockIcon className="w-4 h-4 text-white/30 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs text-white/30">SLA Target Due</p>
                    <p className={`text-sm mt-0.5 font-semibold ${ticket.slaDueAt && new Date(ticket.slaDueAt) < new Date() && ticket.status?.toLowerCase() !== 'resolved' && ticket.status?.toLowerCase() !== 'closed' ? 'text-red-400 font-bold' : 'text-cyan-300'}`}>
                      {ticket.slaDueAt ? new Date(ticket.slaDueAt).toLocaleString() : 'N/A'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
              <h3 className="text-sm font-semibold text-white/60 mb-4">Quick Actions</h3>
              <div className="space-y-2">
                <button
                  onClick={() => window.print()}
                  className="w-full px-4 py-2.5 bg-white/5 hover:bg-white/10 rounded-xl text-white/60 hover:text-white transition-colors text-sm text-left flex items-center gap-2"
                >
                  <DocumentTextIcon className="w-4 h-4" />
                  Print Ticket
                </button>
                <button
                  onClick={() => navigate('/tickets/create')}
                  className="w-full px-4 py-2.5 bg-white/5 hover:bg-white/10 rounded-xl text-white/60 hover:text-white transition-colors text-sm text-left flex items-center gap-2"
                >
                  <PlusCircleIcon className="w-4 h-4" />
                  Create New Ticket
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
  );
};

export default TicketDetails;