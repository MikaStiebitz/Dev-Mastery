// @ts-check

/**
 * Terminal Mastery lives only under the hub (devmastery.org/terminal), so the production build sets
 * TERMINAL_MASTERY_BASE_PATH=/terminal. Without it the app runs at the root (local development).
 *
 * @param {string | null | undefined} value
 * @returns {string} `""` for the root, otherwise `/<prefix>` without a trailing slash
 */
export function normaliseBasePath(value) {
    const trimmed = (value ?? "").trim().replace(/^\/+|\/+$/g, "");
    return trimmed ? `/${trimmed}` : "";
}

/**
 * @param {Record<string, string | undefined>} env usually `process.env`
 * @returns {string}
 */
export function resolveBasePath(env) {
    return normaliseBasePath(env.TERMINAL_MASTERY_BASE_PATH);
}
