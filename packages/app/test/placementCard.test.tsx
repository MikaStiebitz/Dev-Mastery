import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { createProgressStore } from "../src/store";
import { PlacementCard } from "../src/ui/PlacementCard";
import { demoApp } from "./fixture";

describe("PlacementCard", () => {
    it("asks the questions, recommends a tier and opens the courses on the way", () => {
        const store = createProgressStore(demoApp);
        render(<PlacementCard store={store} language="en" levelHref={id => `/levels/${id}/`} />);
        fireEvent.click(screen.getByRole("button", { name: "Daily" }));
        fireEvent.click(screen.getByRole("button", { name: "Yes" }));
        expect(screen.getByText("We suggest the Pro course.")).toBeInTheDocument();
        const start = screen.getByRole("link", { name: /Start Orchestration/ });
        expect(start).toHaveAttribute("href", "/levels/orch-1/");
        fireEvent.click(start);
        expect(store.read().placement?.tier).toBe("pro");
        expect(store.read().openedCourses).toEqual(["flows", "orchestra"]);
        // Answered once: it does not come back.
        expect(screen.queryByText("Where do you want to start?")).toBeNull();
    });

    it("can be hidden, which counts as an answer", () => {
        const store = createProgressStore(demoApp);
        render(<PlacementCard store={store} language="de" levelHref={id => id} />);
        fireEvent.click(screen.getByRole("button", { name: "Frage ausblenden" }));
        expect(store.read().placement?.tier).toBeNull();
    });
});
