// Comments service – extends ticketService mock with comment threads
import { isMockEnabled, mockDelay } from './apiClient';
import apiClient from './apiClient';

export const commentService = {
  getComments: async (ticketId) => {
    if (isMockEnabled()) {
      await mockDelay(300);
      const allComments = JSON.parse(localStorage.getItem('mock_comments') || '{}');
      return allComments[ticketId] || [];
    } else {
      const res = await apiClient.get(`/api/tickets/${ticketId}/comments`);
      return res.data;
    }
  },

  addComment: async (ticketId, text, user) => {
    if (isMockEnabled()) {
      await mockDelay(400);
      const allComments = JSON.parse(localStorage.getItem('mock_comments') || '{}');
      const ticketComments = allComments[ticketId] || [];
      const newComment = {
        id: `CMT-${Date.now()}`,
        ticketId,
        text,
        author: { id: user.id, name: user.name, email: user.email, role: user.role },
        createdAt: new Date().toISOString(),
      };
      ticketComments.push(newComment);
      allComments[ticketId] = ticketComments;
      localStorage.setItem('mock_comments', JSON.stringify(allComments));
      return newComment;
    } else {
      const res = await apiClient.post(`/api/tickets/${ticketId}/comments`, { text });
      return res.data;
    }
  },
};
