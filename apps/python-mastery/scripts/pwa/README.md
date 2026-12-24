# Python Mastery as an installable, offline app

`npm run build` runs `next build`, then `scripts/build-service-worker.mjs`, which writes `out/sw.js`
from `sw-template.js` and `sw-runtime.js` (a port of SQL Mastery's worker, own cache prefix
`pythonmastery-precache`). It precaches every page, every RSC payload and all of `_next/static`.

**Pyodide is not precached.** Its files (`public/pyodide`, about 12 MB, copied from `node_modules` by
`scripts/copy-pyodide.mjs`) would make every install and every deploy download all of them. Instead the
worker answers `<base>/pyodide/*` cache-first from a cache of its own, `pythonmastery-pyodide:<base>:<version>`,
filled the first time Python runs. The cache name carries Pyodide's version and not the deploy, so a new
deploy keeps it and an upgrade of Pyodide starts a fresh one (old ones are deleted on activate). After
the first run, Python works offline.

The language catalogs are left out too and saved once a language is used, the same way as in
`@mastery/pwa` (packages/pwa/README.md, "Language catalogs").

- Manifest: `src/app/manifest.ts` + `src/lib/pwa/webManifest.ts`; icons in `public/` (`icon-192.png`,
  `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`, drawn from `icon.svg`).
- Registration and update prompt: `src/lib/pwa/serviceWorkerClient.ts`, `src/components/pwa/`.
- Other origins (account Worker, analytics) are never touched.
