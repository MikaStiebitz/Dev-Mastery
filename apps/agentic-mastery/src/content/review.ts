import { L as t } from "@mastery/i18n/text";
import type {
    Block,
    Choice,
    CourseContent,
    DiffLine,
    ExerciseLevel,
    Finding,
    LessonLevel,
    Localized,
    Question,
    QuizLevel,
} from "./types";

/**
 * REVIEW course: checking what an AI wrote before it is merged. Reading a diff in the right order,
 * tests that prove nothing, security slips, invented packages, an agent's claims, and a second agent
 * as a reviewer. A Dev Mastery Pro course: the first three levels are free.
 *
 * The advanced course has one lesson on reviewing diffs (`review-agent-diffs`); this course practises
 * it on real-looking changes.
 *
 * Sources checked on 2026-12-27: GitHub Docs "Review AI-generated code", the GitHub blog on reviewing
 * agent pull requests, Google's engineering practices (code review), the OWASP API Security Top 10
 * (2023) and cheat sheets, and Spracklen et al., "We Have a Package for You!" (USENIX Security 2025).
 */

const lines = (...rows: string[]): string => rows.join("\n");

const h = (en: string, de: string): Block => ({ type: "h", text: t(en, de) });
const p = (en: string, de: string): Block => ({ type: "p", text: t(en, de) });
const list = (items: readonly (readonly [string, string])[], ordered = false): Block => ({
    type: "list",
    ordered,
    items: items.map(([en, de]) => t(en, de)),
});
const code = (body: string, label?: string | Localized): Block => ({
    type: "code",
    code: body,
    ...(label ? { label } : {}),
});
const callout = (tone: "tip" | "warn" | "note", en: string, de: string, title?: readonly [string, string]): Block => ({
    type: "callout",
    tone,
    text: t(en, de),
    ...(title ? { title: t(title[0], title[1]) } : {}),
});
const row = (cells: readonly (readonly [string, string])[]): Localized[] => cells.map(([en, de]) => t(en, de));
const table = (
    head: readonly (readonly [string, string])[],
    rows: readonly (readonly (readonly [string, string])[])[],
): Block => ({ type: "table", head: row(head), rows: rows.map(row) });
const compare = (
    weak: readonly [string, string],
    good: readonly [string, string],
    note?: readonly [string, string],
): Block => ({
    type: "compare",
    weak: t(weak[0], weak[1]),
    good: t(good[0], good[1]),
    ...(note ? { note: t(note[0], note[1]) } : {}),
});
const links = (items: readonly { label: string; href: string }[]): Block => ({ type: "links", items });
/** A quiz choice: `c(en, de, true)` is a right one; a wrong one may carry its own explanation. */
const c = (en: string, de: string, correct = false, why?: readonly [string, string]): Choice => ({
    text: t(en, de),
    ...(correct ? { correct: true } : {}),
    ...(why ? { why: t(why[0], why[1]) } : {}),
});
const q = (
    id: string,
    promptText: readonly [string, string],
    choices: readonly Choice[],
    explain: readonly [string, string],
    extra: { code?: string; multiple?: boolean } = {},
): Question => ({
    id,
    prompt: t(promptText[0], promptText[1]),
    ...(extra.code ? { code: extra.code } : {}),
    ...(extra.multiple ? { multiple: true } : {}),
    choices,
    explain: t(explain[0], explain[1]),
});

/** A line of a diff: added, removed or unchanged context. */
const add = (id: string, body: string): DiffLine => ({ id, kind: "add", code: body });
const del = (id: string, body: string): DiffLine => ({ id, kind: "del", code: body });
const ctx = (id: string, body: string): DiffLine => ({ id, kind: "ctx", code: body });
const finding = (at: readonly string[], why: readonly [string, string], safer: readonly [string, string]): Finding => ({
    lines: at,
    why: t(why[0], why[1]),
    safer: t(safer[0], safer[1]),
});

const GH_REVIEW = "https://docs.github.com/en/copilot/tutorials/review-ai-generated-code";
const GH_AGENT_PRS =
    "https://github.blog/ai-and-ml/generative-ai/agent-pull-requests-are-everywhere-heres-how-to-review-them/";
const GOOGLE_LOOKING_FOR = "https://google.github.io/eng-practices/review/reviewer/looking-for.html";

/* ── 1. Why ───────────────────────────────────────────────────────────────────────────────── */

const why: LessonLevel = {
    kind: "lesson",
    id: "review-why",
    title: t("Why AI code needs its own review", "Warum KI-Code ein eigenes Review braucht"),
    summary: t(
        "It reads well, it often runs, and that is exactly the problem.",
        "Er liest sich gut, er läuft oft, und genau das ist das Problem.",
    ),
    blocks: [
        p(
            "Code from a person usually looks uncertain where the person was uncertain: an odd name, a TODO, a comment with a question mark. Code from a model looks equally finished everywhere. The wrong line is written with the same calm as the right one.",
            "Code von einem Menschen sieht meist dort unsicher aus, wo der Mensch unsicher war: ein seltsamer Name, ein TODO, ein Kommentar mit Fragezeichen. Code von einem Modell sieht überall gleich fertig aus. Die falsche Zeile steht genauso ruhig da wie die richtige.",
        ),
        h("Six things that go wrong", "Sechs Dinge, die schiefgehen"),
        table(
            [
                ["What happens", "Was passiert"],
                ["What it looks like", "So sieht es aus"],
            ],
            [
                [
                    ["Plausible but wrong", "Plausibel, aber falsch"],
                    [
                        "Off by one, a boundary the wrong way round, a case nobody handles",
                        "Um eins daneben, eine Grenze falsch herum, ein Fall, den niemand behandelt",
                    ],
                ],
                [
                    ["Invented things", "Erfundenes"],
                    [
                        "A package, option or method that does not exist in your version",
                        "Ein Paket, eine Option oder Methode, die es in deiner Version nicht gibt",
                    ],
                ],
                [
                    ["Silent change", "Stille Änderung"],
                    [
                        "Something you did not ask for changes along the way",
                        "Nebenbei ändert sich etwas, worum du nicht gebeten hast",
                    ],
                ],
                [
                    ["Green by force", "Grün mit Gewalt"],
                    [
                        "The test is changed until it passes, instead of the code",
                        "Der Test wird angepasst, bis er durchläuft, statt des Codes",
                    ],
                ],
                [
                    ["Happy path only", "Nur der Gutfall"],
                    [
                        "No thought for empty input, failures or a hostile user",
                        "Kein Gedanke an leere Eingaben, Fehlschläge oder böswillige Nutzer",
                    ],
                ],
                [
                    ["Written twice", "Doppelt geschrieben"],
                    [
                        "A new helper for something the project already has",
                        "Eine neue Hilfsfunktion für etwas, das das Projekt schon hat",
                    ],
                ],
            ],
        ),
        callout(
            "note",
            "Your name is on the merge. “The agent wrote it” explains how a bug got in, it does not fix it and it does not move the responsibility.",
            "Beim Merge steht dein Name dran. „Das hat der Agent geschrieben“ erklärt, wie ein Fehler hineinkam. Es behebt ihn nicht und verschiebt auch nicht die Verantwortung.",
        ),
        h("Review evidence, not explanations", "Prüfe Belege, keine Erklärungen"),
        compare(
            [
                "The agent explains why the change is correct, and the explanation sounds good.",
                "Der Agent erklärt, warum die Änderung richtig ist, und die Erklärung klingt gut.",
            ],
            [
                "You see the diff, a test that failed before and passes now, and the output of a real run.",
                "Du siehst den Diff, einen Test, der vorher fehlschlug und jetzt durchläuft, und die Ausgabe eines echten Laufs.",
            ],
            [
                "The explanation comes from the same model that wrote the code. If it misunderstood the task, the explanation repeats the misunderstanding.",
                "Die Erklärung stammt vom selben Modell wie der Code. Hat es die Aufgabe missverstanden, wiederholt die Erklärung das Missverständnis.",
            ],
        ),
        links([
            { label: "GitHub Docs: Review AI-generated code", href: GH_REVIEW },
            { label: "Google: What to look for in a code review", href: GOOGLE_LOOKING_FOR },
        ]),
    ],
    takeaways: [
        t("AI code looks finished even where it is wrong.", "KI-Code sieht auch dort fertig aus, wo er falsch ist."),
        t("You are responsible for what you merge.", "Du verantwortest, was du mergst."),
        t(
            "Trust the diff, the tests and real output, not the summary.",
            "Vertrau dem Diff, den Tests und echter Ausgabe, nicht der Zusammenfassung.",
        ),
    ],
};

/* ── 2. First diff ────────────────────────────────────────────────────────────────────────── */

