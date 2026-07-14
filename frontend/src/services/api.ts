import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Automatically inject JWT token into requests if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('smartcity_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Authentication APIs
export const authService = {
  login: async (credentials: any) => {
    const res = await api.post('/auth/login', credentials);
    return res.data;
  },
  register: async (citizenData: any) => {
    const res = await api.post('/auth/register', citizenData);
    return res.data;
  },
  getProfile: async () => {
    const res = await api.get('/auth/profile');
    return res.data;
  },
};

// Complaint APIs
export const complaintService = {
  submit: async (formData: FormData) => {
    const res = await api.post('/complaints', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data;
  },
  getAll: async (filters: any = {}) => {
    const res = await api.get('/complaints', { params: filters });
    return res.data;
  },
  getDetails: async (id: string) => {
    const res = await api.get(`/complaints/${id}`);
    return res.data;
  },
  updateStatus: async (id: string, updateData: FormData) => {
    const res = await api.patch(`/complaints/${id}/status`, updateData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data;
  },
  assignDepartment: async (id: string, assignData: any) => {
    const res = await api.post(`/complaints/${id}/assign`, assignData);
    return res.data;
  },
  rate: async (id: string, ratingData: any) => {
    const res = await api.post(`/complaints/${id}/rate`, ratingData);
    return res.data;
  },
  getReceiptUrl: (id: string) => {
    return `${API_BASE_URL}/complaints/${id}/receipt`;
  },
};

// Analytics APIs
export const analyticsService = {
  getSummary: async () => {
    const res = await api.get('/analytics/summary');
    return res.data;
  },
  getHeatmap: async () => {
    const res = await api.get('/analytics/heatmap');
    return res.data;
  },
};

// Admin/Staff APIs
export const adminService = {
  getWards: async () => {
    const res = await api.get('/admin/wards');
    return res.data;
  },
  getDepartments: async () => {
    const res = await api.get('/admin/departments');
    return res.data;
  },
  createUser: async (staffData: any) => {
    const res = await api.post('/admin/users', staffData);
    return res.data;
  },
  getUsers: async (role?: string) => {
    const res = await api.get('/admin/users', { params: { role } });
    return res.data;
  },
  getAuditLogs: async () => {
    const res = await api.get('/admin/logs');
    return res.data;
  },
};
