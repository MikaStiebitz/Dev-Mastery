import { L, m, same, type Localized } from "@mastery/i18n/text";

/**
 * "Learning this yourself in 2026: still a thing?" The question on the hub's home page and on the
 * front page of every app, answered by playing: an AI agent breaks something, the visitor picks the
 * move that saves it, and the answer is "Yes.". Data only (no React); ui/StillWorthIt.tsx draws it.
 *
 * The year is a value in the question, so it moves on by itself (see `currentYear`). A new live app
 * needs a scene here and a picture in ui/StillWorthItScenes.tsx; tests say so. The commands have to be
 * true to life: the right move really fixes it, and the wrong one really does not.
 */

export interface StillWorthItChoice {
    label: Localized;
    /** The move that saves it. Exactly one of the two. */
    right?: true;
}

export interface StillWorthItScene {
    question: (year: number) => Localized;
    /** What the agent writes. Code, the same in every language. */
    agent: string;
    /** A few words on what is wrong now. */
    broken: Localized;
    /** A few words on what is right again. */
    fixed: Localized;
    choices: readonly [StillWorthItChoice, StillWorthItChoice];
    /** What gets typed after the right move. Code. */
    fix: readonly string[];
}

/** The few words around every scene. */
export const STILL_WORTH_IT_WORDS = {
    yes: L("Yes.", "Ja.", "the short answer to whether something is still worth learning"),
    move: L("Your move", "Du bist dran", "in a game: it is now the player's turn"),
    wrong: L("Not that one", "Der nicht", "in a game: the player picked the wrong move"),
    again: L("Again", "Nochmal", "button: replay the little scene"),
    next: L("Next one", "Nächste", "button: show the next little scene"),
    play: L("Play now", "Jetzt spielen"),
    agent: L("AI agent", "KI-Agent"),
};

/** The year the pages were written in: the lower limit when a build passes no year. */
export const FIRST_YEAR = 2026;

/**
 * The year the static page is built with (`NEXT_PUBLIC_BUILD_YEAR`, next.config.js), so the server's
 * HTML and the first render in the browser agree.
 */
export function buildYear(configured: string | undefined): number {
    const year = Number(configured);
    return Number.isInteger(year) && year > FIRST_YEAR ? year : FIRST_YEAR;
}

/** The year the visitor is in. A clock that runs behind never takes the page back before its build. */
export function currentYear(built: number, now: Date = new Date()): number {
    return Math.max(built, now.getFullYear());
}

