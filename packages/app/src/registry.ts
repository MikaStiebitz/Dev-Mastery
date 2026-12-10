/**
 * Every Mastery app, in one list: the hub's catalogue, the app switcher in every app's bar and the
 * hub's progress overview all read it, so a new app appears everywhere by being added here.
 *
 * Data only (no React), so a test, a script or the Worker's catalog checks can import it too.
 *
 * `status: "soon"` is an announced app: the hub shows it as an empty slot and the switcher lists it
 * greyed out, never as a link. When the app ships, flip it to "live" and fill in where its save lives
 * (`progress`) and how its account sync is addressed (`accountApp`).
 */

/** A short text in the two languages every surface of the platform speaks. Other languages fall back to English. */
export interface Localized {
    en: string;
    de: string;
}

/** Icons by name, so this file stays free of React. `ui/AppIcon.tsx` draws them. */
export type AppIconName =
    | "git-branch"
    | "database"
    | "terminal"
    | "plug"
    | "layout"
    | "python"
    | "cog"
    | "bot"
    | "sigma"
    | "cpu"
    | "network"
    | "home";

/**
 * Where an app keeps its progress in localStorage, and in which shape:
 * - `git`: Git Mastery's ProgressManager save (`completedLevels` by stage, `coins`, `lastSavedAt`);
 * - `levels`: the framework's save (`{ version: 1, levels: { [id]: { stars, at } } }`), which SQL
 *   Mastery already uses and every app built with `defineApp` uses.
 */
export interface ProgressLocation {
    key: string;
    format: "git" | "levels";
}

export interface MasteryAppEntry {
    /** Lowercase, URL-safe; also the path segment under the hub and the Worker's app id. */
    id: string;
    name: string;
    status: "live" | "soon";
    /** The path under the hub, with slashes on both ends: "/git/". */
    path: string;
    /** Its own domain, or null when it only lives under the hub. */
    domain: string | null;
    icon: AppIconName;
    /** The palette class the hub paints its cabinet with (`palette-<id>` in apps/hub/src/styles/palettes.css). */
    palette: string;
    tagline: Localized;
    /** A command-line hint of what it teaches, shown on the hub's empty slot. */
    prompt: string;
    /** Where its save lives on this device. Null for an app that has no build yet. */
    progress: ProgressLocation | null;
    /**
     * Its id on the account Worker: "git" for Git's ledger routes (`/v1/state`), anything else for the
     * generic `/v1/apps/:app/*` routes. Null when the app has no account sync (yet).
     */
    accountApp: string | null;
}

/** The hub's public address. Every app links back here; the copies served under it use "/". */
export const HUB_ORIGIN = "https://devmastery.org";

