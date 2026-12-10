-- Ghostwall v3: bios, delete own posts, follows, Connect Four, score boards.
-- Run after schema_v2.sql.

alter table public.profiles add column if not exists bio text not null default '' check (char_length(bio) <= 160);

create policy "delete own post" on public.posts for delete to authenticated using (user_id = auth.uid());

create table public.follows (
  follower_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  followee_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);
alter table public.follows enable row level security;
create policy "read follows" on public.follows for select to authenticated using (true);
create policy "follow" on public.follows for insert to authenticated with check (follower_id = auth.uid());
create policy "unfollow" on public.follows for delete to authenticated using (follower_id = auth.uid());

alter table public.games drop constraint if exists games_kind_check;
alter table public.games add constraint games_kind_check check (kind in ('tictactoe', 'rps', 'connect4'));

create table public.scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  display_name text not null,
  game text not null check (game in ('reaction')),
  value int not null check (value > 0),
  created_at timestamptz not null default now()
);
create index scores_game_value_idx on public.scores (game, value);
alter table public.scores enable row level security;
create policy "read scores" on public.scores for select to authenticated using (true);
create policy "insert own score" on public.scores for insert to authenticated with check (user_id = auth.uid());

alter table public.follows replica identity full;
alter publication supabase_realtime add table public.follows, public.scores;
