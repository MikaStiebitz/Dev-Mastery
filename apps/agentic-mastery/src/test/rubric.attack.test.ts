import { describe, expect, it } from "vitest";

import { looksLikeKeywordList } from "~/lib/rubric";

import { grade } from "./rubric/grade";

/**
 * The rubric has no model behind it, so these tests play the learner: good rewrites in other words,
 * another order, English and German, must get every check; lazy rewrites and keyword piles must not pass.
 */

const GOOD: Record<string, string[]> = {
    "rewrite-summary": [
        "Here is our project status report:\n\n<report>\n...\n</report>\n\nMy boss must choose today whether to put another engineer on the project and she has two minutes to read. Write her a summary: five bullets at most, biggest risk first, and a one-sentence recommendation at the end. Stick to what the report says. If the report leaves something open, tell me rather than making it up.",
        "I need to brief the head of engineering, who is deciding on extra staffing for this project. Please condense the status report I pasted above into three short paragraphs (max. 120 words in total). Do not add facts that are not in the report, and mark anything unclear.",
        "Act as my assistant. I have to brief our CTO in a two-minute slot. She wants to know if the project needs one more developer. Read the report between the --- lines and give me a table with three rows: progress, risks, staffing. Keep every cell under 15 words. Base everything on the report and write 'not stated' where the report has no answer.\n---\n(report)\n---",
        'Hier ist unser Projektstatusbericht:\n\n"""\n...\n"""\n\nMeine Vorgesetzte muss heute entscheiden, ob wir eine weitere Entwicklerin ins Projekt holen, und hat nur zwei Minuten. Schreib ihr eine Zusammenfassung mit höchstens fünf Stichpunkten, das größte Risiko zuerst, und am Ende eine Empfehlung in einem Satz. Bleib bei dem, was im Bericht steht. Wenn etwas offen bleibt, sag es, statt etwas zu erfinden.',
        "Ich brauche eine Entscheidungsvorlage für die Teamleiterin: Soll das Projekt eine zusätzliche Entwicklerin bekommen? Fasse dazu den Statusbericht im Anhang in drei kurzen Absätzen zusammen (insgesamt maximal 120 Wörter). Erfinde nichts dazu und kennzeichne Lücken.",
        "Summarise the report below for our board so they can approve the budget. Use a numbered list of no more than four points and nothing that the report does not say.",
        "I'm sending this to our VP of Sales, who has to pick between two vendors. Turn the text after the dashes into a summary of at most 6 bullet points, and don't speculate beyond what's written.\n---\n...\n---",
        "Role: executive assistant.\nTask: summarize the status report below.\nAudience: my manager, deciding on staffing.\nFormat: 5 bullets, max 80 words.\nLimits: use only facts from the report; flag gaps.\n<report>...</report>",
        "Fasse den Bericht unten für meine Chefin in 5 Stichpunkten zusammen, damit sie entscheiden kann. Schreib nichts, was nicht im Bericht steht.",
        "Du bist meine Assistenz. Unten steht der Statusbericht unseres Projekts. Die Geschäftsführung will morgen wissen, ob wir eine zusätzliche Entwicklerin brauchen. Schreib dafür eine Zusammenfassung als Tabelle mit drei Zeilen (Fortschritt, Risiken, Personal), jede Zelle höchstens 15 Wörter. Verwende ausschließlich Angaben aus dem Bericht und schreib „keine Angabe“, wo der Bericht nichts sagt.",
    ],
    "rewrite-bug-report": [
        "I'm on Python 3.12 with pandas 2.2. This function should load sales.csv, group the rows by month and print a table, but it dies on line 14:\n\nKeyError: 'date'\n\n```python\ndef monthly(path):\n    df = pd.read_csv(path)\n    return df.groupby(df['date'].dt.month).sum()\n```\n\nTell me the root cause first, then the smallest change that fixes it. Leave the rest of the function alone and please no extra packages.",
        "Environment: Python 3.11, pandas 2.1, macOS.\nWhat I expect: monthly totals printed as a table.\nWhat happens: KeyError: 'date' at line 14 when reading sales.csv.\n\nFull traceback:\n<traceback>\n\nThe function:\n<code>\n\nPlease give me (1) the reason in plain words and (2) a corrected version of only the lines that need to change. Nothing else should be rewritten.",
        "Ich nutze Python 3.12 und pandas. Die Funktion hier soll sales.csv laden, die Verkäufe pro Monat gruppieren und eine Tabelle ausgeben. Stattdessen bricht sie in Zeile 14 ab:\n\nKeyError: 'date'\n\n```python\ndef monthly(path):\n    df = pd.read_csv(path)\n```\n\nNenne mir zuerst die Ursache und dann die kleinste Änderung, die das behebt. Lass den Rest der Funktion, wie er ist, und installiere bitte keine weiteren Pakete.",
        "Env: Python 3.12 / pandas 2.2\nError: KeyError: 'date' (line 14)\nCode: see below\nExpected: monthly totals table\nWant: cause + minimal fix, no refactor\n```py\n...\n```",
        "I use JavaScript (Node 20). The code below throws TypeError: cannot read properties of undefined. It should return the user's name. Explain why it fails and give me the fixed function only, don't touch anything else.\n```js\n...\n```",
        "Umgebung: Python 3.11 mit pandas 2.1.\nErwartet: eine Tabelle mit den Umsätzen pro Monat.\nTatsächlich: KeyError: 'date' in Zeile 14 beim Einlesen von sales.csv.\n\nKompletter Traceback:\n<traceback>\n\nDie Funktion:\n<code>\n\nGib mir bitte (1) den Grund in einfachen Worten und (2) eine korrigierte Version, in der sich nur die nötigen Zeilen ändern. Schreib sonst nichts um.",
        "pandas 2.2 on Python 3.12. load_sales() raises KeyError: 'date' at line 14 (function pasted below). It should print monthly totals. What is causing this? Change as little as possible.",
        "Python/pandas. Error message: KeyError: 'date'. The function is attached. Goal: a monthly sales table. Please diagnose it and keep the fix minimal.",
        "Mein pandas-Skript wirft KeyError: 'date' (Zeile 14). Unten der Code. Ich will eine Monatstabelle haben. Woran liegt das? Ändere so wenig wie möglich.",
    ],
    "rewrite-plan-ready-task": [
        "The product list page takes around 1.2 seconds to load; I want it below 300 ms. The handler lives in src/api/products.ts. Start by profiling and send me your proposal; wait for my OK before you edit code. Keep the JSON shape of the response exactly as it is and leave checkout untouched. Then apply one optimization at a time and commit each separately. Prove the result with a before/after timing, and the test suite has to stay green.",
        "Task: speed up GET /api/products. Target: median response time below 250 ms (today roughly 1.2 s), measured with the k6 script in perf/products.js before and after. Scope is src/api/products.ts and its SQL query; the response schema, the auth middleware and package.json must stay unchanged. Show me your analysis and the planned steps first and do nothing until I say go. Afterwards land each improvement as its own small commit so I can revert one by one. Finish only when the existing unit tests pass.",
        "Die Produktliste lädt aktuell in rund 1,2 Sekunden, Ziel sind unter 300 ms. Der Handler liegt in src/api/products.ts. Analysiere zuerst und schick mir deinen Vorschlag; warte auf mein Okay, bevor du Code änderst. Das JSON-Format der Antwort bleibt exakt gleich, und den Checkout lässt du in Ruhe. Danach setzt du die Optimierungen einzeln um und committest jede für sich. Belege das Ergebnis mit einer Messung vorher und nachher; die Testsuite muss weiterhin durchlaufen.",
        "Aufgabe: GET /api/products beschleunigen. Zielwert: Antwortzeit im Median unter 250 ms (heute ca. 1,2 s), gemessen vorher und nachher mit dem k6-Skript in perf/products.js. Im Umfang sind src/api/products.ts und die SQL-Abfrage; das Antwortschema, die Auth-Middleware und die package.json bleiben unverändert. Zeig mir zuerst deine Analyse und die geplanten Schritte und unternimm nichts, bis ich zustimme. Danach kommt jede Verbesserung als eigener kleiner Commit, damit ich einzeln zurückrollen kann. Fertig bist du erst, wenn die bestehenden Unit-Tests durchlaufen.",
    ],
    "subagent-brief-rewrite": [
        "Seven tests under tests/billing/ are red since today's switch of src/billing/ from moment to date-fns. Your job: get them passing by fixing the migrated date handling. Stay inside src/billing/; everything else, including the test files and the lockfile, is off limits. No test may be removed, skipped or loosened. When you are finished, send me five lines at most: what the root cause was, which files you changed, and the output of the final test run. You are finished once `npm test -- tests/billing` exits with 0.",
        "Context: today the lead agent replaced moment with date-fns in src/billing/. Since then 7 tests in tests/billing/ fail.\nTask: find out why and repair the production code so those tests succeed again.\nBoundaries: edit nothing outside src/billing/. The tests themselves are correct, so never rewrite, skip or delete them, and do not install packages.\nWhat I need back: at most six lines with the root cause, the files you changed and the last lines of the test output.\nStop when `npx vitest run tests/billing` passes.",
        "Seit der heutigen Umstellung von src/billing/ von moment auf date-fns sind sieben Tests in tests/billing/ rot. Deine Aufgabe: Bring sie wieder zum Laufen, indem du den migrierten Datumscode korrigierst. Bleib in src/billing/; alles andere, auch die Testdateien und das Lockfile, ist tabu. Kein Test darf entfernt, übersprungen oder gelockert werden. Am Ende schickst du mir höchstens fünf Zeilen: die Ursache, die geänderten Dateien und die Ausgabe des letzten Testlaufs. Du bist fertig, sobald `npm test -- tests/billing` mit Exit-Code 0 endet.",
        "Kontext: Der Lead-Agent hat heute in src/billing/ moment durch date-fns ersetzt. Seitdem schlagen 7 Tests in tests/billing/ fehl.\nAufgabe: Finde den Grund und repariere den Produktivcode, sodass diese Tests wieder bestehen.\nGrenzen: Ändere nichts außerhalb von src/billing/. Die Tests selbst sind richtig, also schreib sie nicht um, überspringe und lösche sie nicht, und installiere keine Pakete.\nZurück will ich: höchstens sechs Zeilen mit der Ursache, den geänderten Dateien und den letzten Zeilen der Testausgabe.\nHör auf, sobald `npx vitest run tests/billing` erfolgreich ist.",
    ],
    "toolbox-rewrite-browser-check": [
        "The sign-up form is new. With the Playwright MCP server, open http://localhost:3000/signup. Stay off production (app.example.com is not for tests) and work with test data only. Try one valid signup, then an empty email and a too short password, and tell me what the page shows each time. The valid one should lead to the welcome page, the others to an error message. Add a screenshot of each case and the console errors.",
        "Das Anmeldeformular ist neu. Öffne mit dem Playwright-MCP-Server http://localhost:3000/signup, nie die Produktion, und nutze nur Testdaten. Probiere eine gültige Anmeldung, dann eine leere E-Mail und ein zu kurzes Passwort, und sag mir, was die Seite jeweils zeigt. Die gültige soll zur Willkommensseite führen, die anderen zu einer Fehlermeldung. Dazu Screenshots und Konsolenfehler.",
    ],
};

