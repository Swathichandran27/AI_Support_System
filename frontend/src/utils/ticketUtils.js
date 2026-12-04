/**
 * Utility functions for user-specific sequential ticket numbering.
 */

/**
 * Computes and attaches a userTicketNumber (starting from 1) to each ticket
 * based on the chronological order of tickets created by that specific user.
 *
 * @param {Array|Object} tickets - Single ticket object or array of ticket objects.
 * @param {Array} [allSystemTickets] - Optional full list of system tickets for global user sequence calculation.
 * @returns {Array|Object} The enriched ticket(s) with userTicketNumber property.
 */
export const enrichTicketsWithUserNumbers = (tickets, allSystemTickets = null) => {
  if (!tickets) return tickets;
  const isArray = Array.isArray(tickets);
  const ticketList = isArray ? tickets.map((t) => ({ ...t })) : [{ ...tickets }];

  // Source list to compute sequential numbers from
  const sourceList = Array.isArray(allSystemTickets) && allSystemTickets.length > 0
    ? [...allSystemTickets]
    : [...ticketList];

  // Group tickets by creator (using createdBy.id, createdBy.email, or userId)
  const userTicketMap = {};
  sourceList.forEach((t) => {
    if (!t) return;
    const creatorKey = t.createdBy?.id || t.createdBy?.email || t.userId || 'default_user';
    if (!userTicketMap[creatorKey]) {
      userTicketMap[creatorKey] = [];
    }
    userTicketMap[creatorKey].push(t);
  });

  // Sort each user's tickets chronologically by createdDate or numerical ID
  Object.keys(userTicketMap).forEach((creatorKey) => {
    userTicketMap[creatorKey].sort((a, b) => {
      const dateA = a.createdDate ? new Date(a.createdDate).getTime() : 0;
      const dateB = b.createdDate ? new Date(b.createdDate).getTime() : 0;
      if (dateA !== dateB && dateA > 0 && dateB > 0) return dateA - dateB;

      const numA = typeof a.id === 'number' ? a.id : parseInt(String(a.id || '').replace(/\D/g, '')) || 0;
      const numB = typeof b.id === 'number' ? b.id : parseInt(String(b.id || '').replace(/\D/g, '')) || 0;
      return numA - numB;
    });

    userTicketMap[creatorKey].forEach((t, idx) => {
      t.userTicketNumber = idx + 1;
    });
  });

  // Map userTicketNumber back to ticketList
  ticketList.forEach((t) => {
    if (!t) return;
    const creatorKey = t.createdBy?.id || t.createdBy?.email || t.userId || 'default_user';
    const match = userTicketMap[creatorKey]?.find((item) => String(item.id) === String(t.id));
    if (match && match.userTicketNumber) {
      t.userTicketNumber = match.userTicketNumber;
    } else if (!t.userTicketNumber) {
      t.userTicketNumber = 1;
    }
  });

  return isArray ? ticketList : ticketList[0];
};

/**
 * Returns formatted user-specific ticket display string, e.g., "#1", "#2", "#3".
 * Falls back gracefully if userTicketNumber is missing.
 */
export const getDisplayTicketId = (ticket) => {
  if (!ticket) return '#';
  const num = ticket.userTicketNumber || ticket.userSeqId || 1;
  return `#${num}`;
};

/**
 * Looks up a ticket by global database ID from a list and returns its user-specific display string.
 */
export const getDisplayTicketIdById = (globalId, allTickets = []) => {
  if (!globalId) return '#';
  if (Array.isArray(allTickets) && allTickets.length > 0) {
    const match = allTickets.find((t) => String(t.id) === String(globalId));
    if (match) {
      return getDisplayTicketId(match);
    }
  }
  return `#${globalId}`;
};
