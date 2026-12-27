import { Button } from "@mastery/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@mastery/ui/dialog";
import { Menu, MenuItem, MenuLabel } from "@mastery/ui/menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@mastery/ui/tabs";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

/** @mastery/ui has no test runner of its own; its primitives are checked here, next to the bar that uses them. */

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
    afterEach(() => vi.restoreAllMocks());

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

    it("moves a panel that would leave the screen back in, on either side", () => {
        vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(375);
        const rect = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect");
        const shiftAt = (left: number, right: number) => {
            rect.mockReturnValue({ left, right } as DOMRect);
            const { unmount } = menu();
            fireEvent.click(screen.getByRole("button", { name: "More" }));
            const { translate } = screen.getByRole("menu").style;
            unmount();
            return translate;
        };
        expect(shiftAt(-42, 166)).toBe("50px");
        expect(shiftAt(200, 408)).toBe("-41px");
        expect(shiftAt(16, 224)).toBe("");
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

describe("Button", () => {
    it("lets a long label wrap, and a caller's height replace the size's own", () => {
        render(
            <>
                <Button>Continuar aprendiendo</Button>
                <Button className="h-8">Klein</Button>
                <Button className="h-auto">Frei</Button>
            </>,
        );
        const classes = (name: string) => screen.getByRole("button", { name }).className.split(" ");
        expect(classes("Continuar aprendiendo")).toEqual(expect.arrayContaining(["min-h-11", "max-w-full"]));
        expect(classes("Continuar aprendiendo")).not.toContain("whitespace-nowrap");
        expect(classes("Klein")).toContain("h-8");
        expect(classes("Klein")).not.toContain("min-h-11");
        expect(classes("Frei")).not.toContain("min-h-11");
    });
});

describe("DialogContent", () => {
    afterEach(() => {
        document.documentElement.lang = "";
    });

    const dialog = (closeLabel?: string) =>
        render(
            <Dialog open>
                <DialogContent closeLabel={closeLabel} aria-describedby={undefined}>
                    <DialogTitle>Titel</DialogTitle>
                </DialogContent>
            </Dialog>,
        );

    it("names its close button in the language of the page", () => {
        document.documentElement.lang = "de";
        dialog();
        expect(screen.getByRole("button", { name: "Schließen" })).toBeInTheDocument();
    });

    it("takes the caller's name for it first", () => {
        dialog("Decide later");
        expect(screen.getByRole("button", { name: "Decide later" })).toBeInTheDocument();
    });
});
