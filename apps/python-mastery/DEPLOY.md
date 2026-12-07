# Deploying Python Mastery

Python Mastery has no domain of its own. It lives at **devmastery.org/python**, as the Worker
`python-mastery-hub` (static assets on the route `devmastery.org/python/*`, config in
`wrangler.hub.jsonc`). `.github/workflows/deploy-hub.yml`, job `python`, builds it with
`PYTHON_MASTERY_BASE_PATH=/python`, stages it under `hub-dist/python/` and deploys it. The one-time
setup (zone, token) is in `apps/hub/DEPLOY.md`.

## Order

1. Deploy the account Worker first (`cd worker && npx wrangler deploy`). It stores progress for the
   app id `python` (`worker/src/catalogs/python.ts`). No migration is needed. A level the Worker does
   not know yet is answered in `rejected` and kept locally, so the other order loses nothing either,
   but the Worker first is cleaner.
2. Push `main`. The hub job rebuilds the hub (its cabinet shows Python as live) and `/python`.

## Pyodide

The build copies Pyodide (about 12 MB, version pinned by `apps/python-mastery/package.json`) from
`node_modules` into `public/pyodide/` (`scripts/copy-pyodide.mjs`, git-ignored). The service worker does
not precache it. It is cached the first time Python runs, in a cache named after Pyodide's version, so a
deploy does not download it again.
