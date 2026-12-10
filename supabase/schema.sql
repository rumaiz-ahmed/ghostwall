-- Ghostwall schema. Paste into the Supabase SQL editor and run.
-- REMINDER: enable Authentication > Providers > "Allow anonymous sign-ins".

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  display_name text not null,
  body text not null check (char_length(body) between 1 and 280),
  created_at timestamptz not null default now()
);
create index if not exists posts_created_idx on public.posts (created_at desc);

create table if not exists public.hot_takes (
  id uuid primary key default gen_random_uuid(),
  statement text not null,
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.votes (
  id uuid primary key default gen_random_uuid(),
  take_id uuid not null references public.hot_takes(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  choice text not null check (choice in ('agree', 'disagree')),
  unique (take_id, user_id)
);

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.hot_takes enable row level security;
alter table public.votes enable row level security;

-- Read: any authenticated user (anonymous sign-ins have the authenticated role)
create policy "read profiles" on public.profiles for select to authenticated using (true);
create policy "read posts" on public.posts for select to authenticated using (true);
create policy "read hot_takes" on public.hot_takes for select to authenticated using (true);
create policy "read votes" on public.votes for select to authenticated using (true);

-- Write: own rows only
create policy "insert own profile" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "update own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "insert own post" on public.posts for insert to authenticated with check (user_id = auth.uid());
create policy "insert own vote" on public.votes for insert to authenticated with check (user_id = auth.uid());
create policy "update own vote" on public.votes for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Demo only: any authenticated user (the /screen page) may rotate the active take
create policy "update hot_takes" on public.hot_takes for update to authenticated using (true) with check (true);

-- Realtime (UPDATE events on votes need full row for old/new values)
alter table public.votes replica identity full;
alter publication supabase_realtime add table public.posts, public.votes, public.hot_takes;

-- Seed
insert into public.hot_takes (statement, is_active) values
  ('Tabs are better than spaces', true),
  ('AI will replace junior devs by 2028', false),
  ('Vim is worth learning in 2026', false),
  ('Most startups should never raise VC', false),
  ('TypeScript is overrated', false),
  ('Remote work is better than office', false);
