import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.startsWith('/auth/')) {
      window.dispatchEvent(new CustomEvent('namai:auth-expired'));
    }
    return Promise.reject(error);
  }
);

// Upload helpers
export const uploadResume = async (formData) => {
  // The shared client leaves Content-Type unset so Axios preserves FormData
  // and the browser attaches the boundary required by Multer.
  const response = await api.post('/uploadResume', formData);
  return response.data;
};

export const analyzeResume = async (text) => {
  const response = await api.post('/analyzeResume', { text });
  return response.data;
};

export const getResumeAnalyses = async () => {
  const response = await api.get('/resumeAnalyses');
  return response.data.analyses;
};

export const getJobMatches = async (domain, skills) => {
  const params = {};
  if (domain) params.domain = domain;
  if (skills && skills.length) params.skills = skills.join(',');
  const response = await api.get('/jobMatches', { params });
  return response.data;
};

export const sendChatMessage = async (message, analysis, conversationId, target) => {
  const response = await api.post('/chat', { message, resumeAnalysis: analysis, conversationId, ...target });
  return response.data;
};

export const getCopilotConversations = async () => (await api.get('/copilot/conversations')).data.conversations;
export const createCopilotConversation = async (payload = {}) => (await api.post('/copilot/conversations', payload)).data.conversation;
export const deleteCopilotConversation = async (id) => api.delete(`/copilot/conversations/${encodeURIComponent(id)}`);

export const matchJobDescription = async (payload) => {
  const response = await api.post('/matchJobDescription', payload);
  return response.data;
};

export const generateCoverLetter = async (payload) => {
  const response = await api.post('/generateCoverLetter', payload);
  return response.data;
};

export const generateInterviewQuestion = async (payload) => {
  const response = await api.post('/generateInterviewQuestion', payload);
  return response.data;
};

export const evaluateInterviewAnswer = async (payload) => {
  const response = await api.post('/evaluateInterviewAnswer', payload);
  return response.data;
};

export const improveBullet = async (payload) => {
  const response = await api.post('/improveBullet', payload);
  return response.data;
};

export const generateSummary = async (payload) => {
  const response = await api.post('/generateSummary', payload);
  return response.data;
};

export const checkHealth = async () => {
  try {
    const res = await api.get('/health');
    return res.data;
  } catch {
    return { status: 'UNAVAILABLE', ai: 'Unavailable', hasApiKey: false };
  }
};

export default api;
