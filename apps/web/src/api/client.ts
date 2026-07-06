import axios from 'axios';
import { useAuthStore } from '../store/auth-store';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api/v1',
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401 && useAuthStore.getState().token) {
      useAuthStore.getState().clearSession();
      window.dispatchEvent(new Event('wati:session-expired'));
    }
    return Promise.reject(error instanceof Error ? error : new Error('Request failed.'));
  },
);

export const errorMessage = (error: unknown) => {
  if (axios.isAxiosError(error)) return (error.response?.data as { error?: { message?: string } } | undefined)?.error?.message ?? error.message;
  return error instanceof Error ? error.message : 'Something went wrong.';
};
