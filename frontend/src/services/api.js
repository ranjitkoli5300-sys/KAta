import axios from 'axios';
import { ENV } from '../utils/env.js';

let csrfTokenMemory = '';

export function setCsrfToken(token) {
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

export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  return (
    error?.response?.data?.error ||
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

export default api;
