# Ghostwall 👻

Anonymous, real-time social app. No sign-up: open the site, get a random ghost name and avatar, and jump in.

- **Wall**: X-style feed with threads, replies and likes, plus a pinned live Hot Take vote
- **Chats**: private 1:1 messages, delivered in real time
- **Games**: multiplayer Tic-Tac-Toe and Rock Paper Scissors with a live lobby
- **Profiles**: pick an avatar, see a ghost's posts, message them
- **/screen**: projector view with QR code, live vote bar and live feed

Stack: Next.js (App Router), Tailwind, Supabase (anonymous auth + Realtime), t3-env.

## Setup
1. Supabase: Authentication > Providers > enable **Anonymous sign-ins**.
2. Run `supabase/schema.sql`, then `supabase/schema_v2.sql` in the SQL editor.
3. Copy `.env.example` to `.env.local` and fill in the three values.
4. `npm install && npm run dev`

## Env vars
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_SITE_URL` (the public URL encoded in the QR code)

## License
MIT
