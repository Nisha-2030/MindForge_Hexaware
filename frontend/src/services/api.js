import axios from 'axios';

const API_BASE = '/api';

export const api = {
  // Auth
  login: async (username, password) => {
    const res = await axios.post(`${API_BASE}/auth/login`, { username, password });
    return res.data;
  },
  getCurrentUser: async () => {
    const res = await axios.get(`${API_BASE}/auth/me`);
    return res.data;
  },

  // Dashboard
  getDashboard: async () => {
    const res = await axios.get(`${API_BASE}/dashboard`);
    return res.data;
  },

  // Ingestion & Validation
  uploadFile: async (formData) => {
    const res = await axios.post(`${API_BASE}/ingestion/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return res.data;
  },
  profileDataset: async () => {
    const res = await axios.post(`${API_BASE}/validate/profile-dataset`);
    return res.data;
  },
  triggerValidation: async (params) => {
    const res = await axios.post(`${API_BASE}/validate/run`, params);
    return res.data;
  },
  getJobStatus: async (jobId) => {
    const res = await axios.get(`${API_BASE}/ingestion/status/${jobId}`);
    return res.data;
  },

  // Anomalies
  getAnomalies: async (filters = {}) => {
    const res = await axios.get(`${API_BASE}/anomalies`, { params: filters });
    return res.data;
  },
  getAnomalyById: async (id) => {
    const res = await axios.get(`${API_BASE}/anomalies/${id}`);
    return res.data;
  },
  reviewAnomaly: async (id, decision, comments) => {
    const res = await axios.post(`${API_BASE}/anomalies/${id}/review`, {
      record_id: String(id),
      decision,
      comments
    });
    return res.data;
  },

  // Hierarchical
  getEnumerators: async () => {
    const res = await axios.get(`${API_BASE}/enumerators`);
    return res.data;
  },
  getEnumeratorDetail: async (id) => {
    const res = await axios.get(`${API_BASE}/enumerators/${id}`);
    return res.data;
  },
  getClusters: async () => {
    const res = await axios.get(`${API_BASE}/clusters`);
    return res.data;
  },
  getClusterDetail: async (id) => {
    const res = await axios.get(`${API_BASE}/clusters/${id}`);
    return res.data;
  },
  getAggregates: async () => {
    const res = await axios.get(`${API_BASE}/aggregates`);
    return res.data;
  },
  getTemporal: async () => {
    const res = await axios.get(`${API_BASE}/temporal`);
    return res.data;
  },

  // Integrity Rules
  getRules: async () => {
    const res = await axios.get(`${API_BASE}/rules`);
    return res.data;
  },
  createRule: async (ruleData) => {
    const res = await axios.post(`${API_BASE}/rules`, ruleData);
    return res.data;
  },
  updateRule: async (id, ruleData) => {
    const res = await axios.put(`${API_BASE}/rules/${id}`, ruleData);
    return res.data;
  },
  deleteRule: async (id) => {
    const res = await axios.delete(`${API_BASE}/rules/${id}`);
    return res.data;
  },

  // AI Insights
  getInsights: async () => {
    const res = await axios.get(`${API_BASE}/insights`);
    return res.data;
  },

  // Reports
  getReports: async () => {
    const res = await axios.get(`${API_BASE}/reports`);
    return res.data;
  },
  generateReport: async (reportParams) => {
    const res = await axios.post(`${API_BASE}/reports`, reportParams);
    return res.data;
  },

  // Audit Logs & Settings
  getAuditLogs: async () => {
    const res = await axios.get(`${API_BASE}/audit-logs`);
    return res.data;
  },
  getSettings: async () => {
    const res = await axios.get(`${API_BASE}/settings`);
    return res.data;
  }
};
