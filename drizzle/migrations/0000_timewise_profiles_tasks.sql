-- TimeWise AI Phase 1 schema: profiles + tasks
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  wake_up_time time not null default '07:00',
  sleep_time time not null default '23:00',
  daily_availability_minutes integer not null default 480,
  default_task_duration_minutes integer not null default 30,
  time_format text not null default '12h' check (time_format in ('12h','24h')),
  notifications_enabled boolean not null default false,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) <= 200),
  description text check (description is null or char_length(description) <= 2000),
  category text not null default 'other' check (category in ('study','personal','health','work','household','other')),
  scheduled_date date not null,
  start_time time not null,
  end_time time not null,
  priority text not null default 'medium' check (priority in ('low','medium','high','urgent')),
  deadline_date date,
  energy text not null default 'medium' check (energy in ('low','medium','high')),
  recurrence text not null default 'none' check (recurrence in ('none','daily','weekly')),
  status text not null default 'pending' check (status in ('pending','completed','cancelled')),
  notes text check (notes is null or char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index tasks_user_date_idx on public.tasks (user_id, scheduled_date);
create index tasks_user_status_idx on public.tasks (user_id, status);

-- Data API access
grant select, insert, update, delete on public.profiles to authenticated;
grant all on public.profiles to service_role;
grant select, insert, update, delete on public.tasks to authenticated;
grant all on public.tasks to service_role;

-- Row level security
alter table public.profiles enable row level security;
alter table public.tasks enable row level security;

create policy "Users can view own profile"
  on public.profiles for select to authenticated
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users can view own tasks"
  on public.tasks for select to authenticated
  using (auth.uid() = user_id);

create policy "Users can insert own tasks"
  on public.tasks for insert to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update own tasks"
  on public.tasks for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own tasks"
  on public.tasks for delete to authenticated
  using (auth.uid() = user_id);

-- Auto-create a profile whenever a new user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', null))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep updated_at fresh
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger tasks_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();