-- Removes everything created by seed.sql (cascades to profiles, posts, likes, follows, votes).
delete from auth.users where id::text like 'a0000000-0000-4000-8000-0000000000%';