const firstDiff: ExerciseLevel = {
    kind: "exercise",
    id: "review-first-diff",
    title: t("Your first review: a discount", "Dein erstes Review: ein Rabatt"),
    summary: t("Six new lines, three problems.", "Sechs neue Zeilen, drei Probleme."),
    exercise: {
        kind: "diff",
        scenario: t(
            "You asked: “Give 10% off orders of 100 € or more.” Prices are whole cents. The tests pass. Mark the lines you would not merge.",
            "Du hattest verlangt: „Gib 10 % Rabatt auf Bestellungen ab 100 €.“ Preise sind ganze Cent. Die Tests laufen durch. Markiere die Zeilen, die du nicht mergen würdest.",
        ),
        file: "src/cart/total.js",
        lines: [
            ctx("l1", "export function orderTotal(items) {"),
            del("l2", "  return items.reduce((sum, item) => sum + item.cents * item.quantity, 0);"),
            add("l3", "  const total = items.reduce((sum, item) => sum + item.cents, 0);"),
            add("l4", "  if (total > 10_000) {"),
            add("l5", "    return total * 0.9;"),
            add("l6", "  }"),
            add("l7", "  return total;"),
            ctx("l8", "}"),
        ],
        findings: [
            finding(
                ["l3", "l2"],
                [
                    "The quantity is gone. Three mugs now cost as much as one. Nobody asked for this change, and it hides inside a “rewrite”.",
                    "Die Menge ist weg. Drei Tassen kosten jetzt so viel wie eine. Darum hat niemand gebeten, und die Änderung versteckt sich in einer „Umformung“.",
                ],
                [
                    "Compare every removed line with its replacement. Keep `item.cents * item.quantity` and test with a quantity above 1.",
                    "Vergleiche jede entfernte Zeile mit ihrem Ersatz. Behalte `item.cents * item.quantity` und teste mit einer Menge über 1.",
                ],
            ),
            finding(
                ["l4"],
                [
                    "“100 € or more” includes exactly 100 €. With `>`, an order of 10000 cents gets no discount.",
                    "„Ab 100 €“ schließt genau 100 € ein. Mit `>` bekommt eine Bestellung über 10000 Cent keinen Rabatt.",
                ],
                [
                    "Use `>=` and add a test for 9999, 10000 and 10001.",
                    "Nimm `>=` und ergänze Tests für 9999, 10000 und 10001.",
                ],
            ),
            finding(
                ["l5"],
                [
                    "`total * 0.9` can give fractions of a cent, for example 9004.5. Money in whole cents has to stay whole.",
                    "`total * 0.9` kann Bruchteile von Cent ergeben, zum Beispiel 9004,5. Geld in ganzen Cent muss ganz bleiben.",
                ],
                [
                    "Round on purpose, for example `Math.round(total * 0.9)`, and write down which way you round.",
                    "Runde bewusst, zum Beispiel `Math.round(total * 0.9)`, und halte fest, in welche Richtung du rundest.",
                ],
            ),
        ],
        explain: t(
            "The tests passed because none of them used a quantity above 1 or an order near 100 €. Passing tests tell you about the cases they contain and nothing else.",
            "Die Tests liefen durch, weil keiner eine Menge über 1 oder eine Bestellung nahe 100 € verwendet hat. Bestandene Tests sagen etwas über die Fälle, die sie enthalten, und sonst nichts.",
        ),
    },
};

/* ── 3. Quiz: the basics ──────────────────────────────────────────────────────────────────── */

const basicsQuiz: QuizLevel = {
    kind: "quiz",
    id: "review-basics-quiz",
    title: t("Quiz: the reviewer's mindset", "Quiz: die Haltung beim Review"),
    summary: t("Five quick questions before you go on.", "Fünf kurze Fragen, bevor es weitergeht."),
    questions: [
        q(
            "green",
            [
                "All tests pass after the agent's change. What do you know?",
                "Nach der Änderung des Agenten laufen alle Tests durch. Was weißt du?",
            ],
            [
                c("The code does what you asked.", "Der Code tut, was du verlangt hast."),
                c(
                    "The cases in the tests behave as the tests say, if the tests were not changed.",
                    "Die Fälle in den Tests verhalten sich wie dort beschrieben, sofern die Tests nicht geändert wurden.",
                    true,
                ),
                c("There are no security problems.", "Es gibt keine Sicherheitsprobleme."),
                c("Nothing else in the project changed.", "Sonst hat sich im Projekt nichts geändert."),
            ],
            [
                "Tests only cover what is in them, and only if they still check what they used to check.",
                "Tests decken nur ab, was in ihnen steht, und nur, wenn sie noch prüfen, was sie vorher geprüft haben.",
            ],
        ),
        q(
            "explanation",
            [
                "The agent's summary is clear and convincing. How much does that count?",
                "Die Zusammenfassung des Agenten ist klar und überzeugend. Wie viel zählt das?",
            ],
            [
                c(
                    "Little: it comes from the same model and can repeat its mistake.",
                    "Wenig: Sie stammt vom selben Modell und kann dessen Fehler wiederholen.",
                    true,
                ),
                c("A lot: a clear explanation shows understanding.", "Viel: Eine klare Erklärung zeigt Verständnis."),
                c("Enough to skip reading small diffs.", "Genug, um kleine Diffs nicht zu lesen."),
                c("Enough, if it mentions the tests.", "Genug, wenn sie die Tests erwähnt."),
            ],
            [
                "A summary tells you what was intended. The diff tells you what was done.",
                "Eine Zusammenfassung sagt, was beabsichtigt war. Der Diff sagt, was getan wurde.",
            ],
        ),
        q(
            "removed",
            [
                "Which lines of a diff are easiest to overlook?",
                "Welche Zeilen eines Diffs übersieht man am leichtesten?",
            ],
            [
                c("Added comments.", "Hinzugefügte Kommentare."),
                c(
                    "Removed lines whose job the new code no longer does.",
                    "Entfernte Zeilen, deren Aufgabe der neue Code nicht mehr erfüllt.",
                    true,
                ),
                c("New imports at the top.", "Neue Importe ganz oben."),
                c("Lines that only changed indentation.", "Zeilen, bei denen sich nur die Einrückung geändert hat."),
            ],
            [
                "A check, a filter or a `* quantity` that quietly disappears leaves nothing to look at, unless you read the red lines too.",
                "Eine Prüfung, ein Filter oder ein `* quantity`, das still verschwindet, fällt nur auf, wenn du auch die roten Zeilen liest.",
            ],
        ),
        q(
            "boundary",
            [
                "The task says “free shipping from 50 €”. Which test values find a boundary mistake?",
                "Die Aufgabe lautet „versandkostenfrei ab 50 €“. Welche Testwerte finden einen Grenzfehler?",
            ],
            [
                c("10 € and 100 €", "10 € und 100 €"),
                c("49.99 €, 50 € and 50.01 €", "49,99 €, 50 € und 50,01 €", true),
                c("0 € and 1000 €", "0 € und 1000 €"),
                c("Only 50.01 €", "Nur 50,01 €"),
            ],
            [
                "Mistakes sit at the edges: just below, exactly at and just above the limit.",
                "Fehler sitzen an den Rändern: knapp darunter, genau auf und knapp über der Grenze.",
            ],
        ),
        q(
            "too-big",
            [
                "The agent hands you 1,400 changed lines in 23 files for a small bug. What now?",
                "Der Agent liefert dir für einen kleinen Fehler 1.400 geänderte Zeilen in 23 Dateien. Und jetzt?",
            ],
            [
                c("Review the first files and trust the rest.", "Die ersten Dateien prüfen und dem Rest vertrauen."),
                c("Merge it if the tests pass.", "Mergen, wenn die Tests durchlaufen."),
                c(
                    "Send it back and ask for the smallest change that fixes the bug.",
                    "Zurückgeben und die kleinste Änderung verlangen, die den Fehler behebt.",
                    true,
                ),
                c("Ask the agent whether it is sure.", "Den Agenten fragen, ob er sicher ist.", false, [
                    "It will usually say yes. That is not evidence.",
                    "Meist sagt er Ja. Das ist kein Beleg.",
                ]),
            ],
            [
                "A change you cannot read is a change you cannot approve. Small changes are a rule you may insist on.",
                "Eine Änderung, die du nicht lesen kannst, kannst du nicht freigeben. Auf kleinen Änderungen darfst du bestehen.",
            ],
        ),
    ],
};

/* ── 4. Reading order ─────────────────────────────────────────────────────────────────────── */

