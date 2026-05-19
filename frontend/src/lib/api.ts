import axios from 'axios';

const rawApiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
const API_BASE = rawApiBase.endsWith('/api')
  ? rawApiBase
  : `${rawApiBase.replace(/\/$/, '')}/api`;

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor — attach JWT
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Response interceptor — handle 401 and token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('refreshToken');
        if (refreshToken) {
          const { data } = await axios.post(`${API_BASE}/auth/refresh`, { refreshToken });
          localStorage.setItem('accessToken', data.accessToken);
          originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
          return api(originalRequest);
        }
      } catch {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        if (typeof window !== 'undefined') {
          window.location.href = '/login';
        }
      }
    }

    return Promise.reject(error);
  }
);

// ── Auth APIs ─────────────────────────────────
export const authAPI = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  refresh: (refreshToken: string) =>
    api.post('/auth/refresh', { refreshToken }),
  me: () => api.get('/auth/me'),
};

// ── Goal APIs ─────────────────────────────────
export const goalAPI = {
  getMySheet: () => api.get('/goals/my-sheet'),
  addGoal: (sheetId: string, data: any) =>
    api.post(`/goals/sheet/${sheetId}/goal`, data),
  updateGoal: (goalId: string, data: any) =>
    api.put(`/goals/${goalId}`, data),
  deleteGoal: (goalId: string) =>
    api.delete(`/goals/${goalId}`),
  submitSheet: (sheetId: string) =>
    api.post(`/goals/sheet/${sheetId}/submit`),
  getTeamSheets: () => api.get('/goals/team'),
  approveSheet: (sheetId: string) =>
    api.put(`/goals/sheet/${sheetId}/approve`),
  returnSheet: (sheetId: string, comment: string) =>
    api.put(`/goals/sheet/${sheetId}/return`, { comment }),
  inlineEdit: (goalId: string, data: any) =>
    api.put(`/goals/${goalId}/inline-edit`, data),
  unlockSheet: (sheetId: string) =>
    api.put(`/goals/sheet/${sheetId}/unlock`),
  pushSharedGoal: (data: any) =>
    api.post('/goals/shared/push', data),
  getSharedGoals: (sheetId: string) =>
    api.get(`/goals/shared/${sheetId}`),
};

// ── Achievement / Check-in APIs ───────────────
export const achievementAPI = {
  getAchievements: (sheetId: string, period: string) =>
    api.get(`/checkins/achievements/${sheetId}/${period}`),
  logAchievement: (goalId: string, period: string, data: any) =>
    api.put(`/checkins/achievements/${goalId}/${period}`, data),
  getTeamCheckInView: (period: string) =>
    api.get(`/checkins/team/${period}`),
  submitCheckIn: (data: any) =>
    api.post('/checkins', data),
  getCheckInHistory: (employeeId: string, period: string) =>
    api.get(`/checkins/${employeeId}/${period}`),
};

// ── Reports / Analytics APIs ──────────────────
export const reportAPI = {
  getActiveCycle: () => api.get('/reports/active'),
  getQoQTrends: (params?: any) => api.get('/reports/analytics/qoq-trends', { params }),
  getCompletionHeatmap: () => api.get('/reports/analytics/completion-heatmap'),
  getGoalDistribution: () => api.get('/reports/analytics/goal-distribution'),
  getManagerEffectiveness: () => api.get('/reports/analytics/manager-effectiveness'),
  getOrgStats: () => api.get('/reports/analytics/org-stats'),
  exportCSV: (cycleId: string, type?: string) =>
    api.get('/reports/export', { params: { cycleId, type }, responseType: 'blob' }),
  runEscalations: () => api.post('/reports/escalations/run'),
};

// ── Admin APIs ────────────────────────────────
export const adminAPI = {
  getCycles: () => api.get('/admin/cycles'),
  createCycle: (data: any) => api.post('/admin/cycles', data),
  activateCycle: (id: string) => api.put(`/admin/cycles/${id}/activate`),
  getUsers: () => api.get('/admin/users'),
  createUser: (data: any) => api.post('/admin/users', data),
  updateUser: (id: string, data: any) => api.put(`/admin/users/${id}`, data),
  getThrustAreas: () => api.get('/admin/thrust-areas'),
  createThrustArea: (name: string) => api.post('/admin/thrust-areas', { name }),
  getAuditLogs: (params?: any) => api.get('/admin/audit-logs', { params }),
  getEscalationRules: () => api.get('/admin/escalations/rules'),
  createEscalationRule: (data: any) => api.post('/admin/escalations/rules', data),
  updateEscalationRule: (id: string, data: any) => api.put(`/admin/escalations/rules/${id}`, data),
};

// ── Notification APIs ─────────────────────────
export const notificationAPI = {
  getAll: (unread?: boolean) => api.get('/notifications', { params: { unread } }),
  markRead: (id: string) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
};

export default api;
