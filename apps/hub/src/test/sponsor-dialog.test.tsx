import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { SponsorDialog } from "~/components/support/SponsorDialog";
import { LanguageProvider } from "~/contexts/LanguageContext";

afterEach(() => localStorage.clear());

describe("the sponsor dialog with the keyboard", () => {
    it("starts on the first way to give and moves into the code field when it opens", async () => {
        localStorage.setItem("dev-mastery-language", "en");
        localStorage.setItem("dev-mastery-language-explicit", "1");
        await act(async () => {
            render(
                <LanguageProvider>
                    <SponsorDialog open onOpenChange={() => {}} />
                </LanguageProvider>,
            );
        });
        // Not "I already support" at the very bottom.
        expect(document.activeElement).toBe(screen.getByRole("link", { name: "GitHub Sponsors" }));

        fireEvent.click(screen.getByRole("button", { name: "I already support: enter my code" }));
        expect(document.activeElement).toBe(screen.getByLabelText("Your supporter code"));
    });
});
