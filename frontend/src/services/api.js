import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 45000,
});

export const surveyApi = {
  // Upload & Projects
  uploadFile: (formData) => api.post('/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  listSurveys: () => api.get('/surveys'),
  getSurvey: (surveyId) => api.get(`/surveys/${surveyId}`),
  analyzeSurvey: (surveyId, payload) => api.post(`/surveys/${surveyId}/analyze`, payload),

  // Responses & Flagged
  getResponses: (surveyId, params) => api.get(`/surveys/${surveyId}/responses`, { params }),
  getFlagged: (surveyId, params) => api.get(`/surveys/${surveyId}/flagged`, { params }),
  getResponseDetail: (surveyId, responseId, regenerateAi = false) => 
    api.get(`/surveys/${surveyId}/responses/${responseId}`, { params: { regenerate_ai: regenerateAi } }),

  // Analytics & AI Insights
  getAnalytics: (surveyId) => api.get(`/surveys/${surveyId}/analytics`),
  getInsights: (surveyId, refresh = false) => api.get(`/surveys/${surveyId}/insights`, { params: { refresh } }),
  generateReport: (surveyId) => api.post(`/surveys/${surveyId}/report`),
  exportSurvey: (surveyId) => api.get(`/surveys/${surveyId}/export`),

  // Rules Engine
  getRules: () => api.get('/rules'),
  createRule: (rule) => api.post('/rules', rule),
  updateRule: (ruleId, rule) => api.put(`/rules/${ruleId}`, rule),
  deleteRule: (ruleId) => api.delete(`/rules/${ruleId}`),

  // Human in the Loop Review
  submitReview: (responseId, reviewData) => api.post(`/responses/${responseId}/review`, reviewData),

  // Settings
  getSettings: () => api.get('/settings'),
  updateSettings: (settings) => api.put('/settings', settings),
  resetSettings: () => api.post('/settings/reset'),

  // Demo
  loadDemo: () => api.post('/demo/load'),
  getDemoStatus: () => api.get('/demo/status')
};

export default api;
