import apiClient from './apiClient';

export const normalizeRole = (role) => {
  const value = String(role?.name || role || '')
    .trim()
    .toUpperCase()
    .replace(/^ROLE_/, '')
    .replace(/\s+/g, '_');

  switch (value) {
    case 'ADMIN':
      return 'Admin';

    case 'SUPPORT':
    case 'SUPPORT_ENGINEER':
    case 'SUPPORTENGINEER':
      return 'Support Engineer';

    case 'EMPLOYEE':
      return 'Employee';

    default:
      return null;
  }
};

export const normalizeUser = (user) => {
  if (!user) {
    throw new Error('Invalid user information.');
  }

  const role = normalizeRole(user.role);

  if (!role) {
    throw new Error('Unrecognized account role.');
  }

  return {
    ...user,
    role,
  };
};

export const getDashboardPath = (role) => {
  switch (normalizeRole(role)) {
    case 'Admin':
      return '/admin-dashboard';

    case 'Support Engineer':
      return '/support-dashboard';

    case 'Employee':
      return '/dashboard';

    default:
      return '/login';
  }
};

const normalizeAuthResponse = (data) => {
  if (!data?.token || !data?.user) {
    throw new Error('Invalid authentication response.');
  }

  return {
    token: data.token,
    user: normalizeUser(data.user),
  };
};

export const authService = {
  login: async (email, password) => {
    const response = await apiClient.post('/api/auth/login', {
      email: email.trim(),
      password,
    });

    return normalizeAuthResponse(response.data);
  },

  register: async (name, email, password, role, department) => {
    if (normalizeRole(role) !== 'Employee') {
      throw new Error(
        'Public registration is restricted to employee accounts.'
      );
    }

    const response = await apiClient.post('/api/auth/register', {
      name: name.trim(),
      email: email.trim(),
      password,
      role: 'EMPLOYEE',
      departmentId: null,
    });

    return normalizeAuthResponse(response.data);
  },

  getMe: async () => {
    const response = await apiClient.get('/api/users/me');

    return normalizeUser(response.data);
  },
};