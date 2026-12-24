import { afterEach, describe, expect, it } from "vitest";

import { AI_SUBJECTS, parseAiRequest } from "../../../worker/src/ai";
import { createAiClient, readAnswerStream } from "../src/ai";
import { isExamPath, looksLikeLevelPath, pageContext, readPage } from "../src/aiContext";
import { AI_SUBJECT_LABELS, createAiTranslator } from "../src/aiStrings";
import { speechLocale } from "../src/speech";
import { speakableText } from "../src/voice/text";

function stream(text: string): ReadableStream<Uint8Array> {
    return new Response(text).body!;
}

describe("the answer stream", () => {
    it("hands over each piece and ends with the count", async () => {
        const pieces: string[] = [];
        const result = await readAnswerStream(
            stream('data: {"d":"Gute "}\n\ndata: {"d":"Frage"}\n\ndata: {"done":true,"remaining":7}\n\n'),
            piece => pieces.push(piece),
        );
        expect(pieces).toEqual(["Gute ", "Frage"]);
        expect(result).toEqual({ ok: true, text: "Gute Frage", remaining: 7, cached: false });
    });

    it("reports an error event and a cut-off stream", async () => {
        const failed = await readAnswerStream(stream('data: {"error":"ai_unavailable"}\n\n'), () => undefined);
        expect(failed).toMatchObject({ ok: false, code: "ai_unavailable" });
        const cut = await readAnswerStream(stream('data: {"d":"Hal'), () => undefined);
        expect(cut).toMatchObject({ ok: false, code: "interrupted" });
    });

    it("turns refusals into result objects", async () => {
        const client = createAiClient({
            baseUrl: "https://api.test/",
            fetch: async () => new Response(JSON.stringify({ error: "pro_required" }), { status: 403 }),
        });
        const result = await client.ask(
            "t",
            { app: "git", mode: "chat", language: "de", page: null, messages: [{ role: "user", content: "hi" }] },
            () => undefined,
        );
        expect(result).toEqual({ ok: false, code: "pro_required", status: 403, retryable: false });
        expect(await createAiClient({ baseUrl: "" }).status("t")).toMatchObject({ code: "accounts_disabled" });
    });

    it("sends what the Worker accepts", async () => {
        let sent: unknown = null;
        const client = createAiClient({
            baseUrl: "https://api.test",
            fetch: async (_url, init) => {
                sent = JSON.parse(String(init?.body));
                return new Response('data: {"done":true,"remaining":1}\n\n');
            },
        });
        await client.ask(
            "t",
            {
                app: "sql",
                mode: "hint",
                language: "de",
                page: {
                    title: "SELECT",
                    url: "/sql/levels/1",
                    text: "Zeige alle Zeilen",
                    attempt: "SELECT",
                    level: true,
                },
                messages: [],
            },
            () => undefined,
        );
        expect(parseAiRequest(sent)).not.toBeNull();
    });
});

describe("reading the page", () => {
    afterEach(() => {
        document.body.innerHTML = "";
    });

    it("reads visible text, keeps typed answers apart and leaves hidden and ignored parts out", () => {
        document.body.innerHTML = `
            <nav>Menu</nav>
            <main>
                <h1>Branches</h1>
                <p>Create a branch called <code>feature</code>.</p>
                <div style="display:none">The solution is git switch -c feature</div>
                <div data-ai-ignore>AI panel</div>
                <label for="answer">Your command</label>
                <input id="answer" value="git branch feature" />
                <input type="password" value="secret" />
                <div contenteditable="true">SELECT * FROM users</div>
                <button>Check</button>
            </main>`;
        const { text, attempt } = readPage();
        expect(text).toContain("Branches");
        expect(text).toContain("Create a branch called feature.");
        expect(text).toContain("Check");
        expect(text).not.toContain("Menu");
        expect(text).not.toContain("solution");
        expect(text).not.toContain("AI panel");
        expect(attempt).toContain("Your command: git branch feature");
        expect(attempt).toContain("SELECT * FROM users");
        expect(attempt).not.toContain("secret");
    });

    it("keeps what the app announces apart as its feedback", () => {
        document.body.innerHTML = `
            <main>
                <p>Select every customer.</p>
                <div role="alert">no such column: nme</div>
                <p aria-live="polite">Not quite: 3 rows expected</p>
            </main>`;
        const { text, feedback } = readPage();
        expect(text).toContain("Select every customer.");
        expect(feedback).toBe("no such column: nme\nNot quite: 3 rows expected");
    });

    it("marks level pages and exam pages", () => {
        expect(looksLikeLevelPath("/sql/levels/joins-2/")).toBe(true);
        expect(looksLikeLevelPath("/sql/learn")).toBe(false);
        expect(isExamPath("/math/exam/school")).toBe(true);
        expect(isExamPath("/git/examples")).toBe(false);
        document.body.innerHTML = "<main><p>Hi</p></main>";
        expect(pageContext({ id: "x", title: "Level X" })).toMatchObject({ title: "Level X", level: true, text: "Hi" });
    });
});

describe("strings and speech", () => {
    it("has a subject for every app the Worker knows", () => {
        expect(Object.keys(AI_SUBJECT_LABELS).sort()).toEqual(Object.keys(AI_SUBJECTS).sort());
    });

    it("translates with an English fallback", () => {
        expect(createAiTranslator("de")("title")).toBe("KI-Tutor");
        expect(createAiTranslator("fr")("title")).toBe("AI tutor");
        expect(createAiTranslator("de")("remaining", { count: 5 })).toBe("Noch 5 Fragen heute");
    });

    it("reads Markdown as plain words and picks a regional voice", () => {
        expect(speakableText("Nutze **`git switch`** und\n- einen Punkt")).toBe("Nutze git switch und einen Punkt");
        expect(speechLocale("de")).toBe("de-DE");
        expect(speechLocale("pt-BR")).toBe("pt-BR");
    });
});
