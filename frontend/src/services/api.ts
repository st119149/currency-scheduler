import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({ baseURL: API_BASE });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;

// Auth
export const login = (data: { username: string; password: string }) =>
  api.post('/auth/login', data).then(r => r.data);
export const register = (data: { username: string; email: string; password: string }) =>
  api.post('/auth/register', data).then(r => r.data);

// Users
export const getUsers = () => api.get('/users').then(r => r.data);
export const getMe = () => api.get('/users/me').then(r => r.data);
export const createUser = (data: any) => api.post('/users', data).then(r => r.data);
export const updateUser = (id: number, data: any) => api.put(`/users/${id}`, data).then(r => r.data);
export const deleteUser = (id: number) => api.delete(`/users/${id}`).then(r => r.data);

// Signatures
export const getServerPublicKey = () => api.get('/signature/server-public-key').then(r => r.data);
export const getServerSignedMessage = () => api.get('/signature/server-signed-message').then(r => r.data);
export const savePublicKey = (publicKey: string) =>
  api.post('/signature/save-public-key', { publicKey }).then(r => r.data);
export const verifyClientSignature = (data: { message: string; signature: string; publicKey: string }) =>
  api.post('/signature/verify-client', data).then(r => r.data);

// Exchange rates
export const getLatestRates = () => api.get('/exchange-rates/latest').then(r => r.data);
export const getCurrencies = () => api.get('/exchange-rates/currencies').then(r => r.data);
export const syncDaily = () => api.post('/exchange-rates/sync/daily').then(r => r.data);
export const syncPeriod = (data: { startDate: string; endDate: string; currencies?: string[] }) =>
  api.post('/exchange-rates/sync/period', data).then(r => r.data);
export const getReport = (startDate: string, endDate: string, currencies: string) =>
  api.get(`/exchange-rates/report?startDate=${startDate}&endDate=${endDate}&currencies=${currencies}`).then(r => r.data);
