-- Ghostwall seed: 12 fictional ghosts, posts, replies, likes, follows and hot-take votes
-- so the wall feels alive. Run after schema_v4.sql. Remove with supabase/unseed.sql.
-- Seed ghosts have ids a0000000-0000-4000-8000-0000000000NN and cannot sign in.

insert into auth.users (id, aud, role, is_anonymous, created_at, updated_at)
select ('a0000000-0000-4000-8000-0000000000' || lpad(n::text, 2, '0'))::uuid,
       'authenticated', 'authenticated', true, now(), now()
from generate_series(1, 12) n
on conflict (id) do nothing;

insert into public.profiles (id, display_name, avatar, bio, onboarded) values
 ('a0000000-0000-4000-8000-000000000001', 'Neon Pigeon',    '🦉', 'Ships on Fridays. Regrets nothing.', true),
 ('a0000000-0000-4000-8000-000000000002', 'Quiet Falcon',   '🦊', 'Reads the docs. Yes, all of them.', true),
 ('a0000000-0000-4000-8000-000000000003', 'Velvet Otter',   '🐙', 'Tabs over spaces, fight me.', true),
 ('a0000000-0000-4000-8000-000000000004', 'Turbo Walrus',   '🦖', 'Caffeine-powered since 2019.', true),
 ('a0000000-0000-4000-8000-000000000005', 'Midnight Lynx',  '👽', 'Debugging at 3am is a lifestyle.', true),
 ('a0000000-0000-4000-8000-000000000006', 'Pixel Badger',   '🤖', 'I turn coffee into pull requests.', true),
 ('a0000000-0000-4000-8000-000000000007', 'Cosmic Koala',   '🐼', 'Vim user. Ask me how to exit.', true),
 ('a0000000-0000-4000-8000-000000000008', 'Glitchy Heron',  '🐸', 'Works on my machine.', true),
 ('a0000000-0000-4000-8000-000000000009', 'Solar Mantis',   '🔥', 'Startups should skip VC. Probably.', true),
 ('a0000000-0000-4000-8000-000000000010', 'Frosty Yak',     '🧠', 'Remote work evangelist.', true),
 ('a0000000-0000-4000-8000-000000000011', 'Rogue Ferret',   '🐲', 'Breaking prod (carefully).', true),
 ('a0000000-0000-4000-8000-000000000012', 'Lunar Moth',     '🌵', 'Here for the hot takes.', true)
on conflict (id) do nothing;

