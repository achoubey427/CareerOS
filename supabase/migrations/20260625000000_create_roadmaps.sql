-- Create career_roadmaps table referencing auth.users directly
create table if not exists public.career_roadmaps (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  target_role text not null,
  title text not null,
  roadmap_json jsonb not null,
  progress_percentage integer default 0 not null check (progress_percentage >= 0 and progress_percentage <= 100),
  version integer default 1 not null,
  is_active boolean default true not null,
  status text default 'active' not null check (status in ('draft', 'active', 'completed', 'archived')),
  generated_reason text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security (RLS)
alter table public.career_roadmaps enable row level security;

-- Drop existing policies if they exist
drop policy if exists "Users can view their own roadmaps." on public.career_roadmaps;
drop policy if exists "Users can insert their own roadmaps." on public.career_roadmaps;
drop policy if exists "Users can update their own roadmaps." on public.career_roadmaps;
drop policy if exists "Users can delete their own roadmaps." on public.career_roadmaps;

-- Create security policies restricted to owner user_id
create policy "Users can view their own roadmaps."
  on public.career_roadmaps for select
  using (auth.uid() = user_id);

create policy "Users can insert their own roadmaps."
  on public.career_roadmaps for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own roadmaps."
  on public.career_roadmaps for update
  using (auth.uid() = user_id);

create policy "Users can delete their own roadmaps."
  on public.career_roadmaps for delete
  using (auth.uid() = user_id);

-- Drop trigger if it exists
drop trigger if exists set_career_roadmaps_updated_at on public.career_roadmaps;

-- Create trigger to automatically update updated_at timestamp using existing function
create trigger set_career_roadmaps_updated_at
  before update on public.career_roadmaps
  for each row
  execute function public.handle_updated_at();

-- Partial unique index to guarantee that a user can never have more than one active roadmap
create unique index if not exists career_roadmap_single_active_idx
on public.career_roadmaps(user_id)
where is_active = true;

-- History index to speed up history page queries in the future
create index if not exists career_roadmaps_created_idx
on public.career_roadmaps(user_id, created_at desc);
