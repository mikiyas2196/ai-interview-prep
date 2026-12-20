import axios from 'axios';

/**
 * In the browser, requests go to /api/* which Next.js rewrites to the backend.
 * This avoids CORS entirely — the browser only ever talks to the same origin.
 *
 * On the server (SSR/RSC), we need the full backend URL because the rewrite
 * only runs for browser-originated requests.
 */
const getBaseUrl = (): string => {
  const envUrl = (
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    ''
  ).trim().replace(/\/+$/, '');

  const isRemote =
    Boolean(envUrl) &&
    !envUrl.includes('127.0.0.1') &&
    !envUrl.includes('localhost');

  if (typeof window !== 'undefined') {
    // In production/Render, call the remote Node.js backend directly if configured
    if (isRemote) {
      return envUrl.endsWith('/api') ? envUrl : `${envUrl}/api`;
    }
    // In local dev, use the Next.js rewrite proxy path
    return '/api';
  }

  // Server (SSR/RSC): resolve the full backend URL
  const fallback = envUrl || 'http://localhost:8000/api';
  return fallback.endsWith('/api') ? fallback : `${fallback}/api`;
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
