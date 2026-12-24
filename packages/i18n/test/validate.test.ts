import { describe, expect, it } from "vitest";

import { checkTranslation } from "../tools/validate.mjs";

const errors = (en: string, translation: string, language = "es", de = en) =>
    checkTranslation({ en, de }, translation, language).errors;

describe("checkTranslation", () => {
    it("reads the words between code after a code block as words", () => {
        const en = "Run it:\n```python\nprint(1)\n```\nThen `x` is a number and `y` is a text.";
        expect(
            errors(en, "Ejecútalo:\n```python\nprint(1)\n```\nEntonces `x` es un número y `y` es un texto."),
        ).toEqual([]);
        expect(
            errors(en, "Ejecútalo:\n```python\nprint(2)\n```\nEntonces `x` es un número y `y` es un texto."),
        ).toHaveLength(1);
        expect(
            errors(en, "Ejecútalo:\n```python\nprint(1)\n```\nEntonces `x` es un número y `z` es un texto."),
        ).toHaveLength(1);
    });

    it("does not take two shell variables for a formula", () => {
        const en = "`$1` is the first argument, `$2` the second.";
        expect(errors(en, "`$1` es el primer argumento, `$2` el segundo.")).toEqual([]);
        expect(
            errors("`export PATH=$PATH:$HOME/bin`, then `mytool`", "`export PATH=$PATH:$HOME/bin` y `mytool`"),
        ).toEqual([]);
    });

    it("keeps formulas and their dollar signs", () => {
        const en = "With $x = 2$ the value of `f` is $4$.";
        expect(errors(en, "Con $x = 2$ el valor de `f` es $4$.")).toEqual([]);
        expect(errors(en, "Con $x = 3$ el valor de `f` es $4$.")).toHaveLength(1);
        expect(errors(en, "Con $x = 2$ el valor de `f` es $4.")).not.toEqual([]);
    });

    it("refuses invisible direction marks, which the apps set themselves", () => {
        expect(errors("Below −3 degrees", "زیر \u2066−3\u2069 درجه", "fa")).toHaveLength(1);
        expect(errors("Below −3 degrees", "زیر −3 درجه", "fa")).toEqual([]);
    });
});
