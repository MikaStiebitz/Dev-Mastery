import type { Localized } from "./types";

/**
 * The preset library: files a learner can drop into a repository. Which file a preset becomes
 * depends on the tool (`lib/presets.ts`). The file formats and paths were read off each tool's own
 * documentation on `PRESETS_CHECKED`; re-check them when the date changes. Five starters are free,
 * the rest of the library and the bundle generator are Dev Mastery Pro.
 */

export const PRESETS_CHECKED = "2026-12-22";

export const PRESET_TOOLS = ["claude-code", "codex", "cursor", "copilot"] as const;
export type PresetTool = (typeof PRESET_TOOLS)[number];

export const PRESET_TOOL_NAMES: Record<PresetTool, string> = {
    "claude-code": "Claude Code",
    codex: "Codex",
    cursor: "Cursor",
    copilot: "GitHub Copilot",
};

export const PRESET_STACKS = ["next-ts", "python", "rust", "workers", "monorepo"] as const;
export type PresetStack = (typeof PRESET_STACKS)[number];

export const PRESET_STACK_NAMES: Record<PresetStack, string> = {
    "next-ts": "Next.js + TypeScript",
    python: "Python",
    rust: "Rust",
    workers: "Cloudflare Workers",
    monorepo: "Monorepo",
};

export const PRESET_KINDS = ["instructions", "skill", "subagent", "hook", "permissions", "mcp"] as const;
export type PresetKind = (typeof PRESET_KINDS)[number];

/** One MCP server, before it is written the way a tool wants it. */
export type McpServer =
    | { name: string; url: string; tokenEnv?: string }
    | { name: string; command: string; args: readonly string[] };

export interface HookGroup {
    matcher: string;
    hooks: readonly { type: "command"; command: string }[];
}

interface Base {
    id: string;
    title: Localized;
    /** Why the file looks like this. */
    why: Localized;
    free?: true;
}

export type Preset = Base &
    (
        | { kind: "instructions"; stack: PresetStack; content: string }
        | { kind: "skill"; content: string }
        | { kind: "subagent"; content: string }
        | { kind: "hook"; event: "PreToolUse" | "PostToolUse"; group: HookGroup }
        | { kind: "permissions"; allow?: readonly string[]; ask?: readonly string[]; deny?: readonly string[] }
        | { kind: "mcp"; server: McpServer }
    );

const L = (en: string, de: string): Localized => ({ en, de });
const lines = (...rows: string[]) => `${rows.join("\n")}\n`;

const rules = (title: string, commands: string[], conventions: string[]) =>
    lines(
        `# ${title}`,
        "",
        "## Commands",
        "",
        "Replace these with the commands this repository really has.",
        "",
        ...commands.map(command => `- ${command}`),
        "",
        "## Conventions",
        "",
        ...conventions.map(convention => `- ${convention}`),
        "",
        "## Done means",
        "",
        "- The checks above pass and you have seen their output.",
        "- New behaviour has a test that failed before the change.",
        "- Say what you did not verify.",
        "",
        "## Ask first",
        "",
        "- Deleting data or files you did not create.",
        "- Adding a dependency.",
        "- Anything that reaches production: deploy, migration, publish, push.",
    );

