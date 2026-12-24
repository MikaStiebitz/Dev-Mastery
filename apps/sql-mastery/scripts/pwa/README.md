# SQL Mastery as an installable, offline app

`npm run build` runs `next build`, then `scripts/build-service-worker.mjs`, which writes `out/sw.js`
from `sw-template.js` and `sw-runtime.js` (a port of Git Mastery's worker, own cache prefix
`sqlmastery-precache`). It precaches every page, every RSC payload and all of `_next/static`, which
includes the SQLite WebAssembly file (about 0.9 MB, `_next/static/media/sqlite3.*.wasm`), so queries
run offline. Other origins (account Worker, analytics) are never touched.

The language catalogs are left out and saved once a language is used, the same way as in `@mastery/pwa`
(packages/pwa/README.md, "Language catalogs").

- Manifest: `src/app/manifest.ts` + `src/lib/pwa/webManifest.ts`; icons in `public/` (`icon-192.png`,
  `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`, drawn from `icon.svg`).
- Page side: `src/components/pwa/PwaRoot.tsx` registers the worker (production only), shows "ready for
  offline" once and "update available" with a reload button; the footer has "Install app".
- `public/_headers` keeps `sw.js` and the manifest uncached, so a deploy reaches installed apps.
- Test offline: `npm run build`, serve `out/`, load once, go offline in DevTools, reload.
