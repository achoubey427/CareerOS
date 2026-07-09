-- Create resume_sections table
create table if not exists public.resume_sections (
  user_id uuid references public.profiles(id) on delete cascade not null primary key,
  professional_summary text not null default '',
  experience text not null default '',
  projects text not null default '',
  skills text not null default '',
  education text not null default '',
  certifications text not null default '',
  achievements text not null default '',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for resume_sections
alter table public.resume_sections enable row level security;

-- Create policies for resume_sections
create policy "Users can view their own resume sections."
  on public.resume_sections for select
  using (auth.uid() = user_id);

create policy "Users can insert their own resume sections."
  on public.resume_sections for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own resume sections."
  on public.resume_sections for update
  using (auth.uid() = user_id);

create policy "Users can delete their own resume sections."
  on public.resume_sections for delete
  using (auth.uid() = user_id);

-- Create resume_optimization_history table
create table if not exists public.resume_optimization_history (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  section_name text not null,
  original_content text not null,
  optimized_content text not null,
  current_score integer not null,
  improved_score integer not null,
  improvements jsonb default '[]'::jsonb not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for resume_optimization_history
alter table public.resume_optimization_history enable row level security;

-- Create policies for resume_optimization_history
create policy "Users can view their own optimization history."
  on public.resume_optimization_history for select
  using (auth.uid() = user_id);

create policy "Users can insert their own optimization history."
  on public.resume_optimization_history for insert
  with check (auth.uid() = user_id);

create policy "Users can delete their own optimization history."
  on public.resume_optimization_history for delete
  using (auth.uid() = user_id);

-- Create indexes for performance
create index if not exists resume_optimization_history_user_id_idx on public.resume_optimization_history(user_id);
create index if not exists resume_optimization_history_section_name_idx on public.resume_optimization_history(section_name);

-- Create trigger to automatically update updated_at timestamp on resume_sections
create trigger set_resume_sections_updated_at
  before update on public.resume_sections
  for each row
  execute function public.handle_updated_at();
