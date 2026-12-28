import { L, m, same, type Localized } from "@mastery/i18n/text";

/**
 * "Learning this yourself in 2026: still a thing?" The question on the hub's home page and on the
 * front page of every app, answered with "Yes." and one reason, then shown: an AI agent breaks something
 * and the visitor picks the move that saves it. Data only (no React); ui/StillWorthIt.tsx draws it.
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
    /** Why it is still worth learning, in one sentence that follows the "Yes.". */
    because: Localized;
    /** What the app has you do about it, in one sentence beside its "Play now". */
    course: Localized;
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
        because: L(
            "Because the agent runs Git for you, but you need to know the way back.",
            "Weil der Agent für dich Git bedient, du aber den Rückweg kennen musst.",
        ),
        course: L(
            "In the game you type every command and watch the graph.",
            "Im Spiel tippst du jeden Befehl selbst und siehst den Graph.",
        ),
        agent: "git reset --hard HEAD~3",
        broken: L("3 commits gone", "3 Commits weg"),
        fixed: L("All back", "Alles wieder da"),
        choices: [{ label: same("git push --force") }, { label: same("git reflog"), right: true }],
        fix: ["git reflog", "git reset --hard HEAD@{1}"],
    },
    sql: {
        question: year =>
            L(m`Learning SQL yourself in ${year}: still a thing?`, m`${year} noch selbst SQL lernen: lohnt sich das?`),
        because: L(
            "Because a wrong query runs without any error: 750 instead of 450.",
            "Weil eine falsche Abfrage ohne Fehlermeldung läuft: 750 statt 450.",
        ),
        course: L(
            "You write the queries yourself, on real SQLite.",
            "Du schreibst die Abfragen selbst, in echtem SQLite.",
        ),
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
        because: L(
            "Because your “y” only counts if you can read the command.",
            "Weil dein „y“ nur zählt, wenn du den Befehl lesen kannst.",
        ),
        course: L(
            "You practise in a shell where nothing can break.",
            "Du übst in einer Shell, in der nichts kaputtgehen kann.",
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
        because: L(
            "Because “*” works just as well. Nothing warns you before users are gone.",
            "Weil „*“ genauso läuft. Niemand warnt dich, bevor Nutzer weg sind.",
        ),
        course: L("You send requests and read every response.", "Du schickst Requests und liest jede Antwort selbst."),
        agent: 'createToken({ scope: "*" })',
        broken: L("It can delete users", "Darf Nutzer löschen"),
        fixed: L("Read only", "Nur noch lesen"),
        choices: [{ label: same("expiresIn: never") }, { label: same('scope: "orders:read"'), right: true }],
        fix: ['createToken({ scope: "orders:read" })'],
    },
    frontend: {
        question: year =>
            L(m`Learning CSS yourself in ${year}: still a thing?`, m`${year} noch selbst CSS lernen: lohnt sich das?`),
        because: L(
            "Because it looked fine to the agent, and you have to find the guilty line.",
            "Weil es für den Agent gut aussah und du die schuldige Zeile finden musst.",
        ),
        course: L(
            "You change CSS and watch the page react at once.",
            "Du änderst CSS und siehst die Seite sofort reagieren.",
        ),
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
        because: L(
            "Because code can look right until the list is empty.",
            "Weil Code richtig aussehen kann, bis die Liste leer ist.",
        ),
        course: L("You write the code, and tests check it.", "Du schreibst den Code selbst, Tests prüfen ihn."),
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
        because: L(
            "Because you need to get the error to tell a fix from a cover-up.",
            "Weil du den Fehler verstehen musst, um Lösung und Pflaster zu unterscheiden.",
        ),
        course: L(
            "You read real rustc messages and find the cause.",
            "Du liest echte rustc-Meldungen und findest die Ursache.",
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
        because: L(
            "Because “all tests green” can also mean the test is gone.",
            "Weil „alle Tests grün“ auch heißen kann: Der Test ist weg.",
        ),
        course: L("You practise prompts, reviews, MCP and skills.", "Du übst Prompts, Reviews, MCP und Skills."),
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
        because: L(
            "Because a wrong answer sounds just as sure as a right one.",
            "Weil eine falsche Antwort genauso sicher klingt wie eine richtige.",
        ),
        course: L("You drag points and graphs until it clicks.", "Du ziehst Punkte und Graphen, bis es klick macht."),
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
        because: L(
            "Because a harmless-looking number makes a real arm shake.",
            "Weil eine harmlos aussehende Zahl einen echten Arm zittern lässt.",
        ),
        course: L(
            "You test circuits and controllers, and nothing burns.",
            "Du testest Schaltungen und Regler, ohne etwas zu verbrennen.",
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
        because: L(
            "Because one line can cut everything off, and you need to know which.",
            "Weil eine Zeile alles kappen kann und du wissen musst, welche.",
        ),
        course: L(
            "You configure simulated routers and check with ping.",
            "Du konfigurierst simulierte Router und prüfst mit Ping.",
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
