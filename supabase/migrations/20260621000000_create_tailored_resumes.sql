-- Create tailored_resumes table
create table if not exists public.tailored_resumes (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  job_match_id uuid references public.job_matches(id) on delete cascade not null unique,
  original_resume text not null,
  tailored_resume text not null,
  ats_before integer not null,
  ats_after integer not null,
  optimization_score integer not null,
  keywords_added jsonb default '[]'::jsonb not null,
  keywords_missing jsonb default '[]'::jsonb not null,
  optimization_summary text not null,
  status text default 'completed' not null check (status in ('generating', 'completed', 'failed')),
  generation_source text not null check (generation_source in ('gemini', 'cached', 'regenerated')),
  source_match_created_at timestamp with time zone not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security (RLS)
alter table public.tailored_resumes enable row level security;

-- Drop existing policies if they exist
drop policy if exists "Users can view their own tailored resumes." on public.tailored_resumes;
drop policy if exists "Users can insert their own tailored resumes." on public.tailored_resumes;
drop policy if exists "Users can update their own tailored resumes." on public.tailored_resumes;
drop policy if exists "Users can delete their own tailored resumes." on public.tailored_resumes;

-- Create policies restricted to matching user_id
create policy "Users can view their own tailored resumes."
  on public.tailored_resumes for select
  using (auth.uid() = user_id);

create policy "Users can insert their own tailored resumes."
  on public.tailored_resumes for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own tailored resumes."
  on public.tailored_resumes for update
  using (auth.uid() = user_id);

create policy "Users can delete their own tailored resumes."
  on public.tailored_resumes for delete
  using (auth.uid() = user_id);

-- Drop trigger if it exists
drop trigger if exists set_tailored_resumes_updated_at on public.tailored_resumes;

-- Create trigger to automatically update updated_at timestamp
create trigger set_tailored_resumes_updated_at
  before update on public.tailored_resumes
  for each row
  execute function public.handle_updated_at();

-- Create index for performance
create index if not exists tailored_resumes_job_match_id_idx on public.tailored_resumes(job_match_id);
