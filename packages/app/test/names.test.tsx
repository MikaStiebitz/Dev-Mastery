import { render } from "@testing-library/react";
import { expect, it } from "vitest";

import { Names } from "../src/ui/Names";

const html = (text: string, language: string) => render(<Names text={text} language={language} />).container.innerHTML;

it("keeps the i of a name in a Turkish heading, whose letters all become capitals", () => {
    expect(html("SQLite nasıl arar?", "tr")).toBe('<span lang="en">SQLite</span> nasıl arar?');
    expect(html("calc(), min() ve max()", "tr")).toBe(
        '<span lang="en">calc()</span>, <span lang="en">min()</span> ve <span lang="en">max()</span>',
    );
    expect(html("Bağlam yöneticileri (with)", "tr")).toBe('Bağlam yöneticileri (<span lang="en">with</span>)');
    expect(html("İki tabloyu birleştir", "tr")).toBe("İki tabloyu birleştir");
    expect(html("Wie sucht SQLite?", "de")).toBe("Wie sucht SQLite?");
});
