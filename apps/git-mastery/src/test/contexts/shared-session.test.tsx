import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createSessionStore, GIT_LINKED_TOKEN_KEY } from "@mastery/account/session";

import { AuthProvider, useAuth } from "~/contexts/AuthContext";
import type * as AccountApi from "~/lib/accountApi";
import { ProgressManager } from "~/models/ProgressManager";

/**
 * Under the hub (devmastery.org/git) Git shares one session with the hub and every other app. A
 * session Git has not seen yet still goes through the merge question; a sign-out anywhere ends it here.
 */

const mocks = vi.hoisted(() => ({
    fetchState: vi.fn(),
    logout: vi.fn(),
    sync: vi.fn(),
}));

vi.mock("~/lib/accountApi", async importOriginal => ({
    ...(await importOriginal<typeof AccountApi>()),
    accountsEnabled: () => true,
    fetchState: mocks.fetchState,
    logout: mocks.logout,
    sync: mocks.sync,
}));

let progressManager = new ProgressManager();
vi.mock("~/contexts/GameContext", () => ({
    useGameContext: () => ({ currentStage: "Intro", currentLevel: 1, progressManager }),
}));

const serverState = (completedLevels: Record<string, number[]> = {}): AccountApi.ServerState => ({
    completedLevels,
    currentStage: "Intro",
    currentLevel: 1,
    score: 0,
    coins: 0,
    purchasedItems: [],
    completedMinigames: [],
    minigameScores: {},
    doubleXpUntil: null,
    gitGudActivated: false,
    levelStars: {},
    serverTime: "2026-12-10T12:00:00.000Z",
});

function Controls() {
    const auth = useAuth();
    return (
        <>
            <p>{auth.signedIn ? `Signed in as ${auth.username}` : "Signed out"}</p>
            <p>{auth.pendingMerge ? "Merge asked" : "No merge question"}</p>
            <button onClick={() => void auth.signOut()}>Sign out</button>
            <button onClick={() => void auth.resolveMerge("cancel")}>Not now</button>
            <button onClick={() => void auth.resolveMerge("merge")}>Merge</button>
        </>
    );
}

async function mount() {
    render(
        <AuthProvider>
            <Controls />
        </AuthProvider>,
    );
    await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
    });
}

async function press(name: string) {
    await act(async () => {
        fireEvent.click(screen.getByRole("button", { name }));
    });
}

async function storageEvent(key: string) {
    await act(async () => {
        window.dispatchEvent(new StorageEvent("storage", { key }));
        await new Promise(resolve => setTimeout(resolve, 0));
    });
}

/** What the hub (or any other app) leaves behind when someone signs in there. */
const signInElsewhere = (token = "hub-token", username = "ada") =>
    createSessionStore("dev").write({ token, username, role: "student" });

beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    progressManager = new ProgressManager();
    mocks.fetchState
        .mockReset()
        .mockResolvedValue({ ok: true, username: "ada", role: "student", state: serverState() });
    mocks.logout.mockReset().mockResolvedValue({ ok: true });
    mocks.sync.mockReset().mockResolvedValue({ ok: true, state: serverState(), accepted: [], rejected: [] });
});

afterEach(() => {
    cleanup();
    localStorage.clear();
    sessionStorage.clear();
});

describe("one session for the hub and every app", () => {
    it("is signed in with a session made in the hub, after checking the account's save", async () => {
        signInElsewhere();
        await mount();
        expect(mocks.fetchState).toHaveBeenCalledWith("hub-token");
        expect(screen.getByText("Signed in as ada")).toBeInTheDocument();
        expect(screen.getByText("No merge question")).toBeInTheDocument();
        expect(localStorage.getItem(GIT_LINKED_TOKEN_KEY)).toBe("hub-token");
    });

    it("restores a session it already matched without asking the server again", async () => {
        signInElsewhere();
        localStorage.setItem(GIT_LINKED_TOKEN_KEY, "hub-token");
        await mount();
        expect(mocks.fetchState).not.toHaveBeenCalled();
        expect(screen.getByText("Signed in as ada")).toBeInTheDocument();
    });

    it("still asks how to merge when this device and the account disagree, and 'not now' keeps the hub signed in", async () => {
        progressManager.completeLevel("Intro", 1);
        mocks.fetchState.mockResolvedValue({
            ok: true,
            username: "ada",
            role: "student",
            state: serverState({ Intro: [2] }),
        });
        signInElsewhere();
        await mount();
        expect(screen.getByText("Signed out")).toBeInTheDocument();
        expect(screen.getByText("Merge asked")).toBeInTheDocument();

        await press("Not now");
        expect(screen.getByText("Signed out")).toBeInTheDocument();
        // The hub's session is the hub's: Git declining it does not sign anyone else out.
        expect(createSessionStore("dev").read()?.token).toBe("hub-token");
    });

    it("links the session once the merge is chosen", async () => {
        progressManager.completeLevel("Intro", 1);
        mocks.fetchState.mockResolvedValue({
            ok: true,
            username: "ada",
            role: "student",
            state: serverState({ Intro: [2] }),
        });
        signInElsewhere();
        await mount();
        await press("Merge");
        expect(screen.getByText("Signed in as ada")).toBeInTheDocument();
        expect(localStorage.getItem(GIT_LINKED_TOKEN_KEY)).toBe("hub-token");
        expect(mocks.sync).toHaveBeenCalledWith("hub-token", expect.objectContaining({ imported: true }));
    });

    it("follows a sign-in and a sign-out made in another app while open", async () => {
        await mount();
        expect(screen.getByText("Signed out")).toBeInTheDocument();

        signInElsewhere();
        await storageEvent("dev-mastery-token");
        expect(screen.getByText("Signed in as ada")).toBeInTheDocument();

        createSessionStore("sql").clear();
        await storageEvent("dev-mastery-token");
        expect(screen.getByText("Signed out")).toBeInTheDocument();
    });

    it("signs every app out when signing out here", async () => {
        signInElsewhere();
        localStorage.setItem(GIT_LINKED_TOKEN_KEY, "hub-token");
        await mount();
        await press("Sign out");
        expect(mocks.logout).toHaveBeenCalledWith("hub-token");
        expect(createSessionStore("math").read()).toBeNull();
    });

    it("drops a session the server no longer knows, for every app", async () => {
        mocks.fetchState.mockResolvedValue({ ok: false, code: "unauthorized", status: 401, retryable: false });
        signInElsewhere();
        await mount();
        expect(screen.getByText("Signed out")).toBeInTheDocument();
        expect(createSessionStore("dev").read()).toBeNull();
    });

    it("keeps a session it could not check yet (offline) for the other apps", async () => {
        mocks.fetchState.mockResolvedValue({ ok: false, code: "network_error", status: 0, retryable: true });
        signInElsewhere();
        await mount();
        expect(screen.getByText("Signed out")).toBeInTheDocument();
        expect(createSessionStore("dev").read()?.token).toBe("hub-token");

        mocks.fetchState.mockResolvedValue({ ok: true, username: "ada", role: "student", state: serverState() });
        await act(async () => {
            window.dispatchEvent(new Event("online"));
            await new Promise(resolve => setTimeout(resolve, 0));
        });
        expect(screen.getByText("Signed in as ada")).toBeInTheDocument();
    });
});