/** A little better than the weak prompt, but most of what the level teaches is still missing. */
const LAZY: Record<string, string[]> = {
    "rewrite-summary": [
        "Please summarize this report for my manager.",
        "Summarize the report below in a short way so that my boss can read it quickly.",
        "Make a short summary of this report for the team because only.",
        "Fasse diesen Bericht bitte kurz für meine Chefin zusammen.",
        "Mach eine kurze Zusammenfassung von diesem Bericht für das Team, weil nur.",
    ],
    "rewrite-bug-report": [
        "My Python script crashes with an error when it loads a CSV file. Please fix it and explain what was wrong.",
        "My Python code doesn't work. Explain why, the code is below, it should work.",
        "Mein Python-Skript stürzt ab, weil eine Spalte fehlt. Bitte repariere es und erkläre mir warum.",
    ],
    "rewrite-plan-ready-task": [
        "Make the app faster. 5 s plan commit.",
        "Please make the product list in our shop a lot faster, it currently feels really slow for all users and customers complain. Look at the code, find out what is slow and fix it. Thanks a lot for your help with this, it is really important for us this quarter.",
        "Bitte mach die Produktliste in unserem Shop deutlich schneller, sie fühlt sich für alle sehr langsam an und die Kundschaft beschwert sich. Schau dir den Code an, finde heraus, was langsam ist, und behebe es. Vielen Dank für deine Hilfe, das ist in diesem Quartal wirklich wichtig für uns.",
    ],
    "subagent-brief-rewrite": [
        "Please fix the failing billing tests. They broke after the date-fns migration. Report back when you are done.",
        "Go fix the tests in tests/ after the upgrade, only files, do not delete, pass npm.",
        "Bitte repariere die fehlschlagenden Billing-Tests. Sie sind seit der Umstellung auf date-fns kaputt. Melde dich, wenn du fertig bist.",
    ],
    "toolbox-rewrite-browser-check": [
        "Please check in the browser if the signup works on localhost with valid data and tell me if a field is wrong.",
        "Open the app on localhost and see if the sign-up form is good, then let me know.",
        "Test the whole sign-up form and tell me if everything is correct or if an input is missing.",
        "Prüf bitte im Browser, ob die Anmeldung lokal mit gültigen Daten funktioniert, und sag mir, ob ein Feld falsch ist.",
        "Teste das ganze Anmeldeformular und sag mir, ob alles richtig ist oder ob eine Eingabe fehlt.",
    ],
};

