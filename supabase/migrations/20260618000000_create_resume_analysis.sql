-- Create resume_analysis table
create table if not exists public.resume_analysis (
  user_id uuid references public.profiles(id) on delete cascade not null primary key,
  resume_text text,
  resume_score integer,
  ats_score integer,
  strengths jsonb default '[]'::jsonb,
  weaknesses jsonb default '[]'::jsonb,
  missing_skills jsonb default '[]'::jsonb,
  suggestions jsonb default '[]'::jsonb,
  analysis_status text not null default 'pending', -- pending, completed, failed
  analyzed_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security (RLS)
alter table public.resume_analysis enable row level security;

-- Drop existing policies if they exist
drop policy if exists "Users can view their own analysis." on public.resume_analysis;
drop policy if exists "Users can insert their own analysis." on public.resume_analysis;
drop policy if exists "Users can update their own analysis." on public.resume_analysis;
drop policy if exists "Users can delete their own analysis." on public.resume_analysis;

-- Create policies restricted to matching user_id
create policy "Users can view their own analysis."
  on public.resume_analysis for select
  using (auth.uid() = user_id);

create policy "Users can insert their own analysis."
  on public.resume_analysis for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own analysis."
  on public.resume_analysis for update
  using (auth.uid() = user_id);

create policy "Users can delete their own analysis."
  on public.resume_analysis for delete
  using (auth.uid() = user_id);
