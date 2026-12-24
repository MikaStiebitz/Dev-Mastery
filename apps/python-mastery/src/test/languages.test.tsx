import { isolateHistory, undo, undoDepth } from "@codemirror/commands";
import { EditorView } from "@codemirror/view";
import { L, m, registerCatalog, textId } from "@mastery/i18n/text";
import { loadCatalogs } from "@mastery/i18n/testing";
import { act, render, renderHook, screen } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import CodeEditor from "~/components/CodeEditor";
import { errorHint, ErrorReport, errorText } from "~/components/Console";
import { RichText } from "~/components/RichText";
import { programText } from "~/content/program";
import { LanguageProvider, useI18n, type Translate } from "~/contexts/LanguageContext";
import { rightToLeftComment } from "~/lib/comment";
import { inputLines, typedExpression, useDraft } from "~/lib/drafts";
import { LANGUAGES } from "~/lib/languages";
import { catalogs } from "~/locales";
import { de } from "~/translations/de";
import { en, type TranslationKey } from "~/translations/en";

const DRAFT = "python-mastery-draft:level:x";

describe("a draft", () => {
    const open = () =>
        renderHook(({ starter }) => useDraft("level:x", starter), { initialProps: { starter: "# English\n" } });

    beforeEach(() => localStorage.clear());

    it("follows the language while the starter is untouched", () => {
        const { result, rerender } = open();
        rerender({ starter: "# Deutsch\n" });
        expect(result.current.code).toBe("# Deutsch\n");
        expect(localStorage.getItem(DRAFT)).toBeNull();
    });

    it("keeps the learner's code when the starter changes its language, stored or being typed", () => {
        localStorage.setItem(DRAFT, "print(1)\n");
        const { result, rerender } = open();
        expect(result.current.code).toBe("print(1)\n");
        rerender({ starter: "# Deutsch\n" });
        expect(result.current.code).toBe("print(1)\n");

        act(() => result.current.setCode("print(2)\n"));
        rerender({ starter: "# Español\n" });
        expect(result.current.code).toBe("print(2)\n");
        expect(localStorage.getItem(DRAFT)).toBe("print(2)\n");
    });

    it("keeps the code where storage is blocked, too", () => {
        const { result, rerender } = open();
        const blocked = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
            throw new Error("blocked");
        });
        act(() => result.current.setCode("print(3)\n"));
        rerender({ starter: "# Deutsch\n" });
        blocked.mockRestore();
        expect(result.current.code).toBe("print(3)\n");
    });

    it("goes back to the starter of the current language on reset", () => {
        const { result, rerender } = open();
        act(() => result.current.setCode("print(4)\n"));
        rerender({ starter: "# Deutsch\n" });
        act(() => result.current.reset());
        expect(result.current.code).toBe("# Deutsch\n");
        expect(localStorage.getItem(DRAFT)).toBeNull();
    });
});

describe("the editor's undo", () => {
    const starters: Partial<Record<string, string>> = { en: "# English\n", de: "# Deutsch\n" };

    function Exercise() {
        const { language, setLanguage } = useI18n();
        const { code, setCode, reset } = useDraft("level:x", starters[language]!);
        return (
            <>
                <CodeEditor value={code} onChange={setCode} label="Code" />
                <button onClick={() => setLanguage("de")}>Deutsch</button>
                <button onClick={reset}>Reset</button>
            </>
        );
    }
    const open = () => {
        localStorage.setItem("python-mastery-language", "en");
        const { container } = render(<Exercise />, { wrapper: LanguageProvider });
        const view = EditorView.findFromDOM(container.querySelector<HTMLElement>(".cm-editor")!)!;
        return { view, text: () => view.state.doc.toString(), press: (name: string) => screen.getByText(name).click() };
    };
    const type = (view: EditorView, insert: string) =>
        act(() =>
            view.dispatch({
                changes: { from: view.state.doc.length, insert },
                // A step of its own, also when the next one follows at once.
                annotations: isolateHistory.of("full"),
            }),
        );

    beforeEach(() => localStorage.clear());

    it("does not bring back the starter of the language before", () => {
        const { view, text, press } = open();
        act(() => press("Deutsch"));
        expect(text()).toBe("# Deutsch\n");
        expect(undoDepth(view.state)).toBe(0);

        type(view, "print(1)");
        expect(localStorage.getItem(DRAFT)).toBe("# Deutsch\nprint(1)");
        act(() => void undo(view));
        act(() => void undo(view));
        expect(text()).toBe("# Deutsch\n");
        expect(localStorage.getItem(DRAFT)).toBeNull();
    });

    it("still brings the learner's code back after a reset", () => {
        const { view, text, press } = open();
        type(view, "print(1)");
        act(() => press("Reset"));
        expect(text()).toBe("# English\n");
        expect(localStorage.getItem(DRAFT)).toBeNull();
        act(() => void undo(view));
        expect(text()).toBe("# English\nprint(1)");
        expect(localStorage.getItem(DRAFT)).toBe("# English\nprint(1)");
    });
});

describe("what a learner types", () => {
    it("reaches Python with its own digits, while words stay as typed", () => {
        expect(inputLines("۱۲\n٣٫٥\n१२.५\n−۴\nمیز ۳\n")).toEqual(["12", "3.5", "12.5", "-4", "میز ۳"]);
    });

    it("may use the digits and commas of another keyboard in the expression, not in its strings", () => {
        expect(typedExpression("bigger(۳، −۷)")).toBe("bigger(3, -7)");
        expect(typedExpression("tag('a، ۳', \"b −\")")).toBe("tag('a، ۳', \"b −\")");
    });
});

describe("a program with texts in it", () => {
    const prompt = L("Your `name`?", "Dein `Name`?");
    const program = m`# ${L("Say hello.", "Grüße.")}\nname = input("${prompt} ")\n`;

    it("puts the words of the language into fixed code", () => {
        expect(programText(program, "en")).toBe('# Say hello.\nname = input("Your name? ")\n');
        expect(programText(program, "de")).toBe('# Grüße.\nname = input("Dein Name? ")\n');
        expect(programText("x = 1\n", "de")).toBe("x = 1\n");
    });

    it("has no direction marks in it: they are no code", () => {
        registerCatalog("fa", {
            ui: {},
            text: { [textId("Say hello.")]: "نقطه (2, −3)", [textId(prompt.en)]: "نام `name` (−1)؟" },
        });
        expect(programText(program, "fa")).toBe('# نقطه (2, −3)\nname = input("نام name (−1)؟ ")\n');
    });

    it("cannot be broken by a translation: no line break in a comment, no quote that ends a string", () => {
        registerCatalog("tr", {
            ui: {},
            text: { [textId("Say hello.")]: 'Selam\nver "x".', [textId(prompt.en)]: '"Ad" \\ soyad?' },
        });
        expect(programText(program, "tr")).toBe('# Selam ver "x".\nname = input("\\"Ad\\" \\\\ soyad? ")\n');
    });
});

describe("right-to-left text around code", () => {
    it("finds the words of a Persian comment, after the code the comment starts with", () => {
        expect(rightToLeftComment("# سلام")).toBe(2);
        expect(rightToLeftComment("x = '#'  # مقدار x")).toBe(11);
        expect(rightToLeftComment("# compare(a, b) -> (در هر دو)")).toBe(19);
        expect(rightToLeftComment("# plain words")).toBeNull();
        expect(rightToLeftComment("# f(مقدار): کد")).toBe(2);
        expect(rightToLeftComment("print('سلام')")).toBeNull();
    });

    it("marks those words in a lesson's code block", () => {
        render(<RichText text={"```python\nprint(1)  # یک را چاپ می‌کند\n```"} />);
        expect(screen.getByText("یک را چاپ می‌کند")).toHaveAttribute("dir", "rtl");
    });
});

describe("a Persian comment in the editor", () => {
    it("runs from right to left, and the code in it from left to right", () => {
        const code = "x = 1  # مجموع 1..n را با f() حساب می‌کند\n";
        const { container } = render(<CodeEditor value={code} onChange={() => {}} label="Code" />, {
            wrapper: LanguageProvider,
        });
        const words = container.querySelector(".cm-line [dir=rtl]")!;
        expect(words).toHaveTextContent("مجموع 1..n را با f() حساب می‌کند");
        expect([...words.querySelectorAll("[dir=ltr]")].map(part => part.textContent)).toEqual(["1..n", "f()"]);
    });
});

describe("an interface string with code in it", () => {
    it("is shown without its backticks", () => {
        const { result } = renderHook(() => useI18n(), { wrapper: LanguageProvider });
        expect(result.current.t("editor.stdin")).toBe("Input for input()");
        expect(result.current.t("editor.stdinHelp")).toBe("One line per input() call.");
    });
});

describe("Python's errors", () => {
    const t = ((key: TranslationKey, values?: Record<string, string>) =>
        key === "console.line" ? `خط ${values!.line}` : en[key]) as Translate;
    const syntaxError = { type: "SyntaxError", message: "invalid character '،' (U+060C)", line: 3 };

    it("stay English, with the line in the learner's language", () => {
        expect(errorText(syntaxError, t, "fa")).toBe("\u2066SyntaxError: invalid character '،' (U+060C)\u2069 (خط 3)");
        expect(errorText({ type: "KeyError", message: "", line: null }, t, "de")).toBe("KeyError");
    });

    it("come with a hint when a character of another keyboard is the reason", () => {
        const joint = { ...syntaxError, message: "invalid non-printable character U+200C" };
        const quote = { ...syntaxError, message: "invalid character '“' (U+201C)" };
        expect(errorHint(syntaxError, t, "eof")).toBe(en["console.keyboardHint"]);
        expect(errorHint(joint, t, "eof")).toBe(en["console.keyboardHint"]);
        expect(errorHint(quote, t, "eof")).toBeNull();
        expect(errorHint({ type: "EOFError", message: "", line: 1 }, t, "eof")).toBe("eof");
    });

    it("have a hint that runs with the page, also when it begins with code", () => {
        for (const [language, direction] of [
            ["fa", "rtl"],
            ["de", "ltr"],
        ] as const) {
            localStorage.setItem("python-mastery-language", language);
            localStorage.setItem("python-mastery-language-explicit", "1");
            registerCatalog("fa", { ui: {}, text: {} });
            const hint = `input() (${language})`;
            render(<ErrorReport error={{ type: "EOFError", message: "", line: 1 }} eofHint={hint} />, {
                wrapper: LanguageProvider,
            });
            expect(screen.getByText(hint)).toHaveAttribute("dir", direction);
        }
        localStorage.clear();
    });
});

/** Texts that name a button or a field must use the words it carries. */
describe("texts that name a control", () => {
    beforeAll(() => loadCatalogs(catalogs));

    const NAMES: readonly (readonly [TranslationKey, TranslationKey])[] = [
        ["console.empty", "editor.run"],
        ["editor.runGiven", "editor.run"],
        ["editor.runGiven", "editor.check"],
        ["console.eofHint", "editor.stdin"],
        ["pwa.ios.step2", "pwa.ios.title"],
    ];

    it.each(LANGUAGES.map(language => language.code))("call it by its label in %s", async language => {
        const own = language === "en" ? en : language === "de" ? de : (await catalogs[language]()).default.ui;
        const text = (key: TranslationKey) => (own as Partial<Record<TranslationKey, string>>)[key] ?? en[key];
        // The label may be joined to a word or start with a capital of its own
        const plain = (value: string) => value.toLocaleLowerCase(language);
        for (const [sentence, label] of NAMES) expect(plain(text(sentence)), sentence).toContain(plain(text(label)));
    });
});
