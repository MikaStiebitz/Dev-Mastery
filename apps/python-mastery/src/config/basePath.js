// @ts-check

/**
 * Where the static export is served from.
 *
 * Production runs at the root of devmastery.org/python, so there is no basePath unless PYTHON_MASTERY_BASE_PATH
 * asks for one (a preview under a sub-path, for example). Three places must agree on that prefix:
 * `next.config.js` (routing and assets), the service-worker build (precache URLs and cache names)
 * and the client (worker URL, scope, manifest). The rule lives here once, as plain JavaScript,
 * because `next.config.js` and the post-build script both run in Node without a TypeScript loader.
 */

/**
 * The basePath for this build, read from the environment the build runs in.
 *
 * @param {Record<string, string | undefined>} env usually `process.env`
 * @returns {string} `""` for the root, otherwise `/<prefix>` without a trailing slash
 */
export function resolveBasePath(env) {
    return normaliseBasePath(env.PYTHON_MASTERY_BASE_PATH);
}

/**
 * One spelling for a basePath, whatever the caller was handed: `""` for the root, otherwise a single
 * leading slash and no trailing one. Every URL in the PWA is built as `${basePath}/…`, so this is
 * what keeps them from growing a double slash or losing the prefix.
 *
 * @param {string | null | undefined} value
 * @returns {string}
 */
export function normaliseBasePath(value) {
    const trimmed = (value ?? "").trim().replace(/^\/+|\/+$/g, "");
    return trimmed ? `/${trimmed}` : "";
}
