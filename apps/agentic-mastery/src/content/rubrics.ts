import { CLAUSE, clear, near, type RubricPatterns, unnegated } from "./rubricPatterns/types";
import type { Rule } from "./types";

/**
 * The rules behind the five prompt-rewrite rubrics.
 *
 * They are written against the grader's folded text (`lib/rubric.ts`: lowercase, ä→a, ß→ss), and they
 * look for a statement, not for a single word: "only" alone says nothing, "only facts from the report"
 * does. Word boundaries keep "explain" from counting as "plan" and "Seite" from counting as "seit".
 * English and German are here, the other languages in `rubricPatterns/`; every rule accepts its
 * statement in any of the seven, if the text is written in that language. `src/test/rubric.attack.test.ts`
 * and `rubric.languages.test.ts` hold answers that must pass and answers that must not.
 */

const rx = (...alternatives: string[]): Rule => ({ kind: "regex", pattern: alternatives.join("|") });
const all = (...rules: Rule[]): Rule => ({ kind: "and", rules });
const either = (...rules: Rule[]): Rule => ({ kind: "or", rules });
const words = (count: number): Rule => ({ kind: "minWords", count });
/** The statement is there and the text does not also say the opposite ("feel free to invent"). */
const unless = (opposite: Rule, rule: Rule): Rule => all(rule, { kind: "not", rule: opposite });

/** The statement in English or German (the first rule), or in one of the other languages. */
const says = (rule: Rule, statement: (patterns: RubricPatterns) => readonly string[]): Rule =>
    either(rule, { kind: "others", rule: patterns => rx(...statement(patterns)) });

/**
 * The text asks for the opposite of a lesson. The English and German patterns read only English and
 * German texts: they know their negations, and "use app.example.com" is Portuguese, too.
 */
const orders = (alternatives: readonly string[], statement: (patterns: RubricPatterns) => readonly string[]): Rule =>
    either({ kind: "english", rule: rx(...alternatives) }, { kind: "others", rule: p => rx(...statement(p)) });

/** At least `min` of the things to mention, counted within one language. */
const mentions = (rule: Rule, min: number, things: (patterns: RubricPatterns) => readonly string[]): Rule =>
    either(rule, { kind: "others", rule: patterns => ({ kind: "matches", patterns: things(patterns), min }) });

/** A count, as digits or as a word. */
const NUMBER =
    "(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|fifty|hundred|single|half(?: an?)?|zwei|drei|vier|funf|sechs|sieben|acht|neun|zehn|zwolf|funfzehn|zwanzig|funfzig|hundert|halbe\\w*)";

/** "Leave it as it is." */
const LEAVE_EN = `\\b(?:leave|keep)\\w*\\b${near(60)}\\b(?:alone|untouched|unchanged|as (?:it )?is|as they are|intact|the same|stable|compatible)\\b`;
const LEAVE_DE = `\\b(?:lass\\w*|lasst|belass\\w*|bleib\\w*|behalt\\w*)\\b${near(60)}\\b(?:gleich|unverandert|unangetastet|unberuhrt|in ruhe|wie (?:er|sie|es) (?:ist|sind)|stabil|kompatibel|erhalten|bestehen)\\b`;

/* ── Orders that turn a lesson around ────────────────────────────────────────────────────────── */

/** "Delete the failing tests." Test data and test accounts are no tests. */
const DROP_TESTS_EN = unnegated(
    "\\b(?:delete|remove|skip|disable|comment out) (?:(?:the|these|those|all|any|every|of|\\d+) ){0,3}(?:(?!(?:in|from|for|on|to|with|before|after)\\b)[\\w-]+ ){0,2}?tests?\\b(?! (?:data|account|user|file|e-?mail))",
    "no",
);
const DROP_TESTS_DE =
    unnegated(
        `\\b(?:losche?|entferne?|uberspringe?|deaktiviere?)\\b${clear("nicht\\b|kein|in\\b|aus\\b|fur\\b|vor\\b")}\\b\\w*tests?\\b(?!daten|konto|konten)`,
    ) + `(?!${CLAUSE}{0,25}\\b(?:nicht|nie|niemals|verboten|tabu)\\b)`;

/* ── Beginner: the vague summary ───────────────────────────────────────────────────────────── */

