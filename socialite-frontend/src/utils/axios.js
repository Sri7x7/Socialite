// Enhanced Axios instance with interceptors and error handling
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Create axios instance
const axiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 15000, // 15 seconds
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - Add auth token to all requests
axiosInstance.interceptors.request.use(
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

// Response interceptor - Handle errors globally
axiosInstance.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // Handle network errors
    if (!error.response) {
      return Promise.reject({
        message: 'Network error. Please check your internet connection.',
        isNetworkError: true,
      });
    }

    // Handle authentication errors
    if (error.response.status === 401) {
      const url = error.config?.url || '';
      const isAuthRoute =
        url.includes('/auth/login') || url.includes('/auth/signup');

      if (!isAuthRoute) {
        // Expired session on a protected route — clear and redirect
        localStorage.removeItem('token');
        window.location.href = '/';
      }

      // Always surface the server's message (e.g. "Invalid email or password")
      return Promise.reject({
        message:
          error.response.data?.message || 'Authentication failed',
        status: 401,
        data: error.response.data,
        isAuthError: !isAuthRoute,
      });
    }

    // Handle rate limiting
    if (error.response.status === 429) {
      return Promise.reject({
        message: 'Too many requests. Please slow down.',
        isRateLimitError: true,
      });
    }

    // Handle server errors
    if (error.response.status >= 500) {
      return Promise.reject({
        message: 'Server error. Please try again later.',
        isServerError: true,
      });
    }

    // Return the error response for all other statuses
    return Promise.reject({
      message: error.response.data?.message || 'Something went wrong',
      status: error.response.status,
      data: error.response.data,
    });
  }
);

export default axiosInstance;
