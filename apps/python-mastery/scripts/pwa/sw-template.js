// @ts-check

/**
 * Python Mastery's service worker: makes the installed app start and work without a connection (Python itself is cached the first time it runs: see PYODIDE_CACHE).
 *
 * This is a template. `npm run build` runs scripts/build-service-worker.mjs after `next build`,
 * which inlines ./sw-runtime.js in place of the import below, fills the `@inject` values for
 * this build and writes the result to out/sw.js as a classic script. Nothing else is rewritten, so
 * the code here is the code the browser runs.
 *
 * What it does with each request (classifyRequest in sw-runtime.js decides which is which):
 *
 * - Navigations: network first, so an online player always gets the latest deploy. If the network
 *   fails, or says nothing for NETWORK_TIMEOUT_MS (train Wi-Fi), the precached copy of that page is
 *   served; a path the site does not have gets the precached 404 page.
 * - RSC payloads (`?_rsc=…`): the same, falling back to the precached `.txt` with the query string
 *   ignored. That is what keeps <Link> navigation working offline instead of degrading to full loads.
 * - Byte ranges of a page (Next's <Link> prefetch reads a page's first bytes for its build id): the
 *   same again, falling back to a slice of the precached page.
 * - `/_next/static/*`: cache first. Those files are content-hashed and never change under one name.
 * - Everything else on this origin: stale-while-revalidate.
 * - Other origins and non-GET requests are not touched at all (see classifyRequest for why).
 *
 * Language catalogs: the texts of the languages besides English and German are files of their own under
 * `/_next/static/`, left out of the install, so nobody downloads languages they do not read. The one in
 * use is saved three ways: by the cache-first rule when this worker controls the page that asks for it,
 * by KEEP_FILES when the page had loaded it before (the first visit), and by the install of an update,
 * which brings the new catalogs of every language the previous version had saved.
 *
 * Updates: a new deploy produces a new CACHE_VERSION, so the browser sees a changed sw.js, installs
 * it next to the running one and lets it wait. The page asks it for its BUILD_ID first: a page that is
 * already that build (pages load network first, so a fresh visit usually is) lets it take over quietly
 * with SKIP_WAITING and shows nothing. Otherwise the page shows "update available"; its reload button
 * posts SKIP_WAITING, the new worker activates, deletes the old caches and takes over, and the page
 * reloads once on `controllerchange` (src/lib/pwa/serviceWorkerClient.ts).
 */

import {
    NETWORK_TIMEOUT_MS,
    cacheName,
    classifyRequest,
    isCacheableResponse,
    isOwnCache,
    keepableFiles,
    notFoundResponse,
    pageKeyFor,
    partialResponse,
    withTimeout,
    withoutRedirect,
} from "./sw-runtime.js";

/** Content hash of everything precached; it changes whenever any precached file does. */
const CACHE_VERSION = /* @inject CACHE_VERSION */ "development";
/** The commit this build came from; the page asks for it to tell an update from its own build. */
const BUILD_ID = /* @inject BUILD_ID */ "development";
/** The deployment's basePath, already normalised (`""` or `/<repo>`). */
const BASE_PATH = /* @inject BASE_PATH */ "";
/** Every URL fetched on install. Generated from out/ by scripts/pwa/precache.js. */
/** @type {readonly string[]} */
const PRECACHE_URLS = /* @inject PRECACHE_URLS */ [];
/** The language catalogs of this build, which are not among them: `{ es: ["/_next/static/…"] }`. */
/** @type {Readonly<Record<string, readonly string[]>>} */
const CATALOGS = /* @inject CATALOGS */ {};

const CACHE_NAME = cacheName(BASE_PATH, CACHE_VERSION);
/**
 * Pyodide's files (apps/python-mastery/public/pyodide, about 12 MB) are cached the first time Python
 * runs, in a cache of their own whose name carries Pyodide's version, not the deploy's. A deploy
 * deletes the precache and builds a new one (see activate), but Python itself rarely changes, so
 * this one stays and an update never downloads it again. Its name does not start with the precache
 * prefix, so isOwnCache never mistakes it for an old deployment.
 */