/** By app id (registry.ts). The hub plays through all of them, in the registry's order. */
export const STILL_WORTH_IT: Readonly<Record<string, StillWorthItScene>> = {
    git: {
        question: year =>
            L(m`Learning Git yourself in ${year}: still a thing?`, m`${year} noch selbst Git lernen: lohnt sich das?`),
        agent: "git reset --hard HEAD~3",
        broken: L("3 commits gone", "3 Commits weg"),
        fixed: L("All back", "Alles wieder da"),
        choices: [{ label: same("git push --force") }, { label: same("git reflog"), right: true }],
        fix: ["git reflog", "git reset --hard HEAD@{1}"],
    },
    sql: {
        question: year =>
            L(m`Learning SQL yourself in ${year}: still a thing?`, m`${year} noch selbst SQL lernen: lohnt sich das?`),
        agent: "SUM(o.total) … JOIN items",
        broken: L("The total is wrong", "Die Summe stimmt nicht"),
        fixed: L("Correct total", "Summe stimmt"),
        choices: [{ label: same("WHERE EXISTS (…)"), right: true }, { label: same("SUM(DISTINCT o.total)") }],
        fix: ["WHERE EXISTS (SELECT 1 FROM items …)"],
    },
    terminal: {
        question: year =>
            L(
                m`Learning the terminal yourself in ${year}: still a thing?`,
                m`${year} noch selbst das Terminal lernen: lohnt sich das?`,
            ),
        agent: 'rm -rf "$DIR/"*   # run? [y/n]',
        broken: L("About to wipe everything", "Gleich ist alles weg"),
        fixed: L("Caught in time", "Rechtzeitig gemerkt"),
        choices: [{ label: same("y") }, { label: same('echo "$DIR"'), right: true }],
        fix: ['echo "$DIR"   # prints nothing!'],
    },
    api: {
        question: year =>
            L(
                m`Learning APIs yourself in ${year}: still a thing?`,
                m`${year} noch selbst APIs lernen: lohnt sich das?`,
            ),
        agent: 'createToken({ scope: "*" })',
        broken: L("It can delete users", "Darf Nutzer löschen"),
        fixed: L("Read only", "Nur noch lesen"),
        choices: [{ label: same("expiresIn: never") }, { label: same('scope: "orders:read"'), right: true }],
        fix: ['createToken({ scope: "orders:read" })'],
    },
    frontend: {
        question: year =>
            L(m`Learning CSS yourself in ${year}: still a thing?`, m`${year} noch selbst CSS lernen: lohnt sich das?`),
        agent: ".button { width: 600px }",
        broken: L("Broken on phones", "Kaputt am Handy"),
        fixed: L("Fits", "Passt"),
        choices: [{ label: same("max-width: 100%"), right: true }, { label: same("zoom: 0.5") }],
        fix: [".button { max-width: 100% }"],
    },
    python: {
        question: year =>
            L(
                m`Learning Python yourself in ${year}: still a thing?`,
                m`${year} noch selbst Python lernen: lohnt sich das?`,
            ),
        agent: "return sum(xs) / len(xs)",
        broken: L("Crashes on an empty list", "Absturz bei leerer Liste"),
        fixed: L("All tests pass", "Alle Tests grün"),
        choices: [{ label: same("except: pass") }, { label: same("if not xs: return 0"), right: true }],
        fix: ["if not xs: return 0"],
    },
    rust: {
        question: year =>
            L(
                m`Learning Rust yourself in ${year}: still a thing?`,
                m`${year} noch selbst Rust lernen: lohnt sich das?`,
            ),
        agent: 'let b = a; println!("{a}");',
        broken: L("Does not compile", "Kompiliert nicht"),
        fixed: L("Compiles", "Kompiliert"),
        choices: [{ label: same("let b = &a;"), right: true }, { label: same("unsafe { }") }],
        fix: ['let b = &a; println!("{a}");'],
    },
    agentic: {
        question: year =>
            L(
                m`Learning to work with agents in ${year}: still a thing?`,
                m`${year} noch lernen, mit Agents zu arbeiten: lohnt sich das?`,
            ),
        agent: "✓ done, all tests green",
        broken: L("It deleted the test", "Der Test ist gelöscht"),
        fixed: L("The test is back", "Der Test ist zurück"),
        choices: [
            { label: L("Approve", "Annehmen", "button: accept the change an agent made") },
            { label: L("Reject", "Ablehnen", "button: refuse the change an agent made"), right: true },
        ],
        fix: ["git restore total.test.js"],
    },
    math: {
        question: year =>
            L(
                m`Learning math yourself in ${year}: still a thing?`,
                m`${year} noch selbst Mathe lernen: lohnt sich das?`,
            ),
        agent: "a = 3, b = 4  →  c = 7",
        broken: L("Sounds right, is wrong", "Klingt gut, ist falsch"),
        fixed: L("Proven", "Bewiesen"),
        choices: [{ label: same("c = 7") }, { label: same("c = 5"), right: true }],
        fix: ["c = √(9 + 16) = 5"],
    },
    robotics: {
        question: year =>
            L(
                m`Learning robotics yourself in ${year}: still a thing?`,
                m`${year} noch selbst Robotik lernen: lohnt sich das?`,
            ),
        agent: "Kp = 90",
        broken: L("The arm is shaking", "Der Arm zittert"),
        fixed: L("Holds still", "Steht ruhig"),
        choices: [{ label: same("Kp = 8"), right: true }, { label: same("Kp = 200") }],
        fix: ["Kp = 8"],
    },
    network: {
        question: year =>
            L(
                m`Learning networking yourself in ${year}: still a thing?`,
                m`${year} noch selbst Netzwerke lernen: lohnt sich das?`,
            ),
        agent: "5 deny ip any any",
        broken: L("Network down", "Netz ist tot"),
        fixed: L("Back online", "Wieder online"),
        choices: [{ label: same("permit ip any any") }, { label: same("no 5"), right: true }],
        fix: ["no 5"],
    },
};

/** The hub asks about programming as a whole, above whichever scene is on. */
export const hubQuestion = (year: number): Localized =>
    L(
        m`Learning to code yourself in ${year}: still a thing?`,
        m`${year} noch selbst programmieren lernen: lohnt sich das?`,
    );
