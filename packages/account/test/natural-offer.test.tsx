import { act, fireEvent, render, screen } from "@testing-library/react";
import { useSyncExternalStore } from "react";
import { beforeEach, expect, it, vi } from "vitest";

import { aiStringsEn } from "../src/aiStrings/en";
import type { AiTranslate } from "../src/aiStrings";
import { NaturalVoiceOffer } from "../src/ui/ai/NaturalVoice";
import type { NaturalVoiceState } from "../src/voice/naturalVoice";
import { resetVoiceSettingsForTests, voiceSettings } from "../src/voice/settings";

/** The question whether to download the natural voice: when it is asked, and what a yes and a no do. */

const voice = vi.hoisted(() => ({
    state: { phase: "unknown" } as unknown,
    listeners: new Set<() => void>(),
    set(next: unknown) {
        this.state = next;
        for (const listener of this.listeners) listener();
    },
    check: vi.fn(),
    install: vi.fn(),
}));

vi.mock("../src/voice/naturalVoice", async original => {
    const model = {
        check: voice.check,
        install: voice.install,
        useState: () =>
            useSyncExternalStore(
                listener => {
                    voice.listeners.add(listener);
                    return () => voice.listeners.delete(listener);
                },
                () => voice.state,
            ),
    };
    return { ...(await original<object>()), supertonic: model, kokoro: { ...model } };
});

const BYTES = 160e6;
const t: AiTranslate = (key, values) =>
    aiStringsEn[key].replace(/\{(\w+)\}/g, (_, name: string) => String(values?.[name] ?? ""));
const show = (language = "de") => render(<NaturalVoiceOffer language={language} t={t} />);
const title = () => screen.queryByRole("heading")?.textContent;

beforeEach(() => {
    window.localStorage.clear();
    resetVoiceSettingsForTests();
    voice.state = { phase: "unknown" };
    voice.check.mockReset().mockImplementation(async () => voice.set({ phase: "absent", bytes: BYTES }));
    voice.install.mockReset();
});

it("asks first, shows the download, and switches the voice when it is there", async () => {
    let done!: (state: NaturalVoiceState) => void;
    voice.install.mockImplementation(() => {
        voice.set({ phase: "downloading", loaded: BYTES / 4, bytes: BYTES });
        return new Promise(resolve => (done = resolve));
    });
    show();
    await act(async () => {});
    expect(title()).toBe(aiStringsEn.offerTitle);
    expect(voice.install).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Download once (160 MB)" }));
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("25");
    expect(voiceSettings().engine).toBe("browser");

    const ready = { phase: "ready", bytes: BYTES } as const;
    await act(async () => {
        voice.set(ready);
        done(ready);
    });
    expect(title()).toBe(aiStringsEn.offerReady);
    expect(voiceSettings().engine).toBe("natural");
});

it("takes a no for an answer, also the next time", async () => {
    const { unmount } = show();
    await act(async () => {});
    fireEvent.click(screen.getByRole("button", { name: "No thanks" }));
    expect(title()).toBeUndefined();
    unmount();
    resetVoiceSettingsForTests();
    show();
    await act(async () => {});
    expect(title()).toBeUndefined();
});

it("stays away where the voice cannot help", async () => {
    show("fa");
    await act(async () => {});
    expect(voice.check).not.toHaveBeenCalled();
    voice.check.mockImplementation(async () => voice.set({ phase: "unsupported" }));
    show("de");
    await act(async () => {});
    expect(title()).toBeUndefined();
});

it("says what went wrong and lets the learner try again", async () => {
    voice.install.mockImplementation(async () => {
        voice.set({ phase: "failed", error: "network" });
        return voice.state;
    });
    show();
    await act(async () => {});
    await act(async () => fireEvent.click(screen.getByRole("button", { name: /Download once/ })));
    expect(screen.getByText(aiStringsEn.naturalErrorNetwork)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(voice.install).toHaveBeenCalledTimes(2);
});

it.each(["en-US", "zh"])("offers Kokoro for %s and activates it only after installation", async language => {
    voice.install.mockResolvedValue({ phase: "ready", bytes: 193e6 });
    show(language);
    expect(screen.getByText(/Kokoro/)).toBeTruthy();
    expect(voiceSettings().engine).toBe("browser");
    await act(async () => fireEvent.click(screen.getByRole("button", { name: /Download once/ })));
    expect(voiceSettings().engine).toBe("kokoro");
});
