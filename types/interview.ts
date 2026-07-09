export interface InterviewSession {
  id: string;
  user_id: string;
  roadmap_id: string | null;
  phase_id: string | null;
  milestone_id: string | null;
  interview_type: 'technical' | 'behavioral' | 'system_design' | 'general';
  target_role: string;
  company_name: string | null;
  programming_language: string | null;
  difficulty: 'junior' | 'mid' | 'senior' | 'lead';
  duration_minutes: number | null;
  actual_duration_minutes: number | null;
  status: 'pending' | 'in_progress' | 'paused' | 'completed' | 'abandoned' | 'cancelled';
  total_questions: number;
  answered_questions: number;
  model_used: string;
  prompt_version: number;
  overall_score: number | null;
  technical_score: number | null;
  communication_score: number | null;
  confidence_score: number | null;
  problem_solving_score: number | null;
  feedback: string | null;
  weak_skills: string[]; // JSON Array parsed on client
  strengths: string[]; // JSON Array parsed on client
  job_description_snapshot: string | null;
  version: number;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface InterviewQuestion {
  id: string;
  session_id: string;
  order_index: number;
  question_type: 'technical' | 'behavioral' | 'coding' | 'debugging' | 'architecture' | 'system_design' | 'hr';
  question_difficulty: 'easy' | 'medium' | 'hard';
  answer_type: 'text' | 'code' | 'voice' | 'mcq' | 'diagram';
  question_text: string;
  expected_answer: string | null;
  user_answer: string | null;
  feedback: string | null;
  strengths: string[]; // JSON Array parsed on client
  improvements: string[]; // JSON Array parsed on client
  score: number | null;
  related_skills: string[]; // JSON Array parsed on client
  follow_up_question: string | null;
  created_at: string;
  updated_at: string;
}
