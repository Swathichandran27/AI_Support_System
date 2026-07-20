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

// Helper to generate a dummy JWT token
const generateMockJWT = (payload) => {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24; // 24 hours
  const body = btoa(JSON.stringify({ ...payload, exp }));
  const signature = 'mock_signature_key';
  return `${header}.${body}.${signature}`;
};

// Seed default users in mock db
const seedMockUsers = () => {
  const users = localStorage.getItem('mock_users');
  if (!users) {
    const defaultUsers = [
      {
        id: 'user_1',
        name: 'John Doe',
        email: 'john@employee.com',
        password: 'Password123!',
        role: 'Employee',
        department: 'Engineering',
      },
      {
        id: 'user_2',
        name: 'Jane Smith',
        email: 'jane@support.com',
        password: 'Password123!',
        role: 'Support Engineer',
        department: 'IT',
      },
    ];
    localStorage.setItem('mock_users', JSON.stringify(defaultUsers));
  }
};

if (isMockEnabled()) {
  seedMockUsers();
}

export const authService = {
  login: async (email, password) => {
    if (isMockEnabled()) {
      await mockDelay(600);
      const users = JSON.parse(localStorage.getItem('mock_users') || '[]');
      const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase());

      if (!user || user.password !== password) {
        throw { message: 'Invalid email or password', status: 400 };
      }

      // Do not return password
      const { password: _, ...userWithoutPassword } = user;
      const token = generateMockJWT(userWithoutPassword);
      return { user: normalizeUser(userWithoutPassword), token };
    } else {
      const response = await apiClient.post('/api/auth/login', { email, password });
      return { ...response.data, user: normalizeUser(response.data.user) };
    }
  },

  register: async (name, email, password, role, department) => {
    if (isMockEnabled()) {
      await mockDelay(800);
      const users = JSON.parse(localStorage.getItem('mock_users') || '[]');
      
      const emailExists = users.some((u) => u.email.toLowerCase() === email.toLowerCase());
      if (emailExists) {
        throw { message: 'Email is already registered', status: 400 };
      }

      const newUser = {
        id: `user_${Date.now()}`,
        name,
        email,
        password,
        role,
        department,
      };

      users.push(newUser);
      localStorage.setItem('mock_users', JSON.stringify(users));

      const { password: _, ...userWithoutPassword } = newUser;
      const token = generateMockJWT(userWithoutPassword);
      return { user: normalizeUser(userWithoutPassword), token };
    } else {
      const response = await apiClient.post('/api/auth/register', {
        name,
        email,
        password,
        role: role === 'Support Engineer' ? 'SUPPORT' : 'EMPLOYEE',
        departmentId: null, // Department mapping logic can be added later
      });
      return { ...response.data, user: normalizeUser(response.data.user) };
    }
  },

  getMe: async () => {
    if (isMockEnabled()) {
      await mockDelay(300);
      const savedUser = localStorage.getItem('user');
      if (!savedUser) throw { message: 'Unauthorized', status: 401 };
      return JSON.parse(savedUser);
    } else {
      const response = await apiClient.get('/api/users/me');
      return normalizeUser(response.data);
    }
  },
};
