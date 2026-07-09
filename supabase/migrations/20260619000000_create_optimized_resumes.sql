-- Create optimized_resumes table
create table if not exists public.optimized_resumes (
  user_id uuid references public.profiles(id) on delete cascade not null primary key,
  original_resume text not null,
  optimized_resume text not null,
  ats_before integer not null,
  ats_after integer not null,
  optimization_score integer not null,
  ats_improvements jsonb default '[]'::jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security (RLS)
alter table public.optimized_resumes enable row level security;

-- Drop existing policies if they exist
drop policy if exists "Users can view their own optimized resumes." on public.optimized_resumes;
drop policy if exists "Users can insert their own optimized resumes." on public.optimized_resumes;
drop policy if exists "Users can update their own optimized resumes." on public.optimized_resumes;
drop policy if exists "Users can delete their own optimized resumes." on public.optimized_resumes;

-- Create policies restricted to matching user_id
create policy "Users can view their own optimized resumes."
  on public.optimized_resumes for select
  using (auth.uid() = user_id);

create policy "Users can insert their own optimized resumes."
  on public.optimized_resumes for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own optimized resumes."
  on public.optimized_resumes for update
  using (auth.uid() = user_id);

create policy "Users can delete their own optimized resumes."
  on public.optimized_resumes for delete
  using (auth.uid() = user_id);

-- Drop trigger if it exists
drop trigger if exists set_optimized_resumes_updated_at on public.optimized_resumes;

-- Create trigger to automatically update updated_at timestamp using existing function
create trigger set_optimized_resumes_updated_at
  before update on public.optimized_resumes
  for each row
  execute function public.handle_updated_at();
