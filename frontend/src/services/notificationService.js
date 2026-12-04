const NOTIF_KEY = 'user_notifications';

export const notificationService = {
  getAll: () => {
    try {
      const stored = localStorage.getItem(NOTIF_KEY);
      if (stored) return JSON.parse(stored);
    } catch (e) {
      console.warn('Failed to parse notifications store:', e);
    }
    const seed = [
      {
        id: 'notif_1',
        type: 'TICKET_CREATED',
        title: '🎫 Welcome to AuraIT',
        message: 'Your notification center is ready. You will receive updates here when tickets are assigned or resolved.',
        ticketId: null,
        recipientId: null,
        forRole: 'Employee',
        createdAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
        read: false,
      }
    ];
    localStorage.setItem(NOTIF_KEY, JSON.stringify(seed));
    return seed;
  },

  getForUser: (userId, userRole) => {
    const all = notificationService.getAll();
    const isSupport = userRole === 'Support Engineer' || userRole === 'SUPPORT' || userRole === 'ROLE_SUPPORT';

    if (isSupport) {
      return all.filter(n => {
        // Exclude employee-oriented notifications
        if (n.type === 'TICKET_CREATED' && n.title?.includes('Welcome')) return false;
        if (n.message?.includes('Your ticket') && n.message?.includes('was created')) return false;
        if (n.message?.includes('assigned to Jane Smith')) return false;

        // Include notifications for this engineer ID or support role
        if (n.recipientId && String(n.recipientId) !== String(userId)) return false;
        if (n.forRole === 'Employee') return false;
        return true;
      });
    }

    // Employee Notifications (EXACTLY AS BEFORE)
    return all.filter(n => {
      if (n.forRole === 'Support Engineer') return false;
      if (n.recipientId && String(n.recipientId) !== String(userId)) return false;
      return true;
    });
  },

  add: (notif) => {
    const notifications = notificationService.getAll();
    const newNotif = {
      id: `notif_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      type: notif.type || 'STATUS_UPDATED',
      title: notif.title || 'Notification',
      message: notif.message || '',
      ticketId: notif.ticketId || null,
      recipientId: notif.recipientId || null,
      forRole: notif.forRole || null,
      createdAt: new Date().toISOString(),
      read: false,
    };
    notifications.unshift(newNotif);
    localStorage.setItem(NOTIF_KEY, JSON.stringify(notifications));
    window.dispatchEvent(new Event('notifications_updated'));
    return newNotif;
  },

  markAsRead: (id) => {
    const notifications = notificationService.getAll();
    const updated = notifications.map(n => String(n.id) === String(id) ? { ...n, read: true } : n);
    localStorage.setItem(NOTIF_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event('notifications_updated'));
    return updated;
  },

  markAllAsRead: () => {
    const notifications = notificationService.getAll();
    const updated = notifications.map(n => ({ ...n, read: true }));
    localStorage.setItem(NOTIF_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event('notifications_updated'));
    return updated;
  },

  markAllAsReadForUser: (userId, userRole) => {
    const notifications = notificationService.getAll();
    const userNotifs = notificationService.getForUser(userId, userRole);
    const userNotifIds = new Set(userNotifs.map(n => String(n.id)));

    const updated = notifications.map(n => {
      if (userNotifIds.has(String(n.id))) {
        return { ...n, read: true };
      }
      return n;
    });

    localStorage.setItem(NOTIF_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event('notifications_updated'));
    return updated;
  },

  getUnreadCount: (userId, userRole) => {
    if (userId && userRole) {
      const userNotifs = notificationService.getForUser(userId, userRole);
      return userNotifs.filter(n => !n.read).length;
    }
    const notifications = notificationService.getAll();
    return notifications.filter(n => !n.read).length;
  }
};
