import axios from 'axios';
import { ENV } from '../utils/env.ts';
import type { AxiosError } from 'axios';

let csrfTokenMemory = '';

export function setCsrfToken(token: string | null | undefined) {
  if (token) {
    csrfTokenMemory = token;
  }
}

export function getCsrfToken() {
  return csrfTokenMemory;
}

const api = axios.create({
  baseURL: ENV.API_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const method = (config.method || 'get').toLowerCase();
  if (['post', 'put', 'patch', 'delete'].includes(method) && csrfTokenMemory) {
    config.headers['X-CSRF-Token'] = csrfTokenMemory;
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    if (response?.data?.csrfToken) {
      setCsrfToken(response.data.csrfToken);
    }
    return response;
  },
  (error) => Promise.reject(error)
);

export function getApiErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.') {
  const axiosError = axios.isAxiosError(error) ? error as AxiosError<{ error?: string; message?: string }> : null;
  return (
    axiosError?.response?.data?.error ||
    axiosError?.response?.data?.message ||
    (error instanceof Error ? error.message : undefined) ||
    fallback
  );
}

export default api;
