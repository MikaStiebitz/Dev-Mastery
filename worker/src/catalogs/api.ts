/**
 * The API Mastery levels this Worker stores progress for.
 *
 * A copy of the ids in `apps/api-mastery/src/content`, not an import: the Worker is deployed on its
 * own and bundles nothing from the apps. A parity test in the app
 * (`apps/api-mastery/src/test/worker-catalog.test.ts`) fails the moment the two disagree, so a new
 * level is added here in the same change that adds it to the app.
 *
 * A level the app has and this list lacks is answered in `rejected` and not stored. The client keeps
 * it locally and sends it again, so deploying the Worker after the site loses nothing.
 */
export const API_COURSES: Readonly<Record<string, readonly string[]>> = {
    beginner: [
        "first-request",
        "one-book",
        "not-found",
        "status-families",
        "filter-genre",
        "combine-filters",
        "sort-limit",
        "accept-csv",
        "create-book",
        "fix-422",
        "patch-book",
        "delete-book",
        "follow-redirect",
        "basics-quiz",
    ],
    advanced: [
        "login-token",
        "roles-403",
        "api-key",
        "writes-need-token",
        "refresh-token",
        "oauth-pkce",
        "page-through",
        "cursor-feed",
        "etag-304",
        "cache-control",
        "if-match",
        "put-whole",
        "idempotency",
        "rate-limit",
        "retry-503",
        "auth-quiz",
    ],
    pro: [
        "cors-allowed",
        "cors-denied",
        "async-export",
        "webhook-create",
        "webhook-redeliver",
        "webhook-verify",
        "webhooks-quiz",
        "gql-query",
        "gql-nested",
        "gql-variables",
        "gql-aliases",
        "gql-mutation",
        "graphql-quiz",
        "capstone-loan",
        "design-quiz",
    ],
};

/** Every level id in teaching order: the courses one after the other. */
export const API_LEVEL_IDS: readonly string[] = Object.values(API_COURSES).flat();
