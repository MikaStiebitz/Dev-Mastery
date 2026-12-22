import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AccountServicesProvider } from "../src/services";
import { resetShopOpenForTests } from "../src/shopOpen";
import { resetEntitlementsForTests } from "../src/useEntitlements";
import { AiAssistant } from "../src/ui/AiAssistant";
import { AskTutorButton } from "../src/ui/AiTrial";

/** The tutor's free trial: an account without Pro chats until its free answers are used up. */

function fakeWorker(trial: { limit: number; remaining: number }) {
    const paths: string[] = [];
    const reply = (body: unknown) =>
        new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" } });
    const fetch = (async (url: string) => {
        const path = new URL(url).pathname;
        paths.push(path);
        if (path === "/v1/ai/status")
            return reply({
                enabled: true,
                pro: false,
                limits: { messages: 30, audioSeconds: 600 },
                remaining: { messages: 30, audioSeconds: 600 },
                trial,
            });
        if (path === "/v1/ai/chat")
            return new Response('data: {"d":"Look at the last line."}\n\ndata: {"done":true,"remaining":0}\n\n');
        if (path === "/v1/billing/catalog")
            return reply({ enabled: true, currency: "eur", pro: { amount: 500, regularAmount: 1500 } });
        return reply({ entitlements: [] });
    }) as typeof globalThis.fetch;
    return { fetch, paths };
}

async function openTutor(username: string | null, trial: { limit: number; remaining: number }) {
    const worker = fakeWorker(trial);
    // The panel's own client uses the global fetch.
    globalThis.fetch = worker.fetch;
    render(
        <AccountServicesProvider
            baseUrl="https://api.test"
            language="en"
            session={username ? { token: "tok", username } : null}
            onSession={() => {}}
            fetch={worker.fetch}>
            <AiAssistant app="git" />
        </AccountServicesProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: /AI tutor|Ask the tutor|Tutor/i }));
    return worker;
}

beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    resetEntitlementsForTests();
    resetShopOpenForTests();
    Element.prototype.scrollTo = () => {};
});

describe("the tutor's free trial", () => {
    it("lets a free account chat, then offers Pro under the last answer", async () => {
        await openTutor("ada", { limit: 3, remaining: 1 });
        expect(await screen.findByText("1 free answer left")).toBeTruthy();
        fireEvent.change(screen.getByRole("textbox"), { target: { value: "Why?" } });
        fireEvent.click(screen.getByRole("button", { name: "Send" }));
        expect(await screen.findByText("Look at the last line.")).toBeTruthy();
        expect(await screen.findByText("That was your last free answer")).toBeTruthy();
        expect(screen.getByRole("link", { name: /Get Pro/ })).toBeTruthy();
        expect(screen.queryByRole("textbox")).toBeNull();
    });

    it("says so once the free answers are used up", async () => {
        await openTutor("ada", { limit: 3, remaining: 0 });
        expect(await screen.findByText("Your free answers are used up.")).toBeTruthy();
        expect(screen.queryByRole("textbox")).toBeNull();
    });

    it("invites a visitor who is signed out to sign in and try it", async () => {
        const worker = await openTutor(null, { limit: 3, remaining: 3 });
        expect(await screen.findByText(/Sign in to try the tutor for free/)).toBeTruthy();
        expect(worker.paths).not.toContain("/v1/ai/status");
    });

    it("says why dictation failed, instead of recording, when the browser cannot recognise speech", async () => {
        let recorded = 0;
        class Recognition {
            onerror: ((event: { error: string }) => void) | null = null;
            onend: (() => void) | null = null;
            start() {
                queueMicrotask(() => {
                    this.onerror?.({ error: "network" });
                    this.onend?.();
                });
            }
            stop() {}
            abort() {}
        }
        vi.stubGlobal("SpeechRecognition", Recognition);
        vi.stubGlobal("MediaRecorder", class {});
        vi.stubGlobal("navigator", {
            ...window.navigator,
            mediaDevices: {
                getUserMedia: async () => {
                    recorded += 1;
                    throw new Error("no");
                },
            },
        });
        try {
            await openTutor("ada", { limit: 3, remaining: 3 });
            await screen.findByText("3 free answers left");
            fireEvent.click(screen.getByRole("button", { name: "Dictate" }));
            expect(await screen.findByText(/microphone is blocked|dictation does not work/i)).toBeTruthy();
            expect(recorded).toBe(0);
        } finally {
            vi.unstubAllGlobals();
        }
    });

    it("opens from a level's own button, for a learner who is stuck", async () => {
        const worker = fakeWorker({ limit: 3, remaining: 3 });
        globalThis.fetch = worker.fetch;
        render(
            <AccountServicesProvider
                baseUrl="https://api.test"
                language="en"
                session={{ token: "tok", username: "ada" }}
                onSession={() => {}}
                fetch={worker.fetch}>
                <AskTutorButton />
                <AiAssistant app="git" />
            </AccountServicesProvider>,
        );
        fireEvent.click(await screen.findByRole("button", { name: "Still stuck? Ask the tutor" }));
        expect(await screen.findByText("3 free answers left")).toBeTruthy();
    });

    it("shows the plain Pro panel when there is no trial", async () => {
        await openTutor("ada", { limit: 0, remaining: 0 });
        expect(await screen.findByRole("heading", { name: "Your AI tutor comes with Pro" })).toBeTruthy();
        expect(screen.queryByText("Your free answers are used up.")).toBeNull();
    });
});
