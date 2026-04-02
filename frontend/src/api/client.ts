import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

// --- Programs ---
export const getPrograms = (params?: Record<string, string | number>) =>
  api.get('/programs', { params }).then((r) => r.data);

export const getProgramStats = () =>
  api.get('/programs/stats').then((r) => r.data);

export const getCareers = () =>
  api.get('/programs/careers').then((r) => r.data);

export const getFinancialAid = () =>
  api.get('/programs/financial-aid').then((r) => r.data);

// --- Learners ---
export const getLearners = () =>
  api.get('/learners').then((r) => r.data);

export const createLearner = (data: {
  name: string;
  email: string;
  current_education?: string;
  skills?: string[];
  career_goal?: string;
  state?: string;
}) => api.post('/learners', data).then((r) => r.data);

export const updateLearner = (id: string, data: Record<string, unknown>) =>
  api.put(`/learners/${id}`, data).then((r) => r.data);

export const deleteLearner = (id: string) =>
  api.delete(`/learners/${id}`);

// --- Pathways (Neo4j) ---
export const getFullGraph = () =>
  api.get('/pathways/graph').then((r) => r.data);

export const getSubgraph = (nodeName: string, depth = 2) =>
  api.get(`/pathways/graph/${encodeURIComponent(nodeName)}`, { params: { depth } }).then((r) => r.data);

export const getShortestPath = (fromNode: string, toNode: string) =>
  api.post('/pathways/shortest-path', { from_node: fromNode, to_node: toNode }).then((r) => r.data);

export const getSkillGap = (learnerSkills: string[], targetCareer: string) =>
  api.post('/pathways/skill-gap', { learner_skills: learnerSkills, target_career: targetCareer }).then((r) => r.data);

export const getCareerRecommendations = (skills: string[]) =>
  api.post('/pathways/recommendations', skills).then((r) => r.data);

// --- Chat (RAG) ---
export const sendChatMessage = (data: {
  message: string;
  conversation_history?: { role: string; content: string }[];
  learner_skills?: string[];
  career_goal?: string;
}) => api.post('/chat', data).then((r) => r.data);

export default api;
