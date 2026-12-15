-- DAYFLOW database schema (Supabase, Postgres 15+).
-- Run once: Supabase dashboard -> SQL Editor -> New query -> paste this whole file -> Run.

-- Keeps updated_at current on every update.
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- 1. profiles ---------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. user_settings ----------------------------------------------------------
create table public.user_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  timezone text not null default 'UTC',
  week_starts_on smallint not null default 1 check (week_starts_on in (0, 1)),
  focus_minutes smallint not null default 25 check (focus_minutes between 1 and 180),
  short_break_minutes smallint not null default 5 check (short_break_minutes between 1 and 60),
  long_break_minutes smallint not null default 15 check (long_break_minutes between 1 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. tasks (Done = status 'completed' + completed_at, never a delete) --------
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  description text not null default '' check (char_length(description) <= 1000),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  category text not null default 'General' check (char_length(category) between 1 and 40),
  due_date date check (due_date between date '2000-01-01' and date '2100-12-31'),
  status text not null default 'active' check (status in ('active', 'completed')),
  completed_at timestamptz,
  reminder_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tasks_completed_consistent check ((status = 'completed') = (completed_at is not null)),
  constraint tasks_id_user_unique unique (id, user_id)
);
create index tasks_user_status_due_idx on public.tasks (user_id, status, due_date);
create index tasks_user_completed_idx on public.tasks (user_id, completed_at desc) where status = 'completed';

-- 4. habits (target_days: ISO weekdays, 1 = Monday ... 7 = Sunday) -----------
create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  description text not null default '' check (char_length(description) <= 200),
  icon text not null default '✨' check (char_length(icon) between 1 and 16),
  color text not null default 'indigo' check (color in ('indigo', 'green', 'amber', 'rose', 'sky', 'violet')),
  frequency text not null default 'daily' check (frequency in ('daily', 'custom')),
  target_days smallint[] not null default '{1,2,3,4,5,6,7}'
    check (cardinality(target_days) between 1 and 7 and target_days <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[]),
  start_date date not null default current_date check (start_date between date '2000-01-01' and date '2100-12-31'),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint habits_frequency_matches_days check ((frequency = 'daily') = (cardinality(target_days) = 7)),
  constraint habits_id_user_unique unique (id, user_id)
);
create index habits_user_idx on public.habits (user_id) where archived_at is null;

-- 5. habit_completions (one check-in per habit per day) ----------------------
create table public.habit_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  habit_id uuid not null,
  completed_on date not null check (completed_on between date '2000-01-01' and date '2100-12-31'),
  created_at timestamptz not null default now(),
  constraint habit_completions_once_per_day unique (habit_id, completed_on),
  -- composite key: a check-in can only point at a habit owned by the same user
  constraint habit_completions_habit_fk foreign key (habit_id, user_id)
    references public.habits (id, user_id) on delete cascade
);
create index habit_completions_user_day_idx on public.habit_completions (user_id, completed_on);

-- 6. focus_sessions ----------------------------------------------------------
create table public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  task_id uuid,
  mode text not null check (mode in ('focus', 'short', 'long')),
  planned_seconds integer not null check (planned_seconds between 1 and 14400),
  started_at timestamptz not null,
  ended_at timestamptz not null,
  completed boolean not null default true,
  created_at timestamptz not null default now(),
  constraint focus_sessions_time_order check (ended_at >= started_at),
  constraint focus_sessions_task_fk foreign key (task_id, user_id)
    references public.tasks (id, user_id) on delete set null (task_id)
);
create index focus_sessions_user_started_idx on public.focus_sessions (user_id, started_at desc);

-- updated_at triggers ----------------------------------------------------------
create trigger set_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.user_settings for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.tasks for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.habits for each row execute function public.set_updated_at();

-- Row Level Security: every user can only touch their own rows ------------------
alter table public.profiles enable row level security;
alter table public.user_settings enable row level security;
alter table public.tasks enable row level security;
alter table public.habits enable row level security;
alter table public.habit_completions enable row level security;
alter table public.focus_sessions enable row level security;

create policy "own profile" on public.profiles for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "own settings" on public.user_settings for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own tasks" on public.tasks for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own habits" on public.habits for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own check-ins" on public.habit_completions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own focus sessions" on public.focus_sessions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Table privileges: signed-in users only, nothing for anonymous visitors.
revoke all on public.profiles, public.user_settings, public.tasks, public.habits,
  public.habit_completions, public.focus_sessions from anon;
grant select, insert, update, delete on public.profiles, public.user_settings, public.tasks,
  public.habits, public.habit_completions, public.focus_sessions to authenticated;

-- New account -> profile + default settings -------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name) values (new.id, left(nullif(split_part(new.email, '@', 1), ''), 80));
  insert into public.user_settings (user_id) values (new.id);
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Accounts that were created before this script ran
insert into public.profiles (id) select id from auth.users on conflict do nothing;
insert into public.user_settings (user_id) select id from auth.users on conflict do nothing;