const PYODIDE_PREFIX = `${BASE_PATH}/pyodide/`;
const PYODIDE_CACHE_PREFIX = `pythonmastery-pyodide:${BASE_PATH || "/"}:`;
const PYODIDE_CACHE = `${PYODIDE_CACHE_PREFIX}@PYODIDE_VERSION@`;
/**
 * The files Pyodide loads to start (the same list as scripts/copy-pyodide.mjs, PYODIDE_FILES). The
 * page names them in KEEP_PYODIDE once Python is running: on a first visit Python often starts
 * before this worker controls the page (a level opened from a link starts loading it at once), and
 * files fetched then never passed through here, so "works offline once Python has loaded" would not
 * be true until the visit after.
 */
const PYODIDE_FILES = ["pyodide.mjs", "pyodide.asm.js", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"];
const PRECACHED = new Set(PRECACHE_URLS);
const STATIC_PREFIX = `${BASE_PATH}/_next/static/`;
const NOT_FOUND_PAGE = `${BASE_PATH}/404.html`;
/** Where a version leaves its CATALOGS in its cache, for the install of the next one to read. No such file is deployed. */
const CATALOG_LIST = `${BASE_PATH}/sw-catalogs.json`;

/**
 * The slice of ServiceWorkerGlobalScope this worker uses.
 *
 * The app's tsconfig compiles against the DOM library, and the "webworker" library cannot be added
 * next to it (the two declare the same globals differently). So instead of an unchecked file, the
 * worker states exactly what it relies on, and everything else stays type-checked.
 *
 * @typedef {object} ExtendableEventLike
 * @property {(promise: Promise<unknown>) => void} waitUntil
 *
 * @typedef {ExtendableEventLike & {
 *     readonly request: Request;
 *     readonly preloadResponse: Promise<Response | undefined>;
 *     respondWith(response: Promise<Response>): void;
 * }} FetchEventLike
 *
 * @typedef {ExtendableEventLike & {
 *     readonly data: unknown;
 *     readonly ports: readonly { postMessage(message: unknown): void }[];
 * }} MessageEventLike
 *
 * @typedef {object} WorkerScope
 * @property {{ readonly href: string; readonly origin: string }} location
 * @property {{ readonly navigationPreload?: { disable(): Promise<void> } }} registration
 * @property {{ claim(): Promise<void> }} clients
 * @property {() => Promise<void>} skipWaiting
 * @property {((type: "install" | "activate", listener: (event: ExtendableEventLike) => void) => void) &
 *     ((type: "fetch", listener: (event: FetchEventLike) => void) => void) &
 *     ((type: "message", listener: (event: MessageEventLike) => void) => void)} addEventListener
 */

const sw = /** @type {WorkerScope} */ (/** @type {unknown} */ (self));

/** @param {string} path */
const absolute = path => new URL(path, sw.location.href).href;

// ── Install: download the whole game ──────────────────────────────────────────────────────────
// All or nothing: if one file fails, install fails and the browser tries again on a later visit.
// A worker that activated with half a cache would promise "offline" and then break on the train.
// It does not skipWaiting on its own: an update waits until the player chooses to reload.
sw.addEventListener("install", event => {
    event.waitUntil(precache());
});

async function precache() {
    const cache = await caches.open(CACHE_NAME);
    const previous = await previousCaches();
    const urls = [...PRECACHE_URLS, ...(await catalogsInUse(previous))];
    await Promise.all(urls.map(url => precacheOne(cache, previous, url)));
    if (Object.keys(CATALOGS).length > 0) {
        await cache.put(absolute(CATALOG_LIST), new Response(JSON.stringify(CATALOGS)));
    }
}

/**
 * This build's catalogs of the languages an earlier version had saved. An update often takes over with
 * no page open to say which language is in use (the player closed the tab), and it deletes the old
 * cache, so the next start without a connection would be in English.
 *
 * @param {readonly Cache[]} previous
 */
async function catalogsInUse(previous) {
    /** @type {Set<string>} */
    const urls = new Set();
    for (const old of previous) {
        const list = await old.match(absolute(CATALOG_LIST));
        /** @type {typeof CATALOGS} */
        const catalogs = list ? await list.json() : {};
        for (const [language, files] of Object.entries(catalogs)) {
            const saved = await Promise.all(files.map(file => old.match(absolute(file), { ignoreVary: true })));
            if (saved.some(Boolean)) CATALOGS[language]?.forEach(url => urls.add(url));
        }
    }
    return urls;
}

/** Caches left by earlier versions of this deployment; still intact until the new one activates. */
async function previousCaches() {
    const names = await caches.keys();
    return Promise.all(
        names.filter(name => name !== CACHE_NAME && isOwnCache(name, BASE_PATH)).map(name => caches.open(name)),
    );
}

/**
 * @param {Cache} cache
 * @param {readonly Cache[]} previous
 * @param {string} url
 */
async function precacheOne(cache, previous, url) {
    const key = absolute(url);
    // A retried install of the same version keeps what it already has.
    if (await cache.match(key)) return;

    const immutable = url.startsWith(STATIC_PREFIX);
    if (immutable) {
        // A content-hashed file from the last version is byte-identical: copy it instead of
        // downloading it again. Most deploys change a handful of chunks, not the whole game.
        for (const old of previous) {
            const hit = await old.match(key);
            if (hit) return cache.put(key, hit);
        }
    }

    // Pages and payloads keep their URL across deploys, so they must bypass the HTTP cache: a page
    // from the previous deploy would point at chunks this version does not have.
    const response = await fetch(
        new Request(key, { cache: immutable ? "default" : "reload", credentials: "same-origin" }),
    );
    if (!isCacheableResponse(response)) {
        throw new Error(`Precaching ${url} failed with HTTP ${response.status}`);
    }
    await cache.put(key, withoutRedirect(response));
}

// ── Activate: take over and clean up ──────────────────────────────────────────────────────────
sw.addEventListener("activate", event => {
    event.waitUntil(activate());
});

async function activate() {
    const names = await caches.keys();
    await Promise.all(
        names
            .filter(
                name =>
                    (name !== CACHE_NAME && isOwnCache(name, BASE_PATH)) ||
                    // An older Pyodide's files: only the cache of the Pyodide this build ships is kept.
                    (name !== PYODIDE_CACHE && name.startsWith(PYODIDE_CACHE_PREFIX)),
            )
            .map(name => caches.delete(name)),
    );
    // Navigation preload stays off (earlier versions turned it on): a preloaded page may come from
    // the browser's HTTP cache, which the host lets keep a page for ten minutes, so a visit right after
    // a deploy would get the old page. pageFromNetwork revalidates instead.
    if (sw.registration.navigationPreload) {
        await sw.registration.navigationPreload.disable();
    }
    // Control the pages that are already open, so the very first visit is offline-ready without a
    // reload. On an update this happens only after the player asked for it (SKIP_WAITING).
    await sw.clients.claim();
}

// ── Messages from the page ────────────────────────────────────────────────────────────────────
sw.addEventListener("message", event => {
    const { data } = event;
    if (typeof data !== "object" || data === null || !("type" in data)) return;
    if (data.type === "SKIP_WAITING") {
        event.waitUntil(sw.skipWaiting());
    } else if (data.type === "KEEP_PYODIDE") {
        // Python is running in the page: make sure its files are in the cache for the next visit.
        event.waitUntil(keepPyodide());
    } else if (data.type === "GET_BUILD_ID") {
        // Answered while still waiting: the page compares it with its own build before it decides
        // whether "update available" is news (src/lib/pwa/serviceWorkerClient.ts).
        event.ports[0]?.postMessage({ type: "BUILD_ID", buildId: BUILD_ID });
    } else if (data.type === "KEEP_FILES" && "urls" in data) {
        event.waitUntil(keepFiles(data.urls).then(saved => event.ports[0]?.postMessage({ type: "FILES_KEPT", saved })));
    }
});

// ── Fetch ─────────────────────────────────────────────────────────────────────────────────────
sw.addEventListener("fetch", event => {
    const { request } = event;
    if (isPyodideRequest(request)) {
        event.respondWith(pyodideFile(event));
        return;
    }
    const kind = classifyRequest(request, { origin: sw.location.origin, basePath: BASE_PATH, precached: PRECACHED });

    switch (kind) {
        case "navigate":
            event.respondWith(navigate(event));
            return;
        case "rsc":
            event.respondWith(rscPayload(request));
            return;
        case "static":
            event.respondWith(cacheFirst(event));
            return;
        case "page-range":
            event.respondWith(pageRange(request));
            return;
        case "range":
            event.respondWith(byteRange(request));
            return;
        case "asset":
            event.respondWith(staleWhileRevalidate(event));
            return;
        case "none":
            // Not ours: no respondWith, so the browser fetches it as if there were no worker.
            return;
    }
});

/**
 * The network's answer when it arrives within NETWORK_TIMEOUT_MS, otherwise the precached one from
 * `fallback`. With no precached answer either, the network's own answer or error stands after all.
 *
 * @param {Promise<Response>} network
 * @param {() => Promise<Response | undefined>} fallback
 * @returns {Promise<Response>}
 */
async function networkFirst(network, fallback) {
    try {
        const response = await withTimeout(network, NETWORK_TIMEOUT_MS);
        // A 404 from the host is the real answer for an unknown path. A 5xx is the host having a bad
        // minute, and the precached copy is the better answer to that.
        if (response.status < 500) return response;
    } catch {
        // Offline, or no answer in time: the precached copy.
    }
    return (await fallback()) ?? network;
}

/** @param {FetchEventLike} event */
function navigate(event) {
    return networkFirst(pageFromNetwork(event), () => precachedPage(new URL(event.request.url).pathname));
}

/**
 * The navigation's network answer, revalidated with the host instead of taken from the HTTP cache:
 * network first only keeps its promise (the latest deploy for an online player) if "network" is not
 * a ten-minute-old copy. Unchanged pages cost a 304. A navigation that still carries a preload (one
 * that started before activate switched preload off) has it awaited, so the browser never cancels
 * it with a warning, and then ignored.
 *
 * @param {FetchEventLike} event
 * @returns {Promise<Response>}
 */
async function pageFromNetwork(event) {
    await event.preloadResponse;
    return fetch(new Request(event.request, { cache: "no-cache" }));
}

/**
 * @param {string} pathname
 * @returns {Promise<Response | undefined>}
 */
async function precachedPage(pathname) {
    const cache = await caches.open(CACHE_NAME);
    const key = pageKeyFor(pathname, BASE_PATH);
    const page = key ? await cache.match(absolute(key)) : undefined;
    if (page) return page;
    const notFound = await cache.match(absolute(NOT_FOUND_PAGE));
    return notFound ? notFoundResponse(notFound) : undefined;
}

/**
 * Network first like a navigation, so an online payload always matches the online page. Offline,
 * the precached payload of the same version as the precached page answers, whatever `_rsc` value
 * the router appended.
 *
 * @param {Request} request
 */
function rscPayload(request) {
    return networkFirst(fetch(request), async () => {
        const cache = await caches.open(CACHE_NAME);
        return cache.match(absolute(new URL(request.url).pathname), { ignoreSearch: true, ignoreVary: true });
    });
}

/**
 * The first bytes of a page, which Next's <Link> prefetch reads to check the page's build id. Network
 * first, so an online prefetch sees the deployed build even while an update is still waiting; offline,
 * a slice of the precached page, whose build id matches the precached payloads it will then load.
 *
 * @param {Request} request
 */
function pageRange(request) {
    return networkFirst(fetch(request), async () => {
        const cache = await caches.open(CACHE_NAME);
        const key = pageKeyFor(new URL(request.url).pathname, BASE_PATH);
        const page = key ? await cache.match(absolute(key)) : undefined;
        return page ? partialResponse(page, request.headers.get("Range") ?? "") : undefined;
    });
}

/** @param {FetchEventLike} event */
async function cacheFirst(event) {
    const { request } = event;
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request.url, { ignoreVary: true });
    if (cached) return cached;

    // Not precached (a newer deploy's chunk requested by a page loaded from the network): keep it, so
    // the page that needed it also works offline next time.
    const response = await fetch(request);
    if (isCacheableResponse(response)) {
        event.waitUntil(cache.put(request.url, response.clone()));
    }
    return response;
}

