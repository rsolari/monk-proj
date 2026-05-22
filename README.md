# Amarillo

Next.js App Router starter with Supabase authentication.

## Setup

Install dependencies:

```bash
npm install
```

Create `.env.local` from `.env.example` and fill in your Supabase project values:

```bash
cp .env.example .env.local
```

Required values:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

In Supabase Auth settings, add this redirect URL for local email confirmation:

```text
http://localhost:3000/auth/callback
```

Run the development server:

```bash
npm run dev
```

Open http://localhost:3000.

## Included

- Supabase browser and server clients in `src/lib/supabase`
- Middleware session refresh in `middleware.ts`
- Email/password sign in and sign up at `/auth`
- Supabase auth callback route at `/auth/callback`
- Protected dashboard route at `/dashboard`

## Scripts

```bash
npm run dev
npm run lint
npm run build
```
