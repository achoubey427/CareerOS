-- Create copilot_sessions table
create table if not exists public.copilot_sessions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  title text not null default 'New Conversation',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for copilot_sessions
alter table public.copilot_sessions enable row level security;

-- Create policies for copilot_sessions
create policy "Users can view their own copilot sessions."
  on public.copilot_sessions for select
  using (auth.uid() = user_id);

create policy "Users can insert their own copilot sessions."
  on public.copilot_sessions for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own copilot sessions."
  on public.copilot_sessions for update
  using (auth.uid() = user_id);

create policy "Users can delete their own copilot sessions."
  on public.copilot_sessions for delete
  using (auth.uid() = user_id);

-- Create copilot_messages table
create table if not exists public.copilot_messages (
  id uuid default gen_random_uuid() primary key,
  session_id uuid references public.copilot_sessions(id) on delete cascade not null,
  role text not null check (role in ('user', 'model')),
  content text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  -- Nullable metadata columns for future expansion
  model text,
  provider text,
  citations jsonb,
  confidence double precision,
  execution_time integer,
  token_usage jsonb,
  actions jsonb
);

-- Enable RLS for copilot_messages
alter table public.copilot_messages enable row level security;

-- Create policies for copilot_messages
create policy "Users can view messages from their own sessions."
  on public.copilot_messages for select
  using (
    exists (
      select 1 from public.copilot_sessions
      where public.copilot_sessions.id = session_id
      and public.copilot_sessions.user_id = auth.uid()
    )
  );

create policy "Users can insert messages into their own sessions."
  on public.copilot_messages for insert
  with check (
    exists (
      select 1 from public.copilot_sessions
      where public.copilot_sessions.id = session_id
      and public.copilot_sessions.user_id = auth.uid()
    )
  );

create policy "Users can delete messages from their own sessions."
  on public.copilot_messages for delete
  using (
    exists (
      select 1 from public.copilot_sessions
      where public.copilot_sessions.id = session_id
      and public.copilot_sessions.user_id = auth.uid()
    )
  );

-- Create indexes for performance
create index if not exists copilot_sessions_user_id_idx on public.copilot_sessions(user_id);
create index if not exists copilot_messages_session_id_idx on public.copilot_messages(session_id);

-- Create trigger to automatically update updated_at timestamp on copilot_sessions
create trigger set_copilot_sessions_updated_at
  before update on public.copilot_sessions
  for each row
  execute function public.handle_updated_at();