-- k = post number, a = author number, m = minutes ago, p = parent post number (null for top-level)
create temp table seed_posts (k int, a int, m int, p int, body text) on commit drop;
insert into seed_posts values
 (1, 1,  45, null, 'Just discovered Ghostwall. Anonymous and no sign-up? Finally. #hackathon'),
 (2, 3, 120, null, 'Tabs are better than spaces and I will die on this hill #tabs'),
 (3, 7, 200, null, 'Pro tip: you can exit vim. I did it once in 2021. #vim'),
 (4, 5,  75, null, '3am. Prod is down. Coffee is cold. We ship anyway. #shipit'),
 (5, 2, 300, null, 'Read the docs before asking. Future you says thanks. #devtips'),
 (6, 9, 410, null, 'Hot take: most startups should never raise VC. Bootstrap the boring thing. #startups'),
 (7, 10, 520, null, 'Remote work > office. My commute is 4 steps and a coffee. #remote'),
 (8, 4,  90, null, 'Demo day in a few hours and the build is green. Do not touch anything. #hackathon'),
 (9, 6, 160, null, 'Turned 400 lines of spaghetti into 40. Felt like a wizard. #refactor'),
 (10, 8, 35, null, 'It works on my machine. That is the whole post. #shipit'),
 (11, 11, 250, null, 'Breaking prod carefully is a skill. I have mastered it. #shipit'),
 (12, 12, 15, null, 'Here for the hot takes. Voting DISAGREE on everything on principle.'),
 (13, 1, 600, null, 'Someone explain why my 2KB landing page needs 400 dependencies #webdev'),
 (14, 3, 700, null, 'Unpopular opinion: TypeScript is great and also slightly overrated. Both true. #typescript'),
 (15, 7, 800, null, ':wq is my love language #vim'),
 (16, 2, 900, null, 'Anonymous social apps hit different at hackathons #hackathon'),
 (17, 5,  30, null, 'Who else is awake? Drop a ghost emoji below.'),
 (18, 9, 1000, null, 'AI will not replace junior devs. It will replace bad onboarding docs. #ai'),
 (19, 4, 180, null, 'Coffee count: 5. Bug count: 3. Hope count: dwindling. #hackathon'),
 (20, 10, 1200, null, 'Best feature of anonymous apps: nobody knows you still use jQuery. #webdev'),
 (21, 2,  40, 1, 'Welcome to the wall! Try the games, Connect Four is addictive. #ghostwall'),
 (22, 7, 110, 2, 'Tabs gang rise up.'),
 (23, 6, 100, 2, 'Spaces gang checking in. We can still be friends.'),
 (24, 5, 190, 3, 'Tell us more. How did you do it?'),
 (25, 7, 185, 3, 'Cannot disclose. NDA.'),
 (26, 11, 70, 4, 'This is the way. #shipit'),
 (27, 10, 400, 6, 'Bootstrapping is underrated.'),
 (28, 1,  80, 8, 'Do not jinx it!!'),
 (29, 4,  30, 10, 'The most honest post on this wall.'),
 (30, 12, 25, 17, '👻'),
 (31, 6,  24, 17, '👻👻👻'),
 (32, 8,  10, 12, 'Respect. Chaos is a strategy.');

insert into public.posts (id, user_id, display_name, body, parent_id, created_at)
select ('b0000000-0000-4000-8000-0000000000' || lpad(s.k::text, 2, '0'))::uuid,
       ('a0000000-0000-4000-8000-0000000000' || lpad(s.a::text, 2, '0'))::uuid,
       pr.display_name,
       s.body,
       case when s.p is null then null
            else ('b0000000-0000-4000-8000-0000000000' || lpad(s.p::text, 2, '0'))::uuid end,
       now() - (s.m || ' minutes')::interval
from seed_posts s
join public.profiles pr on pr.id = ('a0000000-0000-4000-8000-0000000000' || lpad(s.a::text, 2, '0'))::uuid
order by s.p nulls first, s.k
on conflict (id) do nothing;

-- likes: deterministic pseudo-random pattern, never self-likes
insert into public.likes (post_id, user_id, created_at)
select po.id,
       ('a0000000-0000-4000-8000-0000000000' || lpad(u::text, 2, '0'))::uuid,
       least(now(), po.created_at + (u * interval '3 minutes'))
from public.posts po
cross join generate_series(1, 12) u
where po.id::text like 'b0000000-0000-4000-8000-0000000000%'
  and ((right(po.id::text, 2)::int * 7 + u * 3) % 5) < 2
  and po.user_id <> ('a0000000-0000-4000-8000-0000000000' || lpad(u::text, 2, '0'))::uuid
on conflict do nothing;

-- follows
insert into public.follows (follower_id, followee_id)
select ('a0000000-0000-4000-8000-0000000000' || lpad(a::text, 2, '0'))::uuid,
       ('a0000000-0000-4000-8000-0000000000' || lpad(b::text, 2, '0'))::uuid
from generate_series(1, 12) a cross join generate_series(1, 12) b
where a <> b and ((a * 3 + b * 5) % 7) < 2
on conflict do nothing;

-- votes on the active hot take
insert into public.votes (take_id, user_id, choice)
select t.id,
       ('a0000000-0000-4000-8000-0000000000' || lpad(u::text, 2, '0'))::uuid,
       case when u % 3 = 0 then 'disagree' else 'agree' end
from (select id from public.hot_takes where is_active limit 1) t
cross join generate_series(1, 9) u
on conflict do nothing;
