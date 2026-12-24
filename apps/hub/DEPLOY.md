# Deploying Dev Mastery (devmastery.org)

The hub and the games under it are three Cloudflare Workers with static assets, no Worker script:

| Worker                 | Serves                         | Config                                             | Built from                                    |
| ---------------------- | ------------------------------ | -------------------------------------------------- | --------------------------------------------- |
| `dev-mastery-hub`      | `devmastery.org` (everything)  | `apps/hub/wrangler.jsonc` (custom domain)          | `apps/hub`                                    |
| `git-mastery-hub`      | `devmastery.org/git/*`         | `apps/git-mastery/wrangler.hub.jsonc` (route)      | `apps/git-mastery`, basePath `/git`           |
| `sql-mastery-hub`      | `devmastery.org/sql/*`         | `apps/sql-mastery/wrangler.hub.jsonc` (route)      | `apps/sql-mastery`, basePath `/sql`           |
| `frontend-mastery-hub` | `devmastery.org/frontend/*`    | `apps/frontend-mastery/wrangler.hub.jsonc` (route) | `apps/frontend-mastery`, basePath `/frontend` |
| `python-mastery-hub`   | `devmastery.org/python/*`      | `apps/python-mastery/wrangler.hub.jsonc` (route)   | `apps/python-mastery`, basePath `/python`     |
| `agentic-mastery-hub`  | `devmastery.org/agentic/*`     | `apps/agentic-mastery/wrangler.hub.jsonc` (route)  | `apps/agentic-mastery`, basePath `/agentic`   |
| `api-mastery-hub`      | `devmastery.org/api-mastery/*` | `apps/api-mastery/wrangler.hub.jsonc` (route)      | `apps/api-mastery`, basePath `/api-mastery`   |
| `terminal-mastery-hub` | `devmastery.org/terminal/*`    | `apps/terminal-mastery/wrangler.hub.jsonc` (route) | `apps/terminal-mastery`, basePath `/terminal` |
| `rust-mastery-hub`     | `devmastery.org/rust/*`        | `apps/rust-mastery/wrangler.hub.jsonc` (route)     | `apps/rust-mastery`, basePath `/rust`         |
| `math-mastery-hub`     | `devmastery.org/math/*`        | `apps/math-mastery/wrangler.hub.jsonc` (route)     | `apps/math-mastery`, basePath `/math`         |
| `robotics-mastery-hub` | `devmastery.org/robotics/*`    | `apps/robotics-mastery/wrangler.hub.jsonc` (route) | `apps/robotics-mastery`, basePath `/robotics` |
| `network-mastery-hub`  | `devmastery.org/network/*`     | `apps/network-mastery/wrangler.hub.jsonc` (route)  | `apps/network-mastery`, basePath `/network`   |
| `dev-mastery-voice`    | `devmastery.org/voice/*`       | `voice/wrangler.jsonc` (route)                     | `voice` (the tutor's natural voice, no app)   |

A Workers route wins over a custom domain on the same host, so `/git/...` and `/sql/...` reach the
games and every other path reaches the hub. Each one deploys on its own:
`.github/workflows/deploy-hub.yml` rebuilds only what a merge changed. The games keep their own
domains and deploys (gitmastery.me via `deploy.yml`, sqlmastery.app via `deploy-sql.yml`).

## One-time setup

1. **Zone.** `devmastery.org` must be an active zone in the Cloudflare account "Mikkon Studios". It is
   since 2026-12-07: the account Worker already answers at `api.devmastery.org` (PR #156). The hub
   only uses the apex and `/git`, `/sql`; it adds no route that could catch `api.devmastery.org`.
2. **No DNS records needed for the apex.** The first hub deploy creates the record and certificate for
   `devmastery.org` (custom domain). Delete any parking `A`/`CNAME` record the registrar left on the
   apex first, or the custom domain cannot be created.
3. **www.** DNS → add `A` record `www` → `192.0.2.0`, proxied. Rules → Redirect Rules → "Redirect from
   WWW to root" template (or: hostname equals `www.devmastery.org` → `https://devmastery.org` +
   path, 301, keep query string). Same as sqlmastery.app.
4. **API token.** The deploy uses the repository secret `CLOUDFLARE_API_TOKEN` that SQL Mastery
   already uses. It needs, besides _Workers Scripts: Edit_, the permission
   _Zone → Workers Routes → Edit_ for `devmastery.org`. If the token is limited to specific zones, add
   `devmastery.org` to it (My Profile → API Tokens → edit). "All zones" already covers it.
5. **Account Worker first.** `worker/wrangler.jsonc` now allows `https://devmastery.org` in
   `ALLOWED_ORIGINS`. Deploy the account Worker again (`cd worker && npx wrangler deploy`) before the
   hub, or sign-in under `/git` and `/sql` fails with a CORS error. The games read the Worker's
   address from the repository variable `ACCOUNT_API_URL` (now `https://api.devmastery.org`).
6. **First deploy.** Actions → "Deploy Dev Mastery hub to Cloudflare" → Run workflow (a manual run
   deploys all three). After that, merges deploy only what changed.
7. **Optional analytics.** Cloudflare → Web Analytics → add `devmastery.org`, copy the site token
   into the repository variable `HUB_CLOUDFLARE_ANALYTICS_TOKEN`. Hub, `/git` and `/sql` report to it.

## How it behaves

- **Progress and sign-in.** `/git` and `/sql` are the same origin, so they share localStorage (each
  game uses its own keys) and the hub can show what you played there. Progress on gitmastery.me or
  sqlmastery.app is a different origin and does not show up here; signing in carries it over.
- **Search engines.** The copies under `/git` and `/sql` send `X-Robots-Tag: noindex`, so the games'
  own domains stay the indexed ones (Search Console lists those pages as "excluded by noindex": intended).
  Apps without a domain of their own are staged with `--indexable`; every page carries a canonical link.
- **New version.** The hub writes `version.json` on each build; an open page checks it when the tab
  comes back and every 10 minutes and then offers a reload. The games use their service worker notice.

## Adding a game that only lives under the hub

1. Build it with a basePath (`/<name>`), like the others.
2. Add `apps/<name>/wrangler.hub.jsonc` with routes `devmastery.org/<name>` and
   `devmastery.org/<name>/*`, and a job in `deploy-hub.yml` (build, `stage-subpath.mjs apps/<name> <name>`,
   deploy `--config wrangler.hub.jsonc`).
3. Mark it `live` in the registry (`packages/app/src/registry.ts`, `domain: null`): the hub's
   game wall, progress page and every app switcher read it from there. Add a palette in
   `apps/hub/src/styles/palettes.css` and a demo in `apps/hub/src/components/home/demos/`. The whole recipe, account and Worker included, is in
   [docs/new-app.md](../../docs/new-app.md).

## Local preview

```sh
npm run build -w dev-mastery-hub
GIT_MASTERY_BASE_PATH=/git NEXT_PUBLIC_SQL_MASTERY_URL=/sql/ NEXT_PUBLIC_HUB_URL=/ SKIP_ENV_VALIDATION=1 npm run build -w git-mastery
SQL_MASTERY_BASE_PATH=/sql NEXT_PUBLIC_GIT_MASTERY_URL=/git/ NEXT_PUBLIC_HUB_URL=/ npm run build -w sql-mastery
node apps/hub/scripts/stage-subpath.mjs apps/git-mastery git
node apps/hub/scripts/stage-subpath.mjs apps/sql-mastery sql
npm run preview -w dev-mastery-hub   # http://localhost:4173
```

`npm run dev -w dev-mastery-hub` (port 3002) runs the hub alone; its game links then 404.