/**
 * Saves the static files a page already runs on and the install left out: the catalogs of its language.
 * On a first visit they load before this worker controls the page, so they never pass through
 * cacheFirst. The browser has them in its HTTP cache, which makes this a cheap revalidation and not a
 * second download. A file that cannot be fetched is skipped: the next visit with a connection saves it.
 *
 * @param {unknown} urls
 * @returns {Promise<boolean>} whether all of them are in the cache now
 */
async function keepFiles(urls) {
    const cache = await caches.open(CACHE_NAME);
    const files = keepableFiles(urls, { origin: sw.location.origin, basePath: BASE_PATH });
    const saved = await Promise.all(
        files.map(async file => {
            if (await cache.match(file, { ignoreVary: true })) return true;
            try {
                const response = await fetch(new Request(file, { credentials: "same-origin" }));
                if (!isCacheableResponse(response)) return false;
                await cache.put(file, response);
                return true;
            } catch {
                return false;
            }
        }),
    );
    return saved.every(Boolean);
}

/** @param {Request} request */
async function byteRange(request) {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(absolute(new URL(request.url).pathname), { ignoreVary: true });
    if (!cached) return fetch(request);
    return partialResponse(cached, request.headers.get("Range") ?? "");
}

/** @param {FetchEventLike} event */
async function staleWhileRevalidate(event) {
    const { request } = event;
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request.url, { ignoreVary: true });

    const refresh = fetch(request).then(response => {
        if (isCacheableResponse(response)) {
            event.waitUntil(cache.put(request.url, response.clone()));
        }
        return response;
    });

    if (cached) {
        // Answer now; the refreshed copy is for next time. Offline, the refresh fails quietly.
        event.waitUntil(
            refresh.then(
                () => undefined,
                () => undefined,
            ),
        );
        return cached;
    }
    return refresh;
}