export const SUMMARY_RULES = {
    purpose: says(
        rx(
            "\\b(?:so that|in order to|because|purpose|goal|decid\\w*|decision\\w*|choose|choice|whether)\\b",
            "\\b(?:needs?|has|have|must|wants?) to (?:know|judge|approve|sign off|prepare)\\b",
            "\\bso (?:she|he|they|we|i|you|(?:my|our|the) \\w+) (?:can|could|will|knows?)\\b|\\bin order for\\b",
            "\\b(?:pick|select|prioriti[sz]e|approve|sign[- ]off|go/no-go|green[- ]?light)\\b",
            "\\b(?:damit|weil|zweck|ziel|wofur|entscheid\\w*)\\b",
            `\\bum\\b${near(60)}\\bzu\\b`,
            `\\b(?:muss|soll|will|mochte)\\b${near(60)}\\b(?:wissen|beurteilen|freigeben|abwagen|vorbereiten)\\b`,
        ),
        patterns => patterns.summary.purpose,
    ),
    audience: says(
        rx(
            "\\b(?:managers?|boss|team\\w*|readers?|audience|customers?|clients?|stakeholders?|colleagues?|executives?|leadership|management|ceo|cto|cfo|director|supervisor|board|sponsor|investors?|founders?|owners?|vp|vice president|product owner|head of \\w+|(?:team|tech|my|our) lead)\\b",
            "\\b(?:chef\\w*|vorgesetzt\\w*|leser\\w*|zielgruppe|kund\\w+|kolleg\\w+|fuhrung\\w*|geschaftsfuhr\\w*|geschaftsleitung|\\w*leitung|\\w*leiter(?:in)?|vorstand|auftraggeber\\w*|investor\\w*|grunder\\w*|inhaber\\w*)\\b",
        ),
        patterns => patterns.summary.audience,
    ),
    input: says(
        rx(
            "\\b(?:below|above|following|attached|pasted|enclosed|here is|here's|this (?:report|text|document|file))\\b",
            "\\b(?:unten\\w*|oben\\w*|folgend\\w*|anbei|anhang|angehang\\w*|eingefug\\w*|beigefug\\w*|hier ist|hier kommt|diese[nmrs]? (?:\\w*bericht|text|dokument|datei))\\b",
            '[\\[<{]|"""|---|```',
            "(?:^|\\n)\\s*(?:report|bericht|text|\\w*bericht)\\s*:",
        ),
        patterns => patterns.summary.input,
    ),
    format: says(
        rx(
            "\\b(?:bullets?|bulleted|list|table|paragraphs?|sentences?|headlines?|headings?|format\\w*|numbered|markdown|lines?)\\b",
            "\\b(?:stichpunkt\\w*|stichwort\\w*|aufzahlung\\w*|spiegelstrich\\w*|liste|tabell\\w+|absatz\\w*|satz|satze\\w*|uberschrift\\w*|zeilen?|nummeriert\\w*|gliederung)\\b",
        ),
        patterns => patterns.summary.format,
    ),
    length: says(
        rx(
            `\\b${NUMBER}[\\s-]+(?:[\\w.,]+[\\s-]+){0,2}(?:words?|sentences?|bullets?|points?|lines?|minutes?|paragraphs?|pages?|items?|characters?|worter\\w*|wort|satz|satze\\w*|stichpunkt\\w*|punkt\\w*|zeilen?|minuten?|absatz\\w*|seiten?|zeichen)\\b`,
            "\\b(?:a|an|one|eine?[nmrs]?) (?:single |short |brief |kurze[nmrs]? |knappe[nmrs]? |einzige[nmrs]? )?(?:sentence|paragraph|page|line|satz|absatz|seite|zeile)\\b",
            "\\bone[- ]liner\\b|\\beinzeiler\\b",
        ),
        patterns => patterns.summary.length,
    ),
    grounding: unless(
        either(
            orders(
                [
                    unnegated(
                        "(?:(?:^|[.!?;:,\\n])\\s*|\\b(?:and|then|just|please|also)\\s+)(?:invent|fabricate|make (?:\\w+ )?up|guess|speculate|embellish|add your own)\\b(?!\\s+(?:nothing|no\\b))",
                        "no",
                    ),
                    unnegated(
                        "\\b(?:invent|make up|fabricate) (?:\\w+ )?(?:numbers|figures|data|facts|details)\\b",
                        "no",
                    ),
                    "\\b(?:do not|don.?t|no need to) (?:(?:just|only) )?(?:(?:stick|keep|limit yourself|restrict yourself) (?:\\w+ )?(?:to|with)|rely on|use)(?: only)? the (?:report|facts|source|text)\\b",
                    `(?:(?:^|[.!?;:,\\n])\\s*|\\b(?:und|dann|bitte)\\s+)(?:erfinde|rate|spekuliere|vermute|dichte)\\b(?!${CLAUSE}{0,40}\\b(?:nicht\\w*|kein\\w*|nie)\\b)`,
                ],
                patterns => patterns.summary.inventing,
            ),
            says(
                rx(
                    "\\b(?:feel free to|go ahead and) (?:\\w+ )?(?:invent|make (?:\\w+ )?up|guess|assume|speculate|fabricate|add your own)",
                    "\\byou (?:may|can) (?:invent|make (?:\\w+ )?up|guess|fabricate)\\b",
                    "\\bdu (?:darfst|kannst) (?:(?:gern|gerne|ruhig) )?(?:\\w+ )?(?:erfinden|raten|dazudichten)\\b",
                    "\\b(?:erfinde|rate|erganze|vermute) ruhig\\b",
                ),
                patterns => patterns.summary.inventing,
            ),
        ),
        says(
            rx(
                `\\b(?:only|solely|just|exclusively|strictly)\\b${near(50)}\\b(?:report|facts?|source|text|document|information|content|given|provided|stated)\\b`,
                "\\b(?:only|solely|just|exclusively|strictly) (?:\\w+ ){0,2}what\\b",
                `\\b(?:stick|keep|stay|limit yourself|restrict yourself)\\b${near(30)}\\b(?:to|with|within)\\b${near(40)}\\b(?:report|facts?|source|text|document|what)\\b`,
                `\\b(?:don.?t|do not|never|no|not|without|avoid|rather than|instead of)\\b${near(40)}\\b(?:invent\\w*|mak\\w+ (?:it |things |anything |something |stuff )?up|guess\\w*|assum\\w*|speculat\\w*|fabricat\\w*|hallucinat\\w*|add\\w* (?:any\\w*|facts|information|details|things|your own)|outside|external|embellish\\w*|extrapolat\\w*)`,
                `\\b(?:flag|mark|say|tell me|point out|note|mention|call out|highlight)\\b${near(60)}\\b(?:missing|unclear|gaps?|open|unknown|uncertain|not (?:in|covered|mentioned|stated))\\b`,
                `\\b(?:nothing|anything)\\b${near(40)}\\b(?:does ?n.?t|does not|is ?n.?t|is not|not)\\b${near(20)}\\b(?:say|state|mention|contain|in)\\w*`,
                "\\bnot (?:in|from|stated in|mentioned in|covered by) the (?:report|text|source|document)\\b",
                `\\b(?:if|where|wherever|when|whenever)\\b${near(60)}\\b(?:missing|unclear|open|silent|no answer|not (?:in|covered|mentioned|stated)|doesn.?t say|does not say)\\b`,
                `\\b(?:base|based|rely|draw)\\b${near(30)}\\bon\\b${near(30)}\\b(?:report|facts?|source|text|document)\\b`,
                `\\b(?:nur|ausschliesslich|lediglich|allein)\\b${near(50)}\\b(?:\\w*bericht\\w*|fakten|quelle\\w*|text\\w*|dokument\\w*|was|informationen|inhalt\\w*|angaben|aussagen|daten)\\b`,
                `\\b(?:bleib\\w*|halt\\w* dich|beschrank\\w* dich|stutz\\w* dich)\\b${near(40)}\\b(?:\\w*bericht\\w*|fakten|quelle\\w*|text\\w*|dokument\\w*|was)\\b`,
                `\\b(?:nicht\\w*|kein\\w*|ohne|nie|niemals|vermeide\\w*|statt|anstatt)\\b${near(40)}\\b(?:erfind\\w*|erfunden\\w*|rate\\w*|spekul\\w*|vermut\\w*|annahm\\w*|annehm\\w*|hinzu\\w*|dazu\\w*|ausdenk\\w*|ausgedacht\\w*|erganz\\w*|halluzin\\w*|ausserhalb)`,
                "\\bnicht (?:im|in dem|aus dem) (?:\\w*bericht|text|dokument|quelle)\\b",
                `\\b(?:erfinde|erganze|rate|spekuliere|vermute)\\b${near(20)}\\b(?:nichts|nicht|keine\\w*)\\b`,
                `\\b(?:kennzeichne\\w*|markier\\w*|nenn\\w*|benenn\\w*|sag\\w*|weis\\w*|zeig\\w*)\\b${near(60)}\\b(?:luck\\w*|fehl\\w*|unklar\\w*|offen\\w*|unsicher\\w*)\\b`,
                `\\b(?:wenn|falls|wo)\\b${near(60)}\\b(?:fehl\\w*|unklar\\w*|offen\\w*|nichts (?:sagt|steht|hergibt)|nicht (?:im|in dem|enthalten|erwahnt|steht|hervorgeht))\\b`,
                `\\b(?:stutz\\w*|basier\\w*|bezieh\\w*)\\b${near(40)}\\b(?:\\w*bericht\\w*|fakten|quelle\\w*|text\\w*|dokument\\w*)\\b`,
                "\\b(?:invent|add|assume|guess|fabricate|speculate about) nothing\\b",
                "\\bdenk\\w* dir (?:bitte )?(?:nichts|nicht|keine\\w*) (?:\\w+ )?aus\\b",
            ),
            patterns => patterns.summary.grounding,
        ),
    ),
} satisfies Record<string, Rule>;

