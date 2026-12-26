# Yoga Flow

Pick a time, level and focus, and get a properly sequenced yoga class. Follow it hands-free, or edit it, print it and share it with students.

Building, practicing and printing work without an account. Signing in by emailed link lets people save and share flows.

## Run it

Needs Node 22.12 or later.

```sh
npm install
npm run dev      # http://localhost:8080
```

With no settings, the app runs without accounts.

## Where things are

| Path | What it does |
|---|---|
| `src/data/poses.ts` | The pose library: level, focus, hold time, cautions and spoken cue for each pose |
| `src/lib/generateFlow.ts` | The sequencing rules |
| `src/lib/timeline.ts`, `src/lib/usePlayer.ts` | The practice timer and player |
| `src/lib/neon.ts`, `auth.tsx`, `savedFlows.ts` | Accounts and saved flows |
| `db/migrations/` | Database tables and access rules |

## Checks

```sh
npm run lint
npm test             # sequencing and timing rules
npm run test:db      # access rules, on a throwaway local Postgres
npm run test:e2e     # the whole app in a browser, desktop and phone
npm run build        # also checks types
```

The browser tests use a stand-in for Neon (`tests/e2e/fakeNeon.ts`), so they never send email or touch real data.

## Turn on accounts

Accounts use [Neon](https://neon.com): Postgres, the Data API and Neon Auth.

1. Create a Neon project. Turn on Auth and the Data API, with Neon Auth as the Data API's sign-in provider.
2. Run `db/migrations/0001_init.sql` on the database, then refresh the Data API's schema cache.
3. In Auth, turn on the magic link plugin, allow sign-up, and set links to last 15 minutes. That is the time the app tells people.
4. Add your site's address to Auth's trusted domains.
5. Set `VITE_NEON_DATABASE_URL` to the database address **without a username or password**, for example `https://ep-name-123.us-east-2.aws.neon.tech/neondb`. It ends up in the browser, so it must not hold a secret. Use `.env.local` on your machine and your host's settings for the live site.
6. Send `/neon-auth` to Neon from your own address. On Vercel, put this in `vercel.json` **before** the existing rewrite:

   ```json
   { "source": "/neon-auth/:path*", "destination": "https://ep-name-123.neonauth.us-east-2.aws.neon.tech/neondb/auth/:path*" }
   ```

   Without it, Safari blocks the sign-in cookie and people are signed out whenever the page reloads. The dev server does this by itself.
7. Before launch, add your own email sender in Auth. Neon's shared one is rate-limited and meant for testing.

## Deploy

`npm run build` writes a static site to `dist`. The host must send unknown paths to `index.html` and support the rewrite above. `vercel.json` covers the first part on Vercel. Set `VITE_SITE_URL` to the live address so link previews show the image.
