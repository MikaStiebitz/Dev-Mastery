import { describe, expect, it } from "vitest";

import { commentWords, isolate, isolateRuns, isolateWords, plainCode, uprightParts, withoutMarks } from "../src/bidi";
import { fillTemplate } from "../src/fillTemplate";
import { L, localize, m, registerCatalog, same, searchKey, searchText, textId, textIn } from "../src/text";

/** The marks made visible: ⟪ … ⟫ is a piece that reads from left to right. */
const visible = (text: string) => text.replace(/[\u2066\u2068]/g, "⟪").replace(/\u2069/g, "⟫");
const shown = (text: string, language = "fa") => visible(isolateRuns(text, language));

describe("isolateRuns", () => {
    it.each([
        // Signs, units and calculations
        ["دما −3 درجه است.", "دما ⟪−3⟫ درجه است."],
        ["دما −۳ درجه است", "دما ⟪−۳⟫ درجه است"],
        ["منبع 5 V را وصل کنید.", "منبع ⟪5 V⟫ را وصل کنید."],
        ["**5 kΩ** مقاومت", "**⟪5 kΩ⟫** مقاومت"],
        ["یعنی 2 · 3 = 6 است", "یعنی ⟪2 · 3 = 6⟫ است"],
        ["x > 3 یا x < -1.", "⟪x > 3⟫ یا ⟪x < -1⟫."],
        ["اگر > 3 باشد", "اگر ⟪> 3⟫ باشد"],
        ["معادلهٔ x² − 5x + 6 = 0 را حل کن.", "معادلهٔ ⟪x² − 5x + 6 = 0⟫ را حل کن."],
        ["مثلاً 2(x+1) و 2x+2 یکی هستند.", "مثلاً ⟪2(x+1)⟫ و ⟪2x+2⟫ یکی هستند."],
        ["پس 5 / 220 = 0.0227 A = 22.7 mA است.", "پس ⟪5 / 220 = 0.0227 A = 22.7 mA⟫ است."],
        ["زاویه −45° است", "زاویه ⟪−45°⟫ است"],
        ["مقدار |cos θ2| > 1 یعنی", "مقدار ⟪|cos θ2| > 1⟫ یعنی"],
        ["با ۵ / ۲۲۰ = ۰٫۰۲۲۷", "با ⟪۵ / ۲۲۰ = ۰٫۰۲۲۷⟫"],
        ["خطای 25 % یا 50%", "خطای ⟪25 %⟫ یا ⟪50%⟫"],
        ["مبلغ $1 + 2$ € است", "مبلغ ⟪$1 + 2$ €⟫ است"],
        ["۲ یا ۳ تا ۵ V و +۵ امتیاز", "۲ یا ۳ تا ⟪۵ V⟫ و ⟪+۵⟫ امتیاز"],
        ["{count} km راه", "⟪{count} km⟫ راه"],
        // Points, intervals, rows of numbers, ranges
        ["نقطه (−3, 4) را بچرخان", "نقطه ⟪(−3, 4)⟫ را بچرخان"],
        ["نقطهٔ (2 | 3)، بعد -5.", "نقطهٔ ⟪(2 | 3)⟫، بعد ⟪-5⟫."],
        ["نقطهٔ (2، 3) را", "نقطهٔ ⟪(2، 3)⟫ را"],
        ["بازهٔ [0, 1) و (0, 1] را", "بازهٔ ⟪[0, 1)⟫ و ⟪(0, 1]⟫ را"],
        ["اعداد 1, 4, 9, ... ادامه دارند", "اعداد ⟪1, 4, 9, ...⟫ ادامه دارند"],
        ["توضیح «Drafts commit messages ...» را", "توضیح «Drafts commit messages ...» را"],
        ["متن «... GET /users ...» را", "متن «... GET /users ...» را"],
        ["پورت‌های 1–5 و 2026-12-07", "پورت‌های ⟪1–5⟫ و ⟪2026-12-07⟫"],
        // Addresses, commands and names with a sign at their edge
        ["پیشوند /26 شصت و دو میزبان دارد.", "پیشوند ⟪/26⟫ شصت و دو میزبان دارد."],
        ["از 10.0.0.0 – 10.255.255.255 استفاده کن.", "از ⟪10.0.0.0 – 10.255.255.255⟫ استفاده کن."],
        ["بعد از R1(config)# بنویس.", "بعد از ⟪R1(config)#⟫ بنویس."],
        ["پیشوند fe80:: و ::1 محلی است.", "پیشوند ⟪fe80::⟫ و ⟪::1⟫ محلی است."],
        ["GET /users/{id} و مسیر /me، سپس /books.", "⟪GET /users/{id}⟫ و مسیر ⟪/me⟫، سپس ⟪/books⟫."],
        ["متغیر $HOME و @media یا #nav a", "متغیر ⟪$HOME⟫ و ⟪@media⟫ یا ⟪#nav a⟫"],
        ["متغیر $genre و $limit را", "متغیر ⟪$genre⟫ و ⟪$limit⟫ را"],
        ["فایل .env، سپس ./run.sh.", "فایل ⟪.env⟫، سپس ⟪./run.sh⟫."],
        ["پوشهٔ src/ و مسیر ../lib", "پوشهٔ ⟪src/⟫ و مسیر ⟪../lib⟫"],
        ["زبان C# یا C++ با main() (یا super())", "زبان ⟪C#⟫ یا ⟪C++⟫ با ⟪main()⟫ (یا ⟪super()⟫)"],
        ["تابع clamp() و .card:has(img) و :hover", "تابع ⟪clamp()⟫ و ⟪.card:has(img)⟫ و ⟪:hover⟫"],
        ["نوع Vec<T> و <div> را", "نوع ⟪Vec<T>⟫ و ⟪<div>⟫ را"],
        ["الگوی *.txt و *args را", "الگوی ⟪*.txt⟫ و ⟪*args⟫ را"],
        ["گزینهٔ --force و -m را", "گزینهٔ ⟪--force⟫ و ⟪-m⟫ را"],
        ["اپراتور != و => را", "اپراتور ⟪!=⟫ و ⟪=>⟫ را"],
        ['دستور git commit -m "msg" را', 'دستور ⟪git commit -m "msg"⟫ را'],
        ["دستور git add . را", "دستور ⟪git add .⟫ را"],
        ["هدر Authorization: Bearer <token> را", "هدر ⟪Authorization: Bearer <token>⟫ را"],
        ["نشانی https://example.com/a/ را", "نشانی ⟪https://example.com/a/⟫ را"],
        ["تابع COUNT(*) و COUNT(*).", "تابع ⟪COUNT(*)⟫ و ⟪COUNT(*)⟫."],
        ["کوئری SELECT * FROM t WHERE x = this one; هیچ", "کوئری ⟪SELECT * FROM t WHERE x = this one;⟫ هیچ"],
        ["با Ctrl/⌘+↑/↓ یا ⌘K، بعد ↑/↓", "با ⟪Ctrl/⌘+↑/↓⟫ یا ⟪⌘K⟫، بعد ↑/↓"],
    ])("keeps the piece in %j together", (text, expected) => {
        expect(shown(text)).toBe(expected);
    });

    it.each([
        ["منبع (5 V) و نقطهٔ (2, 3)", "منبع (⟪5 V⟫) و نقطهٔ ⟪(2, 3)⟫"],
        ["(برای x = 2)", "(برای ⟪x = 2⟫)"],
        ["(x = 2 یا x = 3)", "(⟪x = 2⟫ یا ⟪x = 3⟫)"],
        ["x = 2 (5 V یعنی) را", "⟪x = 2⟫ (⟪5 V⟫ یعنی) را"],
        ["5 V (ولتاژ)", "⟪5 V⟫ (ولتاژ)"],
        ["«x = 2» را", "«⟪x = 2⟫» را"],
        ["قانون اهم: U = R · I.", "قانون اهم: ⟪U = R · I⟫."],
        ["**x = 2** جواب است: f(x) = 0!", "**⟪x = 2⟫** جواب است: ⟪f(x) = 0⟫!"],
        ["**R(α) · R(β) = R(α + β)**: دو چرخش", "**⟪R(α) · R(β) = R(α + β)⟫**: دو چرخش"],
        // An operator between a word and a value
        ["ولتاژ = 5 V", "ولتاژ = ⟪5 V⟫"],
        ["خطا − 3 V", "خطا − ⟪3 V⟫"],
        // Two sentences, and a step with its formula
        ["بنابراین 150 · 0.02 = 3 V. 12 / 0.5 = 24 Ω. تمام", "بنابراین ⟪150 · 0.02 = 3 V⟫. ⟪12 / 0.5 = 24 Ω⟫. تمام"],
        ["سرور DHCP. ARP آدرس را", "سرور DHCP. ⟪ARP⟫ آدرس را"],
        ["VLAN 10: 192.168.1.0/24 را", "VLAN 10: ⟪192.168.1.0/24⟫ را"],
    ])("leaves what belongs to the sentence outside in %j", (text, expected) => {
        expect(shown(text)).toBe(expected);
    });

    it.each([
        "نشانی (192.168.1.1)، ماسک 255.255.255.0؟",
        "نسخهٔ 3.11.",
        "مقدار 0.894 است",
        "Dev Mastery 2.0",
        "سنسور «LiDAR» و",
        "e = هدف",
        "پروتکل‌های TCP, UDP و ICMP",
        "(مثل clamp(min) یا SQL)",
        "متن پایانی. CSS... تمام",
        "پیام: Could not find file. Try again. را",
        "سلام Ada!",
        "حرف **C**onnected یعنی وصل.",
        "تولد Edgar F. Codd و George E. P. Box است",
        // A sign that joins two words is drawn between them
        "کلاینت/Client و HTML/سند",
        "پیش-CSS و CSS-محور",
        "کووید-19 و کووید-۱۹",
        // Counts are words of the sentence
        "۳ از ۱۰ مرحله",
        "بهترین: ۱۰ از ۱۲ · ۳ بار",
        "صفحه‌های ۱–۵",
        "۶۰٪ تمام شد",
        "۳ commit ثبت شد",
        "{count} مرحله و ⟦0⟧ درس",
        // Drawn as elements of their own
        "کد `a = 3` و فرمول $x = -3$",
        "مرحلهٔ 1: $x = 2$ و `main`: JSON",
        "نوشتهٔ Sarah (`user.name`) را",
        "`a`, `b` را",
        "✅ Stash را در Git. 🎓",
        "سوییچ قاب را می‌فرستد.",
        "- CSS را یاد بگیرید\n1. HTML را یاد بگیرید",
        "…",
    ])("leaves %j alone", text => {
        expect(shown(text)).toBe(text);
    });

    // Without marks a browser draws "CSS، HTML" as one line from left to right: HTML comes first for the reader.
    it.each([
        ["پورت 443 و CSS، HTML", "پورت 443 و CSS، ⟪HTML⟫"],
        ["روش‌های GET، POST، PUT و DELETE", "روش‌های GET، ⟪POST⟫، ⟪PUT⟫ و DELETE"],
        ["با GET /users و TCP/IP، HTTP/HTTPS", "با GET /users و TCP/IP، ⟪HTTP/HTTPS⟫"],
        ["دورهٔ MCP، skillها", "دورهٔ MCP، ⟪skill⟫ها"],
        ["کلاس‌های p-، m- و gap-", "کلاس‌های ⟪p-⟫، ⟪m-⟫ و ⟪gap-⟫"],
        ["در SQL Mastery، ۳ مرحله", "در SQL Mastery، ⟪۳⟫ مرحله"],
        ["دورهٔ SQL، {name} و", "دورهٔ SQL، {name} و"],
    ])("reads the list in %j from its first word", (text, expected) => {
        expect(shown(text)).toBe(expected);
    });

    it("keeps a calculation with formulas and units together", () => {
        expect(shown("یعنی $1$ m $= 100$ cm است")).toBe("یعنی ⟪$1$ m $= 100$ cm⟫ است");
        expect(shown("سطح $3$ m $\\times$ $4$ m دارد")).toBe("سطح ⟪$3$ m $\\times$ $4$ m⟫ دارد");
    });

    it("keeps a formula with code in it together", () => {
        expect(shown("`x` = 5 V است")).toBe("⟪`x` = 5 V⟫ است");
        expect(shown("`a` → `b` یعنی")).toBe("⟪`a` → `b`⟫ یعنی");
        expect(shown("کلید `Ctrl` + `C` را بزنید")).toBe("کلید ⟪`Ctrl` + `C`⟫ را بزنید");
    });

    it("reads a count behind a Latin word in the order of the sentence", () => {
        expect(shown("در SQL ۳ مرحله دارد")).toBe("در SQL ⟪۳⟫ مرحله دارد");
    });

    it("keeps a text without a word of the language whole, its full stop included", () => {
        expect(shown("(0, −3)")).toBe("⟪(0, −3)⟫");
        expect(shown("-5")).toBe("⟪-5⟫");
        expect(shown("C#")).toBe("⟪C#⟫");
        expect(shown("12 / 480 = 0.025 A = 25 mA.")).toBe("⟪12 / 480 = 0.025 A = 25 mA.⟫");
        expect(shown("**Press** `Run`.")).toBe("⟪**Press** `Run`.⟫");
        expect(shown("Math Mastery")).toBe("Math Mastery");
        expect(shown("`git log`")).toBe("`git log`");
    });

    it("works line by line and leaves code blocks alone", () => {
        expect(shown("مقدار −3\n5 V\n```\nx = -3\n```\nتمام")).toBe("مقدار ⟪−3⟫\n⟪5 V⟫\n```\nx = -3\n```\nتمام");
    });

    it("can run twice, and sets old marks anew", () => {
        for (const text of ["منبع 5 V را وصل کنید.", "نقطهٔ (1 | 2) را", "= 3 V. 12 / 0.5 = 24 Ω است", "x = 2."]) {
            const once = isolateRuns(text, "fa");
            expect(once).not.toBe(text);
            expect(isolateRuns(once, "fa")).toBe(once);
            expect(withoutMarks(once)).toBe(text);
        }
        expect(shown("\u2066(1\u2069 | 2) را")).toBe("⟪(1 | 2)⟫ را");
    });

    it("changes nothing in the languages that run left to right", () => {
        for (const language of ["en", "de", "es", "hi", "pt-BR", "tr"])
            expect(isolateRuns("U = 5 V, (2; 1), −3", language)).toBe("U = 5 V, (2; 1), −3");
    });
});

