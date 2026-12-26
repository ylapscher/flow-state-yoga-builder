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

## Accounts

Accounts use [Neon](https://neon.com): Postgres, the Data API and Neon Auth. The live project is `yoga-flow`. Its `main` branch holds real data, and its `test` branch is for testing.

To use accounts on your machine, put the test branch's address in `.env.local`, **without a username or password**. It ends up in the browser, so it must not hold a secret.

```sh
VITE_NEON_DATABASE_URL=https://ep-long-paper-bmpwkvdd.c-18.us-east-1.aws.neon.tech/neondb
```

The app reaches Neon Auth through its own `/neon-auth` address. Without that, Safari blocks the sign-in cookie and people are signed out whenever the page reloads. On Vercel, `api/neon-auth.ts` forwards it to Neon, and the dev server does the same locally. Both use `VITE_NEON_DATABASE_URL`.

### Set up a new Neon project

1. Create the project. Turn on Auth and the Data API, with Neon Auth as the Data API's sign-in provider. Leave out the option that grants access to all public tables.
2. In Auth, turn on magic link, allow sign-up, and set links to last 15 minutes. That is the time the app tells people.
3. **Turn off password sign-in, Google and organizations.** Neon turns on password sign-up without checking the email, so a stranger could register someone else's address and later share their account.
4. Run `db/migrations/0001_init.sql`, then refresh the Data API's schema cache.
5. Add the site's address to Auth's trusted domains. Turn off localhost on the live branch.
6. Update `VITE_NEON_DATABASE_URL`.
7. Before launch, add your own email sender in Auth. Neon's shared one is rate-limited and meant for testing.

## Deploy

`npm run build` writes a static site to `dist`. On Vercel, `vercel.json` and `api/neon-auth.ts` cover the routing. Any other host must send unknown paths to `index.html` and forward `/neon-auth` to Neon Auth without an `x-forwarded-host` header, which Neon refuses. Set `VITE_NEON_DATABASE_URL` to the `main` branch's address, and `VITE_SITE_URL` to the live address so link previews show the image.
