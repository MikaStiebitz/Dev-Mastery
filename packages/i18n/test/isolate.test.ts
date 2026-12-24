import { describe, expect, it } from "vitest";

import { isolateRuns } from "../tools/isolate.mjs";

/** The marks made visible: ⟪ … ⟫. */
const shown = (text: string) =>
    isolateRuns(text)
        .replace(/\u2066/g, "⟪")
        .replace(/\u2069/g, "⟫");

describe("isolateRuns", () => {
    it.each([
        ["دما −3 درجه است.", "دما ⟪−3⟫ درجه است."],
        ["منبع 5 V را وصل کنید.", "منبع ⟪5 V⟫ را وصل کنید."],
        ["یعنی 2 · 3 = 6 است", "یعنی ⟪2 · 3 = 6⟫ است"],
        ["منبع (5 V) و نقطهٔ (2, 3)", "منبع (⟪5 V⟫) و نقطهٔ ⟪(2, 3)⟫"],
        ["**5 kΩ** مقاومت", "**⟪5 kΩ⟫** مقاومت"],
        ["{count} km راه", "⟪{count} km⟫ راه"],
        ["x > 3 یا x < -1.", "⟪x > 3⟫ یا ⟪x < -1⟫."],
        ["GET /users/{id} و مسیر /me، سپس /books.", "⟪GET /users/{id}⟫ و مسیر ⟪/me⟫، سپس ⟪/books⟫."],
        ["متغیر $HOME و @media یا #nav a", "متغیر ⟪$HOME⟫ و ⟪@media⟫ یا ⟪#nav a⟫"],
        ["فایل .env، سپس ./run.sh.", "فایل ⟪.env⟫، سپس ⟪./run.sh⟫."],
        ["زبان C# یا C++ با main() (یا super())", "زبان ⟪C#⟫ یا ⟪C++⟫ با ⟪main()⟫ (یا ⟪super()⟫)"],
    ])("keeps the calculation in %j together", (text, expected) => {
        expect(shown(text)).toBe(expected);
    });

    it.each([
        "پورت 443 و CSS، HTML",
        "در SQL Mastery، ۳ مرحله",
        "نسخهٔ 3.11.",
        "{count} مرحله و ⟦0⟧ درس",
        "کد `a = 3` و فرمول $x = -3$",
        "۶۰٪ تمام شد",
        "Dev Mastery 2.0",
        "کلاینت/Client و HTML/سند",
        "پیش-CSS و CSS-محور",
        "روش‌های GET /users و TCP/IP، HTTP/HTTPS",
        "متن پایانی. CSS... تمام",
        "(مثل clamp(min) یا SQL)",
    ])("leaves %j alone", text => {
        expect(shown(text)).toBe(text);
    });

    it("can run twice", () => {
        const once = isolateRuns("منبع 5 V را وصل کنید.");
        expect(isolateRuns(once)).toBe(once);
    });
});
