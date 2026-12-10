// @ts-check

/**
 * The basePath for this build: "" at the root, "/robotics" under the hub. The rule lives here once,
 * as plain JavaScript, because `next.config.js` runs in Node without a TypeScript loader.
 *
 * @param {Record<string, string | undefined>} env usually `process.env`
 * @returns {string}
 */
export function resolveBasePath(env) {
    return normaliseBasePath(env.ROBOTICS_MASTERY_BASE_PATH);
}

/**
 * One spelling for a basePath: "" for the root, otherwise a single leading slash and no trailing one.
 *
 * @param {string | null | undefined} value
 * @returns {string}
 */
export function normaliseBasePath(value) {
    const trimmed = (value ?? "").trim().replace(/^\/+|\/+$/g, "");
    return trimmed ? `/${trimmed}` : "";
}
