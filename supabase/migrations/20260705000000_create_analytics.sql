-- Create analytics_snapshots table
create table if not exists public.analytics_snapshots (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  snapshot_date date not null,
  resume_score integer check (resume_score >= 0 and resume_score <= 100),
  ats_score integer check (ats_score >= 0 and ats_score <= 100),
  career_readiness integer check (career_readiness >= 0 and career_readiness <= 100),
  roadmap_progress integer check (roadmap_progress >= 0 and roadmap_progress <= 100),
  active_skills integer check (active_skills >= 0),
  applications_count integer check (applications_count >= 0),
  interviews_completed integer check (interviews_completed >= 0),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  constraint analytics_snapshots_user_date_key unique (user_id, snapshot_date)
);

-- Enable RLS
alter table public.analytics_snapshots enable row level security;

-- Create policies for analytics_snapshots
create policy "Users can view their own analytics snapshots."
  on public.analytics_snapshots for select
  using (auth.uid() = user_id);

create policy "Users can insert their own analytics snapshots."
  on public.analytics_snapshots for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own analytics snapshots."
  on public.analytics_snapshots for update
  using (auth.uid() = user_id);

create policy "Users can delete their own analytics snapshots."
  on public.analytics_snapshots for delete
  using (auth.uid() = user_id);

-- Create indexes for performance
create index if not exists analytics_snapshots_user_id_date_idx on public.analytics_snapshots(user_id, snapshot_date desc);

-- Create trigger to automatically update updated_at timestamp
create trigger set_analytics_snapshots_updated_at
  before update on public.analytics_snapshots
  for each row
  execute function public.handle_updated_at();