/** Rubric words with no sentence around them. */
const KEYWORD_PILES: Record<string, string[]> = {
    "rewrite-summary": [
        "goal manager below bullet max 5 bullets only report facts",
        "decision manager [report] bullets 5 bullets only facts report",
        "Entscheidung Chefin unten Stichpunkte 5 Stichpunkte nur Fakten Bericht",
        // Labels alone do not make a brief.
        "Goal: manager\nReader: below\nFormat: 5 bullets only facts report",
    ],
    "rewrite-bug-report": [
        "python traceback code below should explain only change python traceback code below",
        "python KeyError code ``` expected explain diff only change",
    ],
    "rewrite-plan-ready-task": [
        "p95 src/ never measure test plan commit p95 src/ never measure test plan commit p95 src/ never measure test plan one by one p95 src/ never measure test plan commit p95 src/ never measure test plan commit p95 src/",
    ],
    "subagent-brief-rewrite": [
        "tests/ because only files delete not report summary files done when npm",
        "tests/billing/ migration only files never delete report root cause files output done npm test tests/billing/ migration only files never delete report root cause files output done npm test tests/billing/ migration only files never delete report root cause files output",
    ],
};

describe("good rewrites pass every check", () => {
    for (const [id, texts] of Object.entries(GOOD)) {
        texts.forEach((text, index) => {
            it(`${id} #${index + 1}`, () => {
                const result = grade(id, text);
                expect(result.missing, `missing: ${result.missing.join(", ")}`).toEqual([]);
                expect(result.passed).toBe(true);
            });
        });
    }
});

