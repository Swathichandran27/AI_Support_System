// Comments service – handles support conversation comments REST API calls
import { isMockEnabled, mockDelay } from './apiClient';
import apiClient from './apiClient';

export const commentService = {
  getComments: async (ticketId) => {
    if (isMockEnabled()) {
      await mockDelay(300);
      const allComments = JSON.parse(localStorage.getItem('mock_comments') || '{}');
      return allComments[String(ticketId)] || [];
    } else {
      const res = await apiClient.get(`/api/tickets/${ticketId}/comments`);
      return res.data;
    }
  },

  addComment: async (ticketId, text, user) => {
    if (isMockEnabled()) {
      await mockDelay(400);
      const key = String(ticketId);
      const allComments = JSON.parse(localStorage.getItem('mock_comments') || '{}');
      const ticketComments = allComments[key] || [];
      const newComment = {
        id: `CMT-${Date.now()}`,
        ticketId: key,
        message: text,
        userId: user?.id || 1,
        userName: user?.name || 'Anonymous',
        userRole: user?.role || 'EMPLOYEE',
        createdAt: new Date().toISOString(),
      };
      ticketComments.push(newComment);
      allComments[key] = ticketComments;
      localStorage.setItem('mock_comments', JSON.stringify(allComments));
      return newComment;
    } else {
      const res = await apiClient.post(`/api/tickets/${ticketId}/comments`, { message: text, text });
      return res.data;
    }
  },
};
