# @mastery/pwa: offline and install for a Mastery app

Terminal, API, Frontend, Rust and Agentic Mastery use this. Git, SQL and Python Mastery keep their own
service workers (this one is the same design, minus Pyodide, with the app id in every cache name).

An app needs:

1. `scripts/build-service-worker.mjs`: calls `buildServiceWorker` with its id, name and base-path variable.
   `"build": "next build && node scripts/build-service-worker.mjs"`.
2. `next.config.js`: `"@mastery/pwa"` in `transpilePackages`, and `NEXT_PUBLIC_BUILD_ID` in `env`
   (`resolveBuildId` from `@mastery/pwa/buildId`).
3. `src/app/manifest.ts`: `buildWebManifest(basePath, { name, shortName, description, background })`.
4. Icons in `public/`: `npm run icons -w @mastery/pwa -- apps/<app> "<background hex>"` draws
   `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` and `apple-touch-icon.png` from `icon.svg`.
5. A client component with `<PwaRoot appId appName language />`, mounted once in the root layout.
6. `public/_headers`: `/sw.js` and `/manifest.webmanifest` with `Cache-Control: no-cache`.

What the worker does: precaches every page, every RSC payload and `_next/static`; navigations go network
first with the precached copy as the fallback (3 s timeout); `_next/static` is cache first. Updates wait
until the page confirms them ("update available" toast), unless the page already is that build.
`version.json` is never precached (an app with a worker does not use it).

## Language catalogs

The catalogs (`src/locales/<language>.json` of the app and of `packages/i18n`) are chunks of their own, and
the one kind of file under `_next/static` that is not precached: nobody should download five languages to
read one. `next build` keeps the marker each catalog starts with (`mastery-catalog:es`), by which the build
script finds the chunk (`catalogIn` in `src/build/precache.js`) and prints "not precached: … (es catalog …)".

The catalog in use is saved all the same, so the app starts in that language offline:

- **First visit:** the page has loaded it before the worker runs. `PwaRoot` sends the worker the
  `/_next/static/` files the page uses (`KEEP_FILES`), and the worker saves the ones it does not have. "Ready
  for offline" waits for its answer. The same happens after an update took over and after a language change.
- **Language picked later:** the request passes through the worker, which keeps every static file it fetches.
  Without a connection the page stays in its language, and the choice is stored only once the language is
  shown, so the next offline start is in the language used before (`packages/i18n/src/createI18n.tsx`). Picked
  again with a connection it needs a new page, because the bundler remembers the failed import: the provider
  reloads once.
- **Update:** installing a new version also downloads its catalogs of the languages the old version had
  saved, because it may take over with no page open.

A chunk that holds a catalog and other code is precached, as the app may need that code offline, and the build
prints a warning (⚠): every visitor then downloads that language. Nothing but `src/locales/index.ts` may
import a catalog, and only with `import()`. The same warning for all of them after an upgrade of Next means
that its chunks look different now and `catalogIn` has to learn the new shape.

A page of an older build that asks for a catalog the last deploy removed gets a 404: it stays in its language
and does not reload.
