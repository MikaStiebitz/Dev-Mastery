import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { APP_CATEGORIES, groupAppsByCategory, LIVE_APPS, MASTERY_APPS } from "../src/registry";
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

describe("AppSwitcher categories", () => {
    it("lists the apps under their category headings, every app once", () => {
        render(<AppSwitcher current="git" language="de" hubUrl="/" />);
        fireEvent.click(screen.getByRole("button", { name: "App wechseln" }));
        const groups = screen.getAllByRole("group");
        expect(groups.map(group => group.getAttribute("aria-label"))).toEqual([
            "Tools & Infrastruktur",
            "Programmieren & KI",
            "Web & Daten",
            "Wissenschaft & Technik",
        ]);
        const names = groups.flatMap(group => within(group).getAllByRole("menuitem").map(item => item.textContent ?? ""));
        expect(names).toHaveLength(LIVE_APPS.length);
        for (const app of LIVE_APPS) expect(names.filter(text => text.includes(app.name))).toHaveLength(1);
        expect(within(groups[0]!).getByRole("menuitem", { name: /Git Mastery/ })).toBeInTheDocument();
        expect(within(groups[2]!).getByRole("menuitem", { name: /SQL Mastery/ })).toBeInTheDocument();
    });
});

describe("registry categories", () => {
    it("puts every app into a known category and leaves no category empty", () => {
        const known = new Set(APP_CATEGORIES.map(category => category.id));
        for (const app of MASTERY_APPS) expect(known.has(app.category)).toBe(true);
        for (const group of groupAppsByCategory(MASTERY_APPS)) expect(group.apps.length).toBeGreaterThan(0);
        expect(groupAppsByCategory(MASTERY_APPS).flatMap(group => group.apps)).toHaveLength(MASTERY_APPS.length);
        for (const category of APP_CATEGORIES) expect(category.label.en && category.label.de).toBeTruthy();
    });
});