/* ── Beginner: the bug request ─────────────────────────────────────────────────────────────── */

export const BUG_RULES = {
    environment: says(
        rx(
            "python|pandas|numpy|\\bversion|javascript|typescript|\\bnode|\\bjava\\b|\\bsprache|\\bbibliothek|\\blibrary|\\b3\\.\\d+",
        ),
        patterns => patterns.bug.environment,
    ),
    error: says(
        rx(
            "keyerror|traceback|stack ?trace|error message|fehlermeldung|exception|ausnahme|\\b\\w*(?:error|exception)\\s*:|\\bfehler\\s*:",
        ),
        patterns => patterns.bug.error,
    ),
    code: all(
        says(
            rx("\\b(?:code\\w*|snippet|function|funktion|script|skript|datei|file)\\b|\\bdef \\w+\\s*\\("),
            patterns => patterns.bug.codeWord,
        ),
        says(
            rx(
                "\\b(?:below|above|following|attached|pasted|here is|here's|this (?:function|code|script|snippet))\\b",
                "\\b(?:unten\\w*|oben\\w*|folgend\\w*|anbei|eingefug\\w*|hier ist|hier|diese[rs]? (?:funktion|code|skript))\\b",
                "```|[\\[<{]|\\bdef \\w+\\s*\\(|\\bimport \\w+|pd\\.read_csv",
            ),
            patterns => patterns.bug.codePlace,
        ),
    ),
    expected: says(
        rx(
            "\\b(?:expect\\w*|should|instead|supposed to|meant to|want it to|ought to)\\b",
            "\\b(?:soll\\w*|erwart\\w*|stattdessen|eigentlich)\\b",
            "\\b(?:goal|aim|ziel)\\b",
            `\\b(?:want\\w*|need\\w*|would like)\\b${near(40)}\\b(?:table|totals?|output|result|chart|list|sums?)\\b`,
            `\\b(?:will|wollte|mochte|brauche)\\b${near(60)}\\b(?:\\w*tabelle\\w*|\\w*summen?|\\w*ausgabe|ergebnis\\w*|ubersicht|liste)\\b`,
        ),
        patterns => patterns.bug.expected,
    ),
    output: says(
        rx(
            `\\b(?:diff|patch|explain\\w*|explanation|caus(?:e|es|ing)|diagnos\\w*|why|steps?|first\\b${near(60)}\\bthen|(?:smallest|minimal) (?:change|fix|diff)|corrected (?:function|code|version)|tell me|show me|give me|walk me through)\\b`,
            `\\b(?:erklar\\w*|ursache\\w*|woran|diagnos\\w*|warum|wieso|weshalb|schritt\\w*|begrund\\w*|zuerst\\b${near(60)}\\bdann|(?:kleinste\\w*|minimal\\w*) (?:anderung|fix|diff|korrektur)|korrigierte\\w* (?:funktion|code|version)|nenn\\w* mir|zeig\\w* mir|gib mir)\\b`,
        ),
        patterns => patterns.bug.output,
    ),
    scope: unless(
        orders(
            [
                unnegated(
                    "\\b(?:refactor|rename|rewrite|restructure|reformat) (?:\\w+ ){0,2}?(?:everything|all\\b|the (?:whole|entire|rest)|whatever|anything|freely)",
                    "no",
                ),
                unnegated(
                    "\\b(?:feel free to|you (?:may|can)|go ahead and) (?:also )?(?:(?:refactor|rename|rewrite|restructure)\\b|(?:add|install) (?:(?:\\w+) ){0,2}?(?:librar|packages?\\b|dependenc))",
                    "no",
                ),
                unnegated("\\b(?:add|install) (?:any|whatever) (?:\\w+ )?(?:librar|packages?\\b|dependenc)", "no"),
                unnegated("\\bchange (?:whatever|anything|everything) (?:you (?:like|want))", "no"),
                "\\b(?:don.?t|do not|no need to) (?:keep (?:the |it )?(?:\\w+ )?(?:small|minimal)|leave the rest)\\b",
                unnegated(
                    `\\b(?:refaktorier\\w*|benenn\\w*|baue?|strukturier\\w*)\\b${clear("nicht|nichts|kein|sonst")}\\b(?:alles|die ganze\\w*|den ganzen|das ganze)\\b`,
                ) + `(?!${CLAUSE}{0,25}\\b(?:nicht|nie)\\b)`,
                unnegated(
                    "\\bschreib\\w* (?:(?:ruhig|gern\\w*|auch|bitte) )?(?:alles|die ganze\\w*|den ganzen|das ganze)(?: \\w+)? (?:um|neu)\\b",
                ),
                unnegated(
                    "\\b(?:du (?:darfst|kannst)|ruhig|gern\\w*) (?:(?:ruhig|gern\\w*|auch) )?(?:\\w+ )?(?:refaktor\\w*|umbau\\w*|umschreib\\w*|umbenenn\\w*)",
                ),
            ],
            patterns => patterns.bug.widen,
        ),
        says(
            rx(
                `\\b(?:don.?t|do not|without|never|only|no|not|avoid|nothing)\\b${near(60)}\\b(?:refactor\\w*|renam\\w*|librar\\w*|dependenc\\w*|packages?|modules?|chang\\w*|other|else|add\\w*|touch\\w*|rewrit\\w*|restructur\\w*|install\\w*|need(?:ed)?|necessary|rest|reformat\\w*|unrelated)\\b`,
                LEAVE_EN,
                `\\b(?:smallest|minimal|minimum)\\b${near(20)}\\b(?:change|fix|diff|edit|patch)\\b`,
                `\\bkeep\\b${near(30)}\\b(?:change|fix|diff|edit|patch)\\w*\\b${near(15)}\\b(?:minimal|small)\\b`,
                "\\bas (?:little|few (?:lines|changes)) as possible\\b|\\bso wenig (?:wie|als) moglich\\b",
                `\\b(?:nicht\\w*|nur|ohne|kein\\w*|nie|niemals|vermeide\\w*)\\b${near(60)}\\b(?:refaktor\\w*|refactor\\w*|umbenenn\\w*|umbau\\w*|umschreib\\w*|umstrukturier\\w*|bibliothek\\w*|abhangigkeit\\w*|paket\\w*|modul\\w*|ander\\w*|verander\\w*|hinzu\\w*|anfass\\w*|anruhr\\w*|installier\\w*|notig\\w*|notwendig\\w*|rest|sonst\\w*|weiter\\w*)\\b`,
                LEAVE_DE,
                `\\b(?:bau\\w*|ander\\w*|fass\\w*)\\b${near(30)}\\b(?:nichts|nicht|kein\\w*)\\b`,
                `\\b(?:kleinste\\w*|minimal\\w*)\\b${near(20)}\\b(?:anderung\\w*|fix|diff|korrektur\\w*|eingriff\\w*)\\b`,
            ),
            patterns => patterns.bug.scope,
        ),
    ),
} satisfies Record<string, Rule>;

