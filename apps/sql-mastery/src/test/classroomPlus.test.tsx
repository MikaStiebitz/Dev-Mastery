import "@testing-library/jest-dom/vitest";
import { searchKey } from "@mastery/i18n/text";
import { createNodeSandboxFactory } from "@mastery/sql-engine/node";
import type { SqlSandbox } from "@mastery/sql-engine";
import { EditorView } from "@codemirror/view";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AccountRoot } from "~/components/account/AccountRoot";
import { ClassPage } from "~/components/classroom/ClassPage";
import { LevelView } from "~/components/LevelView";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { CLASSES_KEY } from "~/lib/classroom";
import { PROGRESS_KEY } from "~/lib/progress";
import { ALL_LEVELS } from "~/content";
import { de } from "~/translations/de";
import { en } from "~/translations/en";

/*
 * The teacher's finer class controls (level plan with drag and drop and per-level rules, settings,
 * statistics) and what a learner's level page does with them, against a fake Worker.
 */

const navigation = vi.hoisted(() => ({ params: new URLSearchParams("id=5") }));
vi.mock("next/navigation", () => ({
    usePathname: () => "/classroom/class/",
    useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
    useSearchParams: () => navigation.params,
}));
vi.mock("~/env", async importOriginal => ({
    ...(await importOriginal<typeof import("~/env")>()),
    ACCOUNT_API_URL: "https://api.test",
}));

const engine = vi.hoisted(() => {
    const databases = new Map<number, SqlSandbox>();
    let next = 1;
    const state = {
        version: "3",
        restarts: 0,
        factory: undefined as unknown as (seed: string) => Promise<SqlSandbox>,
        open: async (seed: string) => {
            const id = next++;
            databases.set(id, await state.factory(seed));
            return id;
        },
        close: async (id: number) => {
            await databases.get(id)?.close();
            databases.delete(id);
        },
        exec: async (id: number, sql: string) => databases.get(id)!.exec(sql),
    };
    return state;
});
engine.factory = createNodeSandboxFactory();
vi.mock("~/lib/engine", () => ({
    getEngine: () => engine,
    announceEngineReady: () => {},
    useEngineVersion: () => null,
}));

const T1 = "2026-03-02T09:00:00.000Z";
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
type Handler = (body: Record<string, unknown> | undefined) => Response;

function stubWorker(routes: Record<string, Handler>) {
    const requests: { key: string; body?: Record<string, unknown> }[] = [];
    vi.stubGlobal(
        "fetch",
        vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
            const url = new URL(String(input));
            const key = `${init?.method ?? "GET"} ${url.pathname}${url.search}`;
            const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : undefined;
            requests.push({ key, body });
            if (url.pathname === "/v1/apps/sql/state") return json({ app: "sql", levels: {}, cursor: null });
            if (url.pathname === "/v1/apps/sql/sync")
                return json({ app: "sql", levels: {}, cursor: null, rejected: [] });
            if (url.pathname === "/v1/apps/sql/attempt") return new Response(null, { status: 204 });
            const handler = routes[key];
            return handler ? handler(body) : json({ error: "not_found" }, 404);
        }),
    );
    return requests;
}

function signIn(username: string, role: "student" | "teacher") {
    localStorage.setItem("sql-mastery-token", "tok");
    localStorage.setItem("sql-mastery-username", username);
    localStorage.setItem("sql-mastery-role", role);
}

function renderPage(page: ReactNode, language: "en" | "de" = "en") {
    localStorage.setItem("sql-mastery-language", language);
    localStorage.setItem("sql-mastery-language-explicit", "1");
    return render(
        <LanguageProvider>
            <AccountRoot>{page}</AccountRoot>
        </LanguageProvider>,
    );
}

const RULES = { hints: "on", builder: true, levels: {} };

const detail = (overrides: Record<string, unknown> = {}) => ({
    id: 5,
    app: "sql",
    name: "SQL 9a",
    code: "ABCDEFGH",
    note: "",
    levels: ["select-all", "pick-columns", "where-basics"],
    sequential: false,
    joinOpen: true,
    dueAt: null,
    rules: RULES,
    createdAt: T1,
    updatedAt: T1,
    members: [],
    ...overrides,
});

beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.stubGlobal("matchMedia", (query: string) => ({
        matches: false,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
    }));
});

afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
});

async function openTab(name: string) {
    const tab = await screen.findByRole("tab", { name: new RegExp(name) });
    fireEvent.click(tab);
    return screen.getByRole("tabpanel");
}

