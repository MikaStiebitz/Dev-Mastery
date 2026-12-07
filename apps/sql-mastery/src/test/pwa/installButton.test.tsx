import { act, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { InstallAppButton } from "~/components/pwa/InstallAppButton";
import { LanguageProvider } from "~/contexts/LanguageContext";

describe("InstallAppButton", () => {
    it("stays hidden until the browser offers the install prompt, then opens it", async () => {
        render(
            <LanguageProvider>
                <InstallAppButton />
            </LanguageProvider>,
        );
        expect(screen.queryByRole("button", { name: "Install app" })).toBeNull();

        const prompt = vi.fn().mockResolvedValue(undefined);
        const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
            prompt,
            userChoice: Promise.resolve({ outcome: "dismissed" as const }),
        });
        act(() => {
            window.dispatchEvent(event);
        });
        // The browser's own mini-infobar is suppressed; the button is the way in.
        expect(event.defaultPrevented).toBe(true);

        const button = await screen.findByRole("button", { name: "Install app" });
        await act(async () => {
            button.click();
        });
        expect(prompt).toHaveBeenCalledTimes(1);
    });
});