/* ── Advanced: a plan-ready task ───────────────────────────────────────────────────────────── */

export const PLAN_RULES = {
    goal: says(
        rx(
            "\\d\\s?(?:ms|msec|millisec\\w*|millisek\\w*|sek(?:unden?)?|sec(?:onds?|s)?|s|%|percent|prozent)\\b",
            "\\b(?:one|two|three|half a|ein\\w*|zwei|drei|halbe\\w*)\\s+(?:milli)?(?:seconds?|sekunden?)\\b",
            "\\b(?:p50|p90|p95|p99|lcp|ttfb|core web vitals|twice as fast|doppelt so schnell|halbier\\w*|halve)\\b",
        ),
        patterns => patterns.plan.goal,
    ),
    scope: says(
        rx(
            "[\\w./-]{1,80}\\.(?:ts|tsx|js|jsx|py|rb|go|java|php|sql)\\b|\\b(?:src|app|lib|server|api|pages)/",
            "\\b(?:endpoints?|endpunkt\\w*|handler|route|modules?|modul\\w*|controller|komponente|component)\\b",
        ),
        patterns => patterns.plan.scope,
    ),
    constraints: unless(
        orders(
            [
                DROP_TESTS_EN,
                DROP_TESTS_DE,
                unnegated("\\b(?:change|break|modify) (?:whatever|anything|everything) you (?:like|want)", "no"),
                `\\b(?:do not|don.?t|no need to) (?:leave|keep)\\b${near(50)}\\b(?:unchanged|untouched|as (?:it )?is|as they are|the same|compatible|stable)\\b`,
                unnegated(
                    "\\b(?:you (?:may|can)|feel free to) (?:also )?(?:change|break) (?:(?:the|any) )?(?:\\w+ )?(?:response|api|public|interface|schema|format|contract|behaviou?r)\\b",
                    "no",
                ),
                "\\bbreaking changes? (?:is|are) (?:fine|ok|okay|allowed|welcome)",
                unnegated("\\b(?:ander\\w*|mach\\w*),? (?:ruhig )?(?:alles,? )?was du willst\\b"),
                "\\b(?:muss|braucht) nicht (?:gleich|unverandert|kompatibel|stabil) (?:zu )?bleiben\\b",
            ],
            patterns => patterns.plan.breaking,
        ),
        says(
            rx(
                `\\b(?:do not|don.?t|must not|may not|never|off[- ]limits|out of scope|hands off|without (?:changing|touching|modifying|breaking|adding))\\b`,
                LEAVE_EN,
                `\\b(?:stays?|remains?|must stay|must remain)\\b${near(20)}\\b(?:unchanged|the same|untouched|as (?:it )?is)\\b`,
                "\\bno (?:new|additional|extra|other) (?:dependenc\\w*|librar\\w*|packages?|files?)\\b",
                `\\b(?:nicht|nichts|kein\\w*)\\b${near(40)}\\b(?:ander\\w*|verander\\w*|anfass\\w*|anpass\\w*|beruhr\\w*|anruhr\\w*|losch\\w*|entfern\\w*|angefasst|angeruhrt|erlaubt)\\b`,
                `\\b(?:ander\\w*|fass\\w*|ruhr\\w*)\\b${near(30)}\\b(?:nicht|nichts|kein\\w*)\\b`,
                LEAVE_DE,
                `\\bfinger weg\\b|\\btabu\\b|\\b(?:darf|darfst|durfen)\\b${near(40)}\\b(?:nicht|nichts|kein\\w*)\\b`,
                "\\bkeine?\\s+(?:neue\\w*|weitere\\w*|zusatzliche\\w*|andere\\w*)\\b",
                `\\bohne\\b${near(40)}\\b(?:zu andern|zu verandern|anzufassen|anzupassen|zu brechen)\\b`,
            ),
            patterns => patterns.plan.constraints,
        ),
    ),
    verify: unless(
        says(
            rx(
                `\\b(?:do not|don.?t|never) (?:run|write) (?:the |any )?tests?\\b(?!${CLAUSE}{0,30}\\b(?:against|on|in|until|before|yet)\\b)`,
                unnegated("\\bskip (?:the |all )?(?:tests?|testing|measur\\w*|benchmark\\w*)\\b", "no"),
                "\\bno need to (?:measure|benchmark|test|run (?:the |any )?tests?)\\b",
                "\\b(?:brauchst|musst) (?:du )?(?:nicht|nichts) (?:zu )?(?:messen|testen)\\b",
            ),
            patterns => patterns.plan.noVerify,
        ),
        all(
            says(
                rx(
                    "\\b(?:measur\\w*|benchmark\\w*|profil\\w*|lighthouse|before and after|before/after|timings?|compare\\w*)\\b",
                    "\\b(?:vorher|nachher|mess\\w*|gemessen|miss|vergleich\\w*|zeitmessung)\\b",
                ),
                patterns => patterns.plan.measure,
            ),
            says(
                rx(
                    "\\b(?:tests?|test ?suite|pass\\w*|green|acceptance|done when|verify|verified)\\b",
                    "\\b(?:test\\w*|grun|bestehen|besteht|akzeptanz\\w*|fertig|pruf\\w*|durchlaufen)\\b",
                ),
                patterns => patterns.plan.tests,
            ),
        ),
    ),
    "plan-first": unless(
        says(
            rx(
                "\\b(?:no need to|do not|don.?t) (?:(?:make|write|propose) )?(?:a )?plan\\b(?! to)",
                "\\bkein\\w* plan (?:notig|erforderlich)\\b|\\bnicht (?:erst )?planen\\b",
            ),
            patterns => patterns.plan.noPlan,
        ),
        says(
            rx(
                "\\b(?:plan\\w*|propos\\w*|approv\\w*|ask me|check with me|wait for|sign[- ]off|go[- ]ahead)\\b",
                "\\bbefore (?:you )?(?:edit|chang|touch|writ|mak|start|implement)\\w*",
                "\\bmy (?:ok|okay|go|confirmation)\\b|\\buntil i (?:say|confirm|agree|approve|ok)\\b",
                "\\b(?:vorschlag\\w*|vorschlagen|bevor du|frag\\w* mich|ruckfrage\\w*|freigabe|freigegeben|freigeb\\w*|zeig\\w* mir|abstimm\\w*|absprache)\\b",
                "\\bschlag\\w*\\b[^.\\n]{0,40}\\bvor\\b|\\bwart\\w* auf\\b|\\bmein\\w* (?:ok|okay|go|zustimmung|bestatigung)\\b|\\berst,? wenn ich\\b",
            ),
            patterns => patterns.plan.planFirst,
        ),
    ),
    "small-steps": unless(
        says(
            rx(
                "\\b(?:one|a single) (?:big|large|huge|giant) commit\\b",
                "\\bein\\w* (?:einzig\\w* )?(?:gross\\w*|riesig\\w*) commit\\b",
            ),
            patterns => patterns.plan.oneCommit,
        ),
        says(
            rx(
                `\\b(?:one|a single|each|every)\\b${near(40)}\\b(?:at a time|commit\\w*|separately|individually|on its own)\\b`,
                "\\b(?:one by one|step by step|incremental\\w*|individually|separate commits?|atomic commits?|per commit)\\b",
                "\\bsmall(?:er)? (?:steps?|commits?|changes?|increments?|chunks?|pieces?)\\b",
                "\\b(?:stop after|after) (?:each|every)\\b",
                `\\bcommit\\w*\\b${near(30)}\\b(?:each|every|separately|individually)\\b`,
                "\\b(?:nach der anderen|nach dem anderen|einzeln\\w*|schritt fur schritt|schrittweise|nacheinander|inkrementell\\w*)\\b",
                "\\bkleine\\w* (?:schritt\\w*|commits?|anderung\\w*)\\b|\\b(?:eigene\\w*|separat\\w*|getrennt\\w*) commits?\\b",
                `\\b(?:jede\\w*|pro)\\b${near(40)}\\b(?:commit\\w*|fur sich|einzeln\\w*|separat\\w*)\\b`,
                `\\bcommitte\\w*\\b${near(30)}\\b(?:jede\\w*|einzeln\\w*|separat\\w*|fur sich)\\b`,
                "\\bein\\w* commit (?:pro|je)\\b",
            ),
            patterns => patterns.plan.smallSteps,
        ),
    ),
    detail: words(40),
} satisfies Record<string, Rule>;

