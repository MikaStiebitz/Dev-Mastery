import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { NavTip } from "../src/ui/NavTip";

function tip() {
    return screen.getByText("Switch app");
}

describe("NavTip", () => {
    it("hides on Escape while its control has the focus, until the focus moves on", () => {
        render(
            <>
                <NavTip label="Switch app">
                    <button type="button" aria-label="Switch app" />
                </NavTip>
                <button type="button">Elsewhere</button>
            </>,
        );
        const button = screen.getByRole("button", { name: "Switch app" });
        button.focus();
        expect(tip()).not.toHaveClass("hidden");
        fireEvent.keyDown(button, { key: "Escape" });
        expect(tip()).toHaveClass("hidden");

        const elsewhere = screen.getByRole("button", { name: "Elsewhere" });
        fireEvent.blur(button, { relatedTarget: elsewhere });
        expect(tip()).not.toHaveClass("hidden");
    });

    it("hides on Escape while hovered, until the pointer leaves", () => {
        const { container } = render(
            <NavTip label="Switch app">
                <button type="button" aria-label="Switch app" />
            </NavTip>,
        );
        const wrapper = container.firstElementChild!;
        fireEvent.pointerEnter(wrapper);
        fireEvent.keyDown(document.body, { key: "Escape" });
        expect(tip()).toHaveClass("hidden");
        fireEvent.pointerLeave(wrapper);
        expect(tip()).not.toHaveClass("hidden");
    });
});
