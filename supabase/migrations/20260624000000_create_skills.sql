-- Create user_skills table
create table if not exists public.user_skills (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  name text not null,
  level integer not null check (level >= 0 and level <= 100),
  category text not null check (category in (
    'framework', 'language', 'database', 'cloud', 'tool', 'soft_skill', 'leadership'
  )),
  skill_source text not null check (skill_source in (
    'resume_analysis', 'job_match', 'manual', 'tailored_resume'
  )),
  confidence_score integer check (confidence_score >= 0 and confidence_score <= 100),
  is_recommended boolean default false not null,
  job_match_id uuid references public.job_matches(id) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (user_id, name)
);

-- Enable Row Level Security (RLS)
alter table public.user_skills enable row level security;

-- Drop existing policies if they exist
drop policy if exists "Users can view their own skills." on public.user_skills;
drop policy if exists "Users can insert their own skills." on public.user_skills;
drop policy if exists "Users can update their own skills." on public.user_skills;
drop policy if exists "Users can delete their own skills." on public.user_skills;

-- Create policies restricted to matching user_id
create policy "Users can view their own skills."
  on public.user_skills for select
  using (auth.uid() = user_id);

create policy "Users can insert their own skills."
  on public.user_skills for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own skills."
  on public.user_skills for update
  using (auth.uid() = user_id);

create policy "Users can delete their own skills."
  on public.user_skills for delete
  using (auth.uid() = user_id);

-- Drop trigger if it exists
drop trigger if exists set_user_skills_updated_at on public.user_skills;

-- Create trigger to automatically update updated_at timestamp
create trigger set_user_skills_updated_at
  before update on public.user_skills
  for each row
  execute function public.handle_updated_at();

-- Indexes for performance
create index if not exists user_skills_user_id_idx on public.user_skills(user_id);
create index if not exists user_skills_job_match_id_idx on public.user_skills(job_match_id);