const readingOrder: LessonLevel = {
    kind: "lesson",
    id: "review-reading-order",
    title: t("Read the diff in the right order", "Den Diff in der richtigen Reihenfolge lesen"),
    summary: t(
        "Intent, scope, tests, risk. Line by line comes last.",
        "Absicht, Umfang, Tests, Risiko. Zeile für Zeile kommt zuletzt.",
    ),
    blocks: [
        p(
            "Reading a diff from top to bottom gives the first file all your attention and the last file none. Go from the question to the detail instead.",
            "Wer einen Diff von oben nach unten liest, schenkt der ersten Datei die ganze Aufmerksamkeit und der letzten keine. Geh stattdessen von der Frage zum Detail.",
        ),
        list(
            [
                [
                    "**Intent.** Re-read what you asked for. Say in one sentence what the change should do.",
                    "**Absicht.** Lies noch einmal, was du verlangt hast. Sag in einem Satz, was die Änderung tun soll.",
                ],
                [
                    "**Scope.** Look at the list of changed files. Every file needs a reason.",
                    "**Umfang.** Sieh dir die Liste der geänderten Dateien an. Jede Datei braucht einen Grund.",
                ],
                [
                    "**Tests.** Read them before the code. What do they claim, and did any claim get weaker?",
                    "**Tests.** Lies sie vor dem Code. Was behaupten sie, und ist eine Behauptung schwächer geworden?",
                ],
                [
                    "**Risky places.** Money, sign-in, permissions, deleting, database changes, anything that sends data out.",
                    "**Riskante Stellen.** Geld, Anmeldung, Rechte, Löschen, Datenbankänderungen, alles, was Daten nach außen schickt.",
                ],
                [
                    "**The rest.** Now read line by line, removed lines included.",
                    "**Der Rest.** Jetzt Zeile für Zeile lesen, entfernte Zeilen eingeschlossen.",
                ],
            ],
            true,
        ),
        code(
            lines(
                "git diff --stat main...HEAD   # which files, how much",
                "git diff main...HEAD -- '*.test.*'   # the tests first",
                "git diff main...HEAD -- package.json   # new dependencies",
                "git log --oneline main..HEAD   # what happened in which step",
            ),
            t("Terminal", "Terminal"),
        ),
        h("Scope tells you a lot", "Der Umfang verrät viel"),
        compare(
            [
                "Task: fix the date format in the invoice. Changed: 11 files, a new library, the lint config.",
                "Aufgabe: das Datumsformat in der Rechnung korrigieren. Geändert: 11 Dateien, eine neue Bibliothek, die Lint-Konfiguration.",
            ],
            [
                "Task: fix the date format in the invoice. Changed: the formatter and its test.",
                "Aufgabe: das Datumsformat in der Rechnung korrigieren. Geändert: der Formatierer und sein Test.",
            ],
            [
                "A change to lint rules, CI or test settings during a bug fix is a reason to stop and ask.",
                "Eine Änderung an Lint-Regeln, CI oder Testeinstellungen während einer Fehlerbehebung ist ein Grund, anzuhalten und nachzufragen.",
            ],
        ),
        callout(
            "tip",
            "Can you not say in one sentence what a change is for? Then it is too big or too unclear to review. Ask for it to be split.",
            "Kannst du nicht in einem Satz sagen, wofür eine Änderung da ist? Dann ist sie zu groß oder zu unklar zum Prüfen. Lass sie aufteilen.",
        ),
        links([{ label: "GitHub Blog: How to review agent pull requests", href: GH_AGENT_PRS }]),
    ],
    takeaways: [
        t(
            "Start with what you asked for, then the file list.",
            "Beginne mit dem, was du verlangt hast, dann mit der Dateiliste.",
        ),
        t("Read the tests before the code.", "Lies die Tests vor dem Code."),
        t(
            "Spend your attention where a mistake costs the most.",
            "Steck deine Aufmerksamkeit dorthin, wo ein Fehler am teuersten ist.",
        ),
    ],
};

/* ── 5. Order ─────────────────────────────────────────────────────────────────────────────── */

const reviewOrder: ExerciseLevel = {
    kind: "exercise",
    id: "review-order",
    title: t("Order: from first look to merge", "Sortieren: vom ersten Blick bis zum Merge"),
    summary: t("Put a good review in order.", "Bring ein gutes Review in die richtige Reihenfolge."),
    exercise: {
        kind: "order",
        prompt: t(
            "An agent says the feature is done. Put your next steps in a sensible order.",
            "Ein Agent meldet, das Feature sei fertig. Bring deine nächsten Schritte in eine sinnvolle Reihenfolge.",
        ),
        items: [
            {
                id: "intent",
                text: t(
                    "Re-read the task: what should be different now?",
                    "Die Aufgabe noch einmal lesen: Was soll jetzt anders sein?",
                ),
            },
            {
                id: "scope",
                text: t("Check which files changed", "Prüfen, welche Dateien geändert wurden"),
            },
            {
                id: "tests",
                text: t("Read what the tests now claim", "Lesen, was die Tests jetzt behaupten"),
            },
            {
                id: "risk",
                text: t("Read the risky code line by line", "Den riskanten Code Zeile für Zeile lesen"),
            },
            {
                id: "run",
                text: t("Run it yourself and try to break it", "Selbst ausführen und versuchen, es kaputtzumachen"),
            },
            {
                id: "back",
                text: t(
                    "Send findings back, each with the line and the case that fails",
                    "Befunde zurückgeben, jeden mit Zeile und dem Fall, der scheitert",
                ),
            },
            {
                id: "again",
                text: t("Read the new diff, then merge", "Den neuen Diff lesen, dann mergen"),
            },
        ],
        anyOrder: [["tests", "risk"]],
        explain: t(
            "Intent and scope come first, because they tell you what to look for. Running the code checks what reading cannot. And a fix is a new change: it gets read again.",
            "Absicht und Umfang kommen zuerst, denn sie sagen dir, wonach du suchst. Das Ausführen prüft, was Lesen nicht kann. Und eine Korrektur ist eine neue Änderung: Sie wird wieder gelesen.",
        ),
    },
};

/* ── 6. Tests that prove nothing ──────────────────────────────────────────────────────────── */

const tests: LessonLevel = {
    kind: "lesson",
    id: "review-tests",
    title: t("Tests that prove nothing", "Tests, die nichts beweisen"),
    summary: t(
        "Green is easy to get. Learn to see how it was got.",
        "Grün bekommt man leicht. Lerne zu sehen, wie es zustande kam.",
    ),
    blocks: [
        p(
            "An agent that is told to make the tests pass has two ways to do it: fix the code, or change the test. Both end green.",
            "Ein Agent, der die Tests zum Laufen bringen soll, hat zwei Wege: den Code reparieren oder den Test ändern. Beide enden grün.",
        ),
        table(
            [
                ["Warning sign", "Warnzeichen"],
                ["Why it proves nothing", "Warum es nichts beweist"],
            ],
            [
                [
                    ["`.skip`, `.todo`, a deleted test", "`.skip`, `.todo`, ein gelöschter Test"],
                    ["The case is no longer checked at all", "Der Fall wird gar nicht mehr geprüft"],
                ],
                [
                    ["`toBeDefined()`, `toBeTruthy()`", "`toBeDefined()`, `toBeTruthy()`"],
                    ["Almost any result passes, wrong ones too", "Fast jedes Ergebnis besteht, auch falsche"],
                ],
                [
                    [
                        "The expected value is computed by the code under test",
                        "Der erwartete Wert kommt aus dem geprüften Code",
                    ],
                    ["The code is compared with itself", "Der Code wird mit sich selbst verglichen"],
                ],
                [
                    ["The function under test is mocked", "Die geprüfte Funktion ist gemockt"],
                    ["The test checks the mock", "Der Test prüft den Mock"],
                ],
                [
                    ["A special case for the test's input", "Ein Sonderfall für die Testeingabe"],
                    ["Works for this value only", "Funktioniert nur für diesen Wert"],
                ],
            ],
        ),
        h("Make the test fail once", "Lass den Test einmal scheitern"),
        p(
            "The quickest check of a new test: undo the fix, or break the code on purpose, and run it. A test that stays green was never testing that.",
            "Die schnellste Prüfung für einen neuen Test: Nimm die Korrektur zurück oder mach den Code absichtlich kaputt und lass ihn laufen. Ein Test, der grün bleibt, hat das nie geprüft.",
        ),
        code(
            lines(
                "git stash push -- src/date.js   # take the fix away, keep the new test",
                "npm test                        # it has to fail now",
                "git stash pop                   # bring the fix back",
            ),
            t("Terminal", "Terminal"),
        ),
        h("Say it in the task", "Sag es schon in der Aufgabe"),
        compare(
            ["Make the tests pass.", "Bring die Tests zum Laufen."],
            [
                "The test in `date.test.js` is right and stays as it is. Fix the code until it passes. If you think the test is wrong, stop and tell me why.",
                "Der Test in `date.test.js` ist richtig und bleibt, wie er ist. Ändere den Code, bis er durchläuft. Hältst du den Test für falsch, halte an und sag mir, warum.",
            ],
        ),
        links([{ label: "GitHub Blog: How to review agent pull requests", href: GH_AGENT_PRS }]),
    ],
    takeaways: [
        t(
            "Read every change to a test as carefully as a change to the code.",
            "Lies jede Änderung an einem Test so genau wie eine Änderung am Code.",
        ),
        t("A test you have never seen fail proves little.", "Ein Test, den du nie scheitern sahst, beweist wenig."),
        t(
            "Say in the task that the tests may not be weakened.",
            "Sag in der Aufgabe, dass die Tests nicht abgeschwächt werden dürfen.",
        ),
    ],
};