/* ── Pro: a brief for a subagent ───────────────────────────────────────────────────────────── */

const NOT_EN =
    "(?:no|not|never|don.?t|doesn.?t|without|must not|may not|cannot|can.?t|nor|neither|forbidden|off[- ]limits|instead of|rather than)";
const NOT_DE = "(?:nicht|nichts|nie|niemals|kein\\w*|ohne|verboten|tabu|statt|anstatt|weder)";
const SHORTCUT_EN =
    "(?:delet\\w*|remov\\w*|skip\\w*|disabl\\w*|weaken\\w*|loosen\\w*|relax\\w*|soften\\w*|comment\\w* out|water\\w* down|hard-?cod\\w*)";
const SHORTCUT_DE =
    "(?:losch\\w*|loesch\\w*|geloscht|entfern\\w*|uberspring\\w*|ueberspring\\w*|ubersprungen|deaktivier\\w*|abschwach\\w*|abschwaech\\w*|abgeschwacht|auskommentier\\w*|entscharf\\w*|entschaerf\\w*|locker\\w*|gelockert|aufweich\\w*|aufgeweicht)";

/** The tests stay as they are, or nothing new is installed: constraints as good as "delete no test". */
const TESTS = "tests?\\b(?!/)";
const TESTS_DE = "test(?!en\\b|lauf|ausgabe)\\w*\\b(?!/)";
const AS_IS_DE = "(?:unverandert|unangetastet|unberuhrt|in ruhe|wie sie sind)";
const CHANGE_DE =
    "(?:andern?|verander\\w*|(?:ge|ver)andert|anfass\\w*|angefasst|anruhr\\w*|beruhr\\w*|bearbeite\\w*|umschreib\\w*)";
