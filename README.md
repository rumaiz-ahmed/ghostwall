# Ghostwall 👻

[![GitHub](https://img.shields.io/badge/GitHub-rumaiz--ahmed%2Fghostwall-black?logo=github)](https://github.com/rumaiz-ahmed/ghostwall) ![License](https://img.shields.io/badge/license-MIT-green)

Anonymous, real-time social app. No sign-up: open the site, get a random ghost name and avatar, and jump in.

- **Wall**: X-style feed (For you / Following) with threads, replies, likes, hashtags, share and delete, plus a pinned live Hot Take vote
- **Search and trending**: find posts, #hashtags and ghosts; trending tags in the right rail
- **Notifications**: likes, replies and follows, with unread badges
- **Chats**: private 1:1 messages with online presence, typing indicator and unread markers
- **Games**: multiplayer Tic-Tac-Toe, Connect Four and Rock Paper Scissors with a live lobby, plus a solo Reaction Race leaderboard
- **Onboarding**: new ghosts create their anonymous profile (name, emoji, bio). No photos, no media, no real identity
- **Ghost of the Day**: a daily crown for the most active ghost, plus a Hall of Ghosts leaderboard (24 hours / 7 days)
- **Profiles**: avatar, bio, follow/unfollow, follower counts, posts and replies tabs
- **UI**: Phosphor icons and Motion animations throughout
- **/screen**: projector view with QR code, live vote bar and live feed

Stack: Next.js (App Router), Tailwind, Supabase (anonymous auth + Realtime), t3-env.

## About this project

Built for **Supabase Builder Day, December 10, 2026**, as a showcase of what Supabase can do in one app:

- **Anonymous auth**: no sign-up, every visitor gets a real session
- **Postgres + Row Level Security**: posts, likes, follows, DMs and games, all protected per user
- **Realtime**: live feeds, vote bars, game moves and leaderboards via `postgres_changes`
- **Presence and Broadcast**: who is online and typing indicators
- **SQL functions (RPC)**: the Ghost of the Day leaderboard

## Setup
1. Supabase: Authentication > Providers > enable **Anonymous sign-ins**.
2. Run `supabase/schema.sql`, `schema_v2.sql`, `schema_v3.sql`, `schema_v4.sql`, then `schema_v5.sql` in the SQL editor.
   Optional: run `supabase/seed.sql` for 12 fictional ghosts with posts and likes (`unseed.sql` removes them).
3. Copy `.env.example` to `.env.local` and fill in the three values.
4. `npm install && npm run dev`

## Env vars
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_SITE_URL` (the public URL encoded in the QR code)

## License
MIT
