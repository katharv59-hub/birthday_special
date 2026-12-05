# The Birthday Experience

A reusable, interactive 2–3 minute birthday website built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, **Zod**, and **Supabase** (with local JSON storage available for local development only).

## The 5-Stage Experience

1. **Stage 1 — The Introduction**: Classified "case file" opening screen tailored to the recipient.
2. **Stage 2 — The Interrogation**: 3–5 dynamic questions (Choice, Slider, Speed-Tap, Lie Detector, Rank) pulled from reusable templates and customized with the recipient's traits, habits, inside jokes, and roast intensity (1–3).
3. **Stage 3 — Mini Challenge**: 25-second mobile & desktop Canvas 2D mini-game (*Collect Missing Brain Cells* or *Dodge Responsibilities*) with personalized distractions.
4. **Stage 4 — The Plot Twist**: Dramatic `FATAL ERROR // BIRTHDAY DETECTED!` transition.
5. **Stage 5 — The Birthday Surprise**: Warm editorial reveal with an interactive SVG Birthday Cake, flickering candles (tap or blow into microphone), confetti burst, personalized wishes, optional photo gallery, Web Audio birthday music, and reaction reply box.

## Local Development Setup

```bash
npm install
npm run dev
```

Open:
- `http://localhost:3000` — Home & sample experiences (`/birthday/alex`, `/birthday/sam`)
- `http://localhost:3000/admin` — Creator Dashboard

In **local development only** (`NODE_ENV=development` and not on Vercel):
- If `ADMIN_PASSWORD` is omitted, a temporary dev password (`birthday-admin`) is enabled.
- If `NEXT_PUBLIC_SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` are omitted, profiles and reactions persist to local JSON files under `data/`.
- If neither Upstash nor Supabase is configured, rate limiting uses a dev-only in-memory bucket.

## Production & Vercel Deployment Requirements

In production (`NODE_ENV=production`) or on Vercel (`VERCEL=1`), **all fail-safe guards are active**:
- Missing `ADMIN_PASSWORD` or `ADMIN_SESSION_SECRET` causes admin authentication to **fail closed** (no default password fallback).
- Missing Supabase credentials causes profile/reaction storage operations to **fail closed** (no local JSON or ephemeral memory fallback).
- Missing shared rate-limiting backend causes rate-limited endpoints to **fail closed** (`503`).

### Steps to Deploy

1. Create a Supabase project and run [`supabase/schema.sql`](./supabase/schema.sql) in the SQL Editor (creates `birthday_profiles`, `birthday_reactions`, `birthday_rate_limits`, the hardened `check_rate_limit` RPC, and `cleanup_expired_rate_limits`).
2. Configure environment variables in Vercel Project Settings (see [`.env.example`](./.env.example)):
   - `ADMIN_PASSWORD` *(required)* — Strong password for `/admin`
   - `ADMIN_SESSION_SECRET` *(required)* — Random 32+ character signing secret for HTTP-only session cookies
   - `NEXT_PUBLIC_SUPABASE_URL` *(required)* — Your Supabase project URL
   - `SUPABASE_SERVICE_ROLE_KEY` *(required, server-only)* — Your Supabase service role key
   - `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN` *(optional)* — If provided, rate limiting uses Upstash Redis REST instead of the Supabase `check_rate_limit` RPC
3. Push to GitHub and deploy to Vercel. New birthday profiles created in `/admin` work immediately with zero code changes or redeploys.

### Rate-Limit IP Identification & Cleanup Notes

- **Client IP detection**: On Vercel (`VERCEL=1`), rate limiting reads `x-vercel-forwarded-for` (or `x-real-ip`), ignoring spoofable `x-forwarded-for`. Outside Vercel, `x-forwarded-for` is ignored and `x-real-ip` is only trusted when `TRUST_X_REAL_IP=1` is set; otherwise unverified callers share a fallback bucket.
- **SQL cleanup**: `public.check_rate_limit` caps counters at `p_limit + 1` and opportunistically prunes up to 100 expired rows on ~1% of calls using `idx_birthday_rate_limits_reset_at`. You can also schedule `select public.cleanup_expired_rate_limits(500);` via `pg_cron` for periodic maintenance.
