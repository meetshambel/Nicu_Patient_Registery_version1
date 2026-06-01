// Axios instance for NICU API calls
import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const msg = error.response?.data?.error || error.response?.data?.errors?.join(', ') || error.message;
    return Promise.reject(new Error(msg));
  }
);

export const recordsApi = {
  getAll: (page = 1, limit = 10, search = '') =>
    api.get(`/records?page=${page}&limit=${limit}&search=${encodeURIComponent(search)}`),
  getOne: (id) => api.get(`/records/${id}`),
  create: (data) => api.post('/records', data),
  update: (id, data) => api.put(`/records/${id}`, data),
  delete: (id) => api.delete(`/records/${id}`),
  exportAll: () => api.get('/records/export'),
};

export const exportCsvUrl = '/api/records/export/csv';
export const exportExcelUrl = '/api/records/export/excel';

export default api;
