/**
 * The paid levels of a course. They are not part of the app: each course is one module on the account
 * Worker (`GET /v1/content/:app/:course`), handed to an account with Pro and kept on the device, so it
 * opens offline afterwards. The private content repository builds it with `packages/account/tools/pack.mjs`.
 *
 * The app ships a stub for every paid level (id, title, summary); installing a pack fills them in.
 */

import { addCatalogTexts } from "@mastery/i18n/text";

import { normalizeBaseUrl, type ApiFailure, type ApiResult } from "./client";

export interface ProPack {
    format: 1;
    app: string;
    course: string;
    levels: readonly { id: string }[];
    /** Translations of the levels' texts, by language and `textId`. */
    texts: Readonly<Record<string, Readonly<Record<string, string>>>>;
}

export interface ProPackSource {
    /** The account API, as the app is configured with it. */
    baseUrl: string;
    app: string;
    course: string;
    authed<T>(call: (token: string) => Promise<ApiResult<T>>): Promise<ApiResult<T>>;
    /** Turns the module's source into its default export. Replaced in tests. */
    evaluate?: (source: string) => Promise<unknown>;
}

export type ProPackResult = { ok: true; pack: ProPack } | { ok: false; code: string };

/** Not a service worker cache name of any app, so no update of an app deletes it. */
const STORE = "mastery-pro-packs";
const VERSION_HEADER = "x-pack-version";
const TIMEOUT_MS = 30_000;

type Download = { source: string | null; version: string };

const packUrl = ({ baseUrl, app, course }: ProPackSource) => `${normalizeBaseUrl(baseUrl)}/v1/content/${app}/${course}`;

/** Runs the module text. A blob address, because the file needs the session token to fetch. */
async function importSource(source: string): Promise<unknown> {
    const url = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
    try {
        const module = (await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ /* @vite-ignore */ url)) as {
            default?: unknown;
        };
        return module.default;
    } finally {
        URL.revokeObjectURL(url);
    }
}

async function parsePack(from: ProPackSource, source: string): Promise<ProPack | null> {
    try {
        const pack = (await (from.evaluate ?? importSource)(source)) as ProPack | null;
        const ok = pack?.format === 1 && pack.app === from.app && pack.course === from.course;
        return ok && Array.isArray(pack.levels) && pack.levels.length > 0 ? pack : null;
    } catch {
        return null;
    }
}

/** The device may refuse storage (private windows, no secure context): then nothing is kept. */
async function readStored(url: string): Promise<{ source: string; version: string } | null> {
    try {
        const hit = await (await caches.open(STORE)).match(url);
        return hit ? { source: await hit.text(), version: hit.headers.get(VERSION_HEADER) ?? "" } : null;
    } catch {
        return null;
    }
}

async function writeStored(url: string, source: string, version: string): Promise<void> {
    try {
        const headers = { "Content-Type": "text/javascript; charset=utf-8", [VERSION_HEADER]: version };
        await (await caches.open(STORE)).put(url, new Response(source, { headers }));
    } catch {
        // Not kept: the next visit downloads it again.
    }
}

async function dropStored(url: string): Promise<void> {
    try {
        await (await caches.open(STORE)).delete(url);
    } catch {
        // Nothing to drop.
    }
}

function failure(code: string, status: number): ApiFailure {
    return { ok: false, code, status, retryable: status === 0 || status === 429 || status >= 500 };
}

/** Requests under way: the prefetch and the page often ask at the same moment. */
const running = new Map<string, Promise<ApiResult<Download>>>();

function download(from: ProPackSource, have?: string): Promise<ApiResult<Download>> {
    const key = `${packUrl(from)} ${have ?? ""}`;
    const current = running.get(key);
    if (current) return current;
    const next = request(from, have).finally(() => running.delete(key));
    running.set(key, next);
    return next;
}

/** `have` names the copy on this device; the answer then has no source when it is current. */
function request(from: ProPackSource, have?: string): Promise<ApiResult<Download>> {
    const url = have ? `${packUrl(from)}?have=${encodeURIComponent(have)}` : packUrl(from);
    return from.authed<Download>(async token => {
        try {
            const response = await fetch(url, {
                headers: { Authorization: `Bearer ${token}` },
                cache: "no-store",
                signal: AbortSignal.timeout(TIMEOUT_MS),
            });
            if (response.status === 204) return { ok: true, source: null, version: have ?? "" };
            if (response.ok) {
                return { ok: true, source: await response.text(), version: response.headers.get("ETag") ?? "" };
            }
            const body = (await response.json().catch(() => null)) as { error?: string } | null;
            return failure(body?.error ?? "network_error", response.status);
        } catch {
            return failure("network_error", 0);
        }
    });
}

/** Brings the stored copy up to date for the next visit, and drops it when Pro is gone. */
async function refresh(from: ProPackSource, version: string): Promise<void> {
    const result = await download(from, version);
    if (!result.ok) {
        if (result.code === "pro_required") await dropStored(packUrl(from));
        return;
    }
    if (result.source !== null && (await parsePack(from, result.source))) {
        await writeStored(packUrl(from), result.source, result.version);
    }
}

/**
 * The pack of a course: the copy on this device if it has everything asked for (and a look for a
 * newer one behind it), otherwise a download. `complete` says whether a pack holds what the app needs
 * now, so an app that gained a level does not keep answering from an old copy.
 */
export async function loadProPack(
    from: ProPackSource,
    complete: (pack: ProPack) => boolean = () => true,
): Promise<ProPackResult> {
    const stored = await readStored(packUrl(from));
    if (stored) {
        const pack = await parsePack(from, stored.source);
        if (pack && complete(pack)) {
            void refresh(from, stored.version);
            return { ok: true, pack };
        }
    }
    const result = await download(from);
    if (!result.ok) return { ok: false, code: result.code };
    const pack = result.source === null ? null : await parsePack(from, result.source);
    if (!pack || !complete(pack)) return { ok: false, code: "content_unavailable" };
    await writeStored(packUrl(from), result.source!, result.version);
    return { ok: true, pack };
}

/** Fills the app's stubs with the pack's levels, in place, and takes over its translations. */
export function installProPack(stubs: readonly { id: string }[], pack: ProPack): void {
    const levels = new Map(pack.levels.map(level => [level.id, level]));
    for (const stub of stubs) {
        const level = levels.get(stub.id);
        if (level) Object.assign(stub, level);
    }
    for (const [language, texts] of Object.entries(pack.texts)) addCatalogTexts(language, texts);
}