export const PRESETS: readonly Preset[] = [
    /* ── Project rules ─────────────────────────────────────────────────────────────────────── */
    {
        id: "rules-next-ts",
        kind: "instructions",
        stack: "next-ts",
        free: true,
        title: L("Project rules: Next.js + TypeScript", "Projektregeln: Next.js + TypeScript"),
        why: L(
            "Short on purpose: the commands, the few conventions an agent gets wrong, and where it has to ask.",
            "Absichtlich kurz: die Befehle, die wenigen Regeln, die ein Agent sonst falsch macht, und wo er fragen muss.",
        ),
        content: rules(
            "Next.js app",
            ["`npm run dev`", "`npm run typecheck`", "`npm run lint`", "`npm test`", "`npm run build`"],
            [
                "TypeScript strict. No `any`, no `@ts-ignore` to get past an error.",
                'Server Components by default; add `"use client"` only where a hook or an event needs it.',
                "Secrets stay on the server. Only `NEXT_PUBLIC_` variables reach the browser.",
                "Check user input on the server, also when the form already checks it.",
                "Match the style of the file you are editing.",
            ],
        ),
    },
    {
        id: "rules-python",
        kind: "instructions",
        stack: "python",
        free: true,
        title: L("Project rules: Python", "Projektregeln: Python"),
        why: L(
            "Names the one tool per job, so the agent does not invent a second package manager or formatter.",
            "Nennt pro Aufgabe genau ein Werkzeug, damit der Agent keinen zweiten Paketmanager oder Formatter einführt.",
        ),
        content: rules(
            "Python project",
            ["`ruff format .`", "`ruff check .`", "`pytest`"],
            [
                "Use the package manager the lock file belongs to. Never install into the system Python.",
                "Type hints on public functions.",
                "Raise specific exceptions; no bare `except:`.",
                "No secrets in code. Read them from the environment.",
                "Parameterised queries only, never string-built SQL.",
            ],
        ),
    },
    {
        id: "rules-rust",
        kind: "instructions",
        stack: "rust",
        title: L("Project rules: Rust", "Projektregeln: Rust"),
        why: L(
            "Stops the usual shortcuts: `unwrap` in library code, `clone` to silence the borrow checker.",
            "Verhindert die üblichen Abkürzungen: `unwrap` im Bibliothekscode, `clone`, um den Borrow Checker ruhigzustellen.",
        ),
        content: rules(
            "Rust project",
            ["`cargo fmt --check`", "`cargo clippy --all-targets -- -D warnings`", "`cargo test`"],
            [
                "No `unwrap` or `expect` outside tests and `main`; return `Result`.",
                "Do not add `clone` only to make the borrow checker quiet. Fix the ownership or say why the copy is fine.",
                "No `unsafe` without a comment that states the invariant, and ask before adding it.",
                "Do not silence a clippy lint with `allow` unless you say why.",
            ],
        ),
    },
    {
        id: "rules-workers",
        kind: "instructions",
        stack: "workers",
        title: L("Project rules: Cloudflare Workers", "Projektregeln: Cloudflare Workers"),
        why: L(
            "A Worker is not a Node server, and its database is often production. Both are written down.",
            "Ein Worker ist kein Node-Server, und seine Datenbank ist oft die echte. Beides steht hier.",
        ),
        content: rules(
            "Cloudflare Worker",
            ["`npx wrangler dev`", "`npx wrangler types`", "`npm test`", "`npm run typecheck`"],
            [
                "This runs on the Workers runtime: check that a Node API exists there before using it.",
                "Keep no state in module variables between requests; use a binding (D1, KV, R2, Durable Objects).",
                "Secrets go in `wrangler secret` or `.dev.vars` (never committed), not in `vars`.",
                "D1: bind parameters, never build SQL from strings. A schema change is a new migration file.",
                "Never run a command with `--remote`, and never deploy, without being asked.",
            ],
        ),
    },
    {
        id: "rules-monorepo",
        kind: "instructions",
        stack: "monorepo",
        title: L("Project rules: Monorepo", "Projektregeln: Monorepo"),
        why: L(
            "Agents tend to edit a shared package for one caller. This says to check the others.",
            "Agenten ändern gern ein geteiltes Paket für einen einzigen Aufrufer. Hier steht, dass sie die anderen prüfen.",
        ),
        content: rules(
            "Monorepo",
            [
                "Install once at the root.",
                "Run tests and the type check in the package you changed.",
                "After changing a shared package, run them in every package that imports it.",
            ],
            [
                "Say which package a change belongs to before you make it.",
                "Do not import from another app. Shared code goes into a shared package.",
                "Before changing a shared export, search for its callers and keep them working.",
                "One lock file at the root; do not create another one inside a package.",
            ],
        ),
    },

    /* ── Skills ────────────────────────────────────────────────────────────────────────────── */
    {
        id: "skill-commit",
        kind: "skill",
        free: true,
        title: L("Skill: commit changes", "Skill: Änderungen committen"),
        why: L(
            "Reads the diff before writing the message, and never stages everything blindly.",
            "Liest den Diff, bevor die Nachricht entsteht, und staged nie blind alles.",
        ),
        content: lines(
            "---",
            "name: commit-changes",
            "description: Commits the current changes with a clear message. Use when the user asks to commit.",
            "---",
            "",
            "1. Run `git status` and `git diff` (also `git diff --staged`). Read them.",
            "2. Leave out anything that does not belong to the task, and every file with secrets.",
            "3. Stage files by name. Do not use `git add -A`.",
            "4. Write the subject in the imperative, under 70 characters, matching `git log` in this repository.",
            "5. Explain in the body why the change was made, if the subject does not say it.",
            "6. Do not push, amend or skip hooks unless the user asked for it.",
        ),
    },
    {
        id: "skill-review",
        kind: "skill",
        title: L("Skill: review a change", "Skill: Änderung prüfen"),
        why: L(
            "A review order that looks for real failures first and keeps taste for last.",
            "Eine Prüfreihenfolge, die zuerst echte Fehler sucht und Geschmacksfragen ans Ende stellt.",
        ),
        content: lines(
            "---",
            "name: review-changes",
            "description: Reviews a diff for bugs and risks. Use when the user asks for a review or before a pull request.",
            "---",
            "",
            "1. Get the full diff against the base branch.",
            "2. For each change, ask: which input, timing or missing value makes this fail?",
            "3. Check the callers of every changed function.",
            "4. Look for secrets, unchecked input, missing permission checks and data loss.",
            "5. Check that a test would fail without the change.",
            "6. Report findings by severity with file and line, a concrete failing case for each.",
            "   If you found nothing, say what you checked.",
        ),
    },
    {
        id: "skill-test-first",
        kind: "skill",
        title: L("Skill: test first", "Skill: erst der Test"),
        why: L(
            "A test that never failed proves nothing. The skill makes the agent watch it fail.",
            "Ein Test, der nie rot war, beweist nichts. Der Skill lässt den Agenten das Scheitern ansehen.",
        ),
        content: lines(
            "---",
            "name: test-first",
            "description: Writes a failing test before the code. Use when adding a feature or fixing a bug.",
            "---",
            "",
            "1. Write one small test for the next behaviour.",
            "2. Run it and read the failure. It must fail because the behaviour is missing.",
            "3. Write the least code that makes it pass.",
            "4. Run the tests again, then tidy up while they stay green.",
            "5. Never change a test just to make it pass, and never skip one.",
        ),
    },
    {
        id: "skill-debug",
        kind: "skill",
        title: L("Skill: find the cause", "Skill: Ursache finden"),
        why: L(
            "Keeps the agent from stacking guesses: reproduce, narrow down, then one fix.",
            "Verhindert Raten auf Raten: nachstellen, eingrenzen, dann ein Fix.",
        ),
        content: lines(
            "---",
            "name: find-root-cause",
            "description: Finds why something fails before changing code. Use when a test fails or behaviour is wrong.",
            "---",
            "",
            "1. Reproduce the failure and keep the exact command and output.",
            "2. Read the whole error message and the code it points to.",
            "3. State one hypothesis and the observation that would disprove it.",
            "4. Check it with a log, a smaller input or `git log` on the file.",
            "5. Fix the cause, not the symptom, and add a test that reproduces it.",
            "6. After two failed fixes, stop and report what you know.",
        ),
    },

    /* ── Subagents (Claude Code) ───────────────────────────────────────────────────────────── */
    {
        id: "agent-reviewer",
        kind: "subagent",
        title: L("Subagent: code reviewer", "Subagent: Code-Prüfer"),
        why: L(
            "A second reader without write access, with a fresh context that did not write the code.",
            "Ein zweiter Leser ohne Schreibrechte, mit frischem Kontext, der den Code nicht selbst geschrieben hat.",
        ),
        content: lines(
            "---",
            "name: code-reviewer",
            "description: Reviews a finished change for bugs. Use when a task is done and before a pull request.",
            "tools: Read, Glob, Grep",
            "---",
            "",
            "You review code you did not write. You cannot edit files.",
            "",
            "For each changed file, look for inputs that break it, missing checks and callers that no longer fit.",
            "Report only problems you can point to with a file, a line and a failing case.",
        ),
    },
    {
        id: "agent-security",
        kind: "subagent",
        title: L("Subagent: security check", "Subagent: Sicherheits-Check"),
        why: L(
            "Looks at one thing only, which finds more than asking a general reviewer to also think about security.",
            "Schaut nur auf eine Sache. Das findet mehr, als einen allgemeinen Prüfer nebenbei an Sicherheit denken zu lassen.",
        ),
        content: lines(
            "---",
            "name: security-reviewer",
            "description: Checks changes for security problems. Use when code handles input, login, money or secrets.",
            "tools: Read, Glob, Grep",
            "---",
            "",
            "Check the change for injection, missing authorisation, secrets in code or logs,",
            "unsafe redirects and file paths, and data that leaks to the wrong user.",
            "",
            "Name the attacker, the request they send and what they get. Skip findings you cannot spell out like that.",
        ),
    },

    /* ── Hooks (Claude Code) ───────────────────────────────────────────────────────────────── */
    {
        id: "hook-format",
        kind: "hook",
        event: "PostToolUse",
        title: L("Hook: format after every edit", "Hook: nach jeder Änderung formatieren"),
        why: L(
            "A hook always runs, a sentence in CLAUDE.md only usually. Needs `jq` and Prettier.",
            "Ein Hook läuft immer, ein Satz in der CLAUDE.md nur meistens. Braucht `jq` und Prettier.",
        ),
        group: {
            matcher: "Edit|Write",
            hooks: [
                {
                    type: "command",
                    command: `f=$(jq -r '.tool_input.file_path') && npx prettier --write --ignore-unknown "$f"`,
                },
            ],
        },
    },
    {
        id: "hook-protect-env",
        kind: "hook",
        event: "PreToolUse",
        title: L("Hook: never edit .env files", "Hook: .env-Dateien nie ändern"),
        why: L(
            "Exit code 2 blocks the edit and tells the agent why. Needs `jq`.",
            "Exit-Code 2 blockiert die Änderung und sagt dem Agenten warum. Braucht `jq`.",
        ),
        group: {
            matcher: "Edit|Write",
            hooks: [
                {
                    type: "command",
                    command: `case "$(jq -r '.tool_input.file_path')" in */.env|*/.env.*) echo "Do not edit env files; ask the user." >&2; exit 2;; esac`,
                },
            ],
        },
    },

    /* ── Permissions (Claude Code) ─────────────────────────────────────────────────────────── */
    {
        id: "permissions-safe",
        kind: "permissions",
        free: true,
        title: L("Permissions: a safe start", "Berechtigungen: sicherer Start"),
        why: L(
            "Reading git is free, pushing asks, env files and secrets are off limits.",
            "Git lesen geht ohne Rückfrage, Pushen fragt nach, env-Dateien und Geheimnisse sind tabu.",
        ),
        allow: ["Bash(git status *)", "Bash(git diff *)", "Bash(git log *)"],
        ask: ["Bash(git push *)"],
        deny: ["Read(./.env)", "Read(./.env.*)", "Read(./secrets/**)"],
    },
    {
        id: "permissions-node",
        kind: "permissions",
        title: L("Permissions: Node scripts", "Berechtigungen: Node-Skripte"),
        why: L(
            "Lets the agent check its own work without a prompt each time. Publishing stays a question.",
            "Der Agent kann seine Arbeit prüfen, ohne jedes Mal zu fragen. Veröffentlichen bleibt eine Rückfrage.",
        ),
        allow: ["Bash(npm test *)", "Bash(npm run lint)", "Bash(npm run typecheck)", "Bash(npm run build)"],
        ask: ["Bash(npm install *)", "Bash(npm publish *)"],
    },

    /* ── MCP servers ───────────────────────────────────────────────────────────────────────── */
    {
        id: "mcp-docs",
        kind: "mcp",
        free: true,
        title: L("MCP: current library docs (Context7)", "MCP: aktuelle Bibliotheks-Doku (Context7)"),
        why: L(
            "The agent looks an API up instead of remembering an old version of it.",
            "Der Agent schlägt eine API nach, statt sich an eine alte Version zu erinnern.",
        ),
        server: { name: "context7", url: "https://mcp.context7.com/mcp" },
    },
    {
        id: "mcp-repo",
        kind: "mcp",
        title: L("MCP: GitHub, read-only", "MCP: GitHub, nur lesen"),
        why: L(
            "Issues and pull requests without write access. Set `GITHUB_PAT` to a fine-grained token.",
            "Issues und Pull Requests ohne Schreibrechte. Setze `GITHUB_PAT` auf ein feingranulares Token.",
        ),
        server: { name: "github", url: "https://api.githubcopilot.com/mcp/readonly", tokenEnv: "GITHUB_PAT" },
    },
    {
        id: "mcp-browser",
        kind: "mcp",
        title: L("MCP: browser tests (Playwright)", "MCP: Browser-Tests (Playwright)"),
        why: L(
            "Lets the agent open the page it just built and see whether it works.",
            "Der Agent kann die gerade gebaute Seite öffnen und sehen, ob sie funktioniert.",
        ),
        server: { name: "playwright", command: "npx", args: ["@playwright/mcp@latest"] },
    },
    {
        id: "mcp-database",
        kind: "mcp",
        title: L("MCP: database, read-only (Supabase)", "MCP: Datenbank, nur lesen (Supabase)"),
        why: L(
            "One project, read-only. Replace `YOUR_PROJECT_REF`, and point it at a development project.",
            "Ein Projekt, nur lesen. Ersetze `YOUR_PROJECT_REF` und nimm ein Entwicklungsprojekt.",
        ),
        server: {
            name: "supabase",
            url: "https://mcp.supabase.com/mcp?project_ref=YOUR_PROJECT_REF&read_only=true",
        },
    },
];