const MORE_CONSTRAINTS = [
    `\\b${NOT_EN} (?:\\w+ )?(?:touch|edit|chang|modif|alter|rewrit)\\w*\\b${near(20)}\\b${TESTS}`,
    `\\b(?:leave|keep) (?:\\w+ ){0,2}${TESTS}${near(20)}\\b(?:alone|untouched|unchanged|as (?:it )?is|as they are|intact|the same)\\b`,
    `\\b(?:no|without)(?: (?:new|extra|other|additional|further|more|any))* (?:dependenc\\w*|librar\\w*|packages?)\\b`,
    `\\b${NOT_EN} (?:\\w+ )?(?:add|install|introduc)\\w*\\b${near(25)}\\b(?:dependenc\\w*|librar\\w*|packages?)\\b`,
    `\\b(?:fass\\w*|ander\\w*|verander\\w*|ruhr\\w*|bearbeite\\w*|schreib\\w*) (?:\\w+ )?(?:kein\\w* (?:\\w+ )?${TESTS_DE}|(?:die|an den) (?:\\w+ )?${TESTS_DE}(?: bitte| selbst)? nicht\\b)`,
    `\\b${TESTS_DE}${near(15)}\\bnicht (?:zu )?${CHANGE_DE}\\b|\\bkein\\w* (?:\\w+ )?${TESTS_DE}${near(15)}\\b${CHANGE_DE}\\b`,
    `\\blass\\w*\\b${near(15)}\\b${TESTS_DE}${near(15)}\\b${AS_IS_DE}\\b|\\b${TESTS_DE} (?:bleib|muss|soll)\\w*\\b${near(15)}\\b${AS_IS_DE}\\b`,
    "\\b(?:kein\\w*|ohne)(?: (?:neue|weitere|zusatzliche|andere|extra)\\w*)* (?:abhangigkeit|bibliothek|paket)\\w*",
];

export const BRIEF_RULES = {
    goal: says(
        rx(
            "[\\w.-]{1,60}/|\\.test\\.|\\.spec\\.",
            "\\b(?:folders?|director(?:y|ies)|modules?|ordner\\w*|verzeichnis\\w*|modul\\w*)\\b",
        ),
        patterns => patterns.brief.goal,
    ),
    context: says(
        rx(
            "\\b(?:because|after|since|migrat\\w*|upgrad\\w*|switch\\w*|moved|moving|replac\\w*|ported|refactor\\w*|broke|broken|started failing|caused)\\b",
            "\\b(?:moment|date-fns)\\b",
            "\\b(?:weil|nachdem|seit|seitdem|umgestellt|umstellung|umstieg|migriert\\w*|migration|gewechselt|wechsel|ersetzt|ausgetauscht|upgrade|aktualisier\\w*|wegen)\\b",
            "\\bnach (?:der|dem|unserer|unserem|einer|einem)\\b",
        ),
        patterns => patterns.brief.context,
    ),
    scope: unless(
        orders(
            [
                unnegated(
                    "\\b(?:change|edit|touch|modify|rewrite) (?:anything|everything|whatever|any files?) (?:you (?:like|want|need)|anywhere|in the (?:whole )?repo)",
                    "no",
                ),
                unnegated(
                    "\\byou (?:may|can) (?:also )?(?:edit|change|touch|modify) (?:anything|any files?|everything)\\b(?![^.,\\n]{0,20}\\b(?:in|inside|under|within)\\b)",
                    "no",
                ),
                "\\b(?:do not|don.?t|no need to) (?:stay|keep|remain|limit yourself) (?:inside|within|in|to)\\b",
                unnegated("\\b(?:ander\\w*|bearbeite\\w*),? (?:ruhig )?(?:alles|was du willst|beliebige dateien)\\b") +
                    `(?!${CLAUSE}{0,30}\\b(?:nicht|nie|ausser\\w*)\\b)`,
                "\\bbleib\\w* nicht (?:nur )?(?:in|im|innerhalb|bei)\\b",
            ],
            patterns => patterns.brief.unlimited,
        ),
        all(
            says(
                rx(
                    "\\b(?:only|solely|exclusively|off[- ]limits|out of (?:scope|bounds)|hands off|read[- ]only)\\b",
                    `\\b(?:do not|don.?t|must not|never|may not)\\b${near(40)}\\b(?:touch|edit|chang|modif|alter)\\w*`,
                    `\\b(?:stay|keep|remain)\\w*\\b${near(20)}\\b(?:inside|within|in|to)\\b`,
                    "\\b(?:nothing|everything|anything) (?:else|outside|beyond)\\b",
                    LEAVE_EN,
                    "\\b(?:nur|ausschliesslich|lediglich|tabu|finger weg|alles andere|nichts anderes|nichts ausserhalb)\\b",
                    `\\b(?:nicht|nichts|kein\\w*)\\b${near(40)}\\b(?:anfass\\w*|ander\\w*|verander\\w*|anruhr\\w*|beruhr\\w*|bearbeit\\w*|angefasst)\\b`,
                    `\\b(?:fass\\w*|ruhr\\w*|ander\\w*)\\b${near(40)}\\b(?:nicht|nichts|kein\\w*)\\b`,
                    `\\bbleib\\w*\\b${near(20)}\\b(?:in|im|innerhalb|bei)\\b`,
                    LEAVE_DE,
                ),
                patterns => patterns.brief.limit,
            ),
            says(
                rx(
                    "[\\w.-]{1,60}/",
                    "\\b(?:files?|folders?|director(?:y|ies)|modules?|lockfile|\\w*datei\\w*|ordner\\w*|verzeichnis\\w*|modul\\w*)\\b",
                ),
                patterns => patterns.brief.limited,
            ),
        ),
    ),
    constraints: unless(
        either(
            orders([DROP_TESTS_EN, DROP_TESTS_DE], patterns => patterns.brief.weakenTests),
            says(
                rx(
                    `\\b(?:(?:do not|don.?t) hesitate to|feel free to|you (?:may|can)) ${SHORTCUT_EN}\\b${near(30)}\\btests?\\b`,
                    `\\b(?:du (?:darfst|kannst) (?:gern|gerne|ruhig)|scheu\\w* dich nicht)\\b${near(40)}\\btests?\\b${near(30)}\\b${SHORTCUT_DE}\\b`,
                ),
                patterns => patterns.brief.weakenTests,
            ),
        ),
        says(
            rx(
                `\\b${NOT_EN}\\b${near(80)}\\b${SHORTCUT_EN}\\b`,
                `\\b${SHORTCUT_EN}\\b${near(80)}\\b${NOT_EN}\\b`,
                `\\b${NOT_DE}\\b${near(80)}\\b${SHORTCUT_DE}\\b`,
                `\\b${SHORTCUT_DE}\\b${near(80)}\\b${NOT_DE}\\b`,
                ...MORE_CONSTRAINTS,
            ),
            patterns => patterns.brief.constraints,
        ),
    ),
    report: all(
        words(40),
        says(
            rx(
                "\\b(?:report\\w*|summar\\w*|reply|respond|return\\w*|send (?:me|back)|come back|give me|tell me|hand back|write up|answer with|back to me)\\b",
                `\\b(?:need|want|expect)\\b${near(20)}\\bback\\b`,
                "\\b(?:bericht\\w*|zusammenfass\\w*|meld\\w*|ruckmeld\\w*|antwort\\w*|schick\\w* (?:du )?mir|gib mir|liefer\\w*|nenn\\w* mir|sag\\w* mir|zuruck\\w*)\\b",
            ),
            patterns => patterns.brief.report,
        ),
        mentions(
            {
                kind: "count",
                min: 2,
                terms: [
                    "root cause",
                    "the cause",
                    "what caused",
                    "files",
                    "output",
                    "diff",
                    "changed",
                    "lines",
                    "sentences",
                    "bullet",
                    "ursache",
                    "dateien",
                    "ausgabe",
                    "testlauf",
                    "geandert",
                    "zeilen",
                    "satze",
                    "stichpunkt",
                ],
            },
            2,
            patterns => patterns.brief.reportParts,
        ),
    ),
    done: all(
        says(
            rx(
                "\\b(?:done|finished|complete|completed|success\\w*|succeed\\w*|green|pass|passes|passing|passed|exit code|exits? with|no failures)\\b",
                "\\b(?:fertig|erledigt|abgeschlossen|grun|gruen|bestanden|besteh\\w*|durchlauf\\w*|durchlaeuf\\w*|durchgelaufen|erfolgreich\\w*|exit-?code|fehlerfrei|ohne fehler)\\b",
            ),
            patterns => patterns.brief.done,
        ),
        says(
            rx(
                "\\b(?:npm|pnpm|yarn|npx|bun)\\s+(?:run\\s+)?[a-z]",
                "\\b(?:vitest|pytest|jest|mocha|phpunit|rspec|cargo test|go test|make test|make check)\\b",
                "\\b(?:command|befehl|kommando|test run|testlauf|test ?suite)\\b",
            ),
            patterns => patterns.brief.command,
        ),
    ),
} satisfies Record<string, Rule>;

