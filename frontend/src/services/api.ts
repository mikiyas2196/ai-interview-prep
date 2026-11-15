import axios from 'axios';

/**
 * In the browser, requests go to /api/* which Next.js rewrites to the backend.
 * This avoids CORS entirely — the browser only ever talks to the same origin.
 *
 * On the server (SSR/RSC), we need the full backend URL because the rewrite
 * only runs for browser-originated requests.
 */
const getBaseUrl = (): string => {
  if (typeof window !== 'undefined') {
    // Browser: use the Next.js rewrite proxy path
    return '/api';
  }
  // Server: resolve the full backend URL from the environment variable
  const envUrl =
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    'http://localhost:8000/api';
  let cleaned = envUrl.trim().replace(/\/+$/, '');
  if (!cleaned.endsWith('/api')) {
    cleaned = `${cleaned}/api`;
  }
  return cleaned;
};

export const API_BASE_URL = getBaseUrl();

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Attach bearer token from localStorage (browser only)
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Redirect to login on 401 for protected routes
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
      if (
        !window.location.pathname.includes('/login') &&
        !window.location.pathname.includes('/register')
      ) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);
