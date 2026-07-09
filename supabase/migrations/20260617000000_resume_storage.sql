-- Create a private resumes bucket if it does not exist
insert into storage.buckets (id, name, public)
values ('resumes', 'resumes', false)
on conflict (id) do nothing;

-- Set up Row Level Security (RLS) policies for storage.objects
-- Enable RLS on storage.objects (if not already enabled)
alter table storage.objects enable row level security;

-- Drop existing policies on storage.objects for resumes if any exist
drop policy if exists "Allow owners to read own resume" on storage.objects;
drop policy if exists "Allow authenticated uploads to own folder" on storage.objects;
drop policy if exists "Allow owners to update own resume" on storage.objects;
drop policy if exists "Allow owners to delete own resume" on storage.objects;

-- Create policies for resumes bucket (restricted to owner by folder nameauth.uid())
create policy "Allow owners to read own resume"
  on storage.objects for select
  using (
    bucket_id = 'resumes'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Allow authenticated uploads to own folder"
  on storage.objects for insert
  with check (
    bucket_id = 'resumes'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Allow owners to update own resume"
  on storage.objects for update
  using (
    bucket_id = 'resumes'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Allow owners to delete own resume"
  on storage.objects for delete
  using (
    bucket_id = 'resumes'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Extend public.profiles table with resume metadata columns
alter table public.profiles
add column if not exists resume_url text,
add column if not exists resume_file_name text,
add column if not exists resume_uploaded_at timestamp with time zone;