/**
 * Puts every Pyodide file that is not cached yet into PYODIDE_CACHE. The page just loaded them, so
 * the browser answers from its HTTP cache (or with a cheap revalidation), not with a second
 * download. A file that cannot be fetched is skipped: the next visit with a connection fills it in.
 */
async function keepPyodide() {
    const cache = await caches.open(PYODIDE_CACHE);
    await Promise.all(
        PYODIDE_FILES.map(async file => {
            const key = absolute(`${PYODIDE_PREFIX}${file}`);
            if (await cache.match(key, { ignoreVary: true })) return;
            try {
                const response = await fetch(new Request(key, { credentials: "same-origin" }));
                if (isCacheableResponse(response)) await cache.put(key, response);
            } catch {
                // Offline again already: nothing to keep this time.
            }
        }),
    );
}

/** @param {Request} request */
function isPyodideRequest(request) {
    if (request.method !== "GET") return false;
    const url = new URL(request.url);
    return url.origin === sw.location.origin && url.pathname.startsWith(PYODIDE_PREFIX);
}

/**
 * Pyodide's files, cache first. They are versioned as a set (PYODIDE_CACHE's name), so a cached file
 * is always the right one; a miss goes to the network and is kept for the next visit, offline included.
 *
 * @param {FetchEventLike} event
 */
async function pyodideFile(event) {
    const { request } = event;
    const cache = await caches.open(PYODIDE_CACHE);
    const cached = await cache.match(request.url, { ignoreVary: true });
    if (cached) return cached;
    const response = await fetch(request);
    if (isCacheableResponse(response)) {
        event.waitUntil(cache.put(request.url, response.clone()));
    }
    return response;
}
