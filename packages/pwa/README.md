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
