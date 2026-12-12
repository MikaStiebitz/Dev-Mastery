# CI and deploys

## Pull requests and main (`ci.yml`)

- A `changes` job (`.github/scripts/changed-areas.sh`) lists the files of the push or pull request and
  decides which jobs run: Git Mastery (build, typecheck, unit tests), SQL Mastery, shared packages,
  account Worker. Docs and deploy-config changes start nothing. A skipped job counts as passed for
  required checks.
- Anything the script cannot place (a new app, a new top-level folder, a failed API call, a manual
  run) runs everything. **A new app adds one line to the AREAS block in the script and its own job.**
- A newer push to a pull request cancels the older run. Runs on main are never cancelled.
- Vercel previews skip pushes that leave the Git Mastery site untouched
  (`ignoreCommand` in `vercel.json`, `.github/scripts/vercel-ignore.sh`).

## Deploys

| Site                            | Workflow                    | Runs when these change                                                                                 |
| ------------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------ |
| gitmastery.me (GitHub Pages)    | `deploy.yml`                | `apps/git-mastery`, `packages/{account,i18n,supporter,ui}`, root `package*.json`, `tsconfig.base.json` |
| sqlmastery.app (Cloudflare)     | `deploy-sql.yml`            | `apps/sql-mastery`, `packages/{account,i18n,sql-engine,supporter,ui}`, same root files                 |
| devmastery.org hub (Cloudflare) | `deploy-hub.yml`, job `hub` | `apps/hub`, `packages/{i18n,ui}`, same root files                                                      |
| devmastery.org/git (Cloudflare) | `deploy-hub.yml`, job `git` | same list as `deploy.yml`, plus `apps/hub/scripts/stage-subpath.mjs`                                   |
| devmastery.org/sql (Cloudflare) | `deploy-hub.yml`, job `sql` | same list as `deploy-sql.yml`, plus `apps/hub/scripts/stage-subpath.mjs`                               |
| devmastery.org/python (Cloudflare) | `deploy-hub.yml`, job `python` | `apps/python-mastery`, `packages/{account,app,i18n,python-engine,supporter,ui}`, same root files, plus `apps/hub/scripts/stage-subpath.mjs` |
| devmastery.org/api-mastery (Cloudflare) | `deploy-hub.yml`, job `api` | `apps/api-mastery`, `packages/{account,app,i18n,ui}`, same root files, plus `apps/hub/scripts/stage-subpath.mjs` |
| devmastery.org/rust (Cloudflare) | `deploy-hub.yml`, job `rust` | `apps/rust-mastery`, `packages/{account,app,i18n,ui}`, same root files, plus `apps/hub/scripts/stage-subpath.mjs` |
| devmastery.org/math (Cloudflare) | `deploy-hub.yml`, job `math` | `apps/math-mastery`, `packages/{account,app,i18n,pwa,ui}`, same root files, plus `apps/hub/scripts/stage-subpath.mjs` |

`deploy-hub.yml` decides per job with `dorny/paths-filter`; a manual run deploys all three. Setup:
`apps/hub/DEPLOY.md`.

- A new package, or a new file a site's build reads outside its app folder, must be added to that
  workflow's `paths` and to the same list in `changed-areas.sh` and `vercel-ignore.sh`.
- Deploys never cancel a running deploy; the newest waiting push goes next.
- **GitHub Pages must use "Source: GitHub Actions"** (Settings, Pages). With "Deploy from a branch"
  GitHub builds the repository root with Jekyll on every push to main and shows the README until a
  Git Mastery deploy replaces it, which a path-filtered push never triggers.
- After a deploy, open pages see the new version through the app's "update available" notice (build
  id check, see `src/config/buildId.js`).
