/**
 * The Python Mastery levels this Worker stores progress for.
 *
 * A copy of the ids in `apps/python-mastery/src/content`, not an import: the Worker is deployed on its
 * own and bundles nothing from the apps. A parity test in the app
 * (`apps/python-mastery/src/test/worker-catalog.test.ts`) fails the moment the two disagree, so a new
 * level is added here in the same change that adds it to the course.
 *
 * A level the app has and this list lacks is answered in `rejected` and not stored. The client keeps
 * it locally and sends it again, so deploying the Worker after the site loses nothing.
 */
export const PYTHON_COURSES: Readonly<Record<string, readonly string[]>> = {
    beginner: [
        "hello-world",
        "variables",
        "numbers-and-math",
        "text-and-fstrings",
        "user-input",
        "type-conversion",
        "comparisons",
        "if-else",
        "elif-chain",
        "logic-operators",
        "while-loop",
        "for-range",
        "lists",
        "list-methods-and-slicing",
        "string-slicing",
        "loop-over-lists",
        "tuples-basics",
        "fizzbuzz",
        "string-methods",
        "dictionaries",
        "functions",
        "function-defaults",
        "word-count",
    ],
    advanced: [
        "comp-list",
        "comp-dict-set",
        "tuples-unpacking",
        "sets-operations",
        "enumerate-zip",
        "sort-key",
        "map-filter-any-all",
        "args-kwargs",
        "recursion",
        "try-except",
        "read-text-files",
        "stdlib-counter",
        "json-module",
        "regex-re",
        "classes-objects",
        "dunder-methods",
        "inheritance-super",
        "class-static-methods",
        "raise-custom-errors",
        "capstone-inventory",
    ],
    pro: [
        "closures-nonlocal",
        "functools-partial-reduce",
        "decorator-basics",
        "decorator-factory-wraps",
        "generator-yield",
        "generator-pipeline-islice",
        "iterator-protocol",
        "context-manager-class",
        "contextlib-contextmanager",
        "protocol-structural",
        "dataclass-basics",
        "property-validation",
        "abc-abstract-shape",
        "operator-overloading",
        "pattern-matching-commands",
        "lru-cache-memo",
        "bfs-shortest-path",
        "exception-hierarchy-chaining",
        "testing-asserts",
        "testing-unittest",
        "async-await-basics",
        "async-gather",
        "capstone-lru-cache-class",
    ],
};

/** Every level id, in teaching order (beginner, advanced, pro): the order a class shows them in. */
export const PYTHON_LEVEL_IDS: readonly string[] = Object.values(PYTHON_COURSES).flat();
