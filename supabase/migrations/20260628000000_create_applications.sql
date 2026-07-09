-- Create applications table
create table if not exists public.applications (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  company_name text not null,
  job_title text not null,
  job_description text,
  job_url text,
  location text,
  employment_type text, -- Full-time, Part-time, Contract, Internship, Other
  salary_range text,
  status text not null default 'Wishlist', -- Wishlist, Preparing, Applied, Online Assessment (OA), Interview, Offer, Accepted, Rejected, Withdrawn
  applied_at timestamp with time zone,
  resume_analysis_id uuid references public.resume_analysis(id) on delete set null,
  resume_snapshot_url text,
  resume_snapshot_name text,
  job_match_id uuid references public.job_matches(id) on delete set null,
  ai_recommendations jsonb default '{}'::jsonb not null,
  notes text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create application_events table (timeline events and tasks)
create table if not exists public.application_events (
  id uuid default gen_random_uuid() primary key,
  application_id uuid references public.applications(id) on delete cascade not null,
  event_type text not null, -- system, task, follow_up, note, call, reminder
  title text not null,
  description text,
  due_at timestamp with time zone,
  completed boolean default false not null,
  is_system boolean default false not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Add application_id column to interview_sessions if it does not exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'interview_sessions' 
      AND column_name = 'application_id'
  ) THEN
    ALTER TABLE public.interview_sessions ADD COLUMN application_id uuid REFERENCES public.applications(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Enable Row Level Security (RLS)
alter table public.applications enable row level security;
alter table public.application_events enable row level security;

-- Drop existing policies if they exist to prevent duplicates
drop policy if exists "Users can view their own applications." on public.applications;
drop policy if exists "Users can insert their own applications." on public.applications;
drop policy if exists "Users can update their own applications." on public.applications;
drop policy if exists "Users can delete their own applications." on public.applications;

drop policy if exists "Users can view events for their own applications." on public.application_events;
drop policy if exists "Users can insert events for their own applications." on public.application_events;
drop policy if exists "Users can update events for their own applications." on public.application_events;
drop policy if exists "Users can delete events for their own applications." on public.application_events;

-- Create policies for applications (owner restriction)
create policy "Users can view their own applications."
  on public.applications for select
  using (auth.uid() = user_id);

create policy "Users can insert their own applications."
  on public.applications for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own applications."
  on public.applications for update
  using (auth.uid() = user_id);

create policy "Users can delete their own applications."
  on public.applications for delete
  using (auth.uid() = user_id);

-- Create relational policies for application_events based on application ownership
create policy "Users can view events for their own applications."
  on public.application_events for select
  using (exists (
    select 1 from public.applications
    where applications.id = application_events.application_id
      and applications.user_id = auth.uid()
  ));

create policy "Users can insert events for their own applications."
  on public.application_events for insert
  with check (exists (
    select 1 from public.applications
    where applications.id = application_events.application_id
      and applications.user_id = auth.uid()
  ));

create policy "Users can update events for their own applications."
  on public.application_events for update
  using (exists (
    select 1 from public.applications
    where applications.id = application_events.application_id
      and applications.user_id = auth.uid()
  ));

create policy "Users can delete events for their own applications."
  on public.application_events for delete
  using (exists (
    select 1 from public.applications
    where applications.id = application_events.application_id
      and applications.user_id = auth.uid()
  ));

-- Drop triggers if they exist
drop trigger if exists set_applications_updated_at on public.applications;

-- Create triggers to automatically handle updated_at timestamp
create trigger set_applications_updated_at
  before update on public.applications
  for each row
  execute function public.handle_updated_at();

-- Create indexes for performance optimization
create index if not exists applications_user_id_status_idx on public.applications(user_id, status);
create index if not exists application_events_application_id_idx on public.application_events(application_id, created_at desc);
create index if not exists interview_sessions_application_id_idx on public.interview_sessions(application_id);
