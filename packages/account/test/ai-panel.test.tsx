import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { resetReviewDecksForTests } from "../src/aiPractice";
import { AccountServicesProvider } from "../src/services";
import { resetShopOpenForTests } from "../src/shopOpen";
import { AiAssistant } from "../src/ui/AiAssistant";
import { resetEntitlementsForTests } from "../src/useEntitlements";
import { resetVoiceSettingsForTests } from "../src/voice/settings";

/** The panel's three tabs: practice rounds, conversations with a goal, and talking. */

const question = (n: number) => ({
    topic: `Topic ${n}`,
    q: `Question ${n}?`,
    options: [`right ${n}`, `wrong ${n}a`, `wrong ${n}b`, `wrong ${n}c`],
    answer: 0,
    why: `Reason ${n}.`,
});

function fakeWorker(answers: string[], pro = true) {
    const asked: Record<string, unknown>[] = [];
    let left = 30;
    const reply = (body: unknown) =>
        new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" } });
    const fetch = (async (url: string, init?: RequestInit) => {
        const path = new URL(url).pathname;
        if (path === "/v1/ai/status")
            return reply({
                enabled: true,
                pro,
                limits: { messages: 30, audioSeconds: 600 },
                remaining: { messages: 30, audioSeconds: 600 },
                ...(pro ? {} : { trial: { limit: 2, remaining: 2 } }),
            });
        if (path === "/v1/ai/chat") {
            const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
            asked.push(body);
            left -= body.mode === "round" ? 3 : body.mode === "review" ? 2 : 1;
            const text = answers.shift() ?? "…";
            return new Response(`data: ${JSON.stringify({ d: text })}\n\ndata: {"done":true,"remaining":${left}}\n\n`);
        }
        return reply({ entitlements: pro ? [{ sku: "pro", expiresAt: null }] : [] });
    }) as typeof globalThis.fetch;
    return { fetch, asked };
}

async function openTutor(answers: string[], { pro = true, language = "en" } = {}) {
    const worker = fakeWorker(answers, pro);
    globalThis.fetch = worker.fetch;
    render(
        <AccountServicesProvider
            baseUrl="https://api.test"
            language={language}
            session={{ token: "tok", username: "ada" }}
            onSession={() => {}}
            fetch={worker.fetch}>
            <main>
                <h1>Branches</h1>
                <p>Create a branch called feature.</p>
                <input aria-label="answer" defaultValue="git brnch" />
            </main>
            <AiAssistant app="git" />
        </AccountServicesProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: /AI tutor|Help with this level|KI-Tutor/i }));
    await screen.findByText(pro ? /30/ : /2/, { selector: "header p" });
    return worker;
}

const button = (name: string | RegExp) => screen.getByRole("button", { name });

beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    resetEntitlementsForTests();
    resetShopOpenForTests();
    resetReviewDecksForTests();
    resetVoiceSettingsForTests();
    Element.prototype.scrollTo = () => {};
    window.history.replaceState(null, "", "/levels/branches/");
});
afterEach(() => vi.unstubAllGlobals());

describe("practice rounds", () => {
    it("asks five questions, explains each, and keeps the missed one for later", async () => {
        const worker = await openTutor([JSON.stringify({ questions: [1, 2, 3, 4, 5].map(question) })]);
        fireEvent.click(screen.getByRole("tab", { name: "Practise" }));
        fireEvent.click(button(/^Practice round/));
        await screen.findByText("Question 1?");
        // A level's round is everybody's: nothing of the attempt goes along.
        expect(worker.asked[0]).toMatchObject({ mode: "round", variant: 0, page: { attempt: "" } });
        expect(worker.asked[0]).not.toHaveProperty("progress");

        fireEvent.click(button(/wrong 1a/));
        expect(screen.getByText("Not quite")).toBeTruthy();
        expect(screen.getByText("Reason 1.")).toBeTruthy();
        fireEvent.click(button("Next question"));
        for (const n of [2, 3, 4, 5]) {
            fireEvent.click(button(new RegExp(`right ${n}`)));
            expect(screen.getByText("Correct")).toBeTruthy();
            fireEvent.click(button(n === 5 ? "Show result" : "Next question"));
        }
        expect(screen.getByText("4 of 5 correct")).toBeTruthy();
        expect(screen.getByText("Topic 1")).toBeTruthy();
        expect(screen.getByText("27 questions left today")).toBeTruthy();
        expect(JSON.parse(window.localStorage.getItem("dev-mastery-ai-review:git")!)).toHaveLength(1);
        fireEvent.click(button("Done"));
        expect(screen.getByText(/Nothing due today/)).toBeTruthy();
    });

    it("says so when no question came, and offers another try", async () => {
        await openTutor(["I would rather talk."]);
        fireEvent.click(screen.getByRole("tab", { name: "Practise" }));
        fireEvent.click(button(/^Practice round/));
        expect((await screen.findByRole("alert")).textContent).toContain("could not answer");
        fireEvent.click(button("Back"));
        expect(button(/^Practice round/)).toBeTruthy();
    });

    it("asks a missed question again when it is due, without the model", async () => {
        window.localStorage.setItem(
            "dev-mastery-ai-review:git",
            JSON.stringify([{ ...question(7), box: 0, due: Date.now() - 1000 }]),
        );
        const worker = await openTutor([]);
        fireEvent.click(screen.getByRole("tab", { name: "Practise" }));
        fireEvent.click(button(/^Repeat/));
        fireEvent.click(button(/right 7/));
        fireEvent.click(button("Show result"));
        expect(screen.getByText("1 of 1 correct")).toBeTruthy();
        expect(worker.asked).toHaveLength(0);
        expect(JSON.parse(window.localStorage.getItem("dev-mastery-ai-review:git")!)[0].box).toBe(1);
    });

    it("shows a free account what there is, and Pro behind it, without asking the Worker", async () => {
        const worker = await openTutor([], { pro: false });
        fireEvent.click(screen.getByRole("tab", { name: "Practise" }));
        fireEvent.click(button(/^Practice round/));
        expect(screen.getByRole("heading", { name: "Your AI tutor comes with Pro" })).toBeTruthy();
        fireEvent.click(button("Back"));
        expect(button("Start interview")).toBeTruthy();
        expect(worker.asked).toHaveLength(0);
    });
});

