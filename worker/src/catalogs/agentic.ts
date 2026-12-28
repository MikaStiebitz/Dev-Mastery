/**
 * The Agentic Mastery levels this Worker stores progress for.
 *
 * A copy of the ids in `apps/agentic-mastery/src/content`, not an import: the Worker is deployed on
 * its own and bundles nothing from the apps. A parity test in the app
 * (`apps/agentic-mastery/src/test/worker-catalog.test.ts`) fails the moment the two disagree, so a
 * new level is added here in the same change that adds it to the app.
 *
 * A level the app has and this list lacks is answered in `rejected` and not stored. The client keeps
 * it locally and sends it again, so deploying the Worker after the site loses nothing.
 */
export const AGENTIC_COURSES: Readonly<Record<string, readonly string[]>> = {
    beginner: [
        "what-is-an-llm",
        "parts-of-a-prompt",
        "prompt-parts-quiz",
        "rewrite-summary",
        "iterating",
        "what-llms-get-wrong",
        "context-and-tokens",
        "match-problem-fix",
        "rewrite-bug-report",
        "spot-secrets",
        "order-prompting-loop",
        "limits-quiz",
    ],
    advanced: [
        "what-is-a-coding-agent",
        "plan-then-act",
        "small-verifiable-steps",
        "tests-and-tooling-as-feedback",
        "order-agentic-workflow",
        "project-instructions-files",
        "quiz-agent-foundations",
        "review-agent-diffs",
        "debugging-with-agent",
        "spot-bug-hiding",
        "permission-modes-and-sandboxing",
        "human-in-the-loop",
        "long-sessions",
        "match-session-moves",
        "spot-risky-actions",
        "prompt-injection-untrusted-content",
        "spot-injected-instruction",
        "rewrite-plan-ready-task",
        "quiz-agent-safety",
    ],
    pro: [
        "mcp-basics",
        "mcp-transports-auth",
        "mcp-primitives-match",
        "mcp-config-builder",
        "mcp-trust",
        "mcp-spot-session",
        "mcp-build-server",
        "mcp-server-review",
        "skills-basics",
        "skill-md-builder",
        "extension-points-match",
        "recommended-setups",
        "orchestration",
        "multi-agent-order",
        "cost-context",
        "evals",
        "subagent-brief-rewrite",
        "pro-final-quiz",
    ],
    toolbox: [
        "toolbox-agent-landscape",
        "toolbox-surface-match",
        "toolbox-mcp-setup",
        "toolbox-popular-servers",
        "toolbox-server-match",
        "toolbox-skills-in-practice",
        "toolbox-plugins",
        "toolbox-spot-plugin",
        "toolbox-hooks",
        "toolbox-vet-order",
        "toolbox-headless-ci",
        "toolbox-rewrite-browser-check",
        "toolbox-quiz",
    ],
    review: [
        "review-why",
        "review-first-diff",
        "review-basics-quiz",
        "review-reading-order",
        "review-order",
        "review-tests",
        "review-test-diff",
        "review-security",
        "review-endpoint-diff",
        "review-dependencies",
        "review-agent-report",
        "review-smells-match",
        "review-second-opinion",
        "review-final-quiz",
    ],
};

/** Every level id in teaching order: the courses one after the other. */
export const AGENTIC_LEVEL_IDS: readonly string[] = Object.values(AGENTIC_COURSES).flat();
