import axios from 'axios';
import { safeStorage } from './storage';

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api';

export const apiClient = axios.create({
  baseURL,
  timeout: 20000,
});

apiClient.interceptors.request.use((config) => {
  const token = safeStorage.getItem('trivector_access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = safeStorage.getItem('trivector_refresh_token');
      if (refreshToken) {
        try {
          const res = await axios.post(`${baseURL}/auth/refresh`, { refreshToken });
          const { accessToken, refreshToken: nextRefresh } = res.data.data;
          safeStorage.setItem('trivector_access_token', accessToken);
          safeStorage.setItem('trivector_refresh_token', nextRefresh);
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return apiClient(originalRequest);
        } catch {
          safeStorage.removeItem('trivector_access_token');
          safeStorage.removeItem('trivector_refresh_token');
          window.location.href = '/sales/login';
        }
      }
    }
    return Promise.reject(error);
  }
);
