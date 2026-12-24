import { L } from "@mastery/i18n/text";
import type { Localized } from "./types";

/**
 * The directory: popular coding agents, MCP servers, skills and plugins, each with what it is, what
 * it is for and a link to its official source (the vendor's docs or the publisher's own repository,
 * never a third-party list).
 *
 * Popularity is a snapshot, and so is everything else here: products get renamed, endpoints move.
 * `DIRECTORY_CHECKED` is shown on the page; re-check every link and install line when it changes.
 * Order within a kind is the popularity order at that date (install counts on claude.com and
 * skills.sh, GitHub stars, adoption reported across several rankings).
 */

export const DIRECTORY_CHECKED = "2026-12-10";

export type DirectoryKind = "agent" | "mcp" | "skill" | "plugin" | "hub";
export const DIRECTORY_KINDS: readonly DirectoryKind[] = ["agent", "mcp", "skill", "plugin", "hub"];

export type DirectoryTopic =
    | "coding"
    | "browser"
    | "docs"
    | "design"
    | "data"
    | "teamwork"
    | "cloud"
    | "monitoring"
    | "web"
    | "workflow";
export const DIRECTORY_TOPICS: readonly DirectoryTopic[] = [
    "coding",
    "workflow",
    "browser",
    "docs",
    "design",
    "data",
    "teamwork",
    "cloud",
    "monitoring",
    "web",
];

export interface DirectoryEntry {
    /** A lowercase slug, unique in the directory. */
    id: string;
    name: string;
    kind: DirectoryKind;
    topics: readonly DirectoryTopic[];
    /** Who makes it, as they name themselves. */
    publisher: string;
    /** `vendor`: made by the company whose product it is (or by the agent's maker). `community`: by an independent author or open-source project. */
    origin: "vendor" | "community";
    openSource?: boolean;
    /** https link to the official source: the publisher's docs or repository. */
    url: string;
    /** What it is, in one or two sentences. */
    what: Localized;
    /** What you use it for, in one sentence. */
    useFor: Localized;
    /** A setup line from the official docs, language-neutral. Only where the docs give one. */
    install?: string;
    /** One of the most used of its kind at `DIRECTORY_CHECKED`. */
    top?: boolean;
}