describe("conversations with a goal", () => {
    it("runs an interview in the chat: five answers, then it is over", async () => {
        const worker = await openTutor(["Q1?", "Good. Q2?", "Q3?", "Q4?", "Q5?", "Your feedback.", "A branch is…"]);
        fireEvent.click(screen.getByRole("tab", { name: "Practise" }));
        fireEvent.click(button("Start interview"));
        expect(worker.asked).toHaveLength(0);
        fireEvent.change(screen.getByRole("textbox", { name: "Target role" }), {
            target: { value: "Frontend Engineer" },
        });
        fireEvent.click(screen.getByRole("radio", { name: "System design" }));
        fireEvent.change(screen.getByRole("combobox", { name: "Interview language" }), {
            target: { value: "de" },
        });
        fireEvent.change(screen.getByRole("combobox", { name: "Experience level" }), {
            target: { value: "senior" },
        });
        fireEvent.click(button("Start interview"));
        await screen.findByText("Q1?");
        expect(worker.asked[0]).toMatchObject({
            mode: "session",
            language: "de",
            session: {
                kind: "interview",
                turn: 0,
                interview: { role: "Frontend Engineer", focus: "design", level: "senior" },
            },
            messages: [],
        });
        const send = async (text: string, reply: string) => {
            fireEvent.change(screen.getByRole("textbox", { name: "Your answer…" }), { target: { value: text } });
            fireEvent.click(button("Send"));
            await screen.findByText(reply);
        };
        await send("One", "Good. Q2?");
        expect(worker.asked[1]).toMatchObject({
            mode: "session",
            language: "de",
            session: {
                kind: "interview",
                turn: 1,
                interview: { role: "Frontend Engineer", focus: "design", level: "senior" },
            },
            messages: [
                { role: "assistant", content: "Q1?" },
                { role: "user", content: "One" },
            ],
        });
        expect(screen.getByText(/Question 2 of 5/)).toBeTruthy();
        await send("Two", "Q3?");
        await send("Three", "Q4?");
        await send("Four", "Q5?");
        await send("Five", "Your feedback.");
        expect(worker.asked[5]).toMatchObject({ session: { turn: 5 } });
        // Over: the next question is an ordinary one again.
        await waitFor(() => expect(screen.queryByText(/Question \d of 5/)).toBeNull());
        fireEvent.change(screen.getByRole("textbox", { name: /Ask about this level/ }), { target: { value: "Why?" } });
        fireEvent.click(button("Send"));
        await screen.findByText("A branch is…");
        expect(worker.asked[6]).toMatchObject({ mode: "chat" });
    });

    it("has the learner's own code looked at", async () => {
        const worker = await openTutor(["The remote moved on."]);
        fireEvent.click(screen.getByRole("tab", { name: "Practise" }));
        fireEvent.click(button(/^My own code/));
        fireEvent.change(screen.getByRole("textbox", { name: "Code or error message" }), {
            target: { value: "! [rejected] main -> main" },
        });
        fireEvent.click(button("Have a look"));
        await screen.findByText("The remote moved on.");
        expect(worker.asked[0]).toMatchObject({ mode: "review", code: "! [rejected] main -> main", messages: [] });
        expect(screen.getByText("28 questions left today")).toBeTruthy();
    });
});

