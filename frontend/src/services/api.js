/**
 * API Service — Axios wrapper for Flask backend
 * Handles all HTTP requests with error handling
 */
import axios from 'axios';

const API_BASE = '/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 120000, // 2 minutes for ML training
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message = error.response?.data?.error || error.message || 'Unknown error';
    console.error('API Error:', message);
    return Promise.reject(new Error(message));
  }
);

/** Health check */
export const checkHealth = () => api.get('/health');

/** Generate synthetic dataset */
export const generateDataset = () => api.post('/generate-dataset');

/** Upload CSV file */
export const uploadCSV = (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return api.post('/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

/** Train ML models */
export const trainModels = () => api.post('/train');

/** Get cost predictions */
export const getPredictions = () => api.get('/predictions');

/** Get cluster analysis */
export const getClusters = () => api.get('/clusters');

/** Get anomaly detection results */
export const getAnomalies = () => api.get('/anomalies');

/** Get optimization recommendations */
export const getRecommendations = () => api.get('/recommendations');

/** Get dashboard data */
export const getDashboard = (params = {}) => api.get('/dashboard', { params });

/** Get filter options */
export const getFilterOptions = () => api.get('/filter-options');

/** Get budget burn-rate insight */
export const getBudgetInsights = (params = {}) => api.get('/budget-insights', { params });

/** Predict single resource cost */
export const predictCost = (data) => api.post('/predict', data);

/** Simulate a what-if optimization scenario */
export const simulateScenario = (data) => api.post('/simulate-scenario', data);

/** Export full report */
export const exportReport = () => api.get('/export-report');

export default api;
