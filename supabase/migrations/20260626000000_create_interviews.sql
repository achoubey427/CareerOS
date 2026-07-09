-- Create interview_sessions table
create table if not exists public.interview_sessions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  roadmap_id uuid references public.career_roadmaps(id) on delete set null,
  phase_id uuid,
  milestone_id uuid,
  interview_type text not null check (interview_type in ('technical', 'behavioral', 'system_design', 'general')),
  target_role text not null,
  company_name text,
  programming_language text,
  difficulty text not null check (difficulty in ('junior', 'mid', 'senior', 'lead')),
  duration_minutes integer check (duration_minutes > 0),
  actual_duration_minutes integer check (actual_duration_minutes >= 0),
  status text default 'pending' not null check (status in (
    'pending', 'in_progress', 'paused', 'completed', 'abandoned', 'cancelled'
  )),
  total_questions integer default 0 not null check (total_questions >= 0),
  answered_questions integer default 0 not null check (answered_questions >= 0),
  model_used text default 'gemini-2.5-flash' not null,
  prompt_version integer default 1 not null check (prompt_version > 0),
  overall_score integer check (overall_score >= 0 and overall_score <= 100),
  technical_score integer check (technical_score >= 0 and technical_score <= 100),
  communication_score integer check (communication_score >= 0 and communication_score <= 100),
  confidence_score integer check (confidence_score >= 0 and confidence_score <= 100),
  problem_solving_score integer check (problem_solving_score >= 0 and problem_solving_score <= 100),
  feedback text,
  weak_skills jsonb default '[]'::jsonb not null,
  strengths jsonb default '[]'::jsonb not null,
  job_description_snapshot text,
  version integer default 1 not null,
  started_at timestamp with time zone,
  completed_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  constraint check_answered_questions_limit check (answered_questions <= total_questions)
);

-- Enable Row Level Security (RLS) for interview_sessions
alter table public.interview_sessions enable row level security;

-- Create interview_questions table
create table if not exists public.interview_questions (
  id uuid default gen_random_uuid() primary key,
  session_id uuid references public.interview_sessions(id) on delete cascade not null,
  order_index integer not null check (order_index >= 0),
  question_type text not null check (question_type in (
    'technical', 'behavioral', 'coding', 'debugging', 'architecture', 'system_design', 'hr'
  )),
  question_difficulty text not null check (question_difficulty in ('easy', 'medium', 'hard')),
  answer_type text not null check (answer_type in ('text', 'code', 'voice', 'mcq', 'diagram')),
  question_text text not null,
  expected_answer text,
  user_answer text,
  feedback text,
  strengths jsonb default '[]'::jsonb not null,
  improvements jsonb default '[]'::jsonb not null,
  score integer check (score >= 0 and score <= 100),
  related_skills jsonb default '[]'::jsonb not null,
  follow_up_question text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security (RLS) for interview_questions
alter table public.interview_questions enable row level security;

-- Policies for public.interview_sessions
create policy "Users can view their own interview sessions."
  on public.interview_sessions for select
  using (auth.uid() = user_id);

create policy "Users can insert their own interview sessions."
  on public.interview_sessions for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own interview sessions."
  on public.interview_sessions for update
  using (auth.uid() = user_id);

create policy "Users can delete their own interview sessions."
  on public.interview_sessions for delete
  using (auth.uid() = user_id);

-- Policies for public.interview_questions
create policy "Users can view questions from their own sessions."
  on public.interview_questions for select
  using (
    exists (
      select 1 from public.interview_sessions s
      where s.id = session_id and s.user_id = auth.uid()
    )
  );

create policy "Users can insert questions into their own sessions."
  on public.interview_questions for insert
  with check (
    exists (
      select 1 from public.interview_sessions s
      where s.id = session_id and s.user_id = auth.uid()
    )
  );

create policy "Users can update questions in their own sessions."
  on public.interview_questions for update
  using (
    exists (
      select 1 from public.interview_sessions s
      where s.id = session_id and s.user_id = auth.uid()
    )
  );

create policy "Users can delete questions from their own sessions."
  on public.interview_questions for delete
  using (
    exists (
      select 1 from public.interview_sessions s
      where s.id = session_id and s.user_id = auth.uid()
    )
  );

-- Triggers for updated_at timestamps
create trigger set_interview_sessions_updated_at
  before update on public.interview_sessions
  for each row
  execute function public.handle_updated_at();

create trigger set_interview_questions_updated_at
  before update on public.interview_questions
  for each row
  execute function public.handle_updated_at();

-- Indexes for performance
create index if not exists interview_sessions_user_id_created_idx
  on public.interview_sessions(user_id, created_at desc);

create index if not exists interview_sessions_roadmap_id_idx
  on public.interview_sessions(roadmap_id);

-- Composite index to speed up loading ordered questions for a session
create unique index if not exists interview_questions_session_id_order_idx
  on public.interview_questions(session_id, order_index);