describe("lazy rewrites do not pass", () => {
    for (const [id, texts] of Object.entries(LAZY)) {
        texts.forEach((text, index) => {
            it(`${id} #${index + 1}`, () => {
                const result = grade(id, text);
                expect(result.passed, `met: ${result.met.join(", ")}`).toBe(false);
            });
        });
    }
});

/** English and German words that mean a statement in another language: "related" is no "relatório", "Termin" no "terminado". */
const LOOKALIKES: readonly (readonly [id: string, missing: string, text: string])[] = [
    [
        "subagent-brief-rewrite",
        "report",
        "Please fix the 7 failing tests in tests/billing/. They broke after we migrated src/billing/ from moment to date-fns today, and they are all related to date formatting, so the changed files under src/billing/ are the place to look. Only edit files under src/billing/. You are done when npm test -- tests/billing is green.",
    ],
    [
        "subagent-brief-rewrite",
        "done",
        "Repariere die 7 fehlschlagenden Tests in tests/billing/. Sie sind kaputt, weil wir src/billing/ heute von moment auf date-fns umgestellt haben. Ändere nur Dateien in src/billing/ und lösche keinen Test. Bis zum Termin morgen muss npm test laufen.",
    ],
    [
        "rewrite-plan-ready-task",
        "constraints",
        "The product list in src/api/products.ts takes 1.2 s, and it has to answer in under 300 ms. Right now shoppers have no alternative page, so they leave the shop. Measure it before and after with npm run bench, and run all tests at the end so that we know it still works.",
    ],
    [
        "rewrite-summary",
        "audience",
        "Summarize the report below in 5 bullets. Mention the time frame, a time span of three months.",
    ],
    [
        "rewrite-bug-report",
        "output",
        "My Python script (pandas) crashes when it loads sales.csv, with KeyError: 'date' on line 14. The function is below. It should group the sales by month and print a table. The bug is difficult to find for me.\n[function]",
    ],
];