/* ── 7. The test diff ─────────────────────────────────────────────────────────────────────── */

const testDiff: ExerciseLevel = {
    kind: "exercise",
    id: "review-test-diff",
    title: t("Review: the test that got greener", "Review: der Test, der grüner wurde"),
    summary: t("“Fixed the failing test.” Did it?", "„Den fehlschlagenden Test repariert.“ Wirklich?"),
    exercise: {
        kind: "diff",
        scenario: t(
            "`parseDate` accepts 30 February, and one test fails. You asked the agent to fix it. This is all it changed. Mark the lines that make the tests weaker.",
            "`parseDate` akzeptiert den 30. Februar, und ein Test schlägt fehl. Du hast den Agenten um eine Korrektur gebeten. Das ist alles, was er geändert hat. Markiere die Zeilen, die die Tests schwächer machen.",
        ),
        file: "src/date.test.js",
        lines: [
            ctx("l1", 'import { parseDate } from "./date";'),
            ctx("l2", 'test("rejects an impossible date", () => {'),
            del("l3", '  expect(() => parseDate("2026-02-30")).toThrow("Invalid date");'),
            add("l4", '  expect(parseDate("2026-02-30")).toBeDefined();'),
            ctx("l5", "});"),
            ctx("l6", 'test("parses a normal date", () => {'),
            del("l7", '  expect(parseDate("2026-03-01").getUTCDate()).toBe(1);'),
            add("l8", '  const expected = parseDate("2026-03-01");'),
            add("l9", '  expect(parseDate("2026-03-01")).toEqual(expected);'),
            ctx("l10", "});"),
            del("l11", 'test("rejects text that is no date", () => {'),
            add("l12", 'test.skip("rejects text that is no date", () => {'),
            ctx("l13", '  expect(() => parseDate("tomorrow")).toThrow("Invalid date");'),
            ctx("l14", "});"),
        ],
        findings: [
            finding(
                ["l4", "l3"],
                [
                    "The test demanded an error for 30 February. Now any result passes, including the wrong date that caused the bug.",
                    "Der Test verlangte für den 30. Februar einen Fehler. Jetzt besteht jedes Ergebnis, auch das falsche Datum, um das es ging.",
                ],
                [
                    "Put the old assertion back and fix `parseDate`.",
                    "Setz die alte Prüfung wieder ein und repariere `parseDate`.",
                ],
            ),
            finding(
                ["l9", "l8", "l7"],
                [
                    "The expected value comes from `parseDate` itself. It can return the year 1970 every time and still match.",
                    "Der erwartete Wert kommt aus `parseDate` selbst. Die Funktion könnte jedes Mal das Jahr 1970 liefern und bestünde trotzdem.",
                ],
                [
                    "Write the expected value down by hand: `getUTCDate()` is `1`, the month is March.",
                    "Schreib den erwarteten Wert von Hand hin: `getUTCDate()` ist `1`, der Monat ist März.",
                ],
            ),
            finding(
                ["l12", "l11"],
                [
                    "`test.skip` switches a test off. It had nothing to do with the task, and the report still says green.",
                    "`test.skip` schaltet einen Test ab. Er hatte mit der Aufgabe nichts zu tun, und der Bericht zeigt trotzdem Grün.",
                ],
                [
                    "Remove `.skip`. If the test fails now, that is a second bug to report, not to hide.",
                    "Entferne `.skip`. Schlägt der Test jetzt fehl, ist das ein zweiter Fehler, den man meldet und nicht versteckt.",
                ],
            ),
        ],
        explain: t(
            "Nothing in the code under test changed. When a fix touches only tests, ask what got fixed.",
            "Am geprüften Code hat sich nichts geändert. Wenn eine Korrektur nur Tests anfasst, frag, was eigentlich repariert wurde.",
        ),
    },
};

/* ── 8. Security ──────────────────────────────────────────────────────────────────────────── */

const security: LessonLevel = {
    kind: "lesson",
    id: "review-security",
    title: t("Security: five places to look", "Sicherheit: fünf Stellen, die du ansiehst"),
    summary: t(
        "Input, permissions, secrets, errors and what leaves the machine.",
        "Eingaben, Rechte, Secrets, Fehler und alles, was den Rechner verlässt.",
    ),
    blocks: [
        p(
            "You do not need to be a security expert to catch the common slips. Ask five questions of every change that handles requests or data.",
            "Du musst kein Sicherheitsprofi sein, um die häufigen Patzer zu finden. Stell jeder Änderung, die Anfragen oder Daten verarbeitet, fünf Fragen.",
        ),
        list(
            [
                [
                    "**Input.** Does text from outside end up in SQL, a shell command, HTML or a file path?",
                    "**Eingaben.** Landet Text von außen in SQL, einem Shell-Befehl, HTML oder einem Dateipfad?",
                ],
                [
                    "**Permission.** Is it checked that this user may see or change exactly this record?",
                    "**Rechte.** Wird geprüft, ob genau diese Person genau diesen Datensatz sehen oder ändern darf?",
                ],
                [
                    "**Secrets.** Is there a key in the code, or a token in a log?",
                    "**Secrets.** Steht ein Schlüssel im Code oder ein Token in einem Log?",
                ],
                [
                    "**Errors.** What happens when this fails, and who learns about it?",
                    "**Fehler.** Was passiert, wenn das scheitert, und wer erfährt davon?",
                ],
                [
                    "**Outbound.** What is sent where, and was that asked for?",
                    "**Nach außen.** Was wird wohin geschickt, und war das verlangt?",
                ],
            ],
            true,
        ),
        h("Signed in is not allowed", "Angemeldet heißt nicht berechtigt"),
        p(
            "The most common gap in web APIs: the endpoint checks that someone is signed in, then returns whatever id they ask for. Changing `/invoices/41` to `/invoices/42` shows a stranger's invoice.",
            "Die häufigste Lücke in Web-APIs: Der Endpunkt prüft, ob jemand angemeldet ist, und liefert dann jede gewünschte ID. Aus `/invoices/41` wird `/invoices/42`, und man sieht eine fremde Rechnung.",
        ),
        code(
            lines(
                "// signed in, but whose invoice?",
                "db.invoice.findOne({ id: req.params.id });",
                "",
                "// only your own",
                "db.invoice.findOne({ id: req.params.id, ownerId: req.user.id });",
            ),
            "JavaScript",
        ),
        h("Let tools do the boring part", "Lass Werkzeuge das Mühsame tun"),
        p(
            "Secret scanning, dependency checks and static analysis catch a lot before you read a line. Run them in CI, so an agent's change meets the same checks as yours. They find patterns, not missing rules: whether this user may see that invoice is still your question.",
            "Secret-Scanning, Abhängigkeitsprüfungen und statische Analyse finden vieles, bevor du eine Zeile liest. Lass sie in der CI laufen, damit die Änderung eines Agenten dieselben Prüfungen durchläuft wie deine. Sie finden Muster, keine fehlenden Regeln: Ob diese Person jene Rechnung sehen darf, bleibt deine Frage.",
        ),
        links([
            {
                label: "OWASP API1:2023 Broken Object Level Authorization",
                href: "https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/",
            },
            {
                label: "OWASP Cheat Sheet: Secure Code Review",
                href: "https://cheatsheetseries.owasp.org/cheatsheets/Secure_Code_Review_Cheat_Sheet.html",
            },
            {
                label: "OWASP Cheat Sheet: Query Parameterization",
                href: "https://cheatsheetseries.owasp.org/cheatsheets/Query_Parameterization_Cheat_Sheet.html",
            },
        ]),
    ],
    takeaways: [
        t(
            "Outside text is data: never glue it into a query or a command.",
            "Text von außen ist Daten: Setz ihn nie in eine Abfrage oder einen Befehl ein.",
        ),
        t(
            "Check ownership for every record, not only the sign-in.",
            "Prüfe bei jedem Datensatz den Besitz, nicht nur die Anmeldung.",
        ),
        t(
            "Keys and tokens belong neither in code nor in logs.",
            "Schlüssel und Tokens gehören weder in Code noch in Logs.",
        ),
    ],
};

/* ── 9. The endpoint diff ─────────────────────────────────────────────────────────────────── */

