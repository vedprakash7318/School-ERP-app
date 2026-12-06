import axios from 'axios';
import { clearFastCache } from '../utils/fastCache';

const resolveApiBaseUrl = () => {
  const apiBase = (import.meta.env.VITE_API_BASE_URL || '').trim();
  const apiUrl = (import.meta.env.VITE_API_URL || '').trim();
  const backendUrl = (import.meta.env.VITE_BACKEND_URL || '').trim();

  const isLocalHost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  const explicitFullUrl = /^https?:\/\//i.test(apiBase)
    ? apiBase
    : /^https?:\/\//i.test(apiUrl)
    ? apiUrl
    : !isLocalHost && /^https?:\/\//i.test(backendUrl)
    ? backendUrl
    : '';

  if (explicitFullUrl) {
    const clean = explicitFullUrl.replace(/\/+$/, '');
    return clean.endsWith('/api') ? clean : `${clean}/api`;
  }

  return apiBase || apiUrl || '/api';
};

const api = axios.create({
  baseURL: resolveApiBaseUrl(),
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('school_admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      clearFastCache();
      localStorage.removeItem('school_admin_token');
      localStorage.removeItem('school_admin_user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
