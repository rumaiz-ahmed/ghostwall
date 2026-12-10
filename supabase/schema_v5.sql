-- Ghostwall v5: more solo games share the scores table.
alter table public.scores drop constraint if exists scores_game_check;
alter table public.scores add constraint scores_game_check
  check (game in ('reaction','memory','whack','typing'));
