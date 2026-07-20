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

export const userService = {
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
      };

      if (data.newPassword) {
        // Validate current password before setting new one in a real app,
        // here we can just update it
        updatedUser.password = data.newPassword;
      }

      users[userIndex] = updatedUser;
      localStorage.setItem('mock_users', JSON.stringify(users));

      // Remove password for state
      const { password: _, ...userWithoutPassword } = updatedUser;
      return normalizeUser(userWithoutPassword);
    } else {
      const response = await apiClient.put(`/api/users/${userId}`, {
        ...data,
        departmentName: data.department,
      });
      return normalizeUser(response.data);
    }
  },
};