describe("single pieces", () => {
    it("gives code its own order only where the sentence runs the other way", () => {
        expect(isolate("7 // 2", "fa")).toBe("\u20667 // 2\u2069");
        expect(isolate("7 // 2", "es")).toBe("7 // 2");
        expect(isolate("", "fa")).toBe("");
    });

    it("shows a text without the backticks around its code, which stays in one piece", () => {
        expect(visible(plainCode("`input()` همیشه متن برمی‌گرداند", "fa"))).toBe("⟪input()⟫ همیشه متن برمی‌گرداند");
        expect(visible(plainCode("کد `a = 1; b = 2` و `None` را", "fa"))).toBe("کد ⟪a = 1; b = 2⟫ و None را");
        expect(plainCode("`a` and `b`", "de")).toBe("a and b");
    });

    it("finds the words of a comment that run the other way than the code", () => {
        expect(commentWords("x = 1  # مقدار x", /^[^#]*#\s*/)).toBe(9);
        expect(commentWords("x = 1  # value", /^[^#]*#\s*/)).toBeNull();
        expect(commentWords("x = 'مقدار'", /^[^#]*#\s*/)).toBeNull();
    });

    it("finds the pieces of code in those words, by their place in the text", () => {
        const words = "مجموع 1..n را با f() حساب می‌کند";
        expect(uprightParts(words).map(({ from, to }) => words.slice(from, to))).toEqual(["1..n", "f()"]);
        expect(uprightParts("مقدار x")).toEqual([]);
    });

    it("keeps the words in a formula at their places", () => {
        expect(visible(isolateWords("مسافت = تیک / تیک_بر_دور · π"))).toBe("⟪مسافت⟫ = ⟪تیک⟫ / ⟪تیک_بر_دور⟫ · π");
        expect(isolateWords("U = R · I")).toBe("U = R · I");
    });
});

describe("the texts of an app", () => {
    const persian = (text: Record<string, string>) => registerCatalog("fa", { ui: {}, text });

    it("are marked once the values are in, once around the whole sentence", () => {
        const speed = L(m`${5} V at ${L("point (1, 2)", "Punkt (1, 2)")}`, m`${5} V an ${L("p", "p")}`);
        persian({ [textId("⟦0⟧ V at ⟦1⟧")]: "⟦0⟧ V در ⟦1⟧", [textId("point (1, 2)")]: "نقطهٔ (1, 2)" });
        expect(visible(localize(speed, "fa"))).toBe("⟪5 V⟫ در نقطهٔ ⟪(1, 2)⟫");
        expect(localize(speed, "en")).toBe("5 V at point (1, 2)");
    });

    it("keep their code upright, also as a value and as a plain string", () => {
        persian({ [textId("What does ⟦0⟧ do?")]: "⟦0⟧ چه می‌کند؟" });
        const question = (code: string) => L(m`What does ${same(code)} do?`, m`Was macht ${same(code)}?`);
        // Its last signs are the code's, not the sentence's
        expect(visible(localize(question("v.get(1)?"), "fa"))).toBe("⟪v.get(1)?⟫ چه می‌کند؟");
        expect(visible(localize(question("def f(): …"), "fa"))).toBe("⟪def f(): …⟫ چه می‌کند؟");
        expect(localize(question("None"), "fa")).toBe("None چه می‌کند؟");
        expect(searchText(question("v[0]"), "fa")).toBe("v[0] چه می‌کند؟ What does v[0] do?");
        expect(visible(textIn("(0, −3)", "fa"))).toBe("⟪(0, −3)⟫");
        expect(textIn("(0, −3)", "tr")).toBe("(0, −3)");
    });

    it("are searched without marks", () => {
        persian({ [textId("Below −3 V")]: "زیر −3 V" });
        expect(searchText(L("Below −3 V", "Unter −3 V"), "fa")).toBe("زیر −3 V Below −3 V");
        expect(searchKey(isolateRuns("زیر −3 V", "fa"))).toBe(searchKey("زیر −3 V"));
    });

    it("are marked after their placeholders are filled", () => {
        const template = isolateRuns("{count} km تا {place}", "fa");
        expect(visible(fillTemplate(template, { count: 3, place: "C#" }, "fa"))).toBe("⟪۳ km⟫ تا ⟪C#⟫");
        expect(visible(fillTemplate("{count} مرحله", { count: 3 }, "fa"))).toBe("۳ مرحله");
        expect(fillTemplate("{count} km", { count: 3 }, "de")).toBe("3 km");
    });
});
