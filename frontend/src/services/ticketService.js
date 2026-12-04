import apiClient, { isMockEnabled, mockDelay } from './apiClient';
import { enrichTicketsWithUserNumbers } from '../utils/ticketUtils';

// Helper to seed mock tickets in localStorage
const seedMockTickets = () => {
  const tickets = localStorage.getItem('mock_tickets');
  if (!tickets) {
    const now = new Date();
    const defaultTickets = [
      {
        id: 'TKT-1001',
        title: 'VPN Connection Fails regularly in afternoon',
        description: 'Every day around 2 PM, my Cisco AnyConnect VPN drops connection and takes 30 minutes to reconnect. This is impacting client calls.',
        category: 'VPN',
        priority: 'High',
        status: 'In Progress',
        createdBy: { id: 'user_1', name: 'John Doe', email: 'john@employee.com' },
        assignedTo: { id: 'user_2', name: 'Jane Smith', email: 'jane@support.com' },
        createdDate: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago
        updatedDate: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        resolutionNotes: '',
        attachment: { name: 'vpn_logs.txt', size: '12 KB' },
        history: [
          {
            date: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(),
            event: 'Ticket Created',
            user: 'John Doe',
          },
          {
            date: new Date(now.getTime() - 1.8 * 24 * 60 * 60 * 1000).toISOString(),
            event: 'Ticket Status changed to Assigned',
            user: 'Jane Smith',
          },
          {
            date: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(),
            event: 'Ticket Status changed to In Progress',
            user: 'Jane Smith',
          },
        ],
      },
      {
        id: 'TKT-1002',
        title: 'Office Printer paper jam on 3rd Floor',
        description: 'The main HP LaserJet printer on the 3rd floor is jammed. It shows error code 50.13. We have tried opening it but could not locate the stuck paper.',
        category: 'Hardware',
        priority: 'Medium',
        status: 'Open',
        createdBy: { id: 'user_1', name: 'John Doe', email: 'john@employee.com' },
        assignedTo: null,
        createdDate: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
        updatedDate: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        resolutionNotes: '',
        attachment: null,
        history: [
          {
            date: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(),
            event: 'Ticket Created',
            user: 'John Doe',
          },
        ],
      },
      {
        id: 'TKT-1003',
        title: 'Password reset request for payroll portal',
        description: 'I locked myself out of the ADP payroll platform. Need password reset immediately to submit timesheet.',
        category: 'Password',
        priority: 'Critical',
        status: 'Resolved',
        createdBy: { id: 'user_1', name: 'John Doe', email: 'john@employee.com' },
        assignedTo: { id: 'user_2', name: 'Jane Smith', email: 'jane@support.com' },
        createdDate: new Date(now.getTime() - 4 * 60 * 60 * 1000).toISOString(), // 4 hours ago
        updatedDate: new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString(),
        resolutionNotes: 'Reset code sent to the employee email. Logged in and verified access.',
        attachment: null,
        history: [
          {
            date: new Date(now.getTime() - 4 * 60 * 60 * 1000).toISOString(),
            event: 'Ticket Created',
            user: 'John Doe',
          },
          {
            date: new Date(now.getTime() - 3.5 * 60 * 60 * 1000).toISOString(),
            event: 'Ticket Status changed to Assigned',
            user: 'System',
          },
          {
            date: new Date(now.getTime() - 3 * 60 * 60 * 1000).toISOString(),
            event: 'Ticket Status changed to In Progress',
            user: 'Jane Smith',
          },
          {
            date: new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString(),
            event: 'Ticket Status changed to Resolved',
            user: 'Jane Smith',
          },
        ],
      },
      {
        id: 'TKT-1004',
        title: 'Outlook Email client not syncing folders',
        description: 'My desktop Outlook application is not showing emails from yesterday. The webmail works fine. I tried restarting Outlook but the issue persists.',
        category: 'Email',
        priority: 'Low',
        status: 'Assigned',
        createdBy: { id: 'user_1', name: 'John Doe', email: 'john@employee.com' },
        assignedTo: { id: 'user_2', name: 'Jane Smith', email: 'jane@support.com' },
        createdDate: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 days ago
        updatedDate: new Date(now.getTime() - 2.5 * 24 * 60 * 60 * 1000).toISOString(),
        resolutionNotes: '',
        attachment: null,
        history: [
          {
            date: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString(),
            event: 'Ticket Created',
            user: 'John Doe',
          },
          {
            date: new Date(now.getTime() - 2.5 * 24 * 60 * 60 * 1000).toISOString(),
            event: 'Ticket Status changed to Assigned',
            user: 'Jane Smith',
          },
        ],
      },
      {
        id: 'TKT-1005',
        title: 'Request for IntelliJ IDEA software license',
        description: 'New license key required for developer machine setup. Department budget has approved the cost.',
        category: 'Software',
        priority: 'Medium',
        status: 'Closed',
        createdBy: { id: 'user_1', name: 'John Doe', email: 'john@employee.com' },
        assignedTo: { id: 'user_2', name: 'Jane Smith', email: 'jane@support.com' },
        createdDate: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString(), // 10 days ago
        updatedDate: new Date(now.getTime() - 8 * 24 * 60 * 60 * 1000).toISOString(),
        resolutionNotes: 'License purchased and sent. User confirmed setup was successful.',
        attachment: null,
        history: [
          {
            date: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString(),
            event: 'Ticket Created',
            user: 'John Doe',
          },
          {
            date: new Date(now.getTime() - 9.5 * 24 * 60 * 60 * 1000).toISOString(),
            event: 'Ticket Status changed to Assigned',
            user: 'Jane Smith',
          },
          {
            date: new Date(now.getTime() - 9 * 24 * 60 * 60 * 1000).toISOString(),
            event: 'Ticket Status changed to In Progress',
            user: 'Jane Smith',
          },
          {
            date: new Date(now.getTime() - 8.5 * 24 * 60 * 60 * 1000).toISOString(),
            event: 'Ticket Status changed to Resolved',
            user: 'Jane Smith',
          },
          {
            date: new Date(now.getTime() - 8 * 24 * 60 * 60 * 1000).toISOString(),
            event: 'Ticket Status changed to Closed',
            user: 'John Doe',
          },
        ],
      },
    ];
    localStorage.setItem('mock_tickets', JSON.stringify(defaultTickets));
  }
};

