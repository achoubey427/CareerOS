-- Check if id column already exists in resume_analysis, if not, create it
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
          AND table_name = 'resume_analysis' 
          AND column_name = 'id'
    ) THEN
        ALTER TABLE public.resume_analysis ADD COLUMN id uuid DEFAULT gen_random_uuid() UNIQUE;
    END IF;
END $$;

-- Create job_matches table
create table if not exists public.job_matches (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  resume_analysis_id uuid references public.resume_analysis(id) on delete cascade not null,
  job_title text not null,
  company_name text not null,
  job_description text not null,
  match_score integer not null,
  match_grade text not null,
  skills_score integer not null,
  experience_score integer not null,
  education_score integer not null,
  keyword_score integer not null,
  matching_keywords jsonb default '[]'::jsonb not null,
  missing_keywords jsonb default '[]'::jsonb not null,
  critical_missing_keywords jsonb default '[]'::jsonb not null,
  strengths jsonb default '[]'::jsonb not null,
  weaknesses jsonb default '[]'::jsonb not null,
  recommendations jsonb default '[]'::jsonb not null,
  optimized_for_job boolean default false not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security (RLS)
alter table public.job_matches enable row level security;

-- Drop existing policies if they exist
drop policy if exists "Users can view their own job matches." on public.job_matches;
drop policy if exists "Users can insert their own job matches." on public.job_matches;
drop policy if exists "Users can update their own job matches." on public.job_matches;
drop policy if exists "Users can delete their own job matches." on public.job_matches;

-- Create policies restricted to matching user_id
create policy "Users can view their own job matches."
  on public.job_matches for select
  using (auth.uid() = user_id);

create policy "Users can insert their own job matches."
  on public.job_matches for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own job matches."
  on public.job_matches for update
  using (auth.uid() = user_id);

create policy "Users can delete their own job matches."
  on public.job_matches for delete
  using (auth.uid() = user_id);

-- Drop trigger if it exists
drop trigger if exists set_job_matches_updated_at on public.job_matches;

-- Create trigger to automatically update updated_at timestamp using existing function
create trigger set_job_matches_updated_at
  before update on public.job_matches
  for each row
  execute function public.handle_updated_at();

-- Create index for performance
create index if not exists job_matches_user_id_created_at_idx on public.job_matches(user_id, created_at desc);
