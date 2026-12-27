import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { usePlainCopy } from "../src/usePlainCopy";

function Page({ language, text }: { language: string; text: string }) {
    usePlainCopy(language);
    return <p>{text}</p>;
}

function copied(language: string, text: string) {
    const { unmount } = render(<Page language={language} text={text} />);
    const paragraph = screen.getByText(/V/);
    document.getSelection()!.selectAllChildren(paragraph);
    const setData = vi.fn();
    const event = createEvent.copy(paragraph, { clipboardData: { setData } });
    fireEvent(paragraph, event);
    unmount();
    return { data: setData.mock.calls, own: event.defaultPrevented };
}

it("copies a selection without the marks, and leaves every other copy to the browser", () => {
    expect(copied("fa", "منبع \u20665 V\u2069 را")).toEqual({ data: [["text/plain", "منبع 5 V را"]], own: true });
    expect(copied("fa", "منبع V را")).toEqual({ data: [], own: false });
    expect(copied("de", "5 V")).toEqual({ data: [], own: false });
});