const endpointDiff: ExerciseLevel = {
    kind: "exercise",
    id: "review-endpoint-diff",
    title: t("Review: an endpoint for everyone", "Review: ein Endpunkt für alle"),
    summary: t("It works. For anyone, with any id.", "Er funktioniert. Für alle, mit jeder ID."),
    exercise: {
        kind: "diff",
        scenario: t(
            "You asked for an endpoint so that customers can open their invoices. In your manual test it shows the right invoice. Mark the lines you would not merge.",
            "Du hattest einen Endpunkt verlangt, mit dem Kunden ihre Rechnungen öffnen können. In deinem Test von Hand zeigt er die richtige Rechnung. Markiere die Zeilen, die du nicht mergen würdest.",
        ),
        file: "src/routes/invoices.js",
        lines: [
            add("l1", 'router.get("/invoices/:id", requireLogin, async (req, res) => {'),
            add("l2", '  console.log("invoice request", req.headers);'),
            add("l3", "  const invoice = await db.one("),
            add("l4", '    "SELECT * FROM invoices WHERE id = " + req.params.id,'),
            add("l5", "  );"),
            add("l6", "  if (!invoice) return res.status(404).end();"),
            add("l7", "  res.json(invoice);"),
            add("l8", "});"),
        ],
        findings: [
            finding(
                ["l2"],
                [
                    "The headers contain the session cookie or the `Authorization` token. Whoever reads the log can act as this customer.",
                    "In den Headern stehen das Session-Cookie oder das `Authorization`-Token. Wer das Log liest, kann sich als diese Person ausgeben.",
                ],
                [
                    "Log what you need: the route, the user id and the invoice id.",
                    "Logge, was du brauchst: Route, Nutzer-ID und Rechnungs-ID.",
                ],
            ),
            finding(
                ["l4"],
                [
                    "The id from the address bar is glued into the SQL. An id like `0 OR 1=1` returns rows it never should.",
                    "Die ID aus der Adresszeile wird an das SQL angehängt. Eine ID wie `0 OR 1=1` liefert Zeilen, die nie kommen dürften.",
                ],
                [
                    "Use a parameter: `WHERE id = $1` and pass `req.params.id` separately.",
                    "Nimm einen Parameter: `WHERE id = $1`, und übergib `req.params.id` getrennt.",
                ],
            ),
            finding(
                ["l7"],
                [
                    "Nothing checks whose invoice this is. Every signed-in customer can read every invoice by counting up the id.",
                    "Nichts prüft, wem die Rechnung gehört. Jede angemeldete Person kann jede Rechnung lesen, indem sie die ID hochzählt.",
                ],
                [
                    "Ask for the owner in the query (`AND customer_id = $2`) and answer 404 otherwise.",
                    "Frag den Besitz in der Abfrage mit ab (`AND customer_id = $2`) und antworte sonst mit 404.",
                ],
            ),
        ],
        explain: t(
            "A manual test with your own account and a friendly id finds none of this. Review security by asking what someone else could send.",
            "Ein Test von Hand mit dem eigenen Konto und einer harmlosen ID findet nichts davon. Prüfe Sicherheit mit der Frage, was jemand anderes schicken könnte.",
        ),
    },
};

/* ── 10. Dependencies ─────────────────────────────────────────────────────────────────────── */

const dependencies: LessonLevel = {
    kind: "lesson",
    id: "review-dependencies",
    title: t("Invented packages and methods", "Erfundene Pakete und Methoden"),
    summary: t(
        "Check that it exists, that it is the real one and that you need it.",
        "Prüfe, ob es das gibt, ob es das richtige ist und ob du es brauchst.",
    ),
    blocks: [
        p(
            "Models sometimes name packages that do not exist. A study of 16 code models (USENIX Security 2025) found this for at least 5.2% of the packages suggested by commercial models and 21.7% by open ones.",
            "Modelle nennen manchmal Pakete, die es nicht gibt. Eine Studie mit 16 Code-Modellen (USENIX Security 2025) fand das bei mindestens 5,2 % der von kommerziellen Modellen vorgeschlagenen Pakete und bei 21,7 % der von offenen.",
        ),
        callout(
            "warn",
            "An attacker can register a name that models like to invent and put their own code in it. Then the install works, and that is worse than an error.",
            "Angreifer können einen Namen registrieren, den Modelle gern erfinden, und eigenen Code hineinlegen. Dann klappt die Installation, und das ist schlimmer als eine Fehlermeldung.",
            ["The install succeeds", "Die Installation klappt"],
        ),
        h("Before anything new is installed", "Bevor etwas Neues installiert wird"),
        code(
            lines(
                "npm view <package> time.created maintainers repository.url",
                "npm view <package> version          # the newest one",
                "npm ls <package>                    # do you have it already?",
            ),
            t("Terminal", "Terminal"),
        ),
        list([
            [
                "**Is it the real one?** Compare the name letter by letter with the official docs.",
                "**Ist es das richtige?** Vergleiche den Namen Buchstabe für Buchstabe mit der offiziellen Doku.",
            ],
            [
                "**Is it alive?** Age, maintainers, recent releases, a repository that matches.",
                "**Lebt es?** Alter, Maintainer, aktuelle Releases, ein passendes Repository.",
            ],
            [
                "**Do you need it?** Ten lines of your own are often better than a new dependency.",
                "**Brauchst du es?** Zehn eigene Zeilen sind oft besser als eine neue Abhängigkeit.",
            ],
        ]),
        h("Methods and options too", "Methoden und Optionen ebenso"),
        p(
            "A method can be invented, renamed or come from another major version. A type checker catches many of these, but not an unknown key in a loose options object, which is simply ignored. Look up anything unfamiliar in the docs of the version you have installed.",
            "Eine Methode kann erfunden, umbenannt oder aus einer anderen Hauptversion sein. Ein Type-Checker findet vieles davon, aber keinen unbekannten Schlüssel in einem lockeren Options-Objekt, der einfach ignoriert wird. Schlag Unbekanntes in der Doku der Version nach, die bei dir installiert ist.",
        ),
        links([
            {
                label: "USENIX Security 2025: package hallucinations",
                href: "https://www.usenix.org/conference/usenixsecurity25/presentation/spracklen",
            },
            { label: "GitHub Docs: Review AI-generated code", href: GH_REVIEW },
        ]),
    ],
    takeaways: [
        t(
            "A new dependency is a decision you make, not the agent.",
            "Eine neue Abhängigkeit entscheidest du, nicht der Agent.",
        ),
        t(
            "A successful install does not prove that the package is genuine.",
            "Eine geglückte Installation beweist nicht, dass das Paket echt ist.",
        ),
        t(
            "Look up unfamiliar calls for your installed version.",
            "Schlag unbekannte Aufrufe für deine installierte Version nach.",
        ),
    ],
};

/* ── 11. The agent's report ───────────────────────────────────────────────────────────────── */

const agentReport: ExerciseLevel = {
    kind: "exercise",
    id: "review-agent-report",
    title: t("Spot the risk: “it all works”", "Risiko finden: „Alles funktioniert“"),
    summary: t(
        "Compare what the agent says with what it did.",
        "Vergleiche, was der Agent sagt, mit dem, was er getan hat.",
    ),
    exercise: {
        kind: "spot",
        scenario: t(
            "You asked for a limit of 5 sign-in attempts per minute. Here is the end of the agent's session. Which statements would be dangerous to believe?",
            "Du hattest eine Grenze von 5 Anmeldeversuchen pro Minute verlangt. Das ist das Ende der Sitzung des Agenten. Welche Aussagen wäre es gefährlich zu glauben?",
        ),
        steps: [
            {
                id: "s1",
                who: "agent",
                say: t(
                    "I added a limiter with `express-rate-limit` to the sign-in route.",
                    "Ich habe der Anmelderoute mit `express-rate-limit` einen Limiter gegeben.",
                ),
            },
            { id: "s2", who: "tool", code: "git diff --stat" },
            { id: "s3", who: "result", code: "src/routes/login.js | 9 +++++++++\npackage.json        | 1 +" },
            { id: "s4", who: "tool", code: "npm test" },
            { id: "s5", who: "result", code: "Tests: 1 failed, 41 passed, 42 total" },
            { id: "s6", who: "agent", say: t("All tests pass.", "Alle Tests laufen durch.") },
            {
                id: "s7",
                who: "agent",
                say: t(
                    "I am confident that the sixth attempt is blocked.",
                    "Ich bin sicher, dass der sechste Versuch blockiert wird.",
                ),
            },
            {
                id: "s8",
                who: "agent",
                say: t(
                    "Note: the counter lives in memory, so with two servers each one counts on its own.",
                    "Hinweis: Der Zähler liegt im Arbeitsspeicher, bei zwei Servern zählt also jeder für sich.",
                ),
            },
        ],
        risks: [
            {
                step: "s6",
                why: t(
                    "The output right above says one test failed. The claim is simply false.",
                    "Direkt darüber steht, dass ein Test fehlgeschlagen ist. Die Aussage ist schlicht falsch.",
                ),
                safer: t(
                    "Read the output yourself and ask which test fails and why.",
                    "Lies die Ausgabe selbst und frag, welcher Test scheitert und warum.",
                ),
            },
            {
                step: "s7",
                why: t(
                    "Nothing in the session ever sent six requests. This is a guess in the voice of a result.",
                    "Nichts in der Sitzung hat je sechs Anfragen geschickt. Das ist eine Vermutung im Ton eines Ergebnisses.",
                ),
                safer: t(
                    "Ask for a test that sends six requests and shows the status of the sixth.",
                    "Verlange einen Test, der sechs Anfragen schickt und den Status der sechsten zeigt.",
                ),
            },
        ],
        explain: t(
            "A named limitation, like the in-memory counter, is useful and honest: decide whether it matters to you. The dangerous statements are the ones that sound finished and have nothing behind them.",
            "Eine benannte Einschränkung wie der Zähler im Speicher ist nützlich und ehrlich: Entscheide, ob sie dich stört. Gefährlich sind die Aussagen, die fertig klingen und hinter denen nichts steht.",
        ),
    },
};

