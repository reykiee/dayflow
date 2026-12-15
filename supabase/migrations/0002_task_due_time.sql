-- Adds an optional deadline time to tasks (a task without a time is due at the end of its day).
-- Run once in the Supabase SQL Editor, after 0001_init.sql. Safe to run twice.
alter table public.tasks add column if not exists due_time time;

do $$ begin
  alter table public.tasks add constraint tasks_due_time_needs_date check (due_time is null or due_date is not null);
exception when duplicate_object then null;
end $$;