describe("the teacher's level plan", () => {
    it("adds, removes and gives a level its own rules, then saves plan and rules together", async () => {
        signIn("Frau_Lehmann", "teacher");
        let saved: Record<string, unknown> | undefined;
        const requests = stubWorker({
            "GET /v1/classes/5?app=sql": () => json({ view: "teacher", class: detail() }),
            "POST /v1/classes/5?app=sql": body => {
                saved = body;
                return json({ class: detail({ levels: body!.levels, rules: body!.rules }) });
            },
        });
        renderPage(<ClassPage />);
        const panel = await openTab(en["classTeach.tab.levels"]);

        const plan = within(panel).getByRole("region", { name: en["classTeach.plan.title"] });
        expect(within(plan).getAllByRole("listitem")).toHaveLength(3);

        fireEvent.click(within(panel).getAllByRole("button", { name: /^Remove .*from the class$/ })[0]!);
        const extra = ALL_LEVELS.find(entry => !detail().levels.includes(entry.level.id))!;
        fireEvent.click(within(panel).getByRole("button", { name: `Add ${extra.level.title.en}` }));
        expect(within(panel).getByText(en["classTeach.save.unsaved"])).toBeVisible();

        // The first planned level: hints off and a deadline.
        fireEvent.click(within(plan).getAllByRole("button", { name: /^Deadline and hints for / })[0]!);
        fireEvent.change(within(plan).getByLabelText(en["classTeach.level.hints"]), { target: { value: "off" } });
        fireEvent.change(within(plan).getByLabelText(en["classTeach.level.due"]), {
            target: { value: "2026-04-01T08:00" },
        });

        fireEvent.click(within(panel).getByRole("button", { name: en["classTeach.save.save"] }));
        await waitFor(() => expect(saved).toBeDefined());
        const levels = saved!.levels as string[];
        expect(levels).toHaveLength(3);
        expect(levels).not.toContain("select-all");
        const rules = saved!.rules as {
            hints: string;
            builder: boolean;
            levels: Record<string, { hints: string; dueAt: string }>;
        };
        expect(rules.hints).toBe("on");
        expect(rules.levels[levels[0]!]).toEqual({ hints: "off", dueAt: new Date("2026-04-01T08:00").toISOString() });
        expect(requests.filter(request => request.key.startsWith("POST /v1/classes/5"))).toHaveLength(1);
        await waitFor(() => expect(within(panel).queryByText(en["classTeach.save.unsaved"])).toBeNull());
    });

    it("sorts the plan back into course order and refuses to save an empty plan", async () => {
        signIn("Frau_Lehmann", "teacher");
        stubWorker({
            "GET /v1/classes/5?app=sql": () =>
                json({ view: "teacher", class: detail({ levels: ["where-basics", "select-all"] }) }),
        });
        renderPage(<ClassPage />);
        const panel = await openTab(en["classTeach.tab.levels"]);
        const plan = within(panel).getByRole("region", { name: en["classTeach.plan.title"] });
        fireEvent.click(within(plan).getByRole("button", { name: en["classTeach.plan.sort"] }));
        expect(within(plan).getAllByRole("listitem")[0]).toHaveTextContent(/Everything|1\.01/);

        for (const button of within(plan).getAllByRole("button", { name: /from the class$/ })) fireEvent.click(button);
        expect(within(panel).getByText(en["classTeach.save.empty"])).toBeVisible();
        expect(within(panel).getByRole("button", { name: en["classTeach.save.save"] })).toBeDisabled();
    });

    it("finds a level by its title in the page's language and in English", async () => {
        signIn("Frau_Lehmann", "teacher");
        stubWorker({ "GET /v1/classes/5?app=sql": () => json({ view: "teacher", class: detail() }) });
        renderPage(<ClassPage />, "de");
        const panel = await openTab(de["classTeach.tab.levels"]);
        const { level } = ALL_LEVELS.find(entry => /[äöü]/.test(entry.level.title.de))!;
        const search = within(panel).getByRole("searchbox", { name: de["classTeach.library.search"] });
        const library = within(panel).getByRole("region", { name: de["classTeach.library.title"] });
        for (const query of [level.title.de, searchKey(level.title.de), level.title.en]) {
            fireEvent.change(search, { target: { value: query } });
            expect(library, query).toHaveTextContent(level.title.de);
            expect(within(library).queryAllByRole("listitem").length, query).toBeLessThan(5);
        }
    });
});