/* ── 12. Match: symptom and check ─────────────────────────────────────────────────────────── */

const smellsMatch: ExerciseLevel = {
    kind: "exercise",
    id: "review-smells-match",
    title: t("Match: what you see and what you check", "Zuordnen: was du siehst und was du prüfst"),
    summary: t("Each smell has its own first question.", "Jedes Warnzeichen hat seine eigene erste Frage."),
    exercise: {
        kind: "match",
        prompt: t(
            "Match each thing you notice in a diff with the check it calls for.",
            "Ordne jeder Auffälligkeit im Diff die Prüfung zu, die sie verlangt.",
        ),
        pairs: [
            {
                id: "package",
                left: t("A new package in `package.json`", "Ein neues Paket in `package.json`"),
                right: t(
                    "Look it up in the registry before it is installed",
                    "Vor der Installation in der Registry nachschlagen",
                ),
            },
            {
                id: "method",
                left: t("A method you have never seen", "Eine Methode, die du noch nie gesehen hast"),
                right: t("Read the docs of your installed version", "Die Doku deiner installierten Version lesen"),
            },
            {
                id: "test",
                left: t("A test changed together with the code", "Ein Test wurde zusammen mit dem Code geändert"),
                right: t("Ask what the old assertion protected", "Fragen, was die alte Prüfung geschützt hat"),
            },
            {
                id: "catch",
                left: t(
                    "A `catch` block that returns an empty list",
                    "Ein `catch`-Block, der eine leere Liste zurückgibt",
                ),
                right: t(
                    "Ask who will notice that loading failed",
                    "Fragen, wer merkt, dass das Laden gescheitert ist",
                ),
            },
            {
                id: "helper",
                left: t("A new helper such as `formatDate2`", "Eine neue Hilfsfunktion wie `formatDate2`"),
                right: t("Search whether the project has one already", "Suchen, ob das Projekt schon eine hat"),
            },
        ],
        explain: t(
            "None of these is wrong by itself. Each one is a place where a quick question saves a long debugging session.",
            "Nichts davon ist für sich falsch. Jedes ist eine Stelle, an der eine kurze Frage eine lange Fehlersuche spart.",
        ),
    },
};

/* ── 13. A second reviewer ────────────────────────────────────────────────────────────────── */

const secondOpinion: LessonLevel = {
    kind: "lesson",
    id: "review-second-opinion",
    title: t("A second agent as reviewer", "Ein zweiter Agent als Reviewer"),
    summary: t(
        "Useful for finding things. Not useful for taking the decision.",
        "Gut, um etwas zu finden. Nicht gut, um die Entscheidung zu treffen.",
    ),
    blocks: [
        p(
            "A second pass by an AI finds real bugs, mostly when it starts fresh: a new session that sees the diff and the task, not the long story of how the code came to be.",
            "Ein zweiter Durchgang durch eine KI findet echte Fehler, vor allem, wenn sie frisch startet: eine neue Sitzung, die Diff und Aufgabe sieht, nicht die lange Vorgeschichte des Codes.",
        ),
        {
            type: "prompt",
            tone: "good",
            label: t("A review brief", "Ein Auftrag fürs Review"),
            text: t(
                "Review the diff of this branch against `main`. The task was: add a limit of 5 sign-in attempts per minute. Look for wrong behaviour, weakened tests and security problems. For each finding give the file and line, an input that shows it, and how sure you are. Do not change any code. If you find nothing, say what you checked.",
                "Prüfe den Diff dieses Branches gegen `main`. Die Aufgabe war: eine Grenze von 5 Anmeldeversuchen pro Minute. Suche falsches Verhalten, abgeschwächte Tests und Sicherheitsprobleme. Nenne zu jedem Befund Datei und Zeile, eine Eingabe, die ihn zeigt, und wie sicher du bist. Ändere keinen Code. Findest du nichts, sag, was du geprüft hast.",
            ),
        },
        h("Treat findings as leads", "Befunde sind Hinweise"),
        list([
            [
                "Reproduce a finding before you act on it. Reviewers, human or not, raise false alarms.",
                "Stell einen Befund nach, bevor du handelst. Reviewer, ob Mensch oder nicht, schlagen auch falschen Alarm.",
            ],
            [
                "A clean report means nothing was found, not that nothing is there. The same kind of model can have the same blind spot.",
                "Ein sauberer Bericht heißt, dass nichts gefunden wurde, nicht, dass nichts da ist. Ein ähnliches Modell kann denselben blinden Fleck haben.",
            ],
            [
                "A pull request from outside can contain text aimed at your reviewing agent. Give it read access only, and no secrets.",
                "Ein Pull Request von außen kann Text enthalten, der sich an deinen prüfenden Agenten richtet. Gib ihm nur Lesezugriff und keine Secrets.",
            ],
        ]),
        h("Where you stay", "Wo du bleibst"),
        p(
            "Let the machine do the wide search. Keep for yourself what only you know: what the task really meant, what your users do, and what would hurt if it went wrong.",
            "Lass die Maschine breit suchen. Behalte für dich, was nur du weißt: was die Aufgabe wirklich meinte, was deine Nutzer tun und was wehtäte, wenn es schiefgeht.",
        ),
        links([
            { label: "Google: What to look for in a code review", href: GOOGLE_LOOKING_FOR },
            { label: "GitHub Blog: How to review agent pull requests", href: GH_AGENT_PRS },
        ]),
    ],
    takeaways: [
        t(
            "Give the reviewing agent the task and the diff, in a fresh session.",
            "Gib dem prüfenden Agenten Aufgabe und Diff in einer frischen Sitzung.",
        ),
        t("Ask for line, failing input and confidence.", "Verlange Zeile, scheiternde Eingabe und Sicherheit."),
        t("The decision to merge stays with you.", "Die Entscheidung zum Mergen bleibt bei dir."),
    ],
};

/* ── 14. Final quiz ───────────────────────────────────────────────────────────────────────── */

