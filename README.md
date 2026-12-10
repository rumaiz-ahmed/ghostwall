# Ghostwall 👻

Anonymous, real-time social wall for live demos. No sign-up: open the site, get a random ghost name, post to one live feed and vote on a pinned Hot Take. `/screen` is the projector view with a QR code.

Stack: Next.js (App Router), Tailwind, Supabase (anonymous auth + Realtime), t3-env.

## Setup
1. Supabase: Authentication > Providers > enable **Anonymous sign-ins**, then run `supabase/schema.sql` in the SQL editor.
2. Copy `.env.example` to `.env.local` and fill in the three values.
3. `npm install && npm run dev`

## Env vars
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_SITE_URL` (the public URL encoded in the QR code)

## License
MIT