describe("the teacher's settings", () => {
    it("saves the class deadline, order, hints and builder, keeping the per-level rules", async () => {
        signIn("Frau_Lehmann", "teacher");
        let saved: Record<string, unknown> | undefined;
        const levelRules = { "pick-columns": { dueAt: null, hints: "off" } };
        stubWorker({
            "GET /v1/classes/5?app=sql": () =>
                json({ view: "teacher", class: detail({ rules: { ...RULES, levels: levelRules } }) }),
            "POST /v1/classes/5?app=sql": body => {
                saved = body;
                return json({
                    class: detail({ sequential: body!.sequential, dueAt: body!.dueAt, rules: body!.rules }),
                });
            },
        });
        renderPage(<ClassPage />);
        const panel = await openTab(en["classTeach.tab.settings"]);
        fireEvent.change(within(panel).getByLabelText(en["classTeach.settings.due"]), {
            target: { value: "2026-05-01T12:00" },
        });
        fireEvent.click(within(panel).getByRole("switch", { name: en["classTeach.settings.sequential"] }));
        fireEvent.click(within(panel).getByRole("radio", { name: new RegExp(`^${en["classTeach.hints.after"]}`) }));
        fireEvent.click(within(panel).getByRole("switch", { name: en["classTeach.settings.builder"] }));
        fireEvent.click(within(panel).getByRole("button", { name: en["classroom.settings.save"] }));
        await waitFor(() => expect(saved).toBeDefined());
        expect(saved).toMatchObject({
            sequential: true,
            dueAt: new Date("2026-05-01T12:00").toISOString(),
            rules: { hints: "after", builder: false, levels: levelRules },
        });
    });

    it("says so when the Worker does not know rules yet, and sends none", async () => {
        signIn("Frau_Lehmann", "teacher");
        let saved: Record<string, unknown> | undefined;
        const old = detail();
        delete (old as Record<string, unknown>).rules;
        stubWorker({
            "GET /v1/classes/5?app=sql": () => json({ view: "teacher", class: old }),
            "POST /v1/classes/5?app=sql": body => {
                saved = body;
                return json({ class: { ...old, sequential: true } });
            },
        });
        renderPage(<ClassPage />);
        const panel = await openTab(en["classTeach.tab.settings"]);
        expect(within(panel).getByText(en["classTeach.settings.outdated"])).toBeVisible();
        expect(within(panel).queryByRole("radio")).toBeNull();
        fireEvent.click(within(panel).getByRole("switch", { name: en["classTeach.settings.sequential"] }));
        fireEvent.click(within(panel).getByRole("button", { name: en["classroom.settings.save"] }));
        await waitFor(() => expect(saved).toBeDefined());
        expect(saved).not.toHaveProperty("rules");
    });
});

describe("the teacher's statistics", () => {
    it("shows who is stuck where, and the hardest level", async () => {
        signIn("Frau_Lehmann", "teacher");
        const now = new Date().toISOString();
        const started = new Date(Date.now() - 20 * 60_000).toISOString();
        stubWorker({
            "GET /v1/classes/5?app=sql": () =>
                json({
                    view: "teacher",
                    class: detail({
                        members: [
                            {
                                username: "anna",
                                joinedAt: T1,
                                lastActiveAt: T1,
                                current: null,
                                completed: {
                                    "select-all": {
                                        at: T1,
                                        stars: 1,
                                        mistakes: 3,
                                        wrong: 2,
                                        hinted: true,
                                        seconds: 400,
                                    },
                                },
                                attempts: {
                                    "pick-columns": {
                                        mistakes: 4,
                                        wrong: 1,
                                        hinted: false,
                                        startedAt: started,
                                        updatedAt: now,
                                    },
                                },
                            },
                            { username: "ben", joinedAt: T1, lastActiveAt: null, current: null, completed: {} },
                        ],
                    }),
                }),
        });
        renderPage(<ClassPage />);
        const live = await screen.findByRole("region", { name: new RegExp(en["classTeach.live.title"]) });
        expect(within(live).getByText("anna")).toBeVisible();
        expect(within(live).getByText("5 tries")).toBeVisible();

        const panel = await openTab(en["classTeach.tab.stats"]);
        expect(within(panel).getByText(en["classTeach.stats.hardest"])).toBeVisible();
        const table = within(panel).getByRole("table");
        const row = within(table).getAllByRole("row")[1]!;
        // select-all: 1 of 2 done, 1 star, 5 failed tries, hints 100 %.
        expect(row).toHaveTextContent("1/2");
        expect(row).toHaveTextContent("100%");
    });
});

// ── A learner's level ────────────────────────────────────────────────────────

async function openEditor() {
    const content = await screen.findByRole("textbox", { name: en["console.input"] });
    await waitFor(() => expect(content).toHaveAttribute("contenteditable", "true"), { timeout: 10_000 });
    return { content, view: EditorView.findFromDOM(content)! };
}

function run(view: EditorView, content: HTMLElement, text: string) {
    act(() => {
        view.dispatch({
            changes: { from: 0, to: view.state.doc.length, insert: text },
            selection: { anchor: text.length },
        });
    });
    fireEvent.keyDown(content, { key: "Enter", ctrlKey: true });
}

