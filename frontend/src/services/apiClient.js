import axios from 'axios';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to automatically attach the JWT token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle global errors (expired token, 401s, server down)
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const originalRequest = error.config;
    
    // Check if error is unauthorized (401) and is not already retried
    if (error.response && error.response.status === 401 && !originalRequest._retry) {
      // Trigger logout if we are not on the login/register pages
      const isAuthPage = window.location.pathname.includes('/login') || window.location.pathname.includes('/register');
      if (!isAuthPage) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        // We can dispatch an event or force-redirect
        window.dispatchEvent(new Event('unauthorized'));
      }
    }
    
    // Format error message to be readable by the frontend
    const friendlyError = {
      message: error.response?.data?.message || error.message || 'An unexpected error occurred.',
      status: error.response?.status,
      data: error.response?.data,
    };

    return Promise.reject(friendlyError);
  }
);

export default apiClient;
export const isMockEnabled = () => import.meta.env.VITE_USE_MOCK_API === 'true'; // Set this to 'true' in .env if you want to use mock mode again
export const mockDelay = (ms = 800) => new Promise((resolve) => setTimeout(resolve, ms));
