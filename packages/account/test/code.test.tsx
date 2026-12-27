import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { createAiTranslator } from "../src/aiStrings";
import { highlight } from "../src/code/highlight";
import { detectCode, looksLikeCode, SNIPPET_LINES, snippetSize, splitCode, withSnippet } from "../src/code/snippet";
import { AiMarkdown } from "../src/ui/AiAssistant";

/** Pieces of code in the tutor's chat: telling them from text, their colours, and copying them. */

const SAMPLES: Record<string, string> = {
    python: 'def hi(name="Ada"):\n    # says hi\n    return f"Hi {name}" * 2\n',
    javascript: "const a = async () => {\n  // it's `fine`\n  await fetch(`/x/${id}`);\n};",
    typescript: "interface User {\n  id: number;\n  name?: string;\n}",
    rust: 'fn main() {\n    let s: &\'static str = "x";\n    println!("{s}");\n}',
    sql: "SELECT name, COUNT(*)\nFROM users -- all\nWHERE city = 'Köln'\nGROUP BY name;",
    bash: "git switch -c feature # new\ngit push --set-upstream origin feature",
    html: '<div class="box">\n  <!-- hi -->\n  <a href="/x">Go</a>\n</div>',
    css: ".box > a:hover {\n  color: #ff00aa;\n  margin: 0 1.5rem;\n}",
    json: '{\n  "name": "ada",\n  "age": 36,\n  "ok": true\n}',
    yaml: "on:\n  push:\n    branches: [main] # only",
    java: 'public class A {\n  public static void main(String[] a) { System.out.println("x"); }\n}',
    go: "package main\nfunc main() { x := 1 }",
};

describe("colours", () => {
    it.each(Object.entries(SAMPLES))("%s: recognised, coloured, and not a character lost", (language, code) => {
        expect(detectCode(code)).toBe(language);
        expect(looksLikeCode(code)).toBe(true);
        expect(highlight(code, language).length).toBeGreaterThan(3);
        // Also at every point while it is still being written.
        for (let end = 0; end <= code.length; end += 1) {
            const part = code.slice(0, end);
            expect(
                highlight(part, language)
                    .map(({ text }) => text)
                    .join(""),
            ).toBe(part);
        }
    });

    it("knows what is what", () => {
        const kinds = (code: string, language: string) =>
            Object.fromEntries(highlight(code, language).map(({ text, kind }) => [text.trim(), kind]));
        expect(kinds('return len("a#b") # why', "py")).toMatchObject({
            return: "keyword",
            len: "name",
            '"a#b"': "string",
            "# why": "comment",
        });
        expect(kinds("select 1", "sql")).toMatchObject({ select: "keyword", "1": "number" });
        expect(kinds('{"a": "b"}', "json")).toMatchObject({ '"a"': "name", '"b"': "string" });
        expect(highlight("a b", "brainfuck")).toEqual([{ text: "a b", kind: "plain" }]);
    });

    it("stays quick with the most that may be typed", () => {
        const start = performance.now();
        for (const text of [
            '"'.repeat(20_000),
            "/*".repeat(10_000),
            "`\\".repeat(10_000),
            "a ".repeat(10_000),
            "<a ".repeat(6_000),
        ])
            for (const language of Object.keys(SAMPLES)) {
                highlight(text, language);
                detectCode(text);
            }
        expect(performance.now() - start).toBeLessThan(4000);
    });
});

describe("text and code", () => {
    it("takes a message apart and keeps what is still being written", () => {
        expect(splitCode("Look:\n```js\nlet a;\n```\nOk?")).toEqual([
            { type: "text", text: "Look:", language: "" },
            { type: "code", text: "let a;", language: "js" },
            { type: "text", text: "Ok?", language: "" },
        ]);
        expect(splitCode("What is it? ```python\nx = 1```")).toEqual([
            { type: "text", text: "What is it? ", language: "" },
            { type: "code", text: "x = 1", language: "python" },
        ]);
        expect(splitCode("```\nhalf")).toEqual([{ type: "code", text: "half", language: "" }]);
        expect(splitCode("Use ``` to open a block.").map(({ type }) => type)).toEqual(["text"]);
    });

    it("sends a snippet as one block, whatever is in it", () => {
        const sent = withSnippet("Why?", 'x = """\n```js\n"""\nprint(x)\n\n');
        expect(splitCode(sent).map(({ type }) => type)).toEqual(["text", "code"]);
        expect(sent.startsWith("Why?\n\n```python\n")).toBe(true);
    });

    it("does not take what people write for code", () => {
        for (const text of [
            "print(x)",
            "I tried it twice.\nIt still does not work, why?",
            "Hallo,\n\nich habe eine Frage: wie geht das?\nDanke!",
            "- erst das\n- dann das",
        ])
            expect(looksLikeCode(text), text).toBe(false);
        expect(looksLikeCode("Traceback (most recent call last):\n  File x\nKeyError: 'a'")).toBe(true);
    });

    it("counts lines", () => {
        expect(snippetSize("  \n")).toEqual({ lines: 0, tooLong: false });
        expect(snippetSize("a\n".repeat(SNIPPET_LINES))).toEqual({ lines: SNIPPET_LINES, tooLong: false });
        expect(snippetSize("a\n".repeat(SNIPPET_LINES + 1)).tooLong).toBe(true);
        expect(snippetSize("a".repeat(4001)).tooLong).toBe(true);
    });
});

it("shows code with its language and copies exactly it", async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal("navigator", { ...window.navigator, clipboard: { writeText } });
    const t = createAiTranslator("en");
    const { container } = render(<AiMarkdown t={t} text={"So:\n```py\nif x < 1:\n    print(x)\n```\nOk?"} />);
    expect(container.querySelector("pre")?.textContent).toBe("if x < 1:\n    print(x)");
    expect(screen.getByText("Python")).toBeTruthy();
    await act(async () => void fireEvent.click(screen.getByRole("button", { name: "Copy" })));
    expect(writeText).toHaveBeenCalledWith("if x < 1:\n    print(x)");
    expect(screen.getByRole("button", { name: "Copied" })).toBeTruthy();
    vi.unstubAllGlobals();
});
