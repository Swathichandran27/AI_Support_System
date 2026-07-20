import api from './axiosConfig';

export const ticketService = {
    createTicket: async (ticketData) => {
        const response = await api.post('/tickets', ticketData);
        return response.data;
    },
    
    getAllTickets: async (page = 0, size = 10) => {
        const response = await api.get(`/tickets?page=${page}&size=${size}`);
        return response.data;
    },
    
    getMyTickets: async (page = 0, size = 10) => {
        const response = await api.get(`/tickets/my?page=${page}&size=${size}`);
        return response.data;
    },
    
    getTicketById: async (id) => {
        const response = await api.get(`/tickets/${id}`);
        return response.data;
    },
    
    assignTicket: async (id, assignedToId) => {
        const response = await api.put(`/tickets/${id}/assign?assignedToId=${assignedToId}`);
        return response.data;
    },
    
    updateStatus: async (id, status) => {
        const response = await api.put(`/tickets/${id}/status?status=${status}`);
        return response.data;
    }
};
