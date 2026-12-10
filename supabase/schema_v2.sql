-- Ghostwall v2: avatars, replies, likes, 1:1 messages, multiplayer games.
-- Run after schema.sql.

alter table public.profiles add column if not exists avatar text not null default '👻';

alter table public.posts add column if not exists parent_id uuid references public.posts(id) on delete cascade;
create index if not exists posts_parent_idx on public.posts (parent_id);
alter table public.posts
  add constraint posts_user_profile_fk foreign key (user_id) references public.profiles(id) on delete cascade;

create table public.likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now(),
  check (sender_id <> recipient_id)
);
create index messages_pair_idx on public.messages (sender_id, recipient_id, created_at);
create index messages_recipient_idx on public.messages (recipient_id, created_at);

create table public.games (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('tictactoe', 'rps')),
  host_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  guest_id uuid references auth.users(id) on delete set null,
  host_name text not null,
  guest_name text,
  status text not null default 'waiting' check (status in ('waiting', 'playing', 'finished')),
  state jsonb not null default '{}'::jsonb,
  host_move text,
  guest_move text,
  round_no int not null default 1,
  created_at timestamptz not null default now()
);

alter table public.likes enable row level security;
alter table public.messages enable row level security;
alter table public.games enable row level security;

create policy "read likes" on public.likes for select to authenticated using (true);
create policy "insert own like" on public.likes for insert to authenticated with check (user_id = auth.uid());
create policy "delete own like" on public.likes for delete to authenticated using (user_id = auth.uid());

create policy "read own messages" on public.messages for select to authenticated
  using (sender_id = auth.uid() or recipient_id = auth.uid());
create policy "send message" on public.messages for insert to authenticated
  with check (sender_id = auth.uid());

create policy "read games" on public.games for select to authenticated using (true);
create policy "create game" on public.games for insert to authenticated with check (host_id = auth.uid());
create policy "play or join game" on public.games for update to authenticated
  using (host_id = auth.uid() or guest_id = auth.uid() or guest_id is null)
  with check (host_id = auth.uid() or guest_id = auth.uid());

alter table public.likes replica identity full;
alter table public.games replica identity full;
alter publication supabase_realtime add table public.likes, public.messages, public.games;
