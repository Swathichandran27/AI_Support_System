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

// Comment Component
const Comment = ({ comment, isSupport }) => {
  return (
    <div className={`flex gap-3 ${isSupport ? 'flex-row-reverse' : ''}`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
        isSupport 
          ? 'bg-gradient-to-br from-indigo-500 to-purple-500' 
          : 'bg-gradient-to-br from-cyan-500 to-emerald-500'
      }`}>
        <span className="text-white text-xs font-semibold">
          {comment.user?.charAt(0)?.toUpperCase() || 'U'}
        </span>
      </div>
      <div className={`flex-1 ${isSupport ? 'text-right' : ''}`}>
        <div className={`flex items-center gap-2 ${isSupport ? 'justify-end' : ''}`}>
          <span className="text-sm font-semibold text-white">{comment.user || 'Anonymous'}</span>
          <span className="text-xs text-white/30">
            {new Date(comment.date).toLocaleString()}
          </span>
          {isSupport && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-400 border border-indigo-500/20">
              Support
            </span>
          )}
        </div>
        <p className={`text-sm text-white/70 mt-1 ${isSupport ? 'text-right' : ''}`}>
          {comment.event}
        </p>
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
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState('comments');

  useEffect(() => {
    fetchTicket();
  }, [id]);

  const fetchTicket = async () => {
    try {
      setLoading(true);
      const data = await ticketService.getById(id);
      setTicket(data);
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

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;

    setSubmitting(true);
    try {
      // Add comment as a history entry
      const updatedTicket = {
        ...ticket,
        history: [
          ...ticket.history,
          {
            date: new Date().toISOString(),
            event: comment,
            user: user?.name || 'Anonymous',
          }
        ],
        updatedDate: new Date().toISOString(),
      };

      // Update in localStorage (mock) or API
      if (isMockEnabled()) {
        const tickets = JSON.parse(localStorage.getItem('mock_tickets') || '[]');
        const ticketIndex = tickets.findIndex((t) => t.id === id);
        if (ticketIndex !== -1) {
          tickets[ticketIndex] = updatedTicket;
          localStorage.setItem('mock_tickets', JSON.stringify(tickets));
        }
      }

      setTicket(updatedTicket);
      showNotification('Comment added successfully', 'success');
      setComment('');
    } catch (err) {
      showNotification(err.message || 'Failed to add comment', 'error');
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

  // Get comments from history (events that look like comments)
  const comments = ticket.history?.filter(h => 
    !h.event.includes('Ticket') && 
    !h.event.includes('Status') && 
    !h.event.includes('Resolution') &&
    !h.event.includes('Assigned')
  ) || [];

  // Get activity/history (excluding comments)
  const activities = ticket.history?.filter(h => 
    h.event.includes('Ticket') || 
    h.event.includes('Status') || 
    h.event.includes('Resolution') ||
    h.event.includes('Assigned')
  ) || [];

  const isSupport = user?.role === 'Support Engineer';

  return (
    <div className="min-h-screen bg-[#111827] p-4 sm:p-6">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={() => navigate('/tickets/my')}
            className="p-2 rounded-lg hover:bg-white/10 transition-colors group"
          >
            <ArrowLeftIcon className="w-5 h-5 text-white/60 group-hover:text-white" />
          </button>
          <div className="flex-1">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold text-white">{ticket.id}</h1>
              <StatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
            </div>
            <p className="text-white/60 mt-1">{ticket.title}</p>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* AI Resolution Recommendation Component */}
            <AiResolutionCard
              resolutionResult={resolutionResult || ticket.resolutionResult}
              loading={aiLoading}
              error={aiError}
            />

            {/* Description Card */}
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
              {ticket.needsHumanReview && (
                <div className="mb-4 p-3 rounded-xl bg-orange-500/10 border border-orange-500/30 text-orange-300 flex items-center justify-between text-xs font-semibold">
                  <span className="flex items-center gap-2">
                    <span>🔍 Flagged for Human Review</span>
                    {ticket.classificationConfidence !== null && ticket.classificationConfidence !== undefined && (
                      <span className="opacity-80">(Low Confidence: {(ticket.classificationConfidence * 100).toFixed(0)}%)</span>
                    )}
                  </span>
                  <span className="bg-orange-500/20 px-2 py-0.5 rounded text-[11px] font-bold">Needs Review</span>
                </div>
              )}
              {ticket.duplicateReasoning && (
                <div className="mb-5 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300">
                  <div className="flex items-center gap-2 font-semibold text-sm">
                    <span>⚠️ AI Duplicate Reasoning</span>
                    {ticket.isDuplicate && <span className="text-xs bg-amber-500/20 px-2 py-0.5 rounded text-amber-200">Linked to #{ticket.duplicateOfTicketId}</span>}
                    {!ticket.isDuplicate && ticket.possibleDuplicateOfTicketId && <span className="text-xs bg-yellow-500/20 px-2 py-0.5 rounded text-yellow-200">Possible Dup of #{ticket.possibleDuplicateOfTicketId}</span>}
                  </div>
                  <p className="text-xs mt-1.5 text-amber-200/90 italic font-normal leading-relaxed">{ticket.duplicateReasoning}</p>
                </div>
              )}
              <h2 className="text-lg font-semibold text-white mb-3">Description</h2>
              <p className="text-white/70 leading-relaxed">{ticket.description}</p>

              {/* Ticket Metadata */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-white/10">
                <div>
                  <p className="text-xs text-white/30">Category</p>
                  <p className="text-sm text-white/70 mt-1">{ticket.category}</p>
                </div>
                <div>
                  <p className="text-xs text-white/30">Created</p>
                  <p className="text-sm text-white/70 mt-1">
                    {(ticket.createdAt || ticket.createdDate) ? new Date(ticket.createdAt || ticket.createdDate).toLocaleDateString() : 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-white/30">Created By</p>
                  <p className="text-sm text-white/70 mt-1">{ticket.createdBy?.name || 'Unknown'}</p>
                </div>
                <div>
                  <p className="text-xs text-white/30">SLA Target Due</p>
                  <p className={`text-sm mt-1 font-semibold ${ticket.slaDueAt && new Date(ticket.slaDueAt) < new Date() && ticket.status?.toLowerCase() !== 'resolved' && ticket.status?.toLowerCase() !== 'closed' ? 'text-red-400 font-bold' : 'text-cyan-300'}`}>
                    {ticket.slaDueAt ? new Date(ticket.slaDueAt).toLocaleString() : 'N/A'}
                  </p>
                </div>
                {ticket.assignedTo && (
                  <div>
                    <p className="text-xs text-white/30">Assigned To</p>
                    <p className="text-sm text-white/70 mt-1">{ticket.assignedTo?.name || 'Unassigned'}</p>
                  </div>
                )}
              </div>

              {/* Attachment if exists */}
              {ticket.attachment && (
                <div className="mt-4 pt-4 border-t border-white/10">
                  <p className="text-xs text-white/30">Attachment</p>
                  <div className="flex items-center gap-2 mt-1">
                    <DocumentTextIcon className="w-4 h-4 text-cyan-400" />
                    <span className="text-sm text-white/70">{ticket.attachment.name}</span>
                    <span className="text-xs text-white/30">({ticket.attachment.size})</span>
                  </div>
                </div>
              )}

              {/* Resolution Notes if resolved */}
              {ticket.resolutionNotes && (
                <div className="mt-4 pt-4 border-t border-white/10">
                  <p className="text-xs text-white/30">Resolution Notes</p>
                  <p className="text-sm text-emerald-400/70 mt-1">{ticket.resolutionNotes}</p>
                </div>
              )}
            </div>

            {/* Tabs */}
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
                            key={index} 
                            comment={comment} 
                            isSupport={comment.user?.includes('Support') || comment.user === 'Jane Smith'}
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
          <div className="lg:col-span-1 space-y-4">
            {/* Ticket Information */}
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
              <h3 className="text-sm font-semibold text-white/60 mb-4">Ticket Information</h3>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <ClockIcon className="w-4 h-4 text-white/30 mt-0.5" />
                  <div>
                    <p className="text-xs text-white/30">Last Updated</p>
                    <p className="text-sm text-white/70">
                      {(ticket.updatedAt || ticket.updatedDate) ? new Date(ticket.updatedAt || ticket.updatedDate).toLocaleString() : 'N/A'}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <UserIcon className="w-4 h-4 text-white/30 mt-0.5" />
                  <div>
                    <p className="text-xs text-white/30">Status</p>
                    <StatusBadge status={ticket.status} />
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <TagIcon className="w-4 h-4 text-white/30 mt-0.5" />
                  <div>
                    <p className="text-xs text-white/30">Priority</p>
                    <PriorityBadge priority={ticket.priority} />
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <UserCircleIcon className="w-4 h-4 text-white/30 mt-0.5" />
                  <div>
                    <p className="text-xs text-white/30">Created By</p>
                    <p className="text-sm text-white/70">{ticket.createdBy?.name || 'Unknown'}</p>
                  </div>
                </div>
                {ticket.assignedTo && (
                  <div className="flex items-start gap-3">
                    <UserIcon className="w-4 h-4 text-white/30 mt-0.5" />
                    <div>
                      <p className="text-xs text-white/30">Assigned To</p>
                      <p className="text-sm text-white/70">{ticket.assignedTo?.name || 'Unassigned'}</p>
                    </div>
                  </div>
                )}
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

            {/* Status Timeline */}
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
              <h3 className="text-sm font-semibold text-white/60 mb-4">Status Timeline</h3>
              <div className="space-y-3">
                {ticket.history?.filter(h => h.event.includes('Status')).map((status, index) => (
                  <div key={index} className="flex items-start gap-3">
                    <div className="relative">
                      <div className={`w-3 h-3 rounded-full mt-1.5 ${
                        status.event.includes('Resolved') || status.event.includes('Closed')
                          ? 'bg-emerald-500'
                          : 'bg-cyan-500'
                      }`} />
                      {index < ticket.history.filter(h => h.event.includes('Status')).length - 1 && (
                        <div className="absolute top-5 left-1.5 w-0.5 h-full bg-white/10" />
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-white/70">{status.event}</p>
                      <p className="text-xs text-white/30">
                        {new Date(status.date).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TicketDetails;