if (isMockEnabled()) {
  seedMockTickets();
}

export const ticketService = {
  create: async (ticketData) => {
    if (isMockEnabled()) {
      await mockDelay(800);
      const tickets = JSON.parse(localStorage.getItem('mock_tickets') || '[]');
      const user = JSON.parse(localStorage.getItem('user') || '{}');

      const nextIdNum = tickets.reduce((max, t) => {
        const num = parseInt(t.id.split('-')[1]);
        return num > max ? num : max;
      }, 1000) + 1;

      const newTicket = {
        id: `TKT-${nextIdNum}`,
        title: ticketData.title,
        description: ticketData.description,
        category: ticketData.category,
        priority: ticketData.priority,
        status: 'Open',
        createdBy: { id: user.id || 'user_1', name: user.name || 'Anonymous', email: user.email || '' },
        assignedTo: null,
        createdDate: new Date().toISOString(),
        updatedDate: new Date().toISOString(),
        resolutionNotes: '',
        attachment: ticketData.attachmentName ? { name: ticketData.attachmentName, size: 'Attached File' } : null,
        history: [
          {
            date: new Date().toISOString(),
            event: 'Ticket Created',
            user: user.name || 'Anonymous',
          },
        ],
      };

      tickets.unshift(newTicket);
      localStorage.setItem('mock_tickets', JSON.stringify(tickets));
      return newTicket;
    } else {
      const response = await apiClient.post('/api/tickets', {
        title: ticketData.title,
        description: ticketData.description,
        category: ticketData.category ? ticketData.category.toUpperCase() : 'OTHER',
        priority: ticketData.priority ? ticketData.priority.toUpperCase() : 'MEDIUM',
        attachmentUrl: ticketData.attachmentName || null,
        forceCreate: ticketData.forceCreate || false
      });
      return response.data;
    }
  },

  analyzeTicket: async (title, description) => {
    try {
      const response = await fetch('http://127.0.0.1:8000/analyzeTicket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description })
      });
      if (response.ok) {
        return await response.json();
      }
    } catch (e) {
      console.warn('Real-time AI analysis unreachable:', e);
    }
    return null;
  },

  checkSimilar: async (ticketData) => {
    if (isMockEnabled()) {
      await mockDelay(600);
      // Return empty array for mock for now
      return [];
    } else {
      const response = await apiClient.post('/api/tickets/check-similar', {
        title: ticketData.title,
        description: ticketData.description,
      });
      return response.data;
    }
  },

  getAll: async (filters = {}) => {
    if (isMockEnabled()) {
      await mockDelay(600);
      let tickets = JSON.parse(localStorage.getItem('mock_tickets') || '[]');

      // Apply Search
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        tickets = tickets.filter(
          (t) =>
            t.title.toLowerCase().includes(searchLower) ||
            t.id.toLowerCase().includes(searchLower) ||
            t.description.toLowerCase().includes(searchLower)
        );
      }

      // Apply Category Filter
      if (filters.category && filters.category !== 'All') {
        tickets = tickets.filter((t) => t.category === filters.category);
      }

      // Apply Status Filter
      if (filters.status && filters.status !== 'All') {
        tickets = tickets.filter((t) => t.status === filters.status);
      }

      // Apply Sorting
      if (filters.sortBy) {
        const sortField = filters.sortBy;
        const sortOrder = filters.sortOrder === 'desc' ? -1 : 1;
        tickets.sort((a, b) => {
          let fieldA = a[sortField];
          let fieldB = b[sortField];

          // Handle nested objects like assignedTo/createdBy name
          if (sortField === 'assignedTo') {
            fieldA = a.assignedTo?.name || '';
            fieldB = b.assignedTo?.name || '';
          } else if (sortField === 'createdBy') {
            fieldA = a.createdBy?.name || '';
            fieldB = b.createdBy?.name || '';
          }

          if (fieldA < fieldB) return -1 * sortOrder;
          if (fieldA > fieldB) return 1 * sortOrder;
          return 0;
        });
      }

      return enrichTicketsWithUserNumbers(tickets);
    } else {
      const response = await apiClient.get('/api/tickets', { params: filters });
      const raw = response.data.content || response.data;
      return enrichTicketsWithUserNumbers(raw);
    }
  },

  getById: async (id) => {
    if (isMockEnabled()) {
      await mockDelay(400);
      const tickets = JSON.parse(localStorage.getItem('mock_tickets') || '[]');
      const ticket = tickets.find((t) => String(t.id) === String(id));
      if (!ticket) throw { message: 'Ticket not found', status: 404 };
      return enrichTicketsWithUserNumbers(ticket, tickets);
    } else {
      const response = await apiClient.get(`/api/tickets/${id}`);
      let ticket = response.data;
      try {
        const all = await apiClient.get('/api/tickets');
        const allTickets = all.data.content || all.data;
        ticket = enrichTicketsWithUserNumbers(ticket, allTickets);
      } catch (e) {
        ticket = enrichTicketsWithUserNumbers(ticket);
      }
      return ticket;
    }
  },

  getMyTickets: async (filters = {}) => {
    if (isMockEnabled()) {
      await mockDelay(600);
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      let allTickets = JSON.parse(localStorage.getItem('mock_tickets') || '[]');

      // Filter by current user
      let tickets = allTickets.filter((t) => t.createdBy.id === user.id);

      // Search & filters
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        tickets = tickets.filter(
          (t) =>
            t.title.toLowerCase().includes(searchLower) ||
            t.id.toLowerCase().includes(searchLower) ||
            t.description.toLowerCase().includes(searchLower)
        );
      }
      if (filters.category && filters.category !== 'All') {
        tickets = tickets.filter((t) => t.category === filters.category);
      }
      if (filters.status && filters.status !== 'All') {
        tickets = tickets.filter((t) => t.status === filters.status);
      }
      
      // Sorting
      if (filters.sortBy) {
        const sortField = filters.sortBy;
        const sortOrder = filters.sortOrder === 'desc' ? -1 : 1;
        tickets.sort((a, b) => {
          let fieldA = a[sortField];
          let fieldB = b[sortField];
          if (sortField === 'assignedTo') {
            fieldA = a.assignedTo?.name || '';
            fieldB = b.assignedTo?.name || '';
          }
          if (fieldA < fieldB) return -1 * sortOrder;
          if (fieldA > fieldB) return 1 * sortOrder;
          return 0;
        });
      }

      return enrichTicketsWithUserNumbers(tickets, allTickets);
    } else {
      const response = await apiClient.get('/api/tickets/my', { params: filters });
      const raw = response.data.content || response.data;
      try {
        const all = await apiClient.get('/api/tickets');
        const allTickets = all.data.content || all.data;
        return enrichTicketsWithUserNumbers(raw, allTickets);
      } catch (e) {
        return enrichTicketsWithUserNumbers(raw);
      }
    }
  },

  assign: async (id, engineerId = null) => {
    if (isMockEnabled()) {
      await mockDelay(600);
      const tickets = JSON.parse(localStorage.getItem('mock_tickets') || '[]');
      const ticketIndex = tickets.findIndex((t) => t.id === id);

      if (ticketIndex === -1) {
        throw { message: 'Ticket not found', status: 404 };
      }

      let engineer = null;
      if (engineerId) {
        const users = JSON.parse(localStorage.getItem('mock_users') || '[]');
        engineer = users.find((u) => u.id === engineerId);
      } else {
        // Default: assign to current active engineer
        const activeUser = JSON.parse(localStorage.getItem('user') || '{}');
        if (activeUser.role === 'Support Engineer') {
          engineer = activeUser;
        }
      }

      if (!engineer) {
        throw { message: 'Support Engineer not found', status: 404 };
      }

      const activeUser = JSON.parse(localStorage.getItem('user') || '{}');

      const updatedTicket = {
        ...tickets[ticketIndex],
        assignedTo: { id: engineer.id, name: engineer.name, email: engineer.email },
        status: tickets[ticketIndex].status === 'Open' ? 'Assigned' : tickets[ticketIndex].status,
        updatedDate: new Date().toISOString(),
        history: [
          ...tickets[ticketIndex].history,
          {
            date: new Date().toISOString(),
            event: `Ticket Assigned to ${engineer.name}`,
            user: activeUser.name || 'System',
          },
        ],
      };

      tickets[ticketIndex] = updatedTicket;
      localStorage.setItem('mock_tickets', JSON.stringify(tickets));
      return updatedTicket;
    } else {
      const response = await apiClient.put(`/api/tickets/${id}/assign?assignedToId=${engineerId}`);
      return response.data;
    }
  },

  updateStatus: async (id, status) => {
    if (isMockEnabled()) {
      await mockDelay(500);
      const tickets = JSON.parse(localStorage.getItem('mock_tickets') || '[]');
      const ticketIndex = tickets.findIndex((t) => t.id === id);

      if (ticketIndex === -1) {
        throw { message: 'Ticket not found', status: 404 };
      }

      const activeUser = JSON.parse(localStorage.getItem('user') || '{}');

      const updatedTicket = {
        ...tickets[ticketIndex],
        status: status,
        updatedDate: new Date().toISOString(),
        history: [
          ...tickets[ticketIndex].history,
          {
            date: new Date().toISOString(),
            event: `Ticket Status changed to ${status}`,
            user: activeUser.name || 'System',
          },
        ],
      };

      tickets[ticketIndex] = updatedTicket;
      localStorage.setItem('mock_tickets', JSON.stringify(tickets));
      return updatedTicket;
    } else {
      const response = await apiClient.put(`/api/tickets/${id}/status?status=${status.toUpperCase().replace(' ', '_')}`);
      return response.data;
    }
  },

  addResolution: async (id, resolutionNotes) => {
    if (isMockEnabled()) {
      await mockDelay(600);
      const tickets = JSON.parse(localStorage.getItem('mock_tickets') || '[]');
      const ticketIndex = tickets.findIndex((t) => t.id === id);

      if (ticketIndex === -1) {
        throw { message: 'Ticket not found', status: 404 };
      }

      const activeUser = JSON.parse(localStorage.getItem('user') || '{}');

      const updatedTicket = {
        ...tickets[ticketIndex],
        resolutionNotes: resolutionNotes,
        status: 'Resolved',
        updatedDate: new Date().toISOString(),
        history: [
          ...tickets[ticketIndex].history,
          {
            date: new Date().toISOString(),
            event: 'Resolution notes added & Status changed to Resolved',
            user: activeUser.name || 'System',
          },
        ],
      };

      tickets[ticketIndex] = updatedTicket;
      localStorage.setItem('mock_tickets', JSON.stringify(tickets));
      return updatedTicket;
    } else {
      const response = await apiClient.put(`/api/tickets/${id}/resolution`, resolutionNotes, {
        headers: { 'Content-Type': 'text/plain' }
      });
      return response.data;
    }
  },

  delete: async (id) => {
    if (isMockEnabled()) {
      await mockDelay(500);
      let tickets = JSON.parse(localStorage.getItem('mock_tickets') || '[]');
      const ticketIndex = tickets.findIndex((t) => t.id === id);

      if (ticketIndex === -1) {
        throw { message: 'Ticket not found', status: 404 };
      }

      tickets.splice(ticketIndex, 1);
      localStorage.setItem('mock_tickets', JSON.stringify(tickets));
      return { success: true };
    } else {
      const response = await apiClient.delete(`/api/tickets/${id}`);
      return response.data;
    }
  },

  getDashboardSummary: async () => {
    if (isMockEnabled()) {
      await mockDelay(500);
      const tickets = JSON.parse(localStorage.getItem('mock_tickets') || '[]');
      const user = JSON.parse(localStorage.getItem('user') || '{}');

      let userTickets = tickets;
      if (user.role === 'Employee') {
        userTickets = tickets.filter((t) => t.createdBy.id === user.id);
      } else if (user.role === 'Support Engineer') {
        // Support engineers see all tickets, but they have counts for their assigned ones
        userTickets = tickets;
      }

      const counts = {
        open: userTickets.filter((t) => t.status === 'Open').length,
        assigned: userTickets.filter((t) => t.status === 'Assigned').length,
        inProgress: userTickets.filter((t) => t.status === 'In Progress').length,
        resolved: userTickets.filter((t) => t.status === 'Resolved').length,
        closed: userTickets.filter((t) => t.status === 'Closed').length,
      };

      // Recents
      let recentTickets = [];
      if (user.role === 'Employee') {
        recentTickets = userTickets.slice(0, 5);
      } else {
        // Assigned to this support engineer
        recentTickets = tickets.filter((t) => t.assignedTo?.id === user.id).slice(0, 5);
      }

      return { counts, recentTickets };
    } else {
      const response = await apiClient.get('/api/dashboard/summary');
      return response.data;
    }
  },

  addResolutionNotes: async (ticketId, notes) => {
    const noteText = typeof notes === 'string' ? notes : (notes?.notes || '');
    if (isMockEnabled()) {
      await mockDelay(400);
      const tickets = JSON.parse(localStorage.getItem('mock_tickets') || '[]');
      const ticketIndex = tickets.findIndex((t) => String(t.id) === String(ticketId));
      if (ticketIndex !== -1) {
        tickets[ticketIndex].resolutionNotes = noteText;
        tickets[ticketIndex].status = 'Resolved';
        localStorage.setItem('mock_tickets', JSON.stringify(tickets));
        return tickets[ticketIndex];
      }
      return null;
    } else {
      try {
        const response = await apiClient.put(`/api/tickets/${ticketId}/resolution`, noteText, {
          headers: { 'Content-Type': 'text/plain' }
        });
        return response.data;
      } catch (e) {
        console.warn(`text/plain failed for resolution notes, trying json body:`, e);
        const response = await apiClient.put(`/api/tickets/${ticketId}/resolution`, { notes: noteText });
        return response.data;
      }
    }
  },

  getResolutionRecommendation: async (ticketId) => {
    if (isMockEnabled()) {
      await mockDelay(600);
      return {
        ticketId: ticketId,
        decision: "AUTOMATE",
        riskLevel: "LOW",
        suggestedResolution: {
          action: "CLEAR_TEAMS_CACHE",
          steps: [
            "Close Microsoft Teams",
            "Clear the Teams cache in AppData",
            "Restart Microsoft Teams"
          ],
          explanation: "Clearing cache resolves corrupted cached data and is safe."
        },
        automationAllowed: true,
        automationAction: "CLEAR_TEAMS_CACHE",
        requiresApproval: false,
        status: "RESOLUTION_READY",
        reason: "The action is reversible, does not require administrator privileges, does not modify system configuration or user data, and has low service impact."
      };
    } else {
      try {
        const response = await apiClient.post(`/api/tickets/${ticketId}/resolve`);
        return response.data;
      } catch (e) {
        console.warn(`POST /api/tickets/${ticketId}/resolve failed, falling back to GET ticket details:`, e);
        const response = await apiClient.get(`/api/tickets/${ticketId}`);
        if (response.data && response.data.resolutionResult) {
          return response.data.resolutionResult;
        }
        throw e;
      }
    }
  },

  resolveDuplicateReview: async (ticketId, confirmed) => {
    if (isMockEnabled()) {
      await mockDelay(400);
      const tickets = JSON.parse(localStorage.getItem('mock_tickets') || '[]');
      const ticketIndex = tickets.findIndex((t) => String(t.id) === String(ticketId));
      if (ticketIndex !== -1) {
        if (confirmed) {
          const masterId = tickets[ticketIndex].possibleDuplicateOfTicketId || tickets[ticketIndex].duplicateOfTicketId;
          tickets[ticketIndex].isDuplicate = true;
          tickets[ticketIndex].duplicateOfTicketId = masterId;
          tickets[ticketIndex].possibleDuplicateOfTicketId = null;
          tickets[ticketIndex].needsHumanReview = false;
        } else {
          tickets[ticketIndex].isDuplicate = false;
          tickets[ticketIndex].possibleDuplicateOfTicketId = null;
          tickets[ticketIndex].needsHumanReview = false;
        }
        localStorage.setItem('mock_tickets', JSON.stringify(tickets));
        return tickets[ticketIndex];
      }
      return null;
    } else {
      const response = await apiClient.post(`/api/tickets/${ticketId}/resolve-duplicate-review`, { confirmed });
      return response.data;
    }
  },

  linkToMaster: async (ticketId, masterTicketId) => {
    if (isMockEnabled()) {
      await mockDelay(400);
      const tickets = JSON.parse(localStorage.getItem('mock_tickets') || '[]');
      const targetIndex = tickets.findIndex((t) => String(t.id) === String(ticketId));
      const masterIndex = tickets.findIndex((t) => String(t.id) === String(masterTicketId));
      if (targetIndex !== -1 && masterIndex !== -1) {
        tickets[targetIndex].isDuplicate = true;
        tickets[targetIndex].duplicateOfTicketId = masterTicketId;
        tickets[targetIndex].possibleDuplicateOfTicketId = null;
        tickets[targetIndex].needsHumanReview = false;

        tickets[masterIndex].isMasterIncident = true;
        const count = tickets.filter(t => String(t.duplicateOfTicketId) === String(masterTicketId)).length + 1;
        tickets[masterIndex].affectedUsersCount = count;
        localStorage.setItem('mock_tickets', JSON.stringify(tickets));
        return tickets[targetIndex];
      }
      return null;
    } else {
      try {
        const response = await apiClient.post(`/api/tickets/${ticketId}/link-master?masterTicketId=${masterTicketId}`);
        return response.data;
      } catch (e) {
        console.warn(`link-master endpoint fallback to resolve-duplicate-review:`, e);
        const response = await apiClient.post(`/api/tickets/${ticketId}/resolve-duplicate-review`, { confirmed: true });
        return response.data;
      }
    }
  },

  runRouting: async (ticketId, ticketData = {}) => {
    if (isMockEnabled()) {
      await mockDelay(600);
      const tickets = JSON.parse(localStorage.getItem('mock_tickets') || '[]');
      const ticketIndex = tickets.findIndex((t) => String(t.id) === String(ticketId));
      if (ticketIndex !== -1) {
        const cat = (ticketData.category || tickets[ticketIndex].category || '').toUpperCase();
        let selectedEng = { id: 4, name: 'Swathi', email: 'swathi@gmail.com', team: 'Software Support' };

        if (cat.includes('NETWORK') || cat.includes('VPN')) {
          selectedEng = { id: 2, name: 'Bob Johnson', email: 'bob.support@company.com', team: 'Network Support' };
        } else if (cat.includes('HARDWARE')) {
          selectedEng = { id: 9, name: 'Thirisha', email: 'thirisha@gmail.com', team: 'Hardware Support' };
        } else if (cat.includes('EMAIL')) {
          selectedEng = { id: 10, name: 'mani', email: 'mani@gmail.com', team: 'Email Support' };
        } else if (cat.includes('PASSWORD') || cat.includes('OTHER')) {
          selectedEng = { id: 11, name: 'deepa', email: 'deepa@gmail.com', team: 'Access Management' };
        }

        tickets[ticketIndex].status = 'Assigned';
        tickets[ticketIndex].assignedTo = { id: selectedEng.id, name: selectedEng.name, email: selectedEng.email };
        tickets[ticketIndex].routingResult = {
          ticketId: ticketId,
          assignedTeam: selectedEng.team,
          assignedEngineer: { engineerId: selectedEng.id, name: selectedEng.name },
          routingDecision: 'TICKET_ASSIGNED',
          assignmentStatus: 'ASSIGNED',
          requiresEscalation: false,
          reason: `Ticket successfully assigned to ${selectedEng.name} (${selectedEng.team}).`
        };
        tickets[ticketIndex].routingNotification = {
          ticketId: ticketId,
          routingConfirmation: {
            assignedTeam: selectedEng.team,
            assignedEngineer: { engineerId: selectedEng.id, name: selectedEng.name },
            assignmentStatus: 'ASSIGNED',
            routingDecision: 'TICKET_ASSIGNED'
          },
          notification: {
            notificationType: 'TICKET_ASSIGNED',
            recipientId: selectedEng.id,
            recipientName: selectedEng.name,
            notificationStatus: 'NOTIFICATION_READY'
          }
        };
        localStorage.setItem('mock_tickets', JSON.stringify(tickets));
        return tickets[ticketIndex];
      }
      return null;
    } else {
      // Step 1: Execute Routing Agent via /api/tickets/{id}/route or direct /routingContext API
      let routingResult = null;
      try {
        const resp = await apiClient.post(`/api/tickets/${ticketId}/route`);
        return resp.data;
      } catch (err) {
        console.warn(`Spring Boot route endpoint returned error (${err.message}). Executing direct FastAPI /routingContext + /notifyRouting...`, err);

        // Fallback: Call FastAPI /routingContext directly
        const routingReqBody = {
          ticketId: isNaN(Number(ticketId)) ? ticketId : Number(ticketId),
          title: ticketData.title || '',
          description: ticketData.description || '',
          category: ticketData.category ? String(ticketData.category).toUpperCase() : 'OTHER',
          priority: ticketData.priority ? String(ticketData.priority).toUpperCase() : 'MEDIUM',
          executeAssignment: true
        };

        const routingResp = await fetch('http://127.0.0.1:8000/routingContext', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(routingReqBody)
        });

        if (!routingResp.ok) {
          throw new Error(`Routing Agent (/routingContext) failed with status ${routingResp.status}`);
        }
        routingResult = await routingResp.json();
      }

      // Step 2: Execute Step 6 Notification Service via /notifyRouting
      let notificationResult = null;
      if (routingResult) {
        try {
          const notifyResp = await fetch('http://127.0.0.1:8000/notifyRouting', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(routingResult)
          });
          if (notifyResp.ok) {
            notificationResult = await notifyResp.json();
          }
        } catch (e) {
          console.warn('Step 6 Notification Service failed:', e);
        }

        // Step 3: Persist assignment in Spring Boot DB if engineer selected
        const selectedEng = routingResult.assignedEngineer || routingResult.selectedEngineer;
        if (selectedEng && selectedEng.engineerId) {
          try {
            await apiClient.put(`/api/tickets/${ticketId}/assign?assignedToId=${selectedEng.engineerId}`);
          } catch (e) {
            console.warn('Failed to persist assignment in Spring Boot DB:', e);
          }
        }

        // Fetch refreshed ticket details from Spring Boot
        try {
          const updatedTicket = await apiClient.get(`/api/tickets/${ticketId}`);
          return {
            ...updatedTicket.data,
            routingResult: routingResult,
            routingNotification: notificationResult
          };
        } catch (e) {
          return {
            id: ticketId,
            status: routingResult.assignmentStatus === 'ASSIGNED' ? 'ASSIGNED' : 'OPEN',
            assignedTo: selectedEng ? { id: selectedEng.engineerId, name: selectedEng.name } : null,
            routingResult: routingResult,
            routingNotification: notificationResult
          };
        }
      }
    }
  },
};
