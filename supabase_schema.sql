-- Supabase / PostgreSQL schema for study management app

-- Extensão para gerar UUIDs
create extension if not exists "pgcrypto";

-- Usuários adicionais (perfil) para guardar nome e metadata
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  created_at timestamptz not null default now()
);

-- Matérias / disciplinas
create table if not exists subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  color text not null default '#0d6efd',
  description text,
  created_at timestamptz not null default now(),
  constraint subjects_user_name_unique unique (user_id, name)
);

-- Tarefas
create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references subjects(id) on delete set null,
  title text not null,
  description text,
  priority text not null check (priority in ('high', 'medium', 'low')),
  status text not null check (status in ('pending', 'in_progress', 'completed')),
  due_date timestamptz,
  estimated_time integer,
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);

-- Provas / exames
create table if not exists exams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references subjects(id) on delete set null,
  title text not null,
  exam_date timestamptz not null,
  location text,
  content text,
  importance text not null check (importance in ('high', 'medium', 'low')),
  status text not null check (status in ('scheduled', 'completed')),
  created_at timestamptz not null default now()
);

-- Metas
create table if not exists goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references subjects(id) on delete set null,
  title text not null,
  type text not null check (type in ('time', 'tasks', 'subject', 'exam')),
  target integer not null,
  current integer not null default 0,
  period text not null check (period in ('weekly', 'monthly', 'semester')),
  deadline timestamptz,
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

-- Sessões de estudo
create table if not exists study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references subjects(id) on delete set null,
  duration integer not null,
  date timestamptz not null,
  focus text,
  created_at timestamptz not null default now()
);

-- Regras de Row Level Security para segurança por usuário
alter table profiles enable row level security;
create policy "Profiles select own" on profiles
  for select using (auth.uid() = id);
create policy "Profiles insert own" on profiles
  for insert with check (auth.uid() = id);
create policy "Profiles update own" on profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "Profiles delete own" on profiles
  for delete using (auth.uid() = id);

alter table subjects enable row level security;
create policy "Subjects select own" on subjects
  for select using (auth.uid() = user_id);
create policy "Subjects insert own" on subjects
  for insert with check (auth.uid() = user_id);
create policy "Subjects update own" on subjects
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Subjects delete own" on subjects
  for delete using (auth.uid() = user_id);

alter table tasks enable row level security;
create policy "Tasks select own" on tasks
  for select using (auth.uid() = user_id);
create policy "Tasks insert own" on tasks
  for insert with check (auth.uid() = user_id);
create policy "Tasks update own" on tasks
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Tasks delete own" on tasks
  for delete using (auth.uid() = user_id);

alter table exams enable row level security;
create policy "Exams select own" on exams
  for select using (auth.uid() = user_id);
create policy "Exams insert own" on exams
  for insert with check (auth.uid() = user_id);
create policy "Exams update own" on exams
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Exams delete own" on exams
  for delete using (auth.uid() = user_id);

alter table goals enable row level security;
create policy "Goals select own" on goals
  for select using (auth.uid() = user_id);
create policy "Goals insert own" on goals
  for insert with check (auth.uid() = user_id);
create policy "Goals update own" on goals
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Goals delete own" on goals
  for delete using (auth.uid() = user_id);

alter table study_sessions enable row level security;
create policy "Study sessions select own" on study_sessions
  for select using (auth.uid() = user_id);
create policy "Study sessions insert own" on study_sessions
  for insert with check (auth.uid() = user_id);
create policy "Study sessions update own" on study_sessions
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Study sessions delete own" on study_sessions
  for delete using (auth.uid() = user_id);
