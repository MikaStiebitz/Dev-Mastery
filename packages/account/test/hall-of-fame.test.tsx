import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { AccountServicesProvider } from "../src/services";
import { resetShopOpenForTests } from "../src/shopOpen";
import { ProCheckout } from "../src/ui/Pro";
import { resetEntitlementsForTests } from "../src/useEntitlements";

/**
 * The question "do you want to be in the Hall of Fame?": asked once of everyone with Pro, right after
 * buying and, for those who bought before it was asked, on their next visit. Nobody is entered without
 * saying so.
 */

interface Wall {
    pro?: boolean;
    name?: string | null;
    available?: boolean;
    refuse?: string;
}

function fakeWorker({ pro = true, name = null, available = true, refuse }: Wall = {}) {
    const calls: { method: string; path: string; body: unknown }[] = [];
    const reply = (body: unknown, status = 200) =>
        new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
    const fetch = (async (url: string, init?: RequestInit) => {
        const path = new URL(url).pathname;
        const method = init?.method ?? "GET";
        const body = init?.body ? (JSON.parse(String(init.body)) as { name?: string }) : undefined;
        calls.push({ method, path, body });
        if (path === "/v1/billing/entitlements")
            return reply({ entitlements: pro ? [{ sku: "pro", expiresAt: null }] : [] });
        if (path === "/v1/billing/catalog")
            return reply({
                enabled: true,
                currency: "eur",
                pro: { amount: 500, regularAmount: 1500, earlyBird: true, earlyBirdUntil: null },
            });
        if (path === "/v1/supporters/me" && method === "GET") return reply({ available, pro, name });
        if (path === "/v1/supporters/me") {
            return refuse ? reply({ error: refuse }, 400) : reply({ name: body?.name, kind: "pro" });
        }
        return reply({ error: "not_found" }, 404);
    }) as typeof globalThis.fetch;
    const wall = () => calls.filter(call => call.path === "/v1/supporters/me");
    return { fetch, calls, wall };
}

function mount(worker: ReturnType<typeof fakeWorker>, username = "ada", children: React.ReactNode = <main />) {
    globalThis.fetch = worker.fetch;
    return render(
        <AccountServicesProvider
            baseUrl="https://api.test"
            language="en"
            session={{ token: "tok", username }}
            onSession={() => {}}
            fetch={worker.fetch}>
            {children}
        </AccountServicesProvider>,
    );
}

const question = () => screen.findByRole("heading", { name: "Want to be in the Hall of Fame?" });
const noQuestion = () => expect(screen.queryByRole("heading", { name: "Want to be in the Hall of Fame?" })).toBeNull();
const field = () => screen.getByLabelText("Name on the board") as HTMLInputElement;
/** Give the entitlement and board requests their turn. */
const settle = () => new Promise(resolve => setTimeout(resolve, 50));

beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    resetEntitlementsForTests();
    resetShopOpenForTests();
    window.history.replaceState(null, "", "/");
});

describe("an account that has Pro and was never asked", () => {
    it("is asked, and entered only with the name it sends", async () => {
        const worker = fakeWorker();
        const view = mount(worker);
        await question();
        expect(field().value).toBe("ada");
        expect(worker.wall().filter(call => call.method === "POST")).toHaveLength(0);

        fireEvent.change(field(), { target: { value: "Ada L." } });
        fireEvent.click(screen.getByRole("button", { name: "Add my name" }));

        expect(await screen.findByText("You're in the Hall of Fame.")).toBeTruthy();
        expect(worker.wall().at(-1)).toMatchObject({ method: "POST", body: { name: "Ada L." } });
        view.unmount();

        resetEntitlementsForTests();
        const next = fakeWorker();
        mount(next);
        await settle();
        noQuestion();
        expect(next.wall()).toHaveLength(0);
    });

    it("can say no, and is not asked again", async () => {
        const worker = fakeWorker();
        const view = mount(worker);
        await question();
        fireEvent.click(screen.getByRole("button", { name: "No thanks" }));
        noQuestion();
        expect(worker.wall().filter(call => call.method !== "GET")).toHaveLength(0);
        view.unmount();

        resetEntitlementsForTests();
        mount(fakeWorker());
        await settle();
        noQuestion();
    });

    it("is not offered a made-up learner name", async () => {
        mount(fakeWorker(), "learner4821");
        await question();
        expect(field().value).toBe("");
    });

    it("hears why a name was not taken and can try another", async () => {
        mount(fakeWorker({ refuse: "bad_name" }));
        await question();
        fireEvent.click(screen.getByRole("button", { name: "Add my name" }));
        expect((await screen.findByRole("alert")).textContent).toBe("Please choose another name.");
        expect(field()).toBeTruthy();
    });
});

describe("who is not asked", () => {
    it.each([
        ["an account without Pro", { pro: false }, "/"],
        ["someone already on the board", { name: "ada" }, "/"],
        ["anyone while the server has no board", { available: false }, "/"],
        ["anyone in the middle of a level", {}, "/levels/branches/"],
        ["anyone in an exam", {}, "/exam/"],
    ])("%s", async (_who, wall, path) => {
        window.history.replaceState(null, "", path);
        mount(fakeWorker(wall));
        await settle();
        noQuestion();
    });
});

describe("right after buying", () => {
    it("asks inside the thank-you, once, and shows the way to the tutor", async () => {
        window.location.hash = "#mastery-purchase=done";
        let opened = 0;
        const open = () => (opened += 1);
        window.addEventListener("mastery:open-tutor", open);
        const worker = fakeWorker();
        mount(worker, "ada", <ProCheckout onSignIn={() => {}} />);

        const dialog = await screen.findByRole("dialog", {}, { timeout: 4000 });
        await within(dialog).findByRole("heading", { name: "Want to be in the Hall of Fame?" });
        // Not a second time behind the dialog.
        expect(screen.getAllByRole("heading", { name: "Want to be in the Hall of Fame?", hidden: true })).toHaveLength(
            1,
        );
        expect(within(dialog).getByRole("heading", { name: "Your AI tutor" })).toBeTruthy();

        fireEvent.click(within(dialog).getByRole("button", { name: "Try the tutor" }));
        await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
        await waitFor(() => expect(opened).toBe(1));
        noQuestion();
        window.removeEventListener("mastery:open-tutor", open);
    });
});