function joinClass(rules: unknown, extra: Record<string, unknown> = {}) {
    signIn("anna", "student");
    // The class list was just read: no refresh replaces the cache below.
    sessionStorage.setItem("sql-mastery-classes-refreshed", String(Date.now()));
    localStorage.setItem(
        CLASSES_KEY,
        JSON.stringify({
            username: "anna",
            classes: [
                { id: 5, name: "SQL 9a", teacher: "Frau_L", levels: ["select-all", "pick-columns"], rules, ...extra },
            ],
        }),
    );
}

describe("a learner on a class level", () => {
    it("holds the hints back as the teacher set, and shows the deadline and order", async () => {
        joinClass(
            {
                hints: "on",
                builder: false,
                levels: { "select-all": { dueAt: "2020-06-01T10:00:00Z", hints: "off" } },
            },
            { sequential: true, levels: ["pick-columns", "select-all"] },
        );
        stubWorker({
            "GET /v1/classes?app=sql": () => json({ role: "student", app: "sql", teaching: [], joined: [] }),
        });
        renderPage(<LevelView levelId="select-all" />);
        expect(await screen.findByText(/Frau_L switched the hints off/)).toBeVisible();
        expect(screen.queryByRole("button", { name: en["level.showHints"] })).toBeNull();
        expect(screen.getByText(/This was due/)).toBeVisible();
        expect(
            screen
                .getAllByRole("link", { name: /1\.02/ })
                .some(link => /^\/levels\/pick-columns\/?$/.test(link.getAttribute("href") ?? "")),
        ).toBe(true);
        // The query builder is off in this class.
        expect(screen.queryByRole("button", { name: en["builder.mode.builder"] })).toBeNull();
    });

    it("lists the classes once on a new device, so the rules apply without a classroom visit", async () => {
        signIn("anna", "student");
        const requests = stubWorker({
            "GET /v1/classes?app=sql": () =>
                json({
                    role: "student",
                    app: "sql",
                    teaching: [],
                    joined: [
                        {
                            id: 5,
                            app: "sql",
                            name: "SQL 9a",
                            teacher: "Frau_L",
                            note: "",
                            levels: ["select-all"],
                            sequential: false,
                            dueAt: null,
                            rules: { hints: "off", builder: true, levels: {} },
                            joinedAt: T1,
                        },
                    ],
                }),
        });
        renderPage(<LevelView levelId="select-all" />);
        expect(await screen.findByText(/Frau_L switched the hints off/)).toBeVisible();
        expect(requests.filter(request => request.key === "GET /v1/classes?app=sql")).toHaveLength(1);
    });

    it("never lists the classes of a learner known to be in none", async () => {
        signIn("anna", "student");
        localStorage.setItem(CLASSES_KEY, JSON.stringify({ username: "anna", classes: [] }));
        const requests = stubWorker({});
        renderPage(<LevelView levelId="select-all" />);
        await openEditor();
        expect(requests.some(request => request.key.startsWith("GET /v1/classes"))).toBe(false);
    });

    it("counts tries, opens hints after two, and saves how the level went", async () => {
        joinClass({ hints: "after", builder: true, levels: {} });
        const requests = stubWorker({});
        renderPage(<LevelView levelId="select-all" />);
        const { view, content } = await openEditor();
        expect(screen.getByText(en["classRules.hints.afterNote"].replace("{count}", "2"))).toBeVisible();

        run(view, content, "SELECT * FROM product;");
        await screen.findByText(en["classRules.hints.afterNoteOne"], {}, { timeout: 10_000 });
        run(view, content, "SELEC 1;");
        expect(await screen.findByRole("button", { name: en["level.showHints"] }, { timeout: 10_000 })).toBeVisible();

        run(view, content, "SELECT * FROM products;");
        expect(await screen.findByText(en["level.completed"], {}, { timeout: 15_000 })).toBeInTheDocument();
        const record = JSON.parse(localStorage.getItem(PROGRESS_KEY)!).levels["select-all"];
        expect(record).toMatchObject({ stars: 2, mistakes: 2, wrong: 0, hinted: false });
        expect(typeof record.seconds).toBe("number");
        // The completion goes to the account with its statistics.
        await waitFor(
            () => {
                const sync = requests.find(request => request.key === "POST /v1/apps/sql/sync");
                expect((sync?.body?.levels as unknown[] | undefined)?.[0]).toMatchObject({
                    id: "select-all",
                    mistakes: 2,
                });
            },
            { timeout: 10_000 },
        );
    }, 30_000);
});