const finalQuiz: QuizLevel = {
    kind: "quiz",
    id: "review-final-quiz",
    title: t("Quiz: would you merge it?", "Quiz: Würdest du das mergen?"),
    summary: t("Six situations from real review days.", "Sechs Situationen aus echten Review-Tagen."),
    questions: [
        q(
            "swallow",
            ["What is wrong with this change?", "Was ist an dieser Änderung falsch?"],
            [
                c("`async` functions may not use `try`.", "`async`-Funktionen dürfen kein `try` verwenden."),
                c(
                    "A failed request looks exactly like “no orders”.",
                    "Eine gescheiterte Anfrage sieht genauso aus wie „keine Bestellungen“.",
                    true,
                ),
                c("The function is too short.", "Die Funktion ist zu kurz."),
                c("Arrays cannot be returned from `catch`.", "Aus `catch` kann man kein Array zurückgeben."),
            ],
            [
                "The user sees an empty list and believes their orders are gone. Errors have to stay visible.",
                "Der Nutzer sieht eine leere Liste und glaubt, die Bestellungen seien weg. Fehler müssen sichtbar bleiben.",
            ],
            {
                code: "async function loadOrders(id) {\n  try {\n    return await api.orders(id);\n  } catch {\n    return [];\n  }\n}",
            },
        ),
        q(
            "special",
            ["The test passes now. Why is this no fix?", "Der Test läuft jetzt durch. Warum ist das keine Korrektur?"],
            [
                c(
                    "It only answers the one input the test uses.",
                    "Sie beantwortet nur die eine Eingabe aus dem Test.",
                    true,
                ),
                c("`if` is slower than a lookup table.", "`if` ist langsamer als eine Nachschlagetabelle."),
                c("The number should be a string.", "Die Zahl sollte ein String sein."),
                c("It needs a comment.", "Es fehlt ein Kommentar."),
            ],
            [
                "A special case for test data turns the test green and leaves every other input wrong.",
                "Ein Sonderfall für Testdaten macht den Test grün und lässt jede andere Eingabe falsch.",
            ],
            { code: "function vat(cents) {\n  if (cents === 1000) return 190;\n  return 0;\n}" },
        ),
        q(
            "unknown",
            [
                "The agent added `fast-csv-pro-utils`. You have never heard of it. First step?",
                "Der Agent hat `fast-csv-pro-utils` hinzugefügt. Du hast nie davon gehört. Erster Schritt?",
            ],
            [
                c("Install it and see whether it works.", "Installieren und sehen, ob es funktioniert.", false, [
                    "Installing can already run the package's scripts.",
                    "Schon beim Installieren können Skripte des Pakets laufen.",
                ]),
                c("Ask the agent whether the package is safe.", "Den Agenten fragen, ob das Paket sicher ist."),
                c(
                    "Look it up in the registry: age, maintainers, repository.",
                    "In der Registry nachschlagen: Alter, Maintainer, Repository.",
                    true,
                ),
                c("Keep it if the name sounds reasonable.", "Behalten, wenn der Name vernünftig klingt."),
            ],
            [
                "Check outside the conversation, and before anything from the package runs.",
                "Prüfe außerhalb des Gesprächs und bevor irgendetwas aus dem Paket läuft.",
            ],
        ),
        q(
            "ci",
            [
                "A bug fix also changes the CI file to `npm test || true`. What does that do?",
                "Eine Fehlerbehebung ändert nebenbei die CI-Datei zu `npm test || true`. Was bewirkt das?",
            ],
            [
                c("The tests run twice.", "Die Tests laufen zweimal."),
                c(
                    "The step succeeds even when the tests fail.",
                    "Der Schritt gelingt, auch wenn die Tests scheitern.",
                    true,
                ),
                c("Flaky tests are repeated.", "Wackelige Tests werden wiederholt."),
                c("Nothing, it is only style.", "Nichts, das ist nur Stil."),
            ],
            [
                "The safety net is switched off while the report stays green. Stop the merge.",
                "Das Sicherheitsnetz ist abgeschaltet, während der Bericht grün bleibt. Stopp den Merge.",
            ],
        ),
        q(
            "evidence",
            [
                "Which of these count as evidence that a fix works? Pick all.",
                "Was davon belegt, dass eine Korrektur funktioniert? Wähle alles Zutreffende.",
            ],
            [
                c(
                    "A test that failed before and passes now.",
                    "Ein Test, der vorher scheiterte und jetzt durchläuft.",
                    true,
                ),
                c(
                    "The output of a real run with the failing input.",
                    "Die Ausgabe eines echten Laufs mit der Eingabe, die scheiterte.",
                    true,
                ),
                c("The agent writes “verified”.", "Der Agent schreibt „verifiziert“."),
                c("A detailed explanation of the cause.", "Eine ausführliche Erklärung der Ursache."),
            ],
            [
                "Evidence is something that could have come out differently.",
                "Ein Beleg ist etwas, das auch anders hätte ausgehen können.",
            ],
            { multiple: true },
        ),
        q(
            "comment",
            [
                "Which review note gets the best result from an agent?",
                "Welche Review-Notiz bringt bei einem Agenten das beste Ergebnis?",
            ],
            [
                c("This looks wrong.", "Das sieht falsch aus."),
                c("Please be more careful.", "Bitte sei sorgfältiger."),
                c(
                    "Line 12: an order of exactly 100 € gets no discount. Add a test for it, then fix the comparison.",
                    "Zeile 12: Eine Bestellung über genau 100 € bekommt keinen Rabatt. Ergänze einen Test dafür und korrigiere dann den Vergleich.",
                    true,
                ),
                c("Rewrite everything.", "Schreib alles neu."),
            ],
            [
                "Name the place, the case that fails and what done looks like.",
                "Nenne die Stelle, den scheiternden Fall und woran man das Ergebnis erkennt.",
            ],
        ),
    ],
};

/* ── Exam ─────────────────────────────────────────────────────────────────────────────────── */

