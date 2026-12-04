import api from './axios';

export const createAnalysis = (formData) =>
  api.post('/analyses', formData).then((r) => r.data.analysis);

export const listAnalyses = (page = 1, limit = 10) =>
  api.get(`/analyses?page=${page}&limit=${limit}`).then((r) => r.data);

export const getAnalysis = (id) =>
  api.get(`/analyses/${id}`).then((r) => r.data.analysis);

export const deleteAnalysis = (id) =>
  api.delete(`/analyses/${id}`).then((r) => r.data);