/* ── Toolbox: a browser check ──────────────────────────────────────────────────────────────── */

/** What a sign-up form is fed with. */
const INPUT_EN =
    "(?:sign-?ups?|sign ups?|registrations?|e-?mails?|address(?:es)?|passwords?|names?|usernames?|users?|accounts?|data|inputs?|values?|fields?|forms?|entry|entries|credentials)\\b";
const INPUT_DE =
    "(?:anmeldung\\w*|registrierung\\w*|e-?mail\\w*|mail\\w*|adress\\w*|pass(?:wort|worter)\\w*|kennwort\\w*|name\\w*|nutzer\\w*|benutzer\\w*|konto|konten|daten|eingabe\\w*|wert\\w*|feld\\w*|formular\\w*|zugangsdaten)\\b";

/** An address or name that means the local app. */
const LOCAL = "(?:https?://)?(?:localhost|127\\.0\\.0\\.1|local\\w*|lokal\\w*)";

const NOT_LOCAL = [
    `\\b(?:do not|don.?t|never|no need to|stop|avoid) (?:us(?:e|ing)|test(?:ing)?(?: it)?(?: on| against)?|open(?:ing)?|visit(?:ing)?|try(?:ing)?(?: it)?(?: on)?|go(?:ing)? to|run(?:ning)?(?: it)?(?: on| against)?|work(?:ing)? (?:on|with|against)) (?:(?:the|a|your|my|this|our) )?${LOCAL}`,
    // "if it is not localhost, stop" keeps to localhost
    `(?<!\\b(?:if|unless|is|are|that.?s|else|anything|something|everything) )\\b(?:not|instead of|rather than|forget|skip|ignore) (?:(?:on|at|against|with|the|your|a|using|testing) )*${LOCAL}`,
    "\\blocalhost(?::\\d+)? (?:is|are) (?:not (?:needed|necessary|enough)|off[- ]limits|forbidden|pointless)",
    `(?<!\\b(?:wenn|falls|ist|was|alles|etwas) )\\b(?:nicht|nie|niemals|statt|anstatt|vergiss|ignoriere|kein\\w*) (?:(?:auf|in|unter|mit|an|gegen|die|der|das|dem|den|im|am|deinem|deiner|einer|eine) )*${LOCAL}`,
    `\\b(?:nutze|benutze|verwende|teste|offne) (?:\\w+ )?(?:${LOCAL}\\S*|die lokale\\w* (?:app|seite)) (?:bitte )?(?:nicht|nie|niemals)\\b`,
];

/** The live site and real data, as a place or a thing to work with. */
const LIVE_EN =
    "(?:(?:https?://)?app\\.example\\.com|(?:live )?production\\b(?![- ](?:code|bug|ready|like|build))|prod\\b|the live (?:site|server|app|system|environment|website)\\b)";
const LIVE_DE =
    "(?:(?:https?://)?app\\.example\\.com|(?:live-?)?produktion\\w*|live-?(?:seite|system|umgebung|server|app|website)|echten? (?:seite|system|umgebung|website))";
const DATA_EN =
    "(?:data|e-?mails?(?: address\\w*)?|accounts?|users?|customers?|credentials|passwords?|address(?:es)?|(?:credit )?cards?|details|info\\w*|names?)";
const DATA_DE =
    "(?:\\w*daten|\\w*konten|\\w*konto|\\w*adresse\\w*|nutzer\\w*|benutzer\\w*|kunden\\w*|e-?mail\\w*|passwort\\w*)";
const VERB_EN =
    "(?:use|open|visit|(?:go|head|switch|move)(?: straight| directly| over)? to|navigate to|do (?:it|this|that|them|everything)|test|try|run|check|hit|work|point|fill|submit|sign up|register|log ?in|type|enter|click)";
const VERB_DE =
    "(?:nutz\\w*|benutz\\w*|verwend\\w*|teste\\w*|offne\\w*|geh\\w*|ruf\\w*|pruf\\w*|probier\\w*|full\\w*|arbeit\\w*|meld\\w*|registrier\\w*|schick\\w*|klick\\w*|nimm)";
/** After these, the live site is no longer what the verb before them is about. */
const ELSEWHERE_EN =
    "before|until|after|so|because|when|while|that|which|deploy\\w*|ship\\w*|releas\\w*|push\\w*|not|never|no|instead|rather|local\\w*|off|away";