export const DIRECTORY: readonly DirectoryEntry[] = [
    /* ── Coding agents ────────────────────────────────────────────────────────────────────── */
    {
        id: "claude-code",
        name: "Claude Code",
        kind: "agent",
        topics: ["coding"],
        publisher: "Anthropic",
        origin: "vendor",
        url: "https://code.claude.com/docs/en/overview",
        what: L(
            "Anthropic's coding agent for the terminal, IDEs, a desktop app and the web. Reads and edits code, runs commands, and is extended with MCP servers, skills, hooks and plugins.",
            "Der Coding-Agent von Anthropic für Terminal, IDEs, Desktop-App und Web. Liest und ändert Code, führt Befehle aus und lässt sich mit MCP-Servern, Skills, Hooks und Plugins erweitern.",
        ),
        useFor: L(
            "Multi-step coding work in a real repository, from planning to tested changes.",
            "Mehrschrittige Coding-Arbeit in einem echten Repository, vom Plan bis zur getesteten Änderung.",
        ),
        top: true,
    },
    {
        id: "codex",
        name: "Codex",
        kind: "agent",
        topics: ["coding"],
        publisher: "OpenAI",
        origin: "vendor",
        openSource: true,
        url: "https://developers.openai.com/codex",
        what: L(
            "OpenAI's coding agent: an open-source CLI, an IDE extension, a desktop app and cloud tasks. Runs in a sandbox by default and reads `AGENTS.md` for project rules.",
            "Der Coding-Agent von OpenAI: eine Open-Source-CLI, eine IDE-Erweiterung, eine Desktop-App und Cloud-Aufgaben. Läuft standardmäßig in einer Sandbox und liest `AGENTS.md` für Projektregeln.",
        ),
        useFor: L(
            "Coding tasks in the terminal or in the cloud, and scripted runs with `codex exec`.",
            "Coding-Aufgaben im Terminal oder in der Cloud und Skript-Läufe mit `codex exec`.",
        ),
        top: true,
    },
    {
        id: "cursor",
        name: "Cursor",
        kind: "agent",
        topics: ["coding"],
        publisher: "Anysphere",
        origin: "vendor",
        url: "https://cursor.com",
        what: L(
            "An AI code editor built on VS Code, with an agent mode, tab completion and background agents.",
            "Ein KI-Code-Editor auf Basis von VS Code, mit Agent-Modus, Tab-Vervollständigung und Hintergrund-Agenten.",
        ),
        useFor: L(
            "Working with an agent inside the editor, with inline diffs you accept or reject.",
            "Mit einem Agenten direkt im Editor arbeiten, mit Inline-Diffs zum Annehmen oder Ablehnen.",
        ),
        top: true,
    },
    {
        id: "github-copilot",
        name: "GitHub Copilot",
        kind: "agent",
        topics: ["coding", "teamwork"],
        publisher: "GitHub",
        origin: "vendor",
        url: "https://github.com/features/copilot",
        what: L(
            "GitHub's assistant in VS Code and other editors, with an agent mode, a CLI and a coding agent that works on issues and opens pull requests.",
            "Der Assistent von GitHub in VS Code und anderen Editoren, mit Agent-Modus, einer CLI und einem Coding-Agenten, der Issues bearbeitet und Pull Requests öffnet.",
        ),
        useFor: L(
            "Teams already on GitHub that want agent work to end in a reviewed pull request.",
            "Teams auf GitHub, bei denen Agentenarbeit in einem geprüften Pull Request enden soll.",
        ),
        top: true,
    },
    {
        id: "gemini-cli",
        name: "Gemini CLI",
        kind: "agent",
        topics: ["coding"],
        publisher: "Google",
        origin: "vendor",
        openSource: true,
        url: "https://github.com/google-gemini/gemini-cli",
        what: L(
            "Google's open-source agent for the terminal. Reads `GEMINI.md`, connects MCP servers and installs extensions from a gallery.",
            "Der Open-Source-Agent von Google für das Terminal. Liest `GEMINI.md`, bindet MCP-Server an und installiert Erweiterungen aus einer Galerie.",
        ),
        useFor: L(
            "Terminal coding work with Gemini models, and extensions that bundle MCP servers, commands and skills.",
            "Coding im Terminal mit Gemini-Modellen und Erweiterungen, die MCP-Server, Befehle und Skills bündeln.",
        ),
    },
    {
        id: "opencode",
        name: "opencode",
        kind: "agent",
        topics: ["coding"],
        publisher: "Anomaly",
        origin: "community",
        openSource: true,
        url: "https://opencode.ai",
        what: L(
            "An open-source coding agent for the terminal, with a desktop app, that works with many model providers.",
            "Ein Open-Source-Coding-Agent für das Terminal, auch als Desktop-App, der mit vielen Modell-Anbietern arbeitet.",
        ),
        useFor: L(
            "A terminal agent where you choose and switch the model yourself.",
            "Ein Terminal-Agent, bei dem du das Modell selbst wählst und wechselst.",
        ),
    },
    {
        id: "cline",
        name: "Cline",
        kind: "agent",
        topics: ["coding"],
        publisher: "Cline",
        origin: "community",
        openSource: true,
        url: "https://cline.bot",
        what: L(
            "An open-source coding agent for the editor, the terminal and the desktop, with a plan mode and an act mode and your choice of model.",
            "Ein Open-Source-Coding-Agent für Editor, Terminal und Desktop, mit Plan- und Act-Modus und frei wählbarem Modell.",
        ),
        useFor: L(
            "Approving each step of an agent in VS Code while you bring your own API key.",
            "Jeden Schritt eines Agenten in VS Code freigeben, mit eigenem API-Schlüssel.",
        ),
    },
    {
        id: "aider",
        name: "Aider",
        kind: "agent",
        topics: ["coding"],
        publisher: "Aider",
        origin: "community",
        openSource: true,
        url: "https://aider.chat",
        what: L(
            "A long-running open-source pair programmer for the terminal that commits each change to git.",
            "Ein bewährter Open-Source-Pair-Programmer für das Terminal, der jede Änderung in Git committet.",
        ),
        useFor: L(
            "Small, reviewable edits with a clean git history, with many models.",
            "Kleine, prüfbare Änderungen mit sauberer Git-Historie, mit vielen Modellen.",
        ),
    },
    {
        id: "zed",
        name: "Zed",
        kind: "agent",
        topics: ["coding"],
        publisher: "Zed Industries",
        origin: "vendor",
        openSource: true,
        url: "https://zed.dev",
        what: L(
            "A fast open-source code editor with a built-in agent panel that can also host external agents.",
            "Ein schneller Open-Source-Code-Editor mit eingebautem Agent-Panel, das auch externe Agenten aufnehmen kann.",
        ),
        useFor: L(
            "Agent work in a lightweight editor instead of a VS Code fork.",
            "Agentenarbeit in einem schlanken Editor statt in einem VS-Code-Fork.",
        ),
    },
    {
        id: "amp",
        name: "Amp",
        kind: "agent",
        topics: ["coding"],
        publisher: "Amp",
        origin: "vendor",
        url: "https://ampcode.com",
        what: L(
            "A coding agent for the terminal and editors that can hand parts of a task to subagents.",
            "Ein Coding-Agent für Terminal und Editoren, der Teile einer Aufgabe an Subagents abgeben kann.",
        ),
        useFor: L(
            "Larger changes where the agent should plan, delegate and keep going.",
            "Größere Änderungen, bei denen der Agent planen, delegieren und dranbleiben soll.",
        ),
    },
    {
        id: "goose",
        name: "goose",
        kind: "agent",
        topics: ["coding", "workflow"],
        publisher: "Agentic AI Foundation",
        origin: "community",
        openSource: true,
        url: "https://goose-docs.ai",
        what: L(
            "An open-source agent that runs on your machine as a desktop app or CLI, maintained by the Agentic AI Foundation at the Linux Foundation.",
            "Ein Open-Source-Agent, der als Desktop-App oder CLI auf deinem Rechner läuft, gepflegt von der Agentic AI Foundation in der Linux Foundation.",
        ),
        useFor: L(
            "A general local agent wired to MCP servers, not only for code.",
            "Ein allgemeiner lokaler Agent mit MCP-Servern, nicht nur für Code.",
        ),
    },

    /* ── MCP servers ──────────────────────────────────────────────────────────────────────── */
    {
        id: "playwright-mcp",
        name: "Playwright MCP",
        kind: "mcp",
        topics: ["browser"],
        publisher: "Microsoft",
        origin: "vendor",
        openSource: true,
        url: "https://github.com/microsoft/playwright-mcp",
        what: L(
            "Lets the agent drive a real browser through Playwright: open pages, click, fill forms, read the accessibility tree, take screenshots.",
            "Lässt den Agenten einen echten Browser über Playwright steuern: Seiten öffnen, klicken, Formulare ausfüllen, den Accessibility-Baum lesen, Screenshots machen.",
        ),
        useFor: L(
            "Checking a UI change in the browser, reproducing a bug, writing end-to-end tests.",
            "Eine UI-Änderung im Browser prüfen, einen Bug nachstellen, End-to-End-Tests schreiben.",
        ),
        install: "/plugin install playwright@claude-plugins-official",
        top: true,
    },
    {
        id: "context7",
        name: "Context7",
        kind: "mcp",
        topics: ["docs"],
        publisher: "Upstash",
        origin: "vendor",
        openSource: true,
        url: "https://github.com/upstash/context7",
        what: L(
            "Serves current, version-specific documentation and code examples for thousands of libraries.",
            "Liefert aktuelle, versionsgenaue Dokumentation und Code-Beispiele für Tausende Bibliotheken.",
        ),
        useFor: L(
            "Stopping the agent from using outdated or invented APIs of a library.",
            "Verhindern, dass der Agent veraltete oder erfundene APIs einer Bibliothek benutzt.",
        ),
        install: "claude mcp add --transport http context7 https://mcp.context7.com/mcp",
        top: true,
    },
    {
        id: "github-mcp",
        name: "GitHub MCP Server",
        kind: "mcp",
        topics: ["coding", "teamwork"],
        publisher: "GitHub",
        origin: "vendor",
        openSource: true,
        url: "https://github.com/github/github-mcp-server",
        what: L(
            "GitHub's official server for repositories, issues, pull requests, Actions and code search.",
            "Der offizielle Server von GitHub für Repositories, Issues, Pull Requests, Actions und Code-Suche.",
        ),
        useFor: L(
            "Reading issues, reviewing pull requests and checking CI runs without leaving the agent.",
            "Issues lesen, Pull Requests prüfen und CI-Läufe ansehen, ohne den Agenten zu verlassen.",
        ),
        install: "/plugin install github@claude-plugins-official",
        top: true,
    },
    {
        id: "chrome-devtools-mcp",
        name: "Chrome DevTools MCP",
        kind: "mcp",
        topics: ["browser", "monitoring"],
        publisher: "Chrome DevTools (Google)",
        origin: "vendor",
        openSource: true,
        url: "https://github.com/ChromeDevTools/chrome-devtools-mcp",
        what: L(
            "Gives the agent a live Chrome with DevTools: console messages, network requests, performance traces.",
            "Gibt dem Agenten ein laufendes Chrome mit DevTools: Konsolenmeldungen, Netzwerk-Anfragen, Performance-Traces.",
        ),
        useFor: L(
            "Debugging what really happens in the browser, and finding slow pages.",
            "Debuggen, was im Browser wirklich passiert, und langsame Seiten finden.",
        ),
        install: "/plugin install chrome-devtools-mcp@claude-plugins-official",
        top: true,
    },
    {
        id: "figma-mcp",
        name: "Figma MCP Server",
        kind: "mcp",
        topics: ["design"],
        publisher: "Figma",
        origin: "vendor",
        url: "https://developers.figma.com/docs/figma-mcp-server/",
        what: L(
            "Connects the agent to Figma files: frames, components, variables and design tokens.",
            "Verbindet den Agenten mit Figma-Dateien: Frames, Komponenten, Variablen und Design-Tokens.",
        ),
        useFor: L(
            "Turning a design into code that uses your real tokens and components.",
            "Ein Design in Code umsetzen, der deine echten Tokens und Komponenten nutzt.",
        ),
        install: "claude mcp add --transport http figma https://mcp.figma.com/mcp",
        top: true,
    },
    {
        id: "sentry-mcp",
        name: "Sentry MCP",
        kind: "mcp",
        topics: ["monitoring"],
        publisher: "Sentry",
        origin: "vendor",
        openSource: true,
        url: "https://mcp.sentry.dev/",
        what: L(
            "Gives the agent your Sentry issues, stack traces, events and performance data.",
            "Gibt dem Agenten deine Sentry-Issues, Stacktraces, Events und Performance-Daten.",
        ),
        useFor: L(
            "Starting a bug fix from the real production error instead of a guess.",
            "Einen Bugfix mit dem echten Produktionsfehler beginnen statt mit einer Vermutung.",
        ),
        install: "claude mcp add --transport http sentry https://mcp.sentry.dev/mcp",
    },
    {
        id: "supabase-mcp",
        name: "Supabase MCP",
        kind: "mcp",
        topics: ["data", "cloud"],
        publisher: "Supabase",
        origin: "vendor",
        openSource: true,
        url: "https://supabase.com/docs/guides/getting-started/mcp",
        what: L(
            "Manages Supabase projects: tables, SQL queries, migrations, logs, edge functions.",
            "Verwaltet Supabase-Projekte: Tabellen, SQL-Abfragen, Migrationen, Logs, Edge Functions.",
        ),
        useFor: L(
            "Schema and query work on a development project; Supabase recommends read-only mode for production.",
            "Schema- und Abfragearbeit an einem Entwicklungsprojekt; für Produktion empfiehlt Supabase den Nur-Lese-Modus.",
        ),
    },
    {
        id: "notion-mcp",
        name: "Notion MCP",
        kind: "mcp",
        topics: ["teamwork", "docs"],
        publisher: "Notion",
        origin: "vendor",
        url: "https://developers.notion.com/docs/mcp",
        what: L(
            "Notion's hosted server: search, read and update pages and databases after an OAuth sign-in.",
            "Der gehostete Server von Notion: Seiten und Datenbanken suchen, lesen und ändern, nach OAuth-Anmeldung.",
        ),
        useFor: L(
            "Reading specs from your wiki and writing results back to it.",
            "Spezifikationen aus dem Wiki lesen und Ergebnisse dorthin zurückschreiben.",
        ),
        install: "claude mcp add --transport http notion https://mcp.notion.com/mcp",
    },
    {
        id: "linear-mcp",
        name: "Linear MCP",
        kind: "mcp",
        topics: ["teamwork"],
        publisher: "Linear",
        origin: "vendor",
        url: "https://linear.app/docs/mcp",
        what: L(
            "Linear's hosted server for issues, projects and comments.",
            "Der gehostete Server von Linear für Issues, Projekte und Kommentare.",
        ),
        useFor: L(
            "Picking up a ticket, keeping its status current and filing follow-ups.",
            "Ein Ticket übernehmen, seinen Status aktuell halten und Folgeaufgaben anlegen.",
        ),
        install: "claude mcp add --transport http linear https://mcp.linear.app/mcp",
    },
    {
        id: "atlassian-mcp",
        name: "Atlassian Remote MCP",
        kind: "mcp",
        topics: ["teamwork", "docs"],
        publisher: "Atlassian",
        origin: "vendor",
        url: "https://github.com/atlassian/atlassian-mcp-server",
        what: L(
            "Atlassian's server for Jira and Confluence: search and create issues, read and write pages.",
            "Der Server von Atlassian für Jira und Confluence: Issues suchen und anlegen, Seiten lesen und schreiben.",
        ),
        useFor: L(
            "Teams whose tickets and docs live in Jira and Confluence.",
            "Teams, deren Tickets und Dokus in Jira und Confluence liegen.",
        ),
    },
    {
        id: "slack-mcp",
        name: "Slack MCP Server",
        kind: "mcp",
        topics: ["teamwork"],
        publisher: "Slack",
        origin: "vendor",
        url: "https://docs.slack.dev/ai/mcp-server",
        what: L(
            "Slack's server: search messages, read channels and threads, send messages.",
            "Der Server von Slack: Nachrichten suchen, Channels und Threads lesen, Nachrichten senden.",
        ),
        useFor: L(
            "Finding the decision that was made in a thread, and posting a summary when a job is done.",
            "Die Entscheidung aus einem Thread finden und eine Zusammenfassung posten, wenn eine Aufgabe fertig ist.",
        ),
    },
    {
        id: "stripe-mcp",
        name: "Stripe MCP",
        kind: "mcp",
        topics: ["data", "cloud"],
        publisher: "Stripe",
        origin: "vendor",
        url: "https://docs.stripe.com/mcp",
        what: L(
            "Stripe's hosted server for the Stripe API and docs. Some actions, such as refunds, need a human confirmation in the Dashboard.",
            "Der gehostete Server von Stripe für die Stripe-API und die Doku. Manche Aktionen, etwa Erstattungen, brauchen eine Bestätigung durch einen Menschen im Dashboard.",
        ),
        useFor: L(
            "Building and testing a payment integration in a sandbox, with OAuth or a narrow agent key.",
            "Eine Zahlungsintegration in einer Sandbox bauen und testen, mit OAuth oder einem eng begrenzten Agent-Schlüssel.",
        ),
        install: "claude mcp add --transport http stripe https://mcp.stripe.com/",
    },
    {
        id: "vercel-mcp",
        name: "Vercel MCP",
        kind: "mcp",
        topics: ["cloud"],
        publisher: "Vercel",
        origin: "vendor",
        url: "https://vercel.com/docs/agent-resources/vercel-mcp",
        what: L(
            "Vercel's hosted server with OAuth: docs search, projects, deployments, build logs, Web Analytics.",
            "Der gehostete Server von Vercel mit OAuth: Doku-Suche, Projekte, Deployments, Build-Logs, Web Analytics.",
        ),
        useFor: L(
            "Finding out why a deployment failed, straight from its logs.",
            "Direkt aus den Logs herausfinden, warum ein Deployment fehlgeschlagen ist.",
        ),
        install: "claude mcp add --transport http vercel https://mcp.vercel.com",
    },
    {
        id: "cloudflare-mcp",
        name: "Cloudflare API MCP",
        kind: "mcp",
        topics: ["cloud"],
        publisher: "Cloudflare",
        origin: "vendor",
        openSource: true,
        url: "https://github.com/cloudflare/mcp",
        what: L(
            "One server for the Cloudflare API: Workers, D1, KV, R2, DNS and the rest of your account.",
            "Ein Server für die Cloudflare-API: Workers, D1, KV, R2, DNS und den Rest deines Kontos.",
        ),
        useFor: L(
            "Inspecting and changing Cloudflare resources from the agent, with a narrowly scoped token.",
            "Cloudflare-Ressourcen aus dem Agenten heraus prüfen und ändern, mit eng begrenztem Token.",
        ),
        install: "claude mcp add --transport http cloudflare https://mcp.cloudflare.com/mcp",
    },
    {
        id: "aws-mcp",
        name: "AWS MCP Servers",
        kind: "mcp",
        topics: ["cloud", "docs"],
        publisher: "AWS Labs",
        origin: "vendor",
        openSource: true,
        url: "https://github.com/awslabs/mcp",
        what: L(
            "A collection of open-source MCP servers for AWS: documentation, infrastructure as code, cost, databases and more.",
            "Eine Sammlung von Open-Source-MCP-Servern für AWS: Dokumentation, Infrastructure as Code, Kosten, Datenbanken und mehr.",
        ),
        useFor: L(
            "Picking the one AWS server that fits the task instead of a general cloud token.",
            "Den einen AWS-Server wählen, der zur Aufgabe passt, statt eines allgemeinen Cloud-Tokens.",
        ),
    },
    {
        id: "microsoft-learn-mcp",
        name: "Microsoft Learn MCP",
        kind: "mcp",
        topics: ["docs"],
        publisher: "Microsoft",
        origin: "vendor",
        openSource: true,
        url: "https://github.com/MicrosoftDocs/mcp",
        what: L(
            "Searches the official Microsoft documentation and code samples (Azure, .NET, Microsoft 365).",
            "Durchsucht die offizielle Microsoft-Dokumentation und Code-Beispiele (Azure, .NET, Microsoft 365).",
        ),
        useFor: L(
            "Answers about Microsoft products from the source, not from training data.",
            "Antworten zu Microsoft-Produkten aus der Quelle statt aus Trainingsdaten.",
        ),
        install: "claude mcp add --transport http microsoft-learn https://learn.microsoft.com/api/mcp",
    },
    {
        id: "posthog-mcp",
        name: "PostHog MCP",
        kind: "mcp",
        topics: ["monitoring", "data"],
        publisher: "PostHog",
        origin: "vendor",
        url: "https://posthog.com/docs/model-context-protocol",
        what: L(
            "PostHog's hosted server: product analytics, feature flags, experiments and error tracking.",
            "Der gehostete Server von PostHog: Produkt-Analytics, Feature Flags, Experimente und Error Tracking.",
        ),
        useFor: L(
            "Asking how a feature is used, or rolling out a flag, from the agent.",
            "Aus dem Agenten heraus fragen, wie ein Feature genutzt wird, oder ein Flag ausrollen.",
        ),
    },
    {
        id: "shadcn-mcp",
        name: "shadcn/ui MCP",
        kind: "mcp",
        topics: ["design"],
        publisher: "shadcn/ui",
        origin: "vendor",
        openSource: true,
        url: "https://ui.shadcn.com/docs/mcp",
        what: L(
            "Browses, searches and installs components from shadcn/ui and other registries.",
            "Durchsucht und installiert Komponenten aus shadcn/ui und anderen Registries.",
        ),
        useFor: L(
            "Adding real, existing components instead of letting the agent invent them.",
            "Echte, vorhandene Komponenten einbauen, statt sie den Agenten erfinden zu lassen.",
        ),
    },
    {
        id: "firecrawl-mcp",
        name: "Firecrawl MCP",
        kind: "mcp",
        topics: ["web"],
        publisher: "Firecrawl",
        origin: "vendor",
        openSource: true,
        url: "https://github.com/firecrawl/firecrawl-mcp-server",
        what: L(
            "Scrapes and crawls websites into clean Markdown or structured data.",
            "Liest und crawlt Websites und macht daraus sauberes Markdown oder strukturierte Daten.",
        ),
        useFor: L(
            "Pulling the content of many pages into a task, for research or migrations.",
            "Den Inhalt vieler Seiten in eine Aufgabe holen, für Recherche oder Migrationen.",
        ),
    },
    {
        id: "exa-mcp",
        name: "Exa MCP",
        kind: "mcp",
        topics: ["web"],
        publisher: "Exa",
        origin: "vendor",
        openSource: true,
        url: "https://github.com/exa-labs/exa-mcp-server",
        what: L(
            "Web search built for AI agents, with content extraction and research tools.",
            "Websuche für KI-Agenten, mit Inhaltsextraktion und Recherche-Werkzeugen.",
        ),
        useFor: L(
            "Fresh search results with full page text, when the built-in search is not enough.",
            "Aktuelle Suchergebnisse mit vollem Seitentext, wenn die eingebaute Suche nicht reicht.",
        ),
    },
    {
        id: "serena",
        name: "Serena",
        kind: "mcp",
        topics: ["coding"],
        publisher: "Oraios AI",
        origin: "community",
        openSource: true,
        url: "https://github.com/oraios/serena",
        what: L(
            "Semantic code tools on top of language servers: find symbols, references and edit by symbol instead of by line.",
            "Semantische Code-Werkzeuge auf Basis von Language Servern: Symbole und Referenzen finden und per Symbol statt per Zeile ändern.",
        ),
        useFor: L(
            "Navigating and refactoring large codebases precisely and with less context.",
            "Große Codebasen präzise und mit weniger Kontext durchsuchen und umbauen.",
        ),
        install: "/plugin install serena@claude-plugins-official",
    },
    {
        id: "mcp-reference-servers",
        name: "MCP reference servers",
        kind: "mcp",
        topics: ["coding"],
        publisher: "Model Context Protocol",
        origin: "community",
        openSource: true,
        url: "https://github.com/modelcontextprotocol/servers",
        what: L(
            "The protocol's own example servers, such as Filesystem, Fetch, Git, Memory and Sequential Thinking.",
            "Die Beispiel-Server des Protokolls selbst, etwa Filesystem, Fetch, Git, Memory und Sequential Thinking.",
        ),
        useFor: L(
            "Learning how a server is built. In a coding agent most of them repeat tools it already has.",
            "Lernen, wie ein Server gebaut ist. In einem Coding-Agenten wiederholen die meisten nur Werkzeuge, die er schon hat.",
        ),
    },

    /* ── Skills ───────────────────────────────────────────────────────────────────────────── */
    {
        id: "anthropic-skills",
        name: "Anthropic skills",
        kind: "skill",
        topics: ["workflow", "docs"],
        publisher: "Anthropic",
        origin: "vendor",
        openSource: true,
        url: "https://github.com/anthropics/skills",
        what: L(
            "Anthropic's public skills: Word, PDF, PowerPoint and Excel documents, frontend design, building MCP servers, web app testing, and the skill-creator.",
            "Die öffentlichen Skills von Anthropic: Word-, PDF-, PowerPoint- und Excel-Dokumente, Frontend-Design, MCP-Server bauen, Web-Apps testen und der Skill-Creator.",
        ),
        useFor: L(
            "Proven examples to use directly or to copy the structure from.",
            "Bewährte Beispiele zum direkten Einsatz oder als Vorlage für den Aufbau.",
        ),
        install: "/plugin marketplace add anthropics/skills",
        top: true,
    },
    {
        id: "skill-creator",
        name: "skill-creator",
        kind: "skill",
        topics: ["workflow"],
        publisher: "Anthropic",
        origin: "vendor",
        openSource: true,
        url: "https://github.com/anthropics/skills",
        what: L(
            "A skill that writes, tests and improves other skills, including their descriptions.",
            "Ein Skill, der andere Skills schreibt, testet und verbessert, auch ihre Beschreibungen.",
        ),
        useFor: L(
            "Turning a workflow you repeat into your own skill that actually triggers.",
            "Einen Ablauf, den du ständig wiederholst, in einen eigenen Skill verwandeln, der auch wirklich anspringt.",
        ),
        install: "/plugin install skill-creator@claude-plugins-official",
        top: true,
    },
    {
        id: "find-skills",
        name: "find-skills (skills CLI)",
        kind: "skill",
        topics: ["workflow"],
        publisher: "Vercel Labs",
        origin: "vendor",
        openSource: true,
        url: "https://github.com/vercel-labs/skills",
        what: L(
            "The `skills` CLI behind skills.sh and a skill that searches it. Installs skills from GitHub into many agents.",
            "Die `skills`-CLI hinter skills.sh und ein Skill, der darin sucht. Installiert Skills von GitHub in viele Agenten.",
        ),
        useFor: L(
            "Finding and installing skills across agents with one command.",
            "Skills über mehrere Agenten hinweg mit einem Befehl finden und installieren.",
        ),
        install: "npx skills add vercel-labs/skills",
        top: true,
    },
    {
        id: "matt-pocock-skills",
        name: "Matt Pocock's skills",
        kind: "skill",
        topics: ["workflow", "coding"],
        publisher: "Matt Pocock",
        origin: "community",
        openSource: true,
        url: "https://github.com/mattpocock/skills",
        what: L(
            "A popular set of engineering skills such as `grill-me` (interviews you about a plan until it holds), `tdd`, `triage` and `diagnosing-bugs`.",
            "Eine beliebte Sammlung von Engineering-Skills wie `grill-me` (befragt dich zu einem Plan, bis er trägt), `tdd`, `triage` und `diagnosing-bugs`.",
        ),
        useFor: L(
            "Sharpening a plan before the agent starts, and a disciplined test-first loop.",
            "Einen Plan schärfen, bevor der Agent loslegt, und eine disziplinierte Test-zuerst-Schleife.",
        ),
        install: "npx skills add mattpocock/skills",
        top: true,
    },
    {
        id: "agent-browser",
        name: "agent-browser",
        kind: "skill",
        topics: ["browser"],
        publisher: "Vercel Labs",
        origin: "vendor",
        openSource: true,
        url: "https://github.com/vercel-labs/agent-browser",
        what: L(
            "A browser-automation CLI with a skill that teaches agents to use it.",
            "Eine CLI für Browser-Automatisierung mit einem Skill, der Agenten ihre Nutzung beibringt.",
        ),
        useFor: L(
            "Letting the agent click through a site from the shell, without an MCP server.",
            "Den Agenten eine Website über die Shell durchklicken lassen, ohne MCP-Server.",
        ),
        install: "npx skills add vercel-labs/agent-browser",
    },
    {
        id: "vercel-agent-skills",
        name: "Vercel agent skills",
        kind: "skill",
        topics: ["coding", "design"],
        publisher: "Vercel Labs",
        origin: "vendor",
        openSource: true,
        url: "https://github.com/vercel-labs/agent-skills",
        what: L(
            "Vercel's skills for React and Next.js performance, web design guidelines, composition patterns and deploying to Vercel.",
            "Skills von Vercel für React- und Next.js-Performance, Webdesign-Richtlinien, Kompositionsmuster und Deployments auf Vercel.",
        ),
        useFor: L(
            "React code that follows current best practices instead of old habits.",
            "React-Code, der aktuellen Best Practices folgt statt alten Gewohnheiten.",
        ),
        install: "npx skills add vercel-labs/agent-skills",
    },
    {
        id: "supabase-agent-skills",
        name: "Supabase Postgres best practices",
        kind: "skill",
        topics: ["data"],
        publisher: "Supabase",
        origin: "vendor",
        openSource: true,
        url: "https://github.com/supabase/agent-skills",
        what: L(
            "Supabase's skills for Postgres: schema design, indexes, row level security and query performance.",
            "Skills von Supabase für Postgres: Schema-Design, Indizes, Row Level Security und Abfrage-Performance.",
        ),
        useFor: L(
            "Database changes that are secure and fast from the first migration.",
            "Datenbankänderungen, die ab der ersten Migration sicher und schnell sind.",
        ),
        install: "npx skills add supabase/agent-skills",
    },
    {
        id: "remotion-skills",
        name: "Remotion best practices",
        kind: "skill",
        topics: ["design"],
        publisher: "Remotion",
        origin: "vendor",
        openSource: true,
        url: "https://github.com/remotion-dev/skills",
        what: L(
            "Remotion's skill for making videos in React code.",
            "Der Skill von Remotion, um Videos mit React-Code zu erstellen.",
        ),
        useFor: L(
            "Letting an agent build product videos and animations that render correctly.",
            "Einen Agenten Produktvideos und Animationen bauen lassen, die korrekt rendern.",
        ),
        install: "npx skills add remotion-dev/skills",
    },

    /* ── Plugins (Claude Code) ────────────────────────────────────────────────────────────── */
    {
        id: "frontend-design",
        name: "frontend-design",
        kind: "plugin",
        topics: ["design"],
        publisher: "Anthropic",
        origin: "vendor",
        openSource: true,
        url: "https://github.com/anthropics/claude-plugins-official/tree/main/plugins/frontend-design",
        what: L(
            "A skill as a plugin: guidance for distinctive, production-grade interfaces that avoid the generic AI look.",
            "Ein Skill als Plugin: Anleitung für eigenständige, produktionsreife Oberflächen ohne generischen KI-Look.",
        ),
        useFor: L(
            "Landing pages and app UIs with a clear visual direction.",
            "Landingpages und App-Oberflächen mit klarer visueller Richtung.",
        ),
        install: "/plugin install frontend-design@claude-plugins-official",
        top: true,
    },
    {
        id: "superpowers",
        name: "Superpowers",
        kind: "plugin",
        topics: ["workflow"],
        publisher: "Jesse Vincent (obra)",
        origin: "community",
        openSource: true,
        url: "https://github.com/obra/superpowers",
        what: L(
            "A complete working method as skills: brainstorming, written plans, subagent-driven development with review, systematic debugging and red/green TDD.",
            "Eine komplette Arbeitsweise als Skills: Brainstorming, schriftliche Pläne, Subagent-gestützte Entwicklung mit Review, systematisches Debugging und Red/Green-TDD.",
        ),
        useFor: L(
            "Giving the agent a disciplined process for bigger features.",
            "Dem Agenten einen disziplinierten Ablauf für größere Features geben.",
        ),
        install: "/plugin install superpowers@claude-plugins-official",
        top: true,
    },
    {
        id: "code-review",
        name: "code-review",
        kind: "plugin",
        topics: ["workflow", "coding"],
        publisher: "Anthropic",
        origin: "vendor",
        openSource: true,
        url: "https://github.com/anthropics/claude-plugins-official/tree/main/plugins/code-review",
        what: L(
            "Reviews pull requests with several specialised agents and filters out low-confidence findings.",
            "Prüft Pull Requests mit mehreren spezialisierten Agenten und filtert unsichere Funde heraus.",
        ),
        useFor: L(
            "A second pair of eyes on a diff before a human reviews it.",
            "Ein zweites Paar Augen auf einen Diff, bevor ein Mensch ihn prüft.",
        ),
        install: "/plugin install code-review@claude-plugins-official",
        top: true,
    },
    {
        id: "code-simplifier",
        name: "code-simplifier",
        kind: "plugin",
        topics: ["coding"],
        publisher: "Anthropic",
        origin: "vendor",
        openSource: true,
        url: "https://github.com/anthropics/claude-plugins-official/tree/main/plugins/code-simplifier",
        what: L(
            "An agent that simplifies recently changed code for clarity without changing what it does.",
            "Ein Agent, der kürzlich geänderten Code klarer macht, ohne sein Verhalten zu ändern.",
        ),
        useFor: L("Cleaning up after a feature works.", "Aufräumen, nachdem ein Feature funktioniert."),
        install: "/plugin install code-simplifier@claude-plugins-official",
    },
    {
        id: "claude-md-management",
        name: "claude-md-management",
        kind: "plugin",
        topics: ["workflow"],
        publisher: "Anthropic",
        origin: "vendor",
        openSource: true,
        url: "https://github.com/anthropics/claude-plugins-official/tree/main/plugins/claude-md-management",
        what: L(
            "Audits and improves `CLAUDE.md` files and captures what a session learned.",
            "Prüft und verbessert `CLAUDE.md`-Dateien und hält fest, was eine Session gelernt hat.",
        ),
        useFor: L(
            "Keeping project instructions short, current and useful.",
            "Projektanweisungen kurz, aktuell und nützlich halten.",
        ),
        install: "/plugin install claude-md-management@claude-plugins-official",
    },
    {
        id: "feature-dev",
        name: "feature-dev",
        kind: "plugin",
        topics: ["workflow", "coding"],
        publisher: "Anthropic",
        origin: "vendor",
        openSource: true,
        url: "https://github.com/anthropics/claude-plugins-official/tree/main/plugins/feature-dev",
        what: L(
            "A feature workflow with agents for exploring the codebase, designing the architecture and reviewing quality.",
            "Ein Feature-Ablauf mit Agenten zum Erkunden der Codebasis, für den Architekturentwurf und die Qualitätsprüfung.",
        ),
        useFor: L(
            "Building a feature in a codebase you do not know well yet.",
            "Ein Feature in einer Codebasis bauen, die du noch nicht gut kennst.",
        ),
        install: "/plugin install feature-dev@claude-plugins-official",
    },
    {
        id: "security-guidance",
        name: "security-guidance",
        kind: "plugin",
        topics: ["workflow", "coding"],
        publisher: "Anthropic",
        origin: "vendor",
        openSource: true,
        url: "https://github.com/anthropics/claude-plugins-official/tree/main/plugins/security-guidance",
        what: L(
            "Security checks for agent-written code: warnings on risky edits and a review of the diff before the turn ends.",
            "Sicherheitsprüfungen für Code vom Agenten: Warnungen bei riskanten Änderungen und eine Prüfung des Diffs, bevor der Durchgang endet.",
        ),
        useFor: L(
            "Catching injection, secrets and unsafe patterns early.",
            "Injection, Secrets und unsichere Muster früh abfangen.",
        ),
        install: "/plugin install security-guidance@claude-plugins-official",
    },
    {
        id: "typescript-lsp",
        name: "typescript-lsp",
        kind: "plugin",
        topics: ["coding"],
        publisher: "Anthropic",
        origin: "vendor",
        openSource: true,
        url: "https://github.com/anthropics/claude-plugins-official/tree/main/plugins/typescript-lsp",
        what: L(
            "Adds the TypeScript language server, so the agent sees type errors and can jump to definitions. Other languages have their own LSP plugins, such as `pyright-lsp`.",
            "Fügt den TypeScript-Language-Server hinzu, damit der Agent Typfehler sieht und zu Definitionen springen kann. Andere Sprachen haben eigene LSP-Plugins, etwa `pyright-lsp`.",
        ),
        useFor: L(
            "Fewer broken edits in typed code, found before the build.",
            "Weniger kaputte Änderungen in typisiertem Code, schon vor dem Build gefunden.",
        ),
        install: "/plugin install typescript-lsp@claude-plugins-official",
    },
    {
        id: "commit-commands",
        name: "commit-commands",
        kind: "plugin",
        topics: ["workflow", "coding"],
        publisher: "Anthropic",
        origin: "vendor",
        openSource: true,
        url: "https://github.com/anthropics/claude-plugins-official/tree/main/plugins/commit-commands",
        what: L(
            "Commands for committing, pushing and opening a pull request.",
            "Befehle zum Committen, Pushen und Öffnen eines Pull Requests.",
        ),
        useFor: L(
            "The last mile of a change, the same way every time.",
            "Die letzte Meile einer Änderung, jedes Mal gleich.",
        ),
        install: "/plugin install commit-commands@claude-plugins-official",
    },
    {
        id: "ralph-loop",
        name: "ralph-loop",
        kind: "plugin",
        topics: ["workflow"],
        publisher: "Anthropic",
        origin: "vendor",
        openSource: true,
        url: "https://github.com/anthropics/claude-plugins-official/tree/main/plugins/ralph-loop",
        what: L(
            "Runs the agent on the same task again and again, each round seeing its earlier work, until a goal is met.",
            "Lässt den Agenten immer wieder an derselben Aufgabe arbeiten, jede Runde mit Blick auf die vorige, bis ein Ziel erreicht ist.",
        ),
        useFor: L(
            "Long, checkable jobs such as making a test suite pass, with a clear stop condition.",
            "Lange, prüfbare Aufgaben wie eine Testsuite grün bekommen, mit klarer Abbruchbedingung.",
        ),
        install: "/plugin install ralph-loop@claude-plugins-official",
    },
    {
        id: "hookify",
        name: "hookify",
        kind: "plugin",
        topics: ["workflow"],
        publisher: "Anthropic",
        origin: "vendor",
        openSource: true,
        url: "https://github.com/anthropics/claude-plugins-official/tree/main/plugins/hookify",
        what: L(
            "Creates hooks from simple rules, to stop behaviour you never want again.",
            "Erstellt Hooks aus einfachen Regeln, um Verhalten zu stoppen, das du nie wieder willst.",
        ),
        useFor: L(
            'Turning "please never do X" into a check that always runs.',
            "Aus „bitte nie wieder X“ eine Prüfung machen, die immer läuft.",
        ),
        install: "/plugin install hookify@claude-plugins-official",
    },
    {
        id: "plugin-dev",
        name: "plugin-dev",
        kind: "plugin",
        topics: ["workflow"],
        publisher: "Anthropic",
        origin: "vendor",
        openSource: true,
        url: "https://github.com/anthropics/claude-plugins-official/tree/main/plugins/plugin-dev",
        what: L(
            "A toolkit for building your own plugins: hooks, MCP servers, commands, agents and skills.",
            "Ein Werkzeugkasten für eigene Plugins: Hooks, MCP-Server, Befehle, Agenten und Skills.",
        ),
        useFor: L(
            "Packaging your team's setup as one installable plugin.",
            "Das Setup deines Teams als ein installierbares Plugin verpacken.",
        ),
        install: "/plugin install plugin-dev@claude-plugins-official",
    },

    /* ── Where to find more ───────────────────────────────────────────────────────────────── */
    {
        id: "mcp-registry",
        name: "MCP Registry",
        kind: "hub",
        topics: ["coding"],
        publisher: "Model Context Protocol",
        origin: "community",
        openSource: true,
        url: "https://registry.modelcontextprotocol.io/",
        what: L(
            "The official registry of public MCP servers, run by the MCP project.",
            "Das offizielle Verzeichnis öffentlicher MCP-Server, betrieben vom MCP-Projekt.",
        ),
        useFor: L(
            "Looking up a server and who really publishes it.",
            "Einen Server nachschlagen und prüfen, wer ihn wirklich herausgibt.",
        ),
        top: true,
    },
    {
        id: "claude-marketplace",
        name: "Claude Marketplace",
        kind: "hub",
        topics: ["workflow"],
        publisher: "Anthropic",
        origin: "vendor",
        url: "https://claude.com/marketplace/plugins",
        what: L(
            'The web catalog of Anthropic\'s official plugin marketplace, with install counts and "Anthropic verified" marks.',
            "Der Web-Katalog des offiziellen Plugin-Marktplatzes von Anthropic, mit Installationszahlen und Kennzeichnung „Anthropic verified“.",
        ),
        useFor: L(
            "Browsing plugins before you install one with `/plugin`.",
            "Plugins durchsehen, bevor du eines mit `/plugin` installierst.",
        ),
        top: true,
    },
    {
        id: "skills-sh",
        name: "skills.sh",
        kind: "hub",
        topics: ["workflow"],
        publisher: "Vercel",
        origin: "vendor",
        url: "https://skills.sh/",
        what: L(
            "A leaderboard and search for Agent Skills across agents, with all-time and trending install counts.",
            "Eine Rangliste und Suche für Agent Skills über viele Agenten hinweg, mit Installationszahlen gesamt und im Trend.",
        ),
        useFor: L("Seeing which skills people actually install.", "Sehen, welche Skills Leute wirklich installieren."),
        top: true,
    },
    {
        id: "agent-skills-spec",
        name: "Agent Skills (agentskills.io)",
        kind: "hub",
        topics: ["docs"],
        publisher: "Agentic AI Foundation",
        origin: "community",
        openSource: true,
        url: "https://agentskills.io/",
        what: L(
            "The open standard behind `SKILL.md`, now maintained at the Agentic AI Foundation, with the spec and a list of agents that support it.",
            "Der offene Standard hinter `SKILL.md`, inzwischen bei der Agentic AI Foundation, mit Spezifikation und Liste der unterstützenden Agenten.",
        ),
        useFor: L(
            "Writing skills that work in more than one agent.",
            "Skills schreiben, die in mehr als einem Agenten funktionieren.",
        ),
    },
    {
        id: "claude-plugins-community",
        name: "Claude community marketplace",
        kind: "hub",
        topics: ["workflow"],
        publisher: "Anthropic",
        origin: "vendor",
        url: "https://github.com/anthropics/claude-plugins-community",
        what: L(
            "Anthropic's second marketplace: third-party plugins their authors submitted. Not added by default.",
            "Der zweite Marktplatz von Anthropic: Plugins Dritter, die ihre Autoren eingereicht haben. Nicht standardmäßig hinzugefügt.",
        ),
        useFor: L(
            "More plugins, with the same review you would give any third-party code.",
            "Mehr Plugins, mit derselben Prüfung wie bei jedem Code von Dritten.",
        ),
        install: "/plugin marketplace add anthropics/claude-plugins-community",
    },
    {
        id: "gemini-extensions",
        name: "Gemini CLI extensions",
        kind: "hub",
        topics: ["workflow"],
        publisher: "Google",
        origin: "vendor",
        url: "https://geminicli.com/extensions/browse/",
        what: L(
            "The gallery of Gemini CLI extensions, which bundle MCP servers, commands, hooks and skills.",
            "Die Galerie der Gemini-CLI-Erweiterungen, die MCP-Server, Befehle, Hooks und Skills bündeln.",
        ),
        useFor: L(
            "The plugin equivalent if you work with Gemini CLI.",
            "Das Gegenstück zu Plugins, wenn du mit der Gemini CLI arbeitest.",
        ),
    },
];

/** Where the popularity order comes from: shown on the page under the list. */
export const POPULARITY_SOURCES: readonly { label: string | Localized; href: string }[] = [
    {
        label: L("Claude Marketplace (install counts)", "Claude Marketplace (Installationszahlen)"),
        href: "https://claude.com/marketplace/plugins",
    },
    { label: L("skills.sh (install counts)", "skills.sh (Installationszahlen)"), href: "https://skills.sh/" },
    { label: "MCP Registry", href: "https://registry.modelcontextprotocol.io/" },
];
