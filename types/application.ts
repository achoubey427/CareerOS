export type ApplicationStatus =
  | 'Wishlist'
  | 'Preparing'
  | 'Applied'
  | 'Online Assessment (OA)'
  | 'Interview'
  | 'Offer'
  | 'Accepted'
  | 'Rejected'
  | 'Withdrawn';

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  'Wishlist',
  'Preparing',
  'Applied',
  'Online Assessment (OA)',
  'Interview',
  'Offer',
  'Accepted',
  'Rejected',
  'Withdrawn'
];

export type EmploymentType =
  | 'Full-time'
  | 'Part-time'
  | 'Contract'
  | 'Internship'
  | 'Other';

export const EMPLOYMENT_TYPES: EmploymentType[] = [
  'Full-time',
  'Part-time',
  'Contract',
  'Internship',
  'Other'
];

export type TimelineEventType =
  | 'system'
  | 'task'
  | 'follow_up'
  | 'note'
  | 'call'
  | 'reminder';

export interface AIInsights {
  recruiter_outreach?: string;
  follow_up_template?: string;
  strategic_prep?: string[];
  company_research?: string[];
  interview_focus?: string[];
  negotiation_notes?: string;
}

export interface Application {
  id: string;
  user_id: string;
  company_name: string;
  job_title: string;
  job_description: string | null;
  job_url: string | null;
  location: string | null;
  employment_type: EmploymentType | null;
  salary_range: string | null;
  status: ApplicationStatus;
  applied_at: string | null;
  resume_analysis_id: string | null;
  resume_snapshot_url: string | null;
  resume_snapshot_name: string | null;
  job_match_id: string | null;
  ai_recommendations: AIInsights | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  
  // Relations mapped by API responses
  job_match?: {
    match_score: number;
    match_grade: string;
  } | null;
  interview_sessions?: Array<{
    id: string;
    interview_type: string;
    overall_score: number | null;
    completed_at: string | null;
  }> | null;
  events?: ApplicationEvent[] | null;
}

export interface ApplicationEvent {
  id: string;
  application_id: string;
  event_type: TimelineEventType;
  title: string;
  description: string | null;
  due_at: string | null;
  completed: boolean;
  is_system: boolean;
  created_at: string;
}

// Status visual tags color mapping helper
export function getStatusStyle(status: ApplicationStatus): {
  color: string;
  bg: string;
  border: string;
} {
  switch (status) {
    case 'Wishlist':
      return { color: 'text-slate-400', bg: 'bg-slate-500/10', border: 'border-slate-500/20' };
    case 'Preparing':
      return { color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20' };
    case 'Applied':
      return { color: 'text-cyan-400', bg: 'bg-cyan-500/10', border: 'border-cyan-500/20' };
    case 'Online Assessment (OA)':
      return { color: 'text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/20' };
    case 'Interview':
      return { color: 'text-violet-400', bg: 'bg-violet-500/10', border: 'border-violet-500/20' };
    case 'Offer':
      return { color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' };
    case 'Accepted':
      return { color: 'text-emerald-400', bg: 'bg-emerald-500/20', border: 'border-emerald-500/30' };
    case 'Rejected':
      return { color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/20' };
    case 'Withdrawn':
      return { color: 'text-slate-500', bg: 'bg-slate-800/10', border: 'border-slate-700/20' };
    default:
      return { color: 'text-slate-400', bg: 'bg-slate-800', border: 'border-slate-700' };
  }
}
