/**
 * The Rust Mastery levels this Worker stores progress for.
 *
 * A copy of the ids in `apps/rust-mastery/src/content`, not an import: the Worker is deployed on its
 * own and bundles nothing from the apps. A parity test in the app
 * (`apps/rust-mastery/src/test/worker-catalog.test.ts`) fails the moment the two disagree, so a new
 * level is added here in the same change that adds it to the course.
 *
 * A level the app has and this list lacks is answered in `rejected` and not stored. The client keeps
 * it locally and sends it again, so deploying the Worker after the site loses nothing.
 */
export const RUST_COURSES: Readonly<Record<string, readonly string[]>> = {
    beginner: [
        "hello-cargo",
        "variables",
        "types",
        "functions",
        "control-flow",
        "ownership-move",
        "slices",
        "borrowing",
        "string-and-str",
        "structs-enums",
        "cargo-crates",
    ],
    advanced: [
        "iterators-closures",
        "option-result",
        "collections",
        "lifetimes",
        "generics-traits",
        "error-handling",
        "modules-tests",
        "patterns",
    ],
    pro: [
        "smart-pointers",
        "interior-mutability",
        "trait-objects",
        "threads",
        "shared-state",
        "struct-lifetimes",
        "unsafe-macros",
        "idioms",
        "custom-iterators",
        "async-await",
        "futures-executors",
    ],
};

/** Every level id, in teaching order (beginner, advanced, pro): the order a class shows them in. */
export const RUST_LEVEL_IDS: readonly string[] = Object.values(RUST_COURSES).flat();
