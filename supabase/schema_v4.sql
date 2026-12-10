-- Ghostwall v4: onboarding flag and the Ghost of the Day leaderboard.
-- Run after schema_v3.sql.

alter table public.profiles add column if not exists onboarded boolean not null default false;
update public.profiles set onboarded = true;
alter table public.profiles
  add constraint profiles_name_len check (char_length(display_name) between 2 and 24);

-- Points: top-level post 3, reply 1, like received 2, reply received 2 (self-interactions don't count).
create or replace function public.ghost_leaderboard(
  since timestamptz default now() - interval '24 hours',
  lim int default 10
)
returns table (
  user_id uuid, display_name text, avatar text, bio text,
  score bigint, posts bigint, replies bigint, likes_received bigint, replies_received bigint
)
language sql stable security invoker set search_path = public as $$
  with ev as (
    select p.user_id as uid, case when p.parent_id is null then 'post' else 'reply' end as kind
      from posts p where p.created_at >= since
    union all
    select po.user_id, 'like_in'
      from likes l join posts po on po.id = l.post_id
      where l.created_at >= since and l.user_id <> po.user_id
    union all
    select po.user_id, 'reply_in'
      from posts r join posts po on po.id = r.parent_id
      where r.created_at >= since and r.user_id <> po.user_id
  ), agg as (
    select uid,
      count(*) filter (where kind = 'post') as np,
      count(*) filter (where kind = 'reply') as nr,
      count(*) filter (where kind = 'like_in') as nl,
      count(*) filter (where kind = 'reply_in') as nri
    from ev group by uid
  )
  select a.uid, pr.display_name, pr.avatar, pr.bio,
         (a.np * 3 + a.nr + a.nl * 2 + a.nri * 2)::bigint,
         a.np, a.nr, a.nl, a.nri
  from agg a join profiles pr on pr.id = a.uid
  order by 5 desc, a.np desc, pr.display_name
  limit lim;
$$;
grant execute on function public.ghost_leaderboard(timestamptz, int) to authenticated;
