// @ts-check

/**
 * The basePath for this build. Frontend Mastery is served from the root of its own address unless
 * FRONTEND_MASTERY_BASE_PATH asks for a prefix: devmastery.org/frontend is built with "/frontend".
 *
 * @param {Record<string, string | undefined>} env usually `process.env`
 * @returns {string} `""` for the root, otherwise `/<prefix>` without a trailing slash
 */
export function resolveBasePath(env) {
    const trimmed = (env.FRONTEND_MASTERY_BASE_PATH ?? "").trim().replace(/^\/+|\/+$/g, "");
    return trimmed ? `/${trimmed}` : "";
}
