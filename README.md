# Clautverse

Fan ecosystem platform: Nuxt 4 / Nitro API on Neon Postgres (Drizzle), Better Auth, Zod.
Open `/docs` for the interactive API Explorer. The app root (`/`) is the home page. The plan is in [`docs/plan.md`](./docs/plan.md).
New to the project? Follow the step-by-step guide in [`tutorial/`](./tutorial/README.md) (open `tutorial/site/index.html`).

## Local setup

Requirements: Node 24+, pnpm, Docker.

```bash
docker run -d --name clautverse-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=clautverse -p 5432:5432 postgres:17
cp .env.example .env            # fill NUXT_BETTER_AUTH_SECRET and NUXT_CURSOR_SECRET
pnpm install
set -a; . ./.env; set +a
pnpm db:migrate && pnpm db:seed
pnpm dev                        # http://localhost:3000/api/health
```

### Demo data

`pnpm db:seed` loads a fictional demo world (no real people or brands). Safe to re-run.

- **Log in** as any demo user with password `DemoPass123!`, e.g. `tunde@demo.clautverse.test` (fan), `ada_official@demo.clautverse.test` (Star), `demo_admin@demo.clautverse.test` (admin).
- **What's in it:** 3 active communities and 1 vetoed, drops of every type and audience, replies and likes, missions with approved / waiting / rejected proofs, XP, badges, watch parties (upcoming, live, ended, cancelled), plus admin queues with pending Star applications and open reports.
- The full list is at the top of `scripts/seed.mjs`.

Without `NUXT_MAILTRAP_API_TOKEN`, verification and password-reset emails are printed to the server console.

## Checks

```bash
pnpm typecheck
pnpm test:unit
pnpm test:e2e   # needs the Docker Postgres above; creates a throwaway clautverse_test database
```

## Database changes

Edit `server/db/schema/*`, then `pnpm db:generate` to create a numbered migration in `server/db/migrations`, and `pnpm db:migrate`. Never change production by hand.