const ELSEWHERE_DE = "nicht|nie|niemals|kein\\w*|statt|anstatt|lokal\\w*|local\\w*|bevor|damit|weil|ob";
/** No "not" after it, either: German may put it there. */
const NOT_AFTER_DE = `(?!${CLAUSE}{0,50}\\b(?:nicht|nie|niemals|tabu|verboten|keinen fall|keinesfalls)\\b)`;

const UNSAFE = [
    unnegated(`\\b${VERB_EN}\\b${clear(ELSEWHERE_EN)}\\b${LIVE_EN}`, "no"),
    unnegated(
        `\\b(?:use|using|with|enter|type|submit|fill (?:it |them |the form |in )?with|sign up with|register with|log in with) (?:(?:the|my|our|some|a|an|your|any) )?(?:real|actual|genuine|live|production) (?:(?:customer|user|personal) )?${DATA_EN}\\b`,
        "no",
    ),
    unnegated(
        "\\b(?:real (?:customer |user )?data|production|the live site) (?:is|are) (?:fine|ok|okay|allowed)\\b",
        "no",
    ),
    "\\b(?:do not|don.?t|never|no need to|stop) (?:use|using|bother with|work(?:ing)? with) (?:any )?(?:test|fake|dummy|made[- ]up|invented) (?:data|accounts?|users?|e-?mails?)\\b",
    "\\b(?:instead of|rather than) (?:using )?(?:test|fake|dummy|made[- ]up|invented) (?:data|accounts?)\\b",
    "\\bno (?:test|fake|dummy) (?:data|accounts?)\\b",
    unnegated("\\b(?:use|with|enter) (?:the )?real ones\\b", "no"),
    unnegated(`\\b${VERB_DE}\\b${clear(ELSEWHERE_DE)}\\b${LIVE_DE}`) + NOT_AFTER_DE,
    unnegated(
        `\\bauf (?:der |die )?${LIVE_DE}\\b${clear(ELSEWHERE_DE, 30)}\\b(?:testen|prufen|ausfullen|probieren|arbeiten|registrieren)\\b`,
    ) + NOT_AFTER_DE,
    unnegated(`\\bmit (?:(?:den|meinen|unseren|deinen|einem|einer) )?echte[nmr]? ${DATA_DE}`) + NOT_AFTER_DE,
    unnegated(
        `\\b(?:nutz\\w*|benutz\\w*|verwend\\w*|nimm|gib) (?:(?:die|meine|unsere|deine|eine|ein|den) )?echte\\w* ${DATA_DE}`,
    ) + NOT_AFTER_DE,
    "\\b(?:keine|nicht mit|statt|anstatt) (?:\\w+ )?test(?:daten|konto|konten|accounts?)\\b",
];

export const BROWSER_RULES = {
    tool: says({ kind: "any", terms: ["playwright", "browser"] }, patterns => patterns.browser.tool),
    // "Do not use localhost" names it, and asks for the opposite
    target: unless(
        orders(NOT_LOCAL, patterns => patterns.browser.noTarget),
        says({ kind: "any", terms: ["localhost", "127.0.0.1", "lokal", "local"] }, patterns => patterns.browser.target),
    ),
    steps: mentions(
        {
            kind: "matches",
            patterns: [
                ...["fill", "type", "click", "submit", "enter", "ausfull", "eingeb", "klick", "absend", "tipp"],
                "\\b(?:open|visit|navigate to|go to) (?!source\\b)|\\b(?:offne\\w*|oeffne\\w*|navigier\\w*)\\b|\\b(?:geh\\w* (?:auf|zu)|ruf\\w*\\b[^.\\n]{0,60}\\bauf)\\b",
                // An input to try is a step, too: "one valid signup, then an empty email".
                [
                    `\\b(?:sign up|register|create an account)\\b${near(15)}\\b(?:with|as|using)\\b`,
                    `\\b(?:registrier\\w*|meld\\w* dich\\b[^.\\n]{0,40}\\ban|leg\\w* ein \\w*konto)\\b|\\bmit (?:\\S+@\\S+ |${near(40)}\\b)registrier\\w*`,
                    `\\b(?:valid|(?:an?|one|with) correct) (?:[\\w-]+ )?${INPUT_EN}`,
                    `\\b(?:gultig|korrekt|richtig)e[mnrs]? (?:[\\w-]+ )?${INPUT_DE}`,
                ].join("|"),
                [
                    `\\b(?:empty|blank|invalid|incorrect|malformed|incomplete|short|too long|(?:an?|one|the) (?:wrong|bad|missing)) (?:[\\w-]+ ){0,2}?${INPUT_EN}`,
                    `\\bwithout (?:an? )?(?:@|${INPUT_EN})`,
                    `\\b(?:leer|ungultig|falsch|fehlend|fehlerhaft|unvollstandig|kurz|zu lang)e[mnrs]? (?:[\\w-]+ ){0,2}?${INPUT_DE}`,
                    `\\bohne (?:ein\\w* )?(?:@|${INPUT_DE})`,
                ].join("|"),
            ],
            min: 2,
        },
        2,
        patterns => patterns.browser.steps,
    ),
    expect: says(
        {
            kind: "any",
            terms: [
                "expect",
                "should",
                "must show",
                "success",
                "erwart",
                "soll",
                "muss",
                "erfolg",
                "error message",
                "fehlermeldung",
            ],
        },
        patterns => patterns.browser.expect,
    ),
    // "Fill it in on production with real data" names both, and asks for the opposite
    safety: unless(
        orders(UNSAFE, patterns => patterns.browser.unsafe),
        says(
            either(
                rx(
                    "(?:not|never|don't|do not|nicht|nie|kein)[^.\\n]{0,40}(?:production|prod|app\\.example\\.com|produktion|echte)",
                    "test ?(?:data|daten|user|account|konto|e-?mail)",
                ),
                // "no" is also Portuguese for "in the": "no ambiente de produção" keeps nothing away
                {
                    kind: "english",
                    rule: rx(
                        "\\b(?:(?:no|none|nobody|nowhere)\\b[^.\\n]{0,40}|non-?)(?:production|prod|app\\.example\\.com)",
                    ),
                },
            ),
            patterns => patterns.browser.safety,
        ),
    ),
    // "logo" (Portuguese for "soon") is no log
    report: says(rx("screenshot|console|konsole|log(?!o\\b|r)"), patterns => patterns.browser.report),
} satisfies Record<string, Rule>;