describe("talking", () => {
    class Recognition {
        static last: Recognition;
        static started = 0;
        lang = "";
        onresult: ((event: unknown) => void) | null = null;
        onerror: ((event: { error: string }) => void) | null = null;
        onend: (() => void) | null = null;
        start() {
            Recognition.last = this;
            Recognition.started += 1;
        }
        stop() {
            this.onend?.();
        }
        abort() {}
        hear(transcript: string) {
            this.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript }], { isFinal: true })] });
            this.onend?.();
        }
    }
    const spoken: {
        text: string;
        onstart?: () => void;
        onend?: () => void;
        onerror?: (event: { error: string }) => void;
    }[] = [];

    beforeEach(() => {
        spoken.length = 0;
        Recognition.started = 0;
        vi.stubGlobal("SpeechRecognition", Recognition);
        vi.stubGlobal("speechSynthesis", {
            speaking: false,
            pending: false,
            getVoices: () => [],
            resume: () => {},
            cancel: () => {},
            speak: (utterance: { text: string }) => utterance.text.trim() && spoken.push(utterance),
        });
        vi.stubGlobal(
            "SpeechSynthesisUtterance",
            class {
                constructor(public text: string) {}
            },
        );
    });

    const sayAll = () =>
        act(async () => {
            for (const utterance of spoken.splice(0)) {
                utterance.onstart?.();
                utterance.onend?.();
            }
        });

    it("listens, answers aloud, listens again, and stands in the chat afterwards", async () => {
        const worker = await openTutor(["Ein Branch ist ein Zeiger. Was denkst du?"]);
        fireEvent.click(screen.getByRole("tab", { name: "Talk" }));
        fireEvent.click(button("Tap to talk"));
        expect(Recognition.last.lang).toBe("en-US");
        await act(async () => Recognition.last.hear("Was ist ein Branch?"));
        await waitFor(() => expect(spoken).toHaveLength(2));
        expect(worker.asked[0]).toMatchObject({ mode: "chat", spoken: true });
        expect(spoken[0]!.text).toBe("Ein Branch ist ein Zeiger.");
        await sayAll();
        expect(Recognition.started).toBe(2);
        expect(button("I'm listening. Tap when you are done.")).toBeTruthy();
        fireEvent.click(button("End conversation"));
        fireEvent.click(button("Read in the chat"));
        const log = screen.getByRole("log");
        expect(within(log).getByText("Was ist ein Branch?")).toBeTruthy();
        expect(Recognition.started).toBe(2);
    });

    it("talks in the language picked for the conversation, exercises included", async () => {
        const worker = await openTutor(["Bonjour ! Explique-moi les branches."]);
        fireEvent.click(screen.getByRole("tab", { name: "Talk" }));
        fireEvent.change(within(screen.getByRole("tabpanel")).getByRole("combobox"), { target: { value: "fr" } });
        fireEvent.click(screen.getByRole("radio", { name: /You explain, I check/ }));
        fireEvent.click(button("Tap to talk"));
        await waitFor(() => expect(spoken).toHaveLength(2));
        expect(worker.asked[0]).toMatchObject({ mode: "session", language: "fr" });
        await sayAll();
        expect(Recognition.last.lang).toBe("fr-FR");
    });

    it("leaves the answer to read when the browser has no voice for it", async () => {
        await openTutor(["Ein Branch ist ein Zeiger auf einen Commit."]);
        fireEvent.click(screen.getByRole("tab", { name: "Talk" }));
        fireEvent.click(button("Tap to talk"));
        await act(async () => Recognition.last.hear("Was ist ein Branch?"));
        await waitFor(() => expect(spoken).toHaveLength(1));
        await act(async () => spoken[0]!.onerror?.({ error: "synthesis-failed" }));
        expect(screen.getAllByText("Ein Branch ist ein Zeiger auf einen Commit.").length).toBeGreaterThan(0);
        expect(screen.getByRole("alert").textContent).toContain("no voice for Deutsch");
        expect(Recognition.started).toBe(1);
        fireEvent.click(button("Tap to talk"));
        expect(Recognition.started).toBe(2);
    });

    it("lets the learner interrupt, and speaks the first question of an exercise itself", async () => {
        const worker = await openTutor(["Explain a branch to me. Go ahead!"]);
        fireEvent.click(screen.getByRole("tab", { name: "Talk" }));
        fireEvent.click(screen.getByRole("radio", { name: /You explain, I check/ }));
        fireEvent.click(button("Tap to talk"));
        await waitFor(() => expect(spoken).toHaveLength(2));
        expect(worker.asked[0]).toMatchObject({ mode: "session", session: { kind: "teach", turn: 0 }, spoken: true });
        await act(async () => spoken[0]!.onstart?.());
        expect(screen.getByText("Explain a branch to me.")).toBeTruthy();
        fireEvent.click(button("Tap to interrupt"));
        expect(Recognition.started).toBe(1);
        // The tutor knows how far it was heard, so it does not build on the rest.
        await act(async () => Recognition.last.hear("What is a pointer?"));
        await waitFor(() => expect(worker.asked).toHaveLength(2));
        expect((worker.asked[1]!.messages as { content: string }[]).map(({ content }) => content)).toEqual([
            "[Learner interrupted the spoken reply.]",
            "What is a pointer?",
        ]);
    });

    it("listens in the language the learner picked, not the site's", async () => {
        await openTutor([]);
        fireEvent.change(screen.getAllByRole("combobox", { name: "Language you speak" })[0]!, {
            target: { value: "de" },
        });
        fireEvent.click(button("Dictate"));
        expect(Recognition.last.lang).toBe("de-DE");
        await act(async () => Recognition.last.hear("Wie geht das?"));
        expect((screen.getByRole("textbox", { name: /Ask about this level/ }) as HTMLTextAreaElement).value).toBe(
            "Wie geht das?",
        );
    });

    it("keeps interviews for Pro, and lets the trial ask freely", async () => {
        await openTutor([], { pro: false });
        fireEvent.click(screen.getByRole("tab", { name: "Talk" }));
        fireEvent.click(screen.getByRole("radio", { name: /Mock job interview/ }));
        expect(screen.getByRole("heading", { name: "Your AI tutor comes with Pro" })).toBeTruthy();
    });
});

