import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { AccountServicesProvider } from "../src/services";
import { resetShopOpenForTests } from "../src/shopOpen";
import { resetEntitlementsForTests } from "../src/useEntitlements";
import { AiAssistant } from "../src/ui/AiAssistant";

/** Quiz questions and the one-tap follow-ups under the newest answer. */

function fakeWorker(answers: string[]) {
    const asked: Record<string, unknown>[] = [];
    const reply = (body: unknown) =>
        new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" } });
    const fetch = (async (url: string, init?: RequestInit) => {
        const path = new URL(url).pathname;
        if (path === "/v1/ai/status")
            return reply({
                enabled: true,
                pro: true,
                limits: { messages: 30, audioSeconds: 600 },
                remaining: { messages: 30, audioSeconds: 600 },
            });
        if (path === "/v1/ai/chat") {
            asked.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
            const text = answers.shift() ?? "…";
            const left = 30 - asked.length;
            return new Response(`data: ${JSON.stringify({ d: text })}\n\ndata: {"done":true,"remaining":${left}}\n\n`);
        }
        return reply({ entitlements: [{ sku: "pro", expiresAt: null }] });
    }) as typeof globalThis.fetch;
    return { fetch, asked };
}

async function openTutor(answers: string[]) {
    const worker = fakeWorker(answers);
    globalThis.fetch = worker.fetch;
    render(
        <AccountServicesProvider
            baseUrl="https://api.test"
            language="en"
            session={{ token: "tok", username: "ada" }}
            onSession={() => {}}
            fetch={worker.fetch}>
            <main>
                <h1>Branches</h1>
                <p>Create a branch called feature.</p>
            </main>
            <AiAssistant app="git" />
        </AccountServicesProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: /AI tutor|Help with this level/i }));
    await screen.findByText("30 questions left today");
    return worker;
}

beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    resetEntitlementsForTests();
    resetShopOpenForTests();
    Element.prototype.scrollTo = () => {};
    window.history.replaceState(null, "", "/");
});

describe("tutor follow-ups", () => {
    it("offers simpler, another example and a quiz under the newest answer, as chat questions", async () => {
        const worker = await openTutor(["A branch is a movable pointer.", "Think of a bookmark."]);
        fireEvent.change(screen.getByRole("textbox"), { target: { value: "What is a branch?" } });
        fireEvent.click(screen.getByRole("button", { name: "Send" }));
        await screen.findByText("A branch is a movable pointer.");
        expect(await screen.findByText("29 questions left today")).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { name: "Explain it more simply" }));
        await screen.findByText("Think of a bookmark.");
        const last = worker.asked.at(-1)!;
        expect(last.mode).toBe("chat");
        expect((last.messages as { content: string }[]).at(-1)?.content).toBe("Explain it more simply");
        // Only the newest answer has follow-ups.
        expect(screen.getAllByRole("button", { name: "Explain it more simply" })).toHaveLength(1);
        expect(screen.getByRole("button", { name: "Quiz me on this" })).toBeTruthy();
    });

    it("waits for the learner's answer to a quiz question, then offers the next one", async () => {
        window.history.replaceState(null, "", "/levels/branches/");
        const worker = await openTutor([
            "About branches: which command lists them? A) git log B) git branch C) git tag",
            "Right! `git branch` lists them. Want another question?",
            "Harder one: what does HEAD point to? A) a commit B) a branch C) a tag",
        ]);
        fireEvent.click(await screen.findByRole("button", { name: "Quiz me" }));
        await screen.findByText(/which command lists them/);
        expect(worker.asked[0]!.mode).toBe("quiz");
        expect(screen.queryByRole("button", { name: "Explain it more simply" })).toBeNull();
        expect(screen.queryByRole("button", { name: "Next question" })).toBeNull();

        fireEvent.change(screen.getByRole("textbox"), { target: { value: "B" } });
        fireEvent.click(screen.getByRole("button", { name: "Send" }));
        await screen.findByText(/Want another question/);
        expect(worker.asked[1]!.mode).toBe("chat");
        fireEvent.click(screen.getByRole("button", { name: "Next question" }));
        await screen.findByText(/Harder one/);
        // A new question again waits for an answer.
        expect(screen.queryByRole("button", { name: "Next question" })).toBeNull();
    });
});