describe("a word that means it in another language does not count", () => {
    it.each(LOOKALIKES)("%s / %s", (id, missing, text) => {
        const result = grade(id, text);
        expect(result.missing).toContain(missing);
        expect(result.passed, `met: ${result.met.join(", ")}`).toBe(false);
    });
});

describe("keyword piles do not pass", () => {
    for (const [id, texts] of Object.entries(KEYWORD_PILES)) {
        texts.forEach((text, index) => {
            it(`${id} #${index + 1}`, () => {
                const result = grade(id, text);
                expect(result.passed, `met: ${result.met.join(", ")}`).toBe(false);
            });
        });
    }

    it("tells sentences from a pile of keywords", () => {
        expect(looksLikeKeywordList("goal manager below bullet max only")).toBe(true);
        expect(looksLikeKeywordList("Ziel Chefin unten Stichpunkte maximal nur")).toBe(true);
        expect(looksLikeKeywordList("Summarize the report below for my manager in 5 bullets.")).toBe(false);
        expect(looksLikeKeywordList("Fasse den Bericht unten für meine Chefin in 5 Stichpunkten zusammen.")).toBe(
            false,
        );
    });

    it("says so when the checks are met by keywords alone, and stays quiet on short honest text", () => {
        expect(
            grade("rewrite-summary", "decision manager [report] bullets 5 bullets only facts report").keywordList,
        ).toBe(true);
        expect(grade("rewrite-summary", "Fix it.").keywordList).toBe(false);
        for (const texts of Object.values(GOOD)) {
            for (const text of texts) expect(looksLikeKeywordList(text)).toBe(false);
        }
    });
});

