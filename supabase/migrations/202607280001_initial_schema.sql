create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  display_name text,
  timezone text not null default 'UTC',
  week_starts_on integer not null default 1 check (week_starts_on between 0 and 6)
);

create table public.modes (
  id text primary key,
  name text not null,
  colour text not null,
  purpose text not null,
  short_rules jsonb not null default '[]'::jsonb,
  allowed_behaviours jsonb not null default '[]'::jsonb,
  prohibited_behaviours jsonb not null default '[]'::jsonb,
  interventions jsonb not null default '[]'::jsonb,
  core_command text not null,
  suggested_durations jsonb not null default '[]'::jsonb,
  sort_order integer not null unique
);

create table public.sessions (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  mode_id text not null references public.modes(id),
  title text not null,
  completion_definition text,
  smallest_next_action text,
  intention text,
  decision_question text,
  required_decision text,
  final_decision text,
  next_action text,
  planned_duration_seconds integer check (planned_duration_seconds is null or planned_duration_seconds > 0),
  started_at timestamptz not null,
  planned_end_at timestamptz,
  ended_at timestamptz,
  actual_duration_seconds integer check (actual_duration_seconds is null or actual_duration_seconds >= 0),
  status text not null check (status in ('active', 'completed')),
  outcome text check (outcome is null or outcome in ('completed', 'partly_completed', 'intentionally_stopped', 'abandoned')),
  outcome_reason text,
  focus_rating integer check (focus_rating is null or focus_rating between 1 and 5),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.interventions (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  session_id uuid not null references public.sessions(id) on delete cascade,
  type text not null,
  prompt text not null,
  response text,
  created_at timestamptz not null default now(),
  session_resumed boolean not null default false,
  session_completed boolean not null default false
);

create table public.parked_thoughts (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  session_id uuid not null references public.sessions(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  dismissed_at timestamptz
);

create index sessions_user_started_idx on public.sessions(user_id, started_at desc);
create index sessions_user_status_idx on public.sessions(user_id, status);
create index sessions_user_mode_idx on public.sessions(user_id, mode_id);
create index interventions_session_idx on public.interventions(session_id, created_at);
create index interventions_user_idx on public.interventions(user_id, created_at desc);
create index parked_thoughts_session_idx on public.parked_thoughts(session_id, created_at);
create index parked_thoughts_user_reviewed_idx on public.parked_thoughts(user_id, reviewed_at) where dismissed_at is null;

alter table public.profiles enable row level security;
alter table public.modes enable row level security;
alter table public.sessions enable row level security;
alter table public.interventions enable row level security;
alter table public.parked_thoughts enable row level security;

create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "modes_read_authenticated" on public.modes for select to authenticated using (true);

create policy "sessions_select_own" on public.sessions for select using (auth.uid() = user_id);
create policy "sessions_insert_own" on public.sessions for insert with check (auth.uid() = user_id);
create policy "sessions_update_own" on public.sessions for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "sessions_delete_own" on public.sessions for delete using (auth.uid() = user_id);

create policy "interventions_select_own" on public.interventions for select using (auth.uid() = user_id);
create policy "interventions_insert_own" on public.interventions for insert with check (
  auth.uid() = user_id and exists (select 1 from public.sessions where sessions.id = session_id and sessions.user_id = auth.uid())
);
create policy "interventions_update_own" on public.interventions for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "interventions_delete_own" on public.interventions for delete using (auth.uid() = user_id);

create policy "parked_thoughts_select_own" on public.parked_thoughts for select using (auth.uid() = user_id);
create policy "parked_thoughts_insert_own" on public.parked_thoughts for insert with check (
  auth.uid() = user_id and exists (select 1 from public.sessions where sessions.id = session_id and sessions.user_id = auth.uid())
);
create policy "parked_thoughts_update_own" on public.parked_thoughts for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "parked_thoughts_delete_own" on public.parked_thoughts for delete using (auth.uid() = user_id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, timezone)
  values (new.id, new.raw_user_meta_data ->> 'display_name', 'UTC')
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();
