import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PresetsPage } from "~/components/presets/PresetsPage";
import { PRESETS } from "~/content/presets";
import { LanguageProvider } from "~/contexts/LanguageContext";

const access = vi.hoisted(() => ({ state: "locked" as "locked" | "open" }));

vi.mock("@mastery/account/Pro", () => ({
    useProLock: () => access.state,
    ProGate: ({ children }: { children: ReactNode }) => (access.state === "open" ? <>{children}</> : <p>PRO LOCK</p>),
    ProBadge: () => <span>Pro</span>,
    proPageHref: () => "/pro",
}));
vi.mock("~/components/layout/PageLayout", () => ({
    PageLayout: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}));

afterEach(cleanup);

const renderPage = () =>
    render(
        <LanguageProvider>
            <PresetsPage />
        </LanguageProvider>,
    );
const card = (id: string) => document.getElementById(`preset-${id}`);
const generated = () => screen.queryByRole("list", { name: /Your files/ });

describe("PresetsPage without Pro", () => {
    it("shows the free files and only the description of the Pro ones", () => {
        access.state = "locked";
        renderPage();
        for (const preset of PRESETS) {
            const element = card(preset.id)!;
            expect(element, preset.id).not.toBeNull();
            expect(element.querySelector("pre") !== null, preset.id).toBe(preset.free === true);
            expect(within(element).queryByRole("link", { name: "Unlock with Pro" }) !== null, preset.id).toBe(
                preset.free !== true,
            );
        }
        expect(screen.getByText("PRO LOCK")).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Download zip" })).toBeNull();
    });
});

describe("PresetsPage with Pro", () => {
    it("shows every file and builds a bundle for the chosen stack and tool", () => {
        access.state = "open";
        renderPage();
        for (const preset of PRESETS) expect(card(preset.id)!.querySelector("pre"), preset.id).not.toBeNull();

        expect(generated()!.textContent).toContain("CLAUDE.md");
        expect(generated()!.textContent).toContain("# Next.js app");

        fireEvent.click(screen.getByRole("button", { name: "Rust" }));
        expect(generated()!.textContent).toContain("# Rust project");

        fireEvent.click(screen.getByRole("button", { name: "Codex" }));
        expect(generated()!.textContent).toContain("AGENTS.md");
        expect(generated()!.textContent).toContain(".codex/config.toml");
        expect(generated()!.textContent).not.toContain(".claude/");
        expect(card("agent-reviewer")).toBeNull();
        expect(screen.getByRole("button", { name: "Download zip" })).toBeInTheDocument();
    });

    it("leaves an extra out of the bundle when it is unticked", () => {
        access.state = "open";
        renderPage();
        const box = screen.getByRole("checkbox", { name: "MCP: current library docs (Context7)" });
        expect(box).toBeChecked();
        expect(generated()!.textContent).toContain(".mcp.json");
        fireEvent.click(box);
        expect(generated()!.textContent).not.toContain(".mcp.json");
    });
});
