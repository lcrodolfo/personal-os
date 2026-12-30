create extension if not exists "pgcrypto";

create table if not public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null default '',
  category text not null default 'Career',
  target_date date,
  priority text not null default 'medium',
  status text not null default 'not_started',
  progress_mode text not null default 'automatic',
  manual_progress numeric not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not public.objectives (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null references public.goals(id) on delete cascade,
  title text not null,
  quarter smallint not null check (quarter between 1 and 4),
  status text not null default 'not_started'
);

create table if not public.key_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  objective_id uuid not null references public.objectives(id) on delete cascade,
  title text not null,
  starting_value numeric not null default 0,
  current_value numeric not null default 0,
  target_value numeric not null default 100,
  unit text not null default '%' 
);

create table if not public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  parent_task_id uuid references public.tasks(id) on delete cascade,
  goal_id uuid references public.goals(id) on delete set null,
  key_result_id uuid references public.key_results(id) on delete set null,
  title text not null,
  description text not null default '',
  notes text not null default '',
  due_date timestamptz,
  reminder_date timestamptz,
  priority text not null default 'medium',
  status text not null default 'todo',
  estimated_minutes integer not null default 30,
  recurrence text not null default 'none',
  progress_mode text not null default 'automatic',
  manual_progress numeric not null default 0,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null default '',
  weekly_target integer not null default 1,
  is_active boolean not null default true,
  archived_at timestamptz
);

create table if not public.habit_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  habit_id uuid not null references public.habits(id) on delete cascade,
  entry_date date not null,
  completed boolean not null default false,
  unique(habit_id, entry_date)
);

create table if not public.personal_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid references public.goals(id) on delete set null,
  task_id uuid references public.tasks(id) on delete set null,
  title text not null,
  description text not null default '',
  location text not null default '',
  start_date timestamptz not null,
  end_date timestamptz not null,
  reminder_date timestamptz,
  archived boolean not null default false
);

create table if not public.financial_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  transaction_date date not null,
  amount numeric not null,
  description text not null default '',
  category text not null default '',
  is_contribution boolean not null default true
);

alter table public.goals enable row level security;
alter table public.objectives enable row level security;
alter table public.key_results enable row level security;
alter table public.tasks enable row level security;
alter table public.habits enable row level security;
alter table public.habit_entries enable row level security;
alter table public.personal_events enable row level security;
alter table public.financial_transactions enable row level security;

create policy "Users manage own goals" on public.goals for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own objectives" on public.objectives for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own key results" on public.key_results for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own tasks" on public.tasks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own habits" on public.habits for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own habit entries" on public.habit_entries for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own events" on public.personal_events for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own transactions" on public.financial_transactions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
