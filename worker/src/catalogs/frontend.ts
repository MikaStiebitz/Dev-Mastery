/**
 * The Frontend Mastery levels this Worker stores progress for.
 *
 * A copy of the ids in `apps/frontend-mastery/src/content`, not an import: the Worker is deployed on its
 * own and bundles nothing from the apps. A parity test in the app
 * (`apps/frontend-mastery/src/test/worker-catalog.test.ts`) fails the moment the two disagree, so a new
 * level is added here in the same change that adds it to the course.
 *
 * A level the app has and this list lacks is answered in `rejected` and not stored. The client keeps
 * it locally and sends it again, so deploying the Worker after the site loses nothing.
 */
export const FRONTEND_COURSES: Readonly<Record<string, readonly string[]>> = {
    "css-basics": [
        "css-padding",
        "css-border",
        "css-margin",
        "css-box-sizing",
        "css-colors",
        "css-selectors",
        "css-cascade",
        "css-text",
        "css-units",
        "css-display",
        "css-position",
        "css-backgrounds",
        "css-shadows",
        "css-hover-focus",
    ],
    "css-layout": [
        "flex-basics",
        "flex-direction",
        "flex-justify",
        "flex-align",
        "flex-gap-wrap",
        "flex-grow",
        "flex-center",
        "grid-basics",
        "grid-fr-gap",
        "grid-areas",
        "grid-place",
        "grid-auto-fit",
        "grid-span",
        "responsive-media",
        "responsive-mobile-first",
        "responsive-fluid",
    ],
    "css-modern": [
        "custom-properties",
        "css-calc",
        "css-clamp",
        "logical-properties",
        "css-nesting",
        "has-selector",
        "is-where",
        "container-queries",
        "cascade-layers",
        "subgrid",
        "aspect-ratio-fit",
        "color-modern",
        "css-transitions",
        "view-transition-name",
    ],
    tailwind: [
        "tw-padding",
        "tw-colors",
        "tw-typography",
        "tw-sizing",
        "tw-borders",
        "tw-shadows",
        "tw-flex",
        "tw-grid",
        "tw-position",
        "tw-states",
        "tw-responsive",
        "tw-arbitrary",
        "tw-group-peer",
        "tw-container-queries",
        "tw-theme",
        "tw-apply",
        "tw-dark-motion",
        "tw-card-project",
    ],
    battles: [
        "battle-dot",
        "battle-stripes",
        "battle-bullseye",
        "battle-crescent",
        "battle-traffic-light",
        "battle-flag",
        "battle-checkerboard",
        "battle-chevrons",
        "battle-house",
        "battle-sunset",
        "battle-rainbow",
        "battle-mountains",
    ],
};

/** Every level id, in teaching order (the CSS and Tailwind courses, then the battles). */
export const FRONTEND_LEVEL_IDS: readonly string[] = Object.values(FRONTEND_COURSES).flat();