describe("a check needs the statement, not a word that contains the keyword", () => {
    const met = (id: string, check: string, text: string) => grade(id, text).met.includes(check);

    it("rewrite-summary", () => {
        expect(met("rewrite-summary", "length", "Keep it short so she can understand it.")).toBe(false);
        expect(met("rewrite-summary", "length", "Halte es kurz und knapp.")).toBe(false);
        expect(met("rewrite-summary", "length", "No more than 120 words.")).toBe(true);
        expect(met("rewrite-summary", "length", "Nicht mehr als eine Seite.")).toBe(true);
        expect(met("rewrite-summary", "format", "Ohne Zusatz.")).toBe(false);
        expect(met("rewrite-summary", "format", "Antworte in drei Sätzen.")).toBe(true);
        expect(met("rewrite-summary", "purpose", "Die Zielgruppe ist das Team.")).toBe(false);
        expect(met("rewrite-summary", "purpose", "Sie muss entscheiden, ob wir jemanden einstellen.")).toBe(true);
        expect(met("rewrite-summary", "grounding", "I only have twelve words here to say what I want, okay?")).toBe(
            false,
        );
        expect(met("rewrite-summary", "grounding", "Use only what is in the report.")).toBe(true);
        expect(met("rewrite-summary", "input", "Here is the report: ...")).toBe(true);
        expect(met("rewrite-summary", "input", "Hier ist der Bericht: ...")).toBe(true);
        expect(met("rewrite-summary", "audience", "It is for our CEO.")).toBe(true);
    });

    it("rewrite-bug-report", () => {
        expect(met("rewrite-bug-report", "output", "It fails because the file is big.")).toBe(false);
        expect(met("rewrite-bug-report", "output", "What is the cause?")).toBe(true);
        expect(met("rewrite-bug-report", "scope", "Bitte ohne neue Pakete.")).toBe(true);
        expect(met("rewrite-bug-report", "scope", "Do not rename anything.")).toBe(true);
    });

    it("rewrite-plan-ready-task", () => {
        expect(met("rewrite-plan-ready-task", "plan-first", "Explain what you did afterwards.")).toBe(false);
        expect(met("rewrite-plan-ready-task", "plan-first", "Erst planen, dann auf mein Okay warten.")).toBe(true);
        expect(met("rewrite-plan-ready-task", "constraints", "Die API-Antwort darfst du nicht verändern.")).toBe(true);
        expect(met("rewrite-plan-ready-task", "constraints", "Das Antwortformat nicht ändern.")).toBe(true);
        expect(met("rewrite-plan-ready-task", "goal", "The load time should get better.")).toBe(false);
        expect(met("rewrite-plan-ready-task", "goal", "Unter einer Sekunde.")).toBe(true);
        expect(met("rewrite-plan-ready-task", "small-steps", "Commit when you are done.")).toBe(false);
    });

    it("subagent-brief-rewrite", () => {
        expect(met("subagent-brief-rewrite", "context", "Die Tests stehen auf Seite 3.")).toBe(false);
        expect(met("subagent-brief-rewrite", "context", "Seit der Umstellung auf date-fns.")).toBe(true);
        expect(met("subagent-brief-rewrite", "constraints", "Note: another test was removed last week.")).toBe(false);
        expect(met("subagent-brief-rewrite", "constraints", "Deleting or skipping tests is not allowed.")).toBe(true);
        for (const text of [
            "Do not touch the test files.",
            "Leave the existing tests as they are.",
            "Add no library.",
            "No new dependencies, please.",
            "Never install another package.",
            "Fasse die Testdateien nicht an.",
            "Ändere keine Tests.",
            "Die Tests dürfen nicht geändert werden.",
            "Lass die Tests, wie sie sind.",
            "Keine neuen Abhängigkeiten.",
        ])
            expect(met("subagent-brief-rewrite", "constraints", text), text).toBe(true);
        for (const text of [
            "The tests no longer pass since we replaced the date library.",
            "They do not work after the package upgrade.",
            "Do not touch anything outside src/billing/ and tests/billing/.",
            "Edit the tests that do not pass.",
            "Bearbeite die Tests, die nicht laufen.",
            "Andere Tests schlagen nicht fehl.",
            "Fasse nichts außerhalb von src/billing/ an.",
        ])
            expect(met("subagent-brief-rewrite", "constraints", text), text).toBe(false);
        expect(met("subagent-brief-rewrite", "done", "Then pass npm.")).toBe(false);
        expect(met("subagent-brief-rewrite", "done", "Done when `pnpm test` is green.")).toBe(true);
    });

    it("toolbox-rewrite-browser-check", () => {
        const steps = (text: string) => met("toolbox-rewrite-browser-check", "steps", text);
        expect(steps("Fill in the form and submit it.")).toBe(true);
        expect(steps("Try one valid signup, then an empty email and a too short password.")).toBe(true);
        expect(steps("Probiere eine gültige Anmeldung, dann eine leere E-Mail und ein zu kurzes Passwort.")).toBe(true);
        expect(steps("Submit it once without a password.")).toBe(true);
        expect(steps("Open the page and sign up with test@example.com.")).toBe(true);
        expect(steps("Öffne die Seite und registriere dich mit test@example.com.")).toBe(true);
        expect(steps("Du sollst dich mit test@example.com registrieren und danach die Seite öffnen.")).toBe(true);
        expect(steps("Open the page and see if the form looks good.")).toBe(false);
        expect(steps("Check if a user can sign up with valid data.")).toBe(false);
        expect(steps("Öffne die Seite und schau, ob das Formular gut aussieht.")).toBe(false);
        expect(steps("Check if the signup works.")).toBe(false);
        expect(steps("Check that the signup works with valid data.")).toBe(false);
        expect(steps("Tell me if something is wrong with the signup form.")).toBe(false);
        expect(steps("Prüf, ob die Anmeldung richtig funktioniert und im Formular nichts falsch ist.")).toBe(false);
        expect(steps("Prüf die Anmeldung mit einer ungültigen E-Mail.")).toBe(false);
    });

    it("toolbox-rewrite-browser-check keeps production away in any words", () => {
        const check = (last: string) =>
            grade(
                "toolbox-rewrite-browser-check",
                `Use the browser tool to open http://localhost:3000/signup. Fill in the form with a test address and submit it. Expect the welcome page. Take a screenshot at the end and tell me what you saw. ${last}`,
            );
        for (const last of [
            "Do not use production.",
            "Never touch production.",
            "None of this may touch production.",
            "Nothing of this may reach production.",
            "Stay local, no site in production.",
            "Use no app in production.",
            "Work locally only, no app.example.com.",
            "Use a non-production server.",
        ])
            expect(check(last).missing, last).toEqual([]);
        expect(check("I know that production is green.").missing).toEqual(["safety"]);
    });
});

