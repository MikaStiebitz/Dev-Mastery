import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { MASTERY_APPS } from "../src/registry";
import { AppSwitcher } from "../src/ui/AppSwitcher";
import { HubLink } from "../src/ui/HubLink";

describe("AppSwitcher", () => {
    it("opens a labelled list: the hub, the live apps, and the announced ones without links", () => {
        // Every app is live by now, so announce one by hand: the slot must stay a plain, disabled row.
        const apps = MASTERY_APPS.map(app => (app.id === "api" ? { ...app, status: "soon" as const } : app));
        render(<AppSwitcher current="git" language="de" hubUrl="/" apps={apps} />);
        const button = screen.getByRole("button", { name: "App wechseln" });
        expect(button).toHaveAttribute("aria-expanded", "false");
        fireEvent.click(button);
        expect(button).toHaveAttribute("aria-expanded", "true");
        expect(screen.getByRole("menuitem", { name: /Dev-Mastery-Hub/ })).toHaveAttribute("href", "/");
        const git = screen.getByRole("menuitem", { name: /Git Mastery/ });
        expect(git).toHaveAttribute("aria-current", "page");
        expect(screen.getByRole("menuitem", { name: /SQL Mastery/ })).toHaveAttribute("href", "/sql/");
        const announced = screen.getByRole("menuitem", { name: /API Mastery/ });
        expect(announced).toHaveAttribute("aria-disabled", "true");
        expect(announced).not.toHaveAttribute("href");
        expect(screen.queryByText(/Regex/)).toBeNull();
    });

    it("closes on Escape and returns focus to the button", () => {
        render(<AppSwitcher current="sql" language="en" />);
        const button = screen.getByRole("button", { name: "Switch app" });
        fireEvent.click(button);
        expect(screen.getByRole("menuitem", { name: /Dev Mastery hub/ })).toHaveAttribute("href", "https://devmastery.org/");
        fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });
        expect(screen.queryByRole("menu")).toBeNull();
        expect(document.activeElement).toBe(button);
    });

    it("uses an explicit address for an app when the build sets one", () => {
        render(<AppSwitcher current="git" language="en" overrides={{ sql: "http://localhost:3001" }} />);
        fireEvent.click(screen.getByRole("button", { name: "Switch app" }));
        expect(screen.getByRole("menuitem", { name: /SQL Mastery/ })).toHaveAttribute("href", "http://localhost:3001");
    });
});

describe("HubLink", () => {
    it("goes to the public hub from a standalone build", () => {
        render(<HubLink language="en" hubUrl="" />);
        expect(screen.getByRole("link", { name: /All apps/ })).toHaveAttribute("href", "https://devmastery.org/");
    });
});
