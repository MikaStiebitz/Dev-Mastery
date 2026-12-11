import { Menu, MenuItem, MenuLabel } from "@mastery/ui/menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@mastery/ui/tabs";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

/** @mastery/ui has no test runner of its own; its menu and tabs are checked here, next to the bar that uses them. */

function menu() {
    return render(
        <Menu trigger="More" align="end">
            <MenuLabel>Learn</MenuLabel>
            <MenuItem>Courses</MenuItem>
            <MenuItem>Cheat sheet</MenuItem>
            <MenuItem disabled>Certificates</MenuItem>
            <MenuItem>Achievements</MenuItem>
        </Menu>,
    );
}

describe("Menu", () => {
    it("closes on Escape from the button and from the page, and hands the focus back", () => {
        menu();
        const button = screen.getByRole("button", { name: "More" });
        fireEvent.click(button);
        button.focus();
        fireEvent.keyDown(button, { key: "Escape" });
        expect(screen.queryByRole("menu")).toBeNull();
        expect(document.activeElement).toBe(button);

        // A click on a heading in the panel leaves the focus on the page.
        fireEvent.click(button);
        (document.activeElement as HTMLElement).blur();
        fireEvent.keyDown(document.body, { key: "Escape" });
        expect(screen.queryByRole("menu")).toBeNull();
        expect(document.activeElement).toBe(button);
    });

    it("leaves Escape alone while the focus is somewhere else on the page", () => {
        render(
            <>
                <input aria-label="Search" />
                <Menu trigger="More">
                    <MenuItem>Courses</MenuItem>
                </Menu>
            </>,
        );
        fireEvent.click(screen.getByRole("button", { name: "More" }));
        const input = screen.getByRole("textbox", { name: "Search" });
        input.focus();
        fireEvent.keyDown(input, { key: "Escape" });
        expect(screen.getByRole("menu")).toBeInTheDocument();
    });

    it("jumps to the next entry that starts with a typed letter, skipping disabled ones", () => {
        menu();
        fireEvent.click(screen.getByRole("button", { name: "More" }));
        const panel = screen.getByRole("menu");
        expect(document.activeElement).toHaveTextContent("Courses");
        fireEvent.keyDown(panel, { key: "c" });
        expect(document.activeElement).toHaveTextContent("Cheat sheet");
        // "Certificates" is disabled, so the next "c" wraps to "Courses".
        fireEvent.keyDown(panel, { key: "C" });
        expect(document.activeElement).toHaveTextContent("Courses");
        fireEvent.keyDown(panel, { key: "a" });
        expect(document.activeElement).toHaveTextContent("Achievements");
        fireEvent.keyDown(panel, { key: "x" });
        expect(document.activeElement).toHaveTextContent("Achievements");
    });
});

function tabs() {
    return render(
        <Tabs defaultValue="signIn">
            <TabsList aria-label="Account">
                <TabsTrigger value="signIn">Sign in</TabsTrigger>
                <TabsTrigger value="register">Create account</TabsTrigger>
                <TabsTrigger value="off" disabled>
                    Off
                </TabsTrigger>
            </TabsList>
            <TabsContent value="signIn">Sign-in form</TabsContent>
            <TabsContent value="register">Register form</TabsContent>
        </Tabs>,
    );
}

describe("Tabs", () => {
    it("says which tab is selected and names the panel after it", () => {
        tabs();
        expect(screen.getByRole("tablist", { name: "Account" })).toBeInTheDocument();
        const signIn = screen.getByRole("tab", { name: "Sign in" });
        const register = screen.getByRole("tab", { name: "Create account" });
        expect(signIn).toHaveAttribute("aria-selected", "true");
        expect(register).toHaveAttribute("aria-selected", "false");
        expect(signIn).toHaveAttribute("tabindex", "0");
        expect(register).toHaveAttribute("tabindex", "-1");
        const panel = screen.getByRole("tabpanel", { name: "Sign in" });
        expect(panel).toHaveTextContent("Sign-in form");
        expect(signIn).toHaveAttribute("aria-controls", panel.id);

        fireEvent.click(register);
        expect(register).toHaveAttribute("aria-selected", "true");
        expect(screen.getByRole("tabpanel", { name: "Create account" })).toHaveTextContent("Register form");
    });

    it("moves and selects with the arrow keys, Home and End, past a disabled tab", () => {
        tabs();
        const list = screen.getByRole("tablist");
        const signIn = screen.getByRole("tab", { name: "Sign in" });
        const register = screen.getByRole("tab", { name: "Create account" });
        signIn.focus();
        fireEvent.keyDown(list, { key: "ArrowRight" });
        expect(document.activeElement).toBe(register);
        expect(register).toHaveAttribute("aria-selected", "true");
        // "Off" is disabled: the next one wraps around to the first.
        fireEvent.keyDown(list, { key: "ArrowRight" });
        expect(document.activeElement).toBe(signIn);
        fireEvent.keyDown(list, { key: "End" });
        expect(document.activeElement).toBe(register);
        fireEvent.keyDown(list, { key: "Home" });
        expect(signIn).toHaveAttribute("aria-selected", "true");
    });

    it("lets a caller that wires its own semantics keep them", () => {
        render(
            <Tabs defaultValue="a">
                <TabsList role="group" aria-label="Views">
                    <TabsTrigger value="a" role="button" id="own" tabIndex={0} aria-selected={undefined}>
                        A
                    </TabsTrigger>
                </TabsList>
                <TabsContent value="a" id="own-panel" aria-labelledby="own">
                    Panel
                </TabsContent>
            </Tabs>,
        );
        expect(screen.getByRole("group", { name: "Views" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "A" })).toHaveAttribute("id", "own");
        expect(screen.getByRole("tabpanel", { name: "A" })).toHaveAttribute("id", "own-panel");
    });
});
