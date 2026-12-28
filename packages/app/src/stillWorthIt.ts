import { L, m, type Localized } from "@mastery/i18n/text";

/**
 * "Learning this yourself in 2026: still a thing?" The question on the hub's home page and on the
 * front page of every app, with the short answer. Data only (no React); ui/StillWorthIt.tsx draws it.
 *
 * The year is a value in the question, so it moves on by itself (see `currentYear`). A new live app
 * needs an entry here; a test says so. Keep each text short and about what the app really teaches.
 */

export interface StillWorthItText {
    question: (year: number) => Localized;
    /** Why it is still worth learning, although AI writes code. Follows the "Yes." */
    why: Localized;
    /** What this app has you do about it. */
    here: Localized;
}

export const STILL_WORTH_IT_YES = L("Yes.", "Ja.", "the short answer to whether something is still worth learning");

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

/** By app id (registry.ts), plus `hub` for devmastery.org itself. */
export const STILL_WORTH_IT: Readonly<Record<string, StillWorthItText>> = {
    hub: {
        question: year =>
            L(
                m`Learning to code yourself in ${year}: still a thing?`,
                m`${year} noch selbst programmieren lernen: lohnt sich das?`,
            ),
        why: L(
            "Coding agents write a lot of code now, and someone still has to tell whether it is right. You can only do that with things you have understood yourself.",
            "Coding-Agents schreiben inzwischen viel Code, und jemand muss trotzdem erkennen, ob er stimmt. Das kannst du nur bei Dingen, die du selbst verstanden hast.",
        ),
        here: L(
            "So in these games you do it yourself, one small task at a time, instead of watching someone else.",
            "Deshalb machst du in diesen Spielen alles selbst, eine kleine Aufgabe nach der anderen, statt anderen zuzuschauen.",
        ),
    },
    git: {
        question: year =>
            L(m`Learning Git yourself in ${year}: still a thing?`, m`${year} noch selbst Git lernen: lohnt sich das?`),
        why: L(
            "An agent can commit, branch and rebase for you. When that goes wrong, you are the one who has to know that the lost commit is usually still in the reflog, and whether a force push is safe.",
            "Ein Agent kann für dich committen, branchen und rebasen. Wenn dabei etwas schiefgeht, musst du wissen, dass der verlorene Commit meist noch im Reflog steht und ob ein Force-Push gefahrlos ist.",
        ),
        here: L(
            "Here you type every command yourself and watch the commit graph change, so you can picture what an agent is about to do.",
            "Hier tippst du jeden Befehl selbst und siehst, wie sich der Commit-Graph ändert. Dann kannst du dir auch vorstellen, was ein Agent gerade vorhat.",
        ),
    },
    sql: {
        question: year =>
            L(m`Learning SQL yourself in ${year}: still a thing?`, m`${year} noch selbst SQL lernen: lohnt sich das?`),
        why: L(
            "AI writes a query in seconds, and a wrong one often runs without any error. It just returns wrong numbers, for example because a join counted orders twice. You only notice if you can read the query.",
            "KI schreibt eine Abfrage in Sekunden, und eine falsche läuft oft ohne Fehlermeldung. Sie liefert einfach falsche Zahlen, etwa weil ein Join Bestellungen doppelt zählt. Das merkst du nur, wenn du die Abfrage lesen kannst.",
        ),
        here: L(
            "Here you write queries against real SQLite and see every row, until you spot such mistakes yourself.",
            "Hier schreibst du Abfragen in echtem SQLite und siehst jede Zeile, bis du solche Fehler selbst erkennst.",
        ),
    },
    terminal: {
        question: year =>
            L(
                m`Learning the terminal yourself in ${year}: still a thing?`,
                m`${year} noch selbst das Terminal lernen: lohnt sich das?`,
            ),
        why: L(
            "Coding agents work in your shell and ask before they run a command. If you cannot read that command, your OK is a guess.",
            "Coding-Agents arbeiten in deiner Shell und fragen, bevor sie einen Befehl ausführen. Wenn du den Befehl nicht lesen kannst, ist dein OK geraten.",
        ),
        here: L(
            "Here you practise files, pipes, permissions and scripts in a simulated shell, where a wrong command costs nothing.",
            "Hier übst du Dateien, Pipes, Rechte und Skripte in einer simulierten Shell, in der ein falscher Befehl nichts kostet.",
        ),
    },
    api: {
        question: year =>
            L(
                m`Learning APIs yourself in ${year}: still a thing?`,
                m`${year} noch selbst APIs lernen: lohnt sich das?`,
            ),
        why: L(
            "Agents call APIs all day, and AI writes the code that calls them. When a request fails or a token may do too much, someone has to read the response and know what it means.",
            "Agents rufen den ganzen Tag APIs auf, und KI schreibt den Code dafür. Wenn ein Request scheitert oder ein Token zu viel darf, muss jemand die Antwort lesen und verstehen.",
        ),
        here: L(
            "Here you send requests to a practice server and read what comes back: status codes, headers and JSON.",
            "Hier schickst du Requests an einen Übungsserver und liest, was zurückkommt: Statuscodes, Header und JSON.",
        ),
    },
    frontend: {
        question: year =>
            L(m`Learning CSS yourself in ${year}: still a thing?`, m`${year} noch selbst CSS lernen: lohnt sich das?`),
        why: L(
            "AI builds you a page in a minute. Then it breaks on a phone or a button sits slightly off, and asking again often does not fix it. If you know CSS, you fix it yourself.",
            "KI baut dir in einer Minute eine Seite. Dann zerbricht das Layout auf dem Handy oder ein Button sitzt leicht schief, und noch mal fragen hilft oft nicht. Wer CSS kann, repariert das selbst.",
        ),
        here: L(
            "Here you change CSS and Tailwind and see the page react at once, from the box model to grid.",
            "Hier änderst du CSS und Tailwind und siehst sofort, wie die Seite reagiert, vom Box-Modell bis Grid.",
        ),
    },
    python: {
        question: year =>
            L(
                m`Learning Python yourself in ${year}: still a thing?`,
                m`${year} noch selbst Python lernen: lohnt sich das?`,
            ),
        why: L(
            "AI writes good Python, and now and then it is wrong while sounding completely sure. To catch that you have to read the code, follow a traceback and test the edge cases.",
            "KI schreibt gutes Python, und ab und zu liegt sie daneben und klingt dabei völlig sicher. Um das zu merken, musst du den Code lesen, einem Traceback folgen und die Randfälle testen.",
        ),
        here: L(
            "Here you write the code yourself, run it in your browser and have it checked by tests.",
            "Hier schreibst du den Code selbst, führst ihn im Browser aus und lässt ihn durch Tests prüfen.",
        ),
    },
    rust: {
        question: year =>
            L(
                m`Learning Rust yourself in ${year}: still a thing?`,
                m`${year} noch selbst Rust lernen: lohnt sich das?`,
            ),
        why: L(
            "When the borrow checker complains, an agent may silence it with one more clone(). The code then compiles, and you should know what you paid for that.",
            "Wenn der Borrow Checker meckert, bringt ihn ein Agent vielleicht mit einem weiteren clone() zum Schweigen. Dann kompiliert der Code, und du solltest wissen, was das kostet.",
        ),
        here: L(
            "Here you learn to read real rustc messages and find the line that causes them.",
            "Hier lernst du, echte rustc-Meldungen zu lesen und die Zeile zu finden, die sie auslöst.",
        ),
    },
    agentic: {
        question: year =>
            L(
                m`Learning to work with agents in ${year}: still a thing?`,
                m`${year} noch lernen, mit Agents zu arbeiten: lohnt sich das?`,
            ),
        why: L(
            "Anyone can type a wish into an agent. Good results need a clear task, a plan you check and a diff you really read.",
            "Einen Wunsch in einen Agent tippen kann jeder. Gute Ergebnisse brauchen eine klare Aufgabe, einen Plan, den du prüfst, und einen Diff, den du wirklich liest.",
        ),
        here: L(
            "Here you practise prompting, code review, MCP servers and skills, and you stay the one who decides.",
            "Hier übst du Prompting, Code-Review, MCP-Server und Skills, und am Ende entscheidest du.",
        ),
    },
    math: {
        question: year =>
            L(
                m`Learning math yourself in ${year}: still a thing?`,
                m`${year} noch selbst Mathe lernen: lohnt sich das?`,
            ),
        why: L(
            "AI solves many problems, and its answer looks just as sure when it is wrong. With a feel for numbers and graphs you notice that a result cannot be right.",
            "KI löst viele Aufgaben, und ihre Antwort wirkt genauso sicher, wenn sie falsch ist. Mit einem Gefühl für Zahlen und Graphen merkst du, dass ein Ergebnis nicht stimmen kann.",
        ),
        here: L(
            "Here you get fresh numbers every time and drag points and graphs until it clicks.",
            "Hier bekommst du jedes Mal neue Zahlen und ziehst Punkte und Graphen, bis es klick macht.",
        ),
    },
    robotics: {
        question: year =>
            L(
                m`Learning robotics yourself in ${year}: still a thing?`,
                m`${year} noch selbst Robotik lernen: lohnt sich das?`,
            ),
        why: L(
            "AI can write controller code, but the robot is real. A wrong gain or a missing resistor shows up as a shaking motor or a burnt part. You need the theory to see it coming.",
            "KI kann Code für die Regelung schreiben, aber der Roboter ist echt. Ein falscher Verstärkungsfaktor oder ein fehlender Widerstand zeigt sich als zitternder Motor oder verschmortes Bauteil. Mit der Theorie siehst du das kommen.",
        ),
        here: L(
            "Here you try circuits, robot arms and PID controllers in simulations, where nothing can burn.",
            "Hier probierst du Schaltungen, Roboterarme und PID-Regler in Simulationen aus, in denen nichts durchbrennen kann.",
        ),
    },
    network: {
        question: year =>
            L(
                m`Learning networking yourself in ${year}: still a thing?`,
                m`${year} noch selbst Netzwerke lernen: lohnt sich das?`,
            ),
        why: L(
            "AI can draft a router config for you. One wrong ACL line and you have locked yourself out of the device, and then you have to know what to undo.",
            "KI kann dir eine Router-Konfiguration entwerfen. Eine falsche ACL-Zeile, und du hast dich selbst aus dem Gerät ausgesperrt. Dann musst du wissen, was du zurücknehmen musst.",
        ),
        here: L(
            "Here you configure simulated routers and switches and check with ping whether it works.",
            "Hier konfigurierst du simulierte Router und Switches und prüfst mit Ping, ob es läuft.",
        ),
    },
};