describe("code and the large view", () => {
    const paste = (text: string) =>
        fireEvent.paste(screen.getByPlaceholderText(/Ask/), { clipboardData: { getData: () => text } });

    it("turns pasted code into a snippet and sends it with the question", async () => {
        const worker = await openTutor(["It adds.\n```python\nx += 1\n```"]);
        const words = screen.getByPlaceholderText(/Ask/);
        paste("just a sentence");
        expect(screen.queryByRole("button", { name: "Remove the code" })).toBeNull();
        paste("def add(x):\n    return x + 1\n");
        expect(screen.getByText("2 of 80 lines")).toBeTruthy();
        fireEvent.change(words, { target: { value: "Why?" } });
        fireEvent.click(button("Send"));
        await screen.findByText("It adds.");
        expect(worker.asked[0]).toMatchObject({
            mode: "chat",
            messages: [{ role: "user", content: "Why?\n\n```python\ndef add(x):\n    return x + 1\n```" }],
        });
        expect(screen.getAllByRole("button", { name: "Copy" })).toHaveLength(2);
        expect(screen.queryByRole("button", { name: "Remove the code" })).toBeNull();
    });

    it("does not send a whole file", async () => {
        const worker = await openTutor([]);
        paste("x = 1\nprint(x)\n".repeat(60));
        expect(screen.getByRole("alert").textContent).toContain("at most 80 lines");
        expect((button("Send") as HTMLButtonElement).disabled).toBe(true);
        fireEvent.keyDown(screen.getByPlaceholderText(/Ask/), { key: "Enter" });
        expect(worker.asked).toHaveLength(0);
        fireEvent.click(button("Remove the code"));
        expect(screen.queryByRole("alert")).toBeNull();
    });

    it("enlarges, and Escape makes it small before it closes", async () => {
        await openTutor([]);
        const dialog = screen.getByRole("dialog");
        fireEvent.click(button("Enlarge"));
        expect(dialog.getAttribute("aria-modal")).toBe("true");
        fireEvent.keyDown(window, { key: "Escape" });
        expect(dialog.getAttribute("aria-modal")).toBe("false");
        fireEvent.keyDown(window, { key: "Escape" });
        expect(screen.queryByRole("dialog")).toBeNull();
    });
});

describe("monthly allowance", () => {
    it("says the month is used up and when the tutor is back, not 'tomorrow'", async () => {
        const worker = await openTutor([]);
        const status = worker.fetch;
        const refusing = (async (url: string, init?: RequestInit) =>
            new URL(url).pathname === "/v1/ai/chat"
                ? new Response(JSON.stringify({ error: "ai_month_exhausted" }), { status: 429 })
                : status(url, init)) as typeof globalThis.fetch;
        globalThis.fetch = refusing;
        const field = screen.getByPlaceholderText("Ask about this level…");
        fireEvent.change(field, { target: { value: "What is a branch?" } });
        fireEvent.click(button("Send"));

        expect(await screen.findByText(/back on the 1st/)).toBeTruthy();
        expect(screen.getByText("0 questions left today")).toBeTruthy();
    });
});