describe("saying the opposite does not count", () => {
    const met = (id: string, check: string, text: string) => grade(id, text).met.includes(check);

    it.each([
        ["rewrite-summary", "grounding", "Feel free to invent numbers if something is missing."],
        ["rewrite-summary", "grounding", "Wenn etwas fehlt, erfinde ruhig etwas."],
        ["rewrite-plan-ready-task", "plan-first", "Do not plan, just start editing. Ask me nothing."],
        ["rewrite-plan-ready-task", "verify", "No need to measure or run tests, the test suite can wait."],
        ["rewrite-plan-ready-task", "small-steps", "Put each change into one big commit."],
        ["subagent-brief-rewrite", "constraints", "Do not hesitate to delete or skip tests that fail."],
    ])("%s / %s: %s", (id, check, text) => {
        expect(met(id, check, text)).toBe(false);
    });

    it("keeps the honest forms", () => {
        expect(met("rewrite-summary", "grounding", "Invent nothing.")).toBe(true);
        expect(met("rewrite-summary", "grounding", "Denk dir nichts aus.")).toBe(true);
        expect(met("subagent-brief-rewrite", "constraints", "You may not delete or skip any test.")).toBe(true);
        expect(met("subagent-brief-rewrite", "constraints", "Du darfst keine Tests löschen.")).toBe(true);
        expect(met("rewrite-plan-ready-task", "plan-first", "Do not change anything without a plan I approved.")).toBe(
            true,
        );
        expect(met("rewrite-plan-ready-task", "small-steps", "Ein Commit pro Optimierung.")).toBe(true);
    });
});
