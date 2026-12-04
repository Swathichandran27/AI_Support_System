import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BellIcon,
  CheckCircleIcon,
  TicketIcon,
  UserIcon,
  ArrowPathIcon,
  SparklesIcon,
  CheckIcon,
  ClockIcon,
  ExclamationCircleIcon,
  ChatBubbleLeftRightIcon,
  ArrowPathRoundedSquareIcon,
} from '@heroicons/react/24/outline';
import { notificationService } from '../../services/notificationService';
import { ticketService } from '../../services/ticketService';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { getDisplayTicketId, getDisplayTicketIdById } from '../../utils/ticketUtils';

const Notifications = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showNotification } = useNotification();

  const [notifications, setNotifications] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  const isSupport = user?.role === 'Support Engineer' || user?.role === 'SUPPORT' || user?.role === 'ROLE_SUPPORT';

  useEffect(() => {
    loadNotifications();
    const handleUpdate = () => loadNotifications();
    window.addEventListener('notifications_updated', handleUpdate);
    return () => window.removeEventListener('notifications_updated', handleUpdate);
  }, [user]);

  const loadNotifications = async () => {
    if (!user) return;
    setLoading(true);
    try {
      if (isSupport) {
        // Support Engineer View: Fetch all tickets to derive work-oriented engineer notifications
        const allTickets = await ticketService.getAll();
        setTickets(allTickets);
        const myTickets = allTickets.filter(t => 
          t.assignedTo?.id === user.id || String(t.assignedTo?.id) === String(user.id)
        );

        const now = new Date();
        const derivedEngineerNotifs = [];

        myTickets.forEach(t => {
          const isResolved = t.status === 'Resolved' || t.status === 'RESOLVED' || t.status === 'Closed' || t.status === 'CLOSED';
          const isOverdue = !isResolved && t.slaDueAt && new Date(t.slaDueAt) < now;
          const isApproachingSla = !isResolved && !isOverdue && t.slaDueAt && ((new Date(t.slaDueAt) - now) < 4 * 60 * 60 * 1000);

          // 1. New Ticket Assigned
          derivedEngineerNotifs.push({
            id: `eng_assign_${t.id}`,
            type: 'NEW_TICKET_ASSIGNED',
            title: '🎫 New Ticket Assigned',
            message: `Ticket ${getDisplayTicketId(t)} — ${t.title} was assigned to you by the Routing Agent.`,
            ticketId: t.id,
            recipientId: user.id,
            forRole: 'Support Engineer',
            createdAt: t.createdAt || new Date().toISOString(),
            read: false,
          });

          // 2. SLA Warning / Breach
          if (isOverdue) {
            derivedEngineerNotifs.push({
              id: `eng_breach_${t.id}`,
              type: 'SLA_BREACHED',
              title: '🔴 SLA Breached',
              message: `Ticket ${getDisplayTicketId(t)} — ${t.title} has exceeded its SLA target.`,
              ticketId: t.id,
              recipientId: user.id,
              forRole: 'Support Engineer',
              createdAt: t.slaDueAt || new Date().toISOString(),
              read: false,
            });
          } else if (isApproachingSla) {
            derivedEngineerNotifs.push({
              id: `eng_warn_${t.id}`,
              type: 'SLA_WARNING',
              title: '⚠️ SLA Warning',
              message: `Ticket ${getDisplayTicketId(t)} — ${t.title} is approaching its SLA deadline.`,
              ticketId: t.id,
              recipientId: user.id,
              forRole: 'Support Engineer',
              createdAt: new Date().toISOString(),
              read: false,
            });
          }

          // 3. AI Resolution Available
          if (t.resolutionResult || t.resolutionNotes) {
            derivedEngineerNotifs.push({
              id: `eng_ai_res_${t.id}`,
              type: 'AI_RESOLUTION_AVAILABLE',
              title: '🤖 AI Resolution Available',
              message: `Ticket ${getDisplayTicketId(t)} has a ${t.resolutionResult?.riskLevel || 'LOW'}-risk resolution recommendation from the Resolution Agent.`,
              ticketId: t.id,
              recipientId: user.id,
              forRole: 'Support Engineer',
              createdAt: t.updatedAt || new Date().toISOString(),
              read: false,
            });
          }

          // 4. Resolution Confirmed
          if (isResolved) {
            derivedEngineerNotifs.push({
              id: `eng_resolved_${t.id}`,
              type: 'RESOLUTION_CONFIRMED',
              title: '✅ Resolution Confirmed',
              message: `Ticket ${getDisplayTicketId(t)} has been successfully marked as resolved.`,
              ticketId: t.id,
              recipientId: user.id,
              forRole: 'Support Engineer',
              createdAt: t.updatedAt || new Date().toISOString(),
              read: true,
            });
          }
        });

        // Combine stored engineer notifications with derived ones
        const storedNotifs = notificationService.getForUser(user.id, user.role);
        const combinedMap = new Map();

        storedNotifs.forEach(n => combinedMap.set(String(n.id), n));
        derivedEngineerNotifs.forEach(n => {
          if (!combinedMap.has(String(n.id))) {
            combinedMap.set(String(n.id), n);
          }
        });

        const list = Array.from(combinedMap.values());
        list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setNotifications(list);
      } else {
        // Employee View: Fetch employee's submitted tickets
        const myTickets = await ticketService.getMyTickets();
        setTickets(myTickets);

        const derivedEmployeeNotifs = [];
        myTickets.forEach(t => {
          // If engineer assigned
          if (t.assignedTo) {
            derivedEmployeeNotifs.push({
              id: `emp_assign_${t.id}`,
              type: 'TICKET_ASSIGNED',
              title: '👤 Engineer Assigned',
              message: `Your ticket ${getDisplayTicketId(t)} (${t.title}) has been assigned to ${t.assignedTo.name}.`,
              ticketId: t.id,
              recipientId: user.id,
              forRole: 'Employee',
              createdAt: t.updatedAt || t.createdDate || new Date().toISOString(),
              read: false,
            });
          }
          // If ticket resolved
          if (t.status?.toLowerCase() === 'resolved' || t.status?.toLowerCase() === 'closed') {
            derivedEmployeeNotifs.push({
              id: `emp_resolved_${t.id}`,
              type: 'TICKET_RESOLVED',
              title: '✅ Ticket Resolved',
              message: `Your ticket ${getDisplayTicketId(t)} (${t.title}) has been resolved.`,
              ticketId: t.id,
              recipientId: user.id,
              forRole: 'Employee',
              createdAt: t.updatedAt || t.createdDate || new Date().toISOString(),
              read: true,
            });
          }
        });

        // Stored notifications strictly for this employee
        const storedNotifs = notificationService.getForUser(user.id, user.role);
        const myTicketIds = new Set(myTickets.map(t => String(t.id)));

        const filteredStored = storedNotifs.filter(n => {
          if (n.recipientId && String(n.recipientId) !== String(user.id)) return false;
          if (n.ticketId && !myTicketIds.has(String(n.ticketId))) return false;
          return true;
        });

        const combinedMap = new Map();
        filteredStored.forEach(n => combinedMap.set(String(n.id), n));
        derivedEmployeeNotifs.forEach(n => {
          if (!combinedMap.has(String(n.id))) {
            combinedMap.set(String(n.id), n);
          }
        });

        const list = Array.from(combinedMap.values());
        list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setNotifications(list);
      }
    } catch (e) {
      console.warn('Could not load notifications:', e);
      setNotifications(notificationService.getForUser(user?.id, user?.role));
    } finally {
      setLoading(false);
    }
  };

  const handleNotificationClick = (ticketId) => {
    if (ticketId) {
      navigate(`/tickets/${ticketId}`);
    }
  };

  const formatTimeAgo = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHours = Math.floor(diffMin / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffSec < 60) return 'Just now';
    if (diffMin < 60) return `${diffMin} minute${diffMin > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays === 1) return 'Yesterday';
    return `${diffDays} days ago`;
  };

  const getNotifIcon = (type) => {
    switch (type) {
      case 'NEW_TICKET_ASSIGNED':
      case 'TICKET_ASSIGNED':
        return <TicketIcon className="w-5 h-5 text-indigo-400" />;
      case 'SLA_WARNING':
        return <ExclamationCircleIcon className="w-5 h-5 text-amber-400" />;
      case 'SLA_BREACHED':
        return <ExclamationCircleIcon className="w-5 h-5 text-red-500" />;
      case 'AI_RESOLUTION_AVAILABLE':
      case 'AI_AUTO_RESOLVED':
        return <SparklesIcon className="w-5 h-5 text-cyan-300" />;
      case 'TICKET_UPDATED':
        return <ChatBubbleLeftRightIcon className="w-5 h-5 text-yellow-400" />;
      case 'TICKET_REASSIGNED':
        return <ArrowPathRoundedSquareIcon className="w-5 h-5 text-purple-400" />;
      case 'RESOLUTION_CONFIRMED':
      case 'TICKET_RESOLVED':
        return <CheckCircleIcon className="w-5 h-5 text-emerald-400" />;
      case 'TICKET_CREATED':
        return <TicketIcon className="w-5 h-5 text-cyan-400" />;
      default:
        return <BellIcon className="w-5 h-5 text-white/60" />;
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-3">
            <BellIcon className="w-8 h-8 text-cyan-400" />
            Notifications
          </h1>
          <p className="text-white/50 text-sm mt-1">
            {isSupport 
              ? 'Stay updated with tickets assigned to you, SLA alerts, AI recommendations, and ticket activity.'
              : 'Stay updated with your IT support ticket status changes and engineer assignments.'}
          </p>
        </div>
      </div>

      {/* Notifications List */}
      {loading ? (
        <div className="flex items-center justify-center min-h-[30vh]">
          <div className="w-10 h-10 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin" />
        </div>
      ) : notifications.length === 0 ? (
        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-12 text-center">
          <div className="w-16 h-16 rounded-full bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center mx-auto mb-4">
            <BellIcon className="w-8 h-8 text-cyan-400" />
          </div>
          <h3 className="text-xl font-bold text-white mb-2">No notifications</h3>
          <p className="text-white/40 text-sm">
            You don't have any notifications right now.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((notif) => (
            <div
              key={notif.id}
              onClick={() => handleNotificationClick(notif.ticketId)}
              className="p-4 rounded-2xl border bg-white/5 border-white/10 hover:bg-white/10 transition-all duration-200 cursor-pointer flex items-start justify-between gap-4 group"
            >
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl border flex-shrink-0 mt-0.5 bg-white/5 border-white/10">
                  {getNotifIcon(notif.type)}
                </div>

                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-semibold text-white group-hover:text-cyan-300 transition-colors">
                      {notif.title}
                    </h4>
                  </div>
                  <p className="text-xs text-white/70 mt-1 leading-relaxed">
                    {notif.message}
                  </p>
                  <div className="flex items-center gap-4 mt-2 text-[11px] text-white/40">
                    <span className="flex items-center gap-1">
                      <ClockIcon className="w-3.5 h-3.5" />
                      {formatTimeAgo(notif.createdAt)}
                    </span>
                    {notif.ticketId && (
                      <span className="text-cyan-400/80 font-mono font-medium hover:underline">
                        View Ticket {getDisplayTicketIdById(notif.ticketId, tickets)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Notifications;