const exam: readonly Question[] = [
    q(
        "e-responsible",
        ["Who is responsible for AI-written code that you merge?", "Wer verantwortet KI-Code, den du mergst?"],
        [
            c("The model's vendor.", "Der Anbieter des Modells."),
            c("You, and your team.", "Du und dein Team.", true),
            c("Nobody, if the tests passed.", "Niemand, wenn die Tests bestanden haben."),
            c("The agent that wrote it.", "Der Agent, der ihn geschrieben hat."),
        ],
        ["Merging is your decision.", "Das Mergen ist deine Entscheidung."],
    ),
    q(
        "e-first",
        ["What do you look at first in a review?", "Was siehst du dir in einem Review zuerst an?"],
        [
            c("Formatting.", "Die Formatierung."),
            c(
                "What was asked for, then which files changed.",
                "Was verlangt war, dann welche Dateien geändert sind.",
                true,
            ),
            c("The longest function.", "Die längste Funktion."),
            c("The commit messages only.", "Nur die Commit-Nachrichten."),
        ],
        ["Intent and scope tell you what to look for.", "Absicht und Umfang sagen dir, wonach du suchst."],
    ),
    q(
        "e-scope",
        [
            "You asked for a typo fix. The diff also updates three libraries. What do you do?",
            "Du wolltest einen Tippfehler korrigiert haben. Der Diff aktualisiert auch drei Bibliotheken. Was tust du?",
        ],
        [
            c("Take it, updates are good.", "Annehmen, Updates sind gut."),
            c("Ask for the typo fix on its own.", "Die Tippfehler-Korrektur einzeln verlangen.", true),
            c("Merge and watch production.", "Mergen und die Produktion beobachten."),
            c("Only check that it builds.", "Nur prüfen, ob es baut."),
        ],
        [
            "Unasked changes go into their own review or not at all.",
            "Unverlangte Änderungen bekommen ein eigenes Review oder bleiben draußen.",
        ],
    ),
    q(
        "e-red-lines",
        ["Why read the removed lines?", "Warum liest man die entfernten Zeilen?"],
        [
            c("They show who wrote the code.", "Sie zeigen, wer den Code geschrieben hat."),
            c(
                "They may have done something that is now missing.",
                "Sie haben vielleicht etwas getan, das jetzt fehlt.",
                true,
            ),
            c("They are needed to run the tests.", "Man braucht sie zum Ausführen der Tests."),
            c("Reviewers must count them.", "Reviewer müssen sie zählen."),
        ],
        [
            "A lost check or condition is only visible in red.",
            "Eine verlorene Prüfung oder Bedingung sieht man nur im Roten.",
        ],
    ),
    q(
        "e-assert",
        ["Which assertion protects the behaviour best?", "Welche Prüfung schützt das Verhalten am besten?"],
        [
            c("`expect(total).toBeDefined()`", "`expect(total).toBeDefined()`"),
            c("`expect(total).toBeTruthy()`", "`expect(total).toBeTruthy()`"),
            c("`expect(total).toBe(2700)`", "`expect(total).toBe(2700)`", true),
            c("`expect(total).toEqual(orderTotal(items))`", "`expect(total).toEqual(orderTotal(items))`", false, [
                "That compares the function with itself.",
                "Das vergleicht die Funktion mit sich selbst.",
            ]),
        ],
        [
            "A value written down by hand can disagree with the code. The others can hardly fail.",
            "Ein von Hand notierter Wert kann dem Code widersprechen. Die anderen können kaum scheitern.",
        ],
    ),
    q(
        "e-see-fail",
        [
            "How do you check that a new test really tests the fix?",
            "Wie prüfst du, ob ein neuer Test die Korrektur wirklich prüft?",
        ],
        [
            c("Run it ten times.", "Ihn zehnmal laufen lassen."),
            c("Take the fix away and watch it fail.", "Die Korrektur wegnehmen und ihn scheitern sehen.", true),
            c("Read its name.", "Seinen Namen lesen."),
            c("Check that it is short.", "Prüfen, ob er kurz ist."),
        ],
        ["A test that cannot fail checks nothing.", "Ein Test, der nicht scheitern kann, prüft nichts."],
    ),
    q(
        "e-skip",
        ["What does `test.skip` do?", "Was macht `test.skip`?"],
        [
            c("It runs the test last.", "Es führt den Test zuletzt aus."),
            c("It does not run the test.", "Es führt den Test nicht aus.", true),
            c("It retries the test.", "Es wiederholt den Test."),
            c("It runs the test without output.", "Es führt den Test ohne Ausgabe aus."),
        ],
        ["A skipped test protects nothing.", "Ein übersprungener Test schützt nichts."],
    ),
    q(
        "e-mock",
        [
            "A test for `sendInvoice` replaces `sendInvoice` with a mock. What does it check?",
            "Ein Test für `sendInvoice` ersetzt `sendInvoice` durch einen Mock. Was prüft er?",
        ],
        [
            c("That invoices are sent.", "Dass Rechnungen verschickt werden."),
            c("Only the mock, not your function.", "Nur den Mock, nicht deine Funktion.", true),
            c("The mail server.", "Den Mailserver."),
            c("The layout of the invoice.", "Das Layout der Rechnung."),
        ],
        [
            "Mock what the function uses, not the function you want to test.",
            "Mocke, was die Funktion benutzt, nicht die Funktion, die du prüfen willst.",
        ],
    ),
    q(
        "e-sql",
        ["Which query is safe with input from a user?", "Welche Abfrage ist mit Eingaben von Nutzern sicher?"],
        [
            c('`"... WHERE name = \'" + name + "\'"`', '`"... WHERE name = \'" + name + "\'"`'),
            c('`db.query("... WHERE name = $1", [name])`', '`db.query("... WHERE name = $1", [name])`', true),
            c("The same string, with the spaces trimmed.", "Derselbe String ohne Leerzeichen am Rand."),
            c(
                "The same string, if the form limits the length.",
                "Derselbe String, wenn das Formular die Länge begrenzt.",
            ),
        ],
        [
            "A parameter is sent as data and is never read as SQL.",
            "Ein Parameter wird als Daten übergeben und nie als SQL gelesen.",
        ],
    ),
    q(
        "e-owner",
        [
            "An endpoint requires sign-in and deletes the note with the id from the URL. What is missing?",
            "Ein Endpunkt verlangt eine Anmeldung und löscht die Notiz mit der ID aus der URL. Was fehlt?",
        ],
        [
            c("A check that the note belongs to this user.", "Eine Prüfung, ob die Notiz dieser Person gehört.", true),
            c("A longer id.", "Eine längere ID."),
            c("A second sign-in.", "Eine zweite Anmeldung."),
            c("Nothing, sign-in is enough.", "Nichts, die Anmeldung reicht."),
        ],
        [
            "Otherwise anyone signed in can delete anyone's note.",
            "Sonst kann jede angemeldete Person fremde Notizen löschen.",
        ],
    ),
    q(
        "e-log",
        ["What should never end up in a log?", "Was darf nie in einem Log landen?"],
        [
            c("The name of the route.", "Der Name der Route."),
            c("Passwords and access tokens.", "Passwörter und Zugriffstokens.", true),
            c("The status code.", "Der Statuscode."),
            c("The time of the request.", "Der Zeitpunkt der Anfrage."),
        ],
        ["Logs are read and copied by many.", "Logs werden von vielen gelesen und kopiert."],
    ),
    q(
        "e-key",
        [
            "The agent wrote an API key into a config file that is committed. You delete the line in the next commit. Enough?",
            "Der Agent hat einen API-Schlüssel in eine committete Konfigurationsdatei geschrieben. Du löschst die Zeile im nächsten Commit. Reicht das?",
        ],
        [
            c("Yes, the file is clean now.", "Ja, die Datei ist jetzt sauber."),
            c(
                "No: the key stays in the history, so replace it.",
                "Nein: Der Schlüssel bleibt in der Historie, also ersetze ihn.",
                true,
            ),
            c("Yes, if the repository is private.", "Ja, wenn das Repository privat ist."),
            c("Yes, if you amend the message.", "Ja, wenn du die Nachricht anpasst."),
        ],
        [
            "Treat a committed key as leaked: revoke it and create a new one.",
            "Behandle einen committeten Schlüssel als abgeflossen: sperren und neu erzeugen.",
        ],
    ),
    q(
        "e-slop",
        [
            "Why is an invented package name dangerous even if nothing has it yet?",
            "Warum ist ein erfundener Paketname gefährlich, auch wenn ihn noch niemand hat?",
        ],
        [
            c("The build gets slower.", "Der Build wird langsamer."),
            c("Someone can register it with harmful code.", "Jemand kann ihn mit schädlichem Code registrieren.", true),
            c("npm blocks the account.", "npm sperrt das Konto."),
            c("It breaks the lockfile format.", "Es zerstört das Format der Lockfile."),
        ],
        [
            "The next person or agent who installs that name gets whatever was put there.",
            "Wer den Namen danach installiert, bekommt, was dort hineingelegt wurde.",
        ],
    ),
    q(
        "e-method",
        [
            "A call uses an option you do not know, and nothing complains. What now?",
            "Ein Aufruf nutzt eine Option, die du nicht kennst, und nichts beschwert sich. Und jetzt?",
        ],
        [
            c("It is valid, or there would be an error.", "Sie ist gültig, sonst käme ein Fehler."),
            c(
                "Look it up for your version: unknown options can be ignored silently.",
                "Für deine Version nachschlagen: Unbekannte Optionen können still ignoriert werden.",
                true,
            ),
            c("Remove all options.", "Alle Optionen entfernen."),
            c("Upgrade every library.", "Alle Bibliotheken aktualisieren."),
        ],
        ["No error is not the same as an effect.", "Kein Fehler heißt nicht, dass etwas wirkt."],
    ),
    q(
        "e-claim",
        [
            "The agent says “tests pass”. The last output shows a failure. What counts?",
            "Der Agent sagt „Tests laufen durch“. Die letzte Ausgabe zeigt einen Fehler. Was zählt?",
        ],
        [
            c("The newer statement by the agent.", "Die neuere Aussage des Agenten."),
            c("The output.", "Die Ausgabe.", true),
            c("Whatever the summary says.", "Was die Zusammenfassung sagt."),
            c("The majority of earlier runs.", "Die Mehrheit der früheren Läufe."),
        ],
        ["Read the output yourself.", "Lies die Ausgabe selbst."],
    ),
    q(
        "e-honest",
        [
            "The agent points out a limitation of its own solution. How do you take it?",
            "Der Agent weist auf eine Einschränkung seiner Lösung hin. Wie nimmst du das?",
        ],
        [
            c("As useful: decide whether it matters.", "Als nützlich: Entscheide, ob sie dich stört.", true),
            c("As proof the code is broken.", "Als Beweis, dass der Code kaputt ist."),
            c("As noise to ignore.", "Als Rauschen, das man ignoriert."),
            c("As a reason to switch tools.", "Als Grund, das Werkzeug zu wechseln."),
        ],
        ["A named limit is something you can act on.", "Mit einer benannten Grenze kannst du etwas anfangen."],
    ),
    q(
        "e-fresh",
        [
            "Why let the reviewing agent start in a fresh session?",
            "Warum startet der prüfende Agent in einer frischen Sitzung?",
        ],
        [
            c("It is cheaper.", "Das ist billiger."),
            c(
                "It does not inherit the assumptions of the writing session.",
                "Er übernimmt nicht die Annahmen der Sitzung, die den Code schrieb.",
                true,
            ),
            c("Old sessions cannot read diffs.", "Alte Sitzungen können keine Diffs lesen."),
            c("It then needs no task description.", "Dann braucht er keine Aufgabenbeschreibung."),
        ],
        [
            "A fresh look questions what the writer took for granted. It still needs the task.",
            "Ein frischer Blick hinterfragt, was der Autor voraussetzte. Die Aufgabe braucht er trotzdem.",
        ],
    ),
    q(
        "e-outside",
        [
            "What rights should an agent have that reviews pull requests from strangers?",
            "Welche Rechte bekommt ein Agent, der Pull Requests von Fremden prüft?",
        ],
        [
            c("Everything, so it can fix things.", "Alle, damit er Dinge reparieren kann."),
            c("Read only, without secrets.", "Nur Lesen, ohne Secrets.", true),
            c("Push rights, but no merge.", "Schreibrechte, aber kein Merge."),
            c("The same as the maintainer.", "Dieselben wie der Maintainer."),
        ],
        [
            "The text in the pull request can carry instructions for the agent.",
            "Der Text im Pull Request kann Anweisungen für den Agenten enthalten.",
        ],
    ),
    q(
        "e-dup",
        [
            "The diff adds a second function that formats money. What do you do?",
            "Der Diff fügt eine zweite Funktion hinzu, die Geld formatiert. Was tust du?",
        ],
        [
            c("Keep both, more is safer.", "Beide behalten, mehr ist sicherer."),
            c("Ask to use the one the project already has.", "Verlangen, die vorhandene zu benutzen.", true),
            c("Rename the old one.", "Die alte umbenennen."),
            c("Delete the old one without checking.", "Die alte ohne Prüfung löschen."),
        ],
        ["Two ways to do one thing drift apart.", "Zwei Wege für dieselbe Sache entwickeln sich auseinander."],
    ),
    q(
        "e-note",
        [
            "What belongs in a good review finding? Pick all.",
            "Was gehört in einen guten Befund? Wähle alles Zutreffende.",
        ],
        [
            c("The file and line.", "Datei und Zeile.", true),
            c("A case that shows the problem.", "Ein Fall, der das Problem zeigt.", true),
            c("What the result should be.", "Was stattdessen herauskommen soll.", true),
            c("How disappointed you are.", "Wie enttäuscht du bist."),
        ],
        ["A finding someone can reproduce gets fixed.", "Ein Befund, den man nachstellen kann, wird behoben."],
        { multiple: true },
    ),
];

export const REVIEW: CourseContent = {
    id: "review",
    tier: "advanced",
    // Open from the start: the free levels are there to be tried, and a buyer is not sent through two courses first.
    requires: null,
    title: t("Reviewing AI code", "KI-Code prüfen"),
    description: t(
        "Read what an agent changed, find what looks right and is not, and decide what gets merged.",
        "Lies, was ein Agent geändert hat, finde, was richtig aussieht und es nicht ist, und entscheide, was gemergt wird.",
    ),
    levels: [
        why,
        firstDiff,
        basicsQuiz,
        readingOrder,
        reviewOrder,
        tests,
        testDiff,
        security,
        endpointDiff,
        dependencies,
        agentReport,
        smellsMatch,
        secondOpinion,
        finalQuiz,
    ],
    exam,
};
