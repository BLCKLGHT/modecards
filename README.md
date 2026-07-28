# Mode Cards

Mode Cards is a mobile-first, installable focus app built around one rule: choose the mode, commit to one job, and reduce choices until the session ends.

It uses the Next.js App Router, TypeScript, Tailwind CSS, Supabase, and Recharts. The complete primary flow works without an account or network connection. When Supabase is configured and the user signs in by magic link, local records synchronise using stable client-generated UUIDs.

## Included

- The five fixed modes with their exact rules, interventions, colours, commands, and duration suggestions
- Three-screen onboarding, focused Today screen, and mode-specific session setup
- Timestamp-based timed and open-ended sessions that restore after closure or refresh
- Screen Wake Lock support with graceful fallback
- “I’m stuck” interventions and parked thoughts
- Calm completion flow, Strategist decision closure, and filterable history
- Recharts analytics with four ranges and four restrained charts
- Email magic-link authentication and most-recently-updated Supabase sync
- PWA manifest, service worker, offline fallback, maskable icons, Apple touch icon, safe areas, and iPhone installation guide
- Supabase migration, RLS policies, indexes, and exact five-mode seed
- Automated tests for lifecycle, timer, interventions, parked thoughts, analytics, RLS, and sync behavior

## Local setup

Requires Node.js 22.13 or newer.

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. The app runs in local-only mode when Supabase variables are absent.

To enable account sync, copy `.env.example` to `.env.local` and set:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

## Supabase setup

1. Create a Supabase project.
2. Run `supabase/migrations/202607280001_initial_schema.sql` in the SQL editor.
3. Run `supabase/seed.sql`.
4. In Authentication → URL Configuration, add `http://localhost:3000/**` and the deployed domain as redirect URLs.
5. Copy the project URL and anonymous key into `.env.local`.
6. Leave email magic-link authentication enabled.

The migration enables row-level security on every table. User-owned tables compare `auth.uid()` to the record owner; authenticated users can read the fixed mode definitions.

## Validation

```bash
npm run lint
npm run test
npm run build
```

For a native Vercel build:

```bash
npm run build:vercel
```

## Vercel deployment

1. Push the repository to GitHub, GitLab, or Bitbucket.
2. Import it in Vercel as a Next.js project.
3. Add both Supabase variables in Project Settings → Environment Variables.
4. Deploy. `vercel.json` selects the native Next.js production build.
5. Add the final Vercel domain to Supabase Authentication → URL Configuration.

The service worker is served from `/sw.js`; deploy at the domain root so it covers all app routes.

## Install on iPhone

1. Open the deployed app in Safari.
2. Tap **Share**.
3. Tap **Add to Home Screen**.

The app launches in standalone portrait mode, respects iPhone safe areas, and restores an active session locally. The timer is recalculated from stored timestamps, so it never depends on JavaScript continuing to run while the app is closed.

## Data and sync

Active sessions are saved locally before navigation. Sessions, interventions, and parked thoughts remain usable offline. On reconnection, signed-in data is upserted to Supabase using the local UUID. If matching local and remote sessions differ, the record with the newest `updated_at` timestamp is preserved. Local session data is never silently deleted.

Production deployments should provide the two `NEXT_PUBLIC_SUPABASE_*` values through their environment settings; credential values are never committed to the repository.

## Project map

```text
app/                    App Router pages
components/             Today, session, history, analytics, navigation, PWA UI
lib/                    Modes, timer, analytics, local storage, Supabase sync
public/                 Manifest, service worker, icons, social image
supabase/migrations/    Database schema, indexes, triggers, and RLS
supabase/seed.sql       Fixed mode definitions
tests/                  Automated behavior and policy checks
types/                  Shared application records
```
