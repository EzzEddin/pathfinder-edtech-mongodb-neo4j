export interface Career {
  _id: string;
  name: string;
  sector: string;
  avg_salary: string;
  description: string;
}

export interface Program {
  _id: string;
  name: string;
  type: string;
  duration: string;
  sector: string;
  description: string;
  skills_taught: string[];
  leads_to_careers: string[];
  cost_estimate: string;
  state: string;
}

export interface FinancialAid {
  _id: string;
  name: string;
  type: string;
  eligibility: string;
  amount: string;
  description: string;
}

export interface Learner {
  _id: string;
  name: string;
  email: string;
  current_education: string;
  skills: string[];
  career_goal: string;
  state: string;
  created_at: string;
}

export interface GraphNode {
  id: string;
  labels: string[];
  name: string;
  sector?: string;
  avg_salary?: string;
  type?: string;
  duration?: string;
  description?: string;
}

export interface GraphEdge {
  source: string;
  target: string;
  type: string;
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface SkillGapResult {
  target_career: string;
  required_skills: string[];
  matched_skills: string[];
  missing_skills: string[];
  match_percentage: number;
  recommended_programs: {
    program: string;
    teaches_missing: string[];
    duration: string;
    type: string;
    cost: string;
  }[];
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ProgramStats {
  by_sector: { _id: string; count: number }[];
  by_type: { _id: string; count: number }[];
  total_programs: number;
  avg_skills_per_program: number;
}
