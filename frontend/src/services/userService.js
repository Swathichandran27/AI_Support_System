import apiClient, { isMockEnabled, mockDelay } from './apiClient';

const normalizeRole = (role) => {
  if (!role) return role;
  const upper = typeof role === 'string' ? role.toUpperCase() : role.name?.toUpperCase?.();
  if (upper === 'SUPPORT' || upper === 'SUPPORT_ENGINEER') return 'Support Engineer';
  if (upper === 'EMPLOYEE') return 'Employee';
  return role;
};

const normalizeUser = (user) => ({
  ...user,
  role: normalizeRole(user.role),
});

// Seed mock users if they don't exist
const seedMockUsers = () => {
  const users = localStorage.getItem('mock_users');
  if (!users) {
    const mockUsers = [
      {
        id: 'user_1',
        name: 'John Doe',
        email: 'john@employee.com',
        password: 'password123',
        role: 'Employee',
        department: 'Engineering',
        status: 'online',
        joinedDate: '2023-06-15',
        location: 'New York',
        phone: '+1-555-0101',
      },
      {
        id: 'user_2',
        name: 'Jane Smith',
        email: 'jane@support.com',
        password: 'password123',
        role: 'Support Engineer',
        department: 'IT Support',
        status: 'busy',
        joinedDate: '2023-03-10',
        location: 'Remote',
        phone: '+1-555-0102',
      },
    ];
    localStorage.setItem('mock_users', JSON.stringify(mockUsers));
  }
};

if (isMockEnabled()) {
  seedMockUsers();
}

export const userService = {
  // Get user by ID - needed for profile
  getUserById: async (id) => {
    if (isMockEnabled()) {
      await mockDelay(400);
      const users = JSON.parse(localStorage.getItem('mock_users') || '[]');
      const user = users.find((u) => u.id === id);
      if (!user) {
        throw { message: 'User not found', status: 404 };
      }
      const { password, ...userWithoutPassword } = user;
      return normalizeUser(userWithoutPassword);
    } else {
      const response = await apiClient.get(`/api/users/${id}`);
      return normalizeUser(response.data);
    }
  },

  // Update profile - used by Profile page
  updateProfile: async (userId, data) => {
    if (isMockEnabled()) {
      await mockDelay(700);
      const users = JSON.parse(localStorage.getItem('mock_users') || '[]');
      const userIndex = users.findIndex((u) => u.id === userId);

      if (userIndex === -1) {
        throw { message: 'User not found', status: 404 };
      }

      // Check if updating email to another user's email
      if (data.email) {
        const emailExists = users.some(
          (u) => u.email.toLowerCase() === data.email.toLowerCase() && u.id !== userId
        );
        if (emailExists) {
          throw { message: 'Email is already taken', status: 400 };
        }
      }

      const updatedUser = {
        ...users[userIndex],
        name: data.name ?? users[userIndex].name,
        email: data.email ?? users[userIndex].email,
        department: data.department ?? users[userIndex].department,
        location: data.location ?? users[userIndex].location,
        phone: data.phone ?? users[userIndex].phone,
      };

      if (data.newPassword) {
        updatedUser.password = data.newPassword;
      }

      users[userIndex] = updatedUser;
      localStorage.setItem('mock_users', JSON.stringify(users));

      // Update current user in localStorage if it's the same user
      const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
      if (currentUser.id === userId) {
        const { password, ...userWithoutPassword } = updatedUser;
        localStorage.setItem('user', JSON.stringify(userWithoutPassword));
      }

      // Remove password for state
      const { password, ...userWithoutPassword } = updatedUser;
      return normalizeUser(userWithoutPassword);
    } else {
      const response = await apiClient.put(`/api/users/${userId}`, {
        ...data,
        departmentName: data.department,
      });
      return normalizeUser(response.data);
    }
  },

  // Update status - used by Profile page
  updateStatus: async (status) => {
    if (isMockEnabled()) {
      await mockDelay(400);
      const users = JSON.parse(localStorage.getItem('mock_users') || '[]');
      const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
      const userIndex = users.findIndex((u) => u.id === currentUser.id);
      
      if (userIndex !== -1) {
        users[userIndex] = { ...users[userIndex], status };
        localStorage.setItem('mock_users', JSON.stringify(users));
        // Update current user
        const updatedUser = { ...currentUser, status };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        const { password, ...userWithoutPassword } = updatedUser;
        return normalizeUser(userWithoutPassword);
      }
      throw { message: 'User not found', status: 404 };
    } else {
      const response = await apiClient.put('/api/users/status', { status });
      return normalizeUser(response.data);
    }
  },

  // Get team members - used by Team Overview
  getTeamMembers: async () => {
    if (isMockEnabled()) {
      await mockDelay(600);
      const users = JSON.parse(localStorage.getItem('mock_users') || '[]');
      return users.map(u => {
        const { password, ...userWithoutPassword } = u;
        return normalizeUser(userWithoutPassword);
      });
    } else {
      const response = await apiClient.get('/api/users/team');
      return response.data.map(normalizeUser);
    }
  },

  // Get team stats
  getTeamStats: async () => {
    if (isMockEnabled()) {
      await mockDelay(300);
      const users = JSON.parse(localStorage.getItem('mock_users') || '[]');
      return {
        totalMembers: users.length,
        online: users.filter(u => u.status === 'online').length,
        away: users.filter(u => u.status === 'away').length,
        busy: users.filter(u => u.status === 'busy').length,
        offline: users.filter(u => u.status === 'offline' || !u.status).length,
        supportEngineers: users.filter(u => u.role === 'Support Engineer').length,
        employees: users.filter(u => u.role === 'Employee').length,
      };
    } else {
      const response = await apiClient.get('/api/users/team/stats');
      return response.data;
    }
  },
};

export default userService;