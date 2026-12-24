import { L, m, registerCatalog, textId } from "@mastery/i18n/text";
import { loadCatalogs } from "@mastery/i18n/testing";
import { act, render, renderHook, screen } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { errorHint, errorText } from "~/components/Console";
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