export const MASTERY_APPS: readonly MasteryAppEntry[] = [
    {
        id: "git",
        name: "Git Mastery",
        status: "live",
        path: "/git/",
        domain: "gitmastery.me",
        icon: "git-branch",
        palette: "palette-git",
        tagline: { en: "Real Git in a simulated repository", de: "Echtes Git in einem simulierten Repository" },
        prompt: "git rebase -i HEAD~3",
        progress: { key: "git-game-progress", format: "git" },
        accountApp: "git",
    },
    {
        id: "sql",
        name: "SQL Mastery",
        status: "live",
        path: "/sql/",
        domain: "sqlmastery.app",
        icon: "database",
        palette: "palette-sql",
        tagline: { en: "Real SQLite, right in your browser", de: "Echtes SQLite, direkt im Browser" },
        prompt: "SELECT * FROM orders;",
        progress: { key: "sql-mastery-progress", format: "levels" },
        accountApp: "sql",
    },
    {
        id: "terminal",
        name: "Terminal Mastery",
        status: "live",
        path: "/terminal/",
        domain: null,
        icon: "terminal",
        palette: "palette-terminal",
        tagline: {
            en: "Shell basics: files, pipes, permissions and the commands you use every day",
            de: "Shell-Grundlagen: Dateien, Pipes, Rechte und die Befehle, die du täglich brauchst",
        },
        prompt: "ls -la | grep .md",
        progress: { key: "terminal-mastery-progress", format: "levels" },
        accountApp: "terminal",
    },
    {
        id: "api",
        name: "API Mastery",
        status: "live",
        path: "/api-mastery/",
        domain: null,
        icon: "plug",
        palette: "palette-api",
        tagline: {
            en: "HTTP, REST and JSON: send real requests and read what comes back",
            de: "HTTP, REST und JSON: echte Requests schicken und die Antworten lesen",
        },
        prompt: "curl -X POST /v1/orders",
        progress: { key: "api-mastery-progress", format: "levels" },
        accountApp: "api",
    },
    {
        id: "frontend",
        name: "Frontend Mastery",
        status: "live",
        path: "/frontend/",
        domain: null,
        icon: "layout",
        palette: "palette-frontend",
        tagline: {
            en: "CSS and Tailwind by doing: live previews, CSS battles and a component gallery",
            de: "CSS und Tailwind durch Machen: Live-Vorschau, CSS-Battles und eine Komponenten-Galerie",
        },
        prompt: '<button class="cta">',
        progress: { key: "frontend-mastery-progress", format: "levels" },
        accountApp: "frontend",
    },
    {
        id: "python",
        name: "Python Mastery",
        status: "live",
        path: "/python/",
        domain: null,
        icon: "python",
        palette: "palette-python",
        tagline: {
            en: "Python Basics to Pro: real Python, run right in the browser",
            de: "Python von den Basics bis Pro: echtes Python, direkt im Browser ausgeführt",
        },
        prompt: 'print(f"hi {name}")',
        progress: { key: "python-mastery-progress", format: "levels" },
        accountApp: "python",
    },
    {
        id: "rust",
        name: "Rust Mastery",
        status: "live",
        path: "/rust/",
        domain: null,
        icon: "cog",
        palette: "palette-rust",
        tagline: {
            en: "Ownership, borrowing and the compiler as your sparring partner",
            de: "Ownership, Borrowing und der Compiler als Sparringspartner",
        },
        prompt: "let mut total: u32 = 0;",
        progress: { key: "rust-mastery-progress", format: "levels" },
        accountApp: "rust",
    },
    {
        id: "agentic",
        name: "Agentic Mastery",
        status: "live",
        path: "/agentic/",
        domain: null,
        icon: "bot",
        palette: "palette-agentic",
        tagline: {
            en: "Prompting, agentic coding, MCP servers, skills and staying the human in the loop",
            de: "Prompting, Agentic Coding, MCP-Server, Skills und wie du der Mensch im Loop bleibst",
        },
        prompt: "/plan → review → ship",
        progress: { key: "agentic-mastery-progress", format: "levels" },
        accountApp: "agentic",
    },
    {
        id: "math",
        name: "Math Mastery",
        status: "live",
        path: "/math/",
        domain: null,
        icon: "sigma",
        palette: "palette-math",
        tagline: {
            en: "From grade 5 to university: graphs, equations, calculus and linear algebra, interactive",
            de: "Von Klasse 5 bis zum Studium: Graphen, Gleichungen, Analysis und lineare Algebra, interaktiv",
        },
        prompt: "f'(x) = 3x² − 4",
        progress: { key: "math-mastery-progress", format: "levels" },
        accountApp: "math",
    },
    {
        id: "robotics",
        name: "Robotics Mastery",
        status: "live",
        path: "/robotics/",
        domain: null,
        icon: "cpu",
        palette: "palette-robotics",
        tagline: {
            en: "Electronics, kinematics and control: the theory behind robots, hands-on",
            de: "Elektronik, Kinematik und Regelung: die Theorie hinter Robotern, zum Anfassen",
        },
        prompt: "θ2 = acos((x²+y²−L1²−L2²) / 2L1L2)",
        progress: { key: "robotics-mastery-progress", format: "levels" },
        accountApp: "robotics",
    },
    {
        id: "network",
        name: "Network Mastery",
        status: "live",
        path: "/network/",
        domain: null,
        icon: "network",
        palette: "palette-network",
        tagline: {
            en: "Subnetting, VLANs, routing and ACLs on simulated routers and switches",
            de: "Subnetting, VLANs, Routing und ACLs auf simulierten Routern und Switches",
        },
        prompt: "R1(config-if)# ip address 10.0.0.1 255.255.255.0",
        progress: { key: "network-mastery-progress", format: "levels" },
        accountApp: "network",
    },
];

export function findMasteryApp(id: string): MasteryAppEntry | undefined {
    return MASTERY_APPS.find(app => app.id === id);
}

export const LIVE_APPS: readonly MasteryAppEntry[] = MASTERY_APPS.filter(app => app.status === "live");
export const UPCOMING_APPS: readonly MasteryAppEntry[] = MASTERY_APPS.filter(app => app.status === "soon");

/** Picks the text for a language: German for "de", English for everything else. */
export function localize(text: Localized, language: string): string {
    return language === "de" ? text.de : text.en;
}

function trimSlashes(value: string): string {
    return value.replace(/\/+$/, "");
}

/**
 * Where the hub is, from an app's build setting (`NEXT_PUBLIC_HUB_URL`). The copy served under the
 * hub is built with "/", a standalone build leaves it empty, and then the hub's public address is
 * used: every app has a way home, wherever it runs.
 */
export function hubHref(configured: string | undefined | null): string {
    const value = configured?.trim() ?? "";
    if (!value) return `${HUB_ORIGIN}/`;
    return `${trimSlashes(value)}/`;
}

export interface AppHrefOptions {
    /** The app's `NEXT_PUBLIC_HUB_URL`: set ("/") in the copy under the hub, empty on its own domain. */
    hubUrl?: string | null;
    /** An explicit address for an app, e.g. Git Mastery's `NEXT_PUBLIC_SQL_MASTERY_URL`. Wins when set. */
    override?: string | null;
}

/**
 * The address to open an app at. Under the hub it stays on the hub (same origin, so the account
 * session and the progress overview see it); on a standalone domain it goes to the app's own domain,
 * or to its path on the hub when it has none.
 */
export function appHref(app: MasteryAppEntry, options: AppHrefOptions = {}): string {
    const override = options.override?.trim();
    if (override) return override;
    const hub = options.hubUrl?.trim();
    if (hub) return `${trimSlashes(hub)}${app.path}`;
    return app.domain ? `https://${app.domain}/` : `${HUB_ORIGIN}${app.path}`;
}
