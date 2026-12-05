# The Birthday Experience

A reusable, interactive 2–3 minute birthday website built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, **Zod**, and **Supabase** (with automatic local JSON fallback for development).

## The 5-Stage Experience

1. **Stage 1 — The Introduction**: Classified "case file" opening screen tailored to the recipient.
2. **Stage 2 — The Interrogation**: 3–5 dynamic questions (Choice, Slider, Speed-Tap, Lie Detector, Rank) pulled from reusable templates and customized with the recipient's traits, habits, inside jokes, and roast intensity (1–3).
3. **Stage 3 — Mini Challenge**: 25-second mobile & desktop Canvas 2D mini-game (*Collect Missing Brain Cells* or *Dodge Responsibilities*) with personalized distractions.
4. **Stage 4 — The Plot Twist**: Dramatic `FATAL ERROR // BIRTHDAY DETECTED!` transition.
5. **Stage 5 — The Birthday Surprise**: Warm editorial reveal with an interactive SVG Birthday Cake, flickering candles (tap or blow into microphone), confetti burst, personalized wishes, optional photo gallery, Web Audio birthday music, and reaction reply box.

## Local Setup

```bash
npm install
npm run dev
```

Open:
- `http://localhost:3000` — Home & sample experiences (`/birthday/alex`, `/birthday/sam`)
- `http://localhost:3000/admin` — Creator Dashboard (default dev password: `birthday-admin` when `ADMIN_PASSWORD` is not set)

## Connecting Supabase & Deploying to Vercel

1. Create a Supabase project and run [`supabase/schema.sql`](./supabase/schema.sql) in the SQL Editor.
2. Set the environment variables in `.env.local` (and in Vercel Project Settings):
   - `ADMIN_PASSWORD` — Strong password for `/admin`
   - `ADMIN_SESSION_SECRET` — Random 32+ character signing secret
   - `NEXT_PUBLIC_SUPABASE_URL` — Your Supabase project URL
   - `SUPABASE_SERVICE_ROLE_KEY` — Your Supabase service role key (server-side only)
3. Push to GitHub and deploy to Vercel. New birthday profiles created in `/admin` work immediately with zero code changes or redeploys.
