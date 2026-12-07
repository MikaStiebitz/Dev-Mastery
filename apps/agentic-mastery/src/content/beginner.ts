import type {
    Block,
    Choice,
    CourseContent,
    ExerciseLevel,
    LessonLevel,
    Localized,
    Question,
    QuizLevel,
    Rule,
} from "./types";

/* ── Small helpers ─────────────────────────────────────────────────────────────────────────── */

const L = (en: string, de: string): Localized => ({ en, de });

/** A correct choice. */
const yes = (en: string, de: string): Choice => ({ text: L(en, de), correct: true });

/** A wrong choice, optionally with its own explanation. */
const no = (en: string, de: string, why?: readonly [string, string]): Choice => ({
    text: L(en, de),
    ...(why ? { why: L(why[0], why[1]) } : {}),
});

/** Rubric helpers. Terms are lowercase; accents are folded by the grader. */
const any = (...terms: string[]): Rule => ({ kind: "any", terms });
const rx = (pattern: string): Rule => ({ kind: "regex", pattern });
const all = (...rules: Rule[]): Rule => ({ kind: "and", rules });
const either = (...rules: Rule[]): Rule => ({ kind: "or", rules });

/* ── 1. What an LLM is ─────────────────────────────────────────────────────────────────────── */

const WHAT_IS_AN_LLM: LessonLevel = {
    kind: "lesson",
    id: "what-is-an-llm",
    title: L("What an LLM is (and is not)", "Was ein LLM ist (und was nicht)"),
    summary: L(
        "Tokens, no memory between chats, and why it predicts text.",
        "Tokens, kein Gedächtnis zwischen Chats und warum es Text vorhersagt.",
    ),
    blocks: [
        { type: "h", text: L("What you are actually talking to", "Mit wem du eigentlich sprichst") },
        {
            type: "p",
            text: L(
                "A **large language model** (LLM) is trained on huge amounts of text to predict what text comes next. Developers then train it further so it follows instructions and answers like a helpful assistant. The chat window is a thin layer on top of that.",
                "Ein **Large Language Model** (LLM, großes Sprachmodell) wird mit riesigen Textmengen darauf trainiert, vorherzusagen, welcher Text als Nächstes kommt. Danach wird es weitertrainiert, damit es Anweisungen befolgt und wie ein hilfreicher Assistent antwortet. Das Chatfenster ist nur eine dünne Schicht darüber.",
            ),
        },
        {
            type: "p",
            text: L(
                "It does not read letters or words the way you do. Text is cut into **tokens**: small pieces such as whole words, parts of words or single characters. How many characters fit into one token depends on the model and the language. Tokens matter because limits (and, for paid APIs, prices) are counted in them.",
                "Es liest nicht Buchstaben oder Wörter wie du. Text wird in **Tokens** zerlegt: kleine Stücke wie ganze Wörter, Wortteile oder einzelne Zeichen. Wie viele Zeichen in ein Token passen, hängt vom Modell und von der Sprache ab. Tokens sind wichtig, weil Limits (und bei bezahlten APIs die Preise) in ihnen gezählt werden.",
            ),
        },
        { type: "h", text: L("No memory between chats", "Kein Gedächtnis zwischen Chats") },
        {
            type: "p",
            text: L(
                "A model starts every conversation with nothing but the text it is given. Inside one chat the app sends the whole conversation again with each new message, so it feels like the assistant remembers. Open a new chat and that history is gone. Some apps add a memory feature that saves notes and slips them into your conversations. That is the app doing it, not the model, and it is worth checking what it stored.",
                "Ein Modell startet jede Unterhaltung mit nichts als dem Text, den es bekommt. Innerhalb eines Chats schickt die App bei jeder neuen Nachricht den ganzen Verlauf erneut mit, deshalb wirkt es, als würde sich der Assistent erinnern. Öffnest du einen neuen Chat, ist dieser Verlauf weg. Manche Apps haben zusätzlich eine Gedächtnisfunktion, die Notizen speichert und in deine Unterhaltungen einblendet. Das macht die App, nicht das Modell, und es lohnt sich zu prüfen, was dort gespeichert ist.",
            ),
        },
        {
            type: "compare",
            weak: L("Use the same tone as yesterday.", "Nimm denselben Ton wie gestern."),
            good: L(
                "Write in a friendly, direct tone: short sentences, no buzzwords. Rewrite the paragraph below.",
                "Schreib freundlich und direkt: kurze Sätze, keine Buzzwords. Formuliere den Absatz unten um.",
            ),
            note: L(
                "Everything the model should know must be in the text it sees now.",
                "Alles, was das Modell wissen soll, muss in dem Text stehen, den es jetzt sieht.",
            ),
        },
        { type: "h", text: L("It predicts, it does not look things up", "Es sagt voraus, es schlägt nichts nach") },
        {
            type: "p",
            text: L(
                "An answer is generated piece by piece: at every step the model picks a likely next token given everything before it. That is why it can write fluent text about almost anything, and also why fluent does not mean true. Unless the app gives it tools such as web search or code execution, it answers from patterns it learned, not from a database of facts.",
                "Eine Antwort entsteht Stück für Stück: In jedem Schritt wählt das Modell ein wahrscheinliches nächstes Token, ausgehend von allem davor. Deshalb kann es über fast alles flüssig schreiben, und deshalb heißt flüssig nicht wahr. Solange die App ihm keine Werkzeuge wie Websuche oder Code-Ausführung gibt, antwortet es aus gelernten Mustern und nicht aus einer Faktendatenbank.",
            ),
        },
        {
            type: "callout",
            tone: "tip",
            title: L("Same prompt, different answer", "Gleicher Prompt, andere Antwort"),
            text: L(
                "Generation involves some randomness, so the same prompt can produce different answers. Treat an answer as a draft you can ask for again, not as a stored fact.",
                "Beim Generieren spielt etwas Zufall mit, derselbe Prompt kann also unterschiedliche Antworten liefern. Sieh eine Antwort als Entwurf, den du neu anfordern kannst, nicht als gespeicherte Tatsache.",
            ),
        },
        {
            type: "table",
            head: [L("Fact about LLMs", "Eigenschaft von LLMs"), L("What it means for you", "Was das für dich heißt")],
            rows: [
                [
                    L("No memory between chats", "Kein Gedächtnis zwischen Chats"),
                    L("Put what it needs to know into the chat", "Gib ins Chat, was es wissen muss"),
                ],
                [
                    L("Works on tokens", "Arbeitet mit Tokens"),
                    L("Very long inputs have limits and cost", "Sehr lange Eingaben haben Grenzen und kosten"),
                ],
                [
                    L("Predicts plausible text", "Sagt plausiblen Text voraus"),
                    L("Check anything that matters", "Prüfe alles, was wichtig ist"),
                ],
                [
                    L("Some randomness", "Etwas Zufall"),
                    L("Ask again or compare two answers", "Frag erneut oder vergleiche zwei Antworten"),
                ],
            ],
        },
    ],
    takeaways: [
        L(
            "An LLM predicts likely text; it does not look up verified facts.",
            "Ein LLM sagt wahrscheinlichen Text voraus; es schlägt keine geprüften Fakten nach.",
        ),
        L(
            "A new chat starts empty. Whatever it needs must be in the text it sees.",
            "Ein neuer Chat startet leer. Was es braucht, muss im Text stehen, den es sieht.",
        ),
        L(
            "Limits and prices are counted in tokens, not in words.",
            "Limits und Preise werden in Tokens gezählt, nicht in Wörtern.",
        ),
        L("Answers vary; treat them as drafts.", "Antworten schwanken; behandle sie als Entwürfe."),
    ],
};

/* ── 2. Parts of a prompt ──────────────────────────────────────────────────────────────────── */

const PARTS_OF_A_PROMPT: LessonLevel = {
    kind: "lesson",
    id: "parts-of-a-prompt",
    title: L("The parts of a good prompt", "Die Bausteine eines guten Prompts"),
    summary: L("Task, context, examples, format and constraints.", "Aufgabe, Kontext, Beispiele, Format und Vorgaben."),
    blocks: [
        {
            type: "p",
            text: L(
                "A prompt is the text you send to the model. A good one answers the questions a smart new colleague would ask before starting. Use that as a test: if a colleague with no background on your task would be confused by your prompt, the model will be too.",
                "Ein Prompt ist der Text, den du ans Modell schickst. Ein guter beantwortet die Fragen, die eine kluge neue Kollegin stellen würde, bevor sie loslegt. Nutze das als Test: Wäre ein Kollege ohne Hintergrundwissen von deinem Prompt verwirrt, ist es das Modell auch.",
            ),
        },
        {
            type: "table",
            head: [
                L("Part", "Baustein"),
                L("Question it answers", "Frage, die er beantwortet"),
                L("Example", "Beispiel"),
            ],
            rows: [
                [
                    L("Task", "Aufgabe"),
                    L("What exactly should be done?", "Was genau soll passieren?"),
                    L(
                        "Write a reply to the email below that declines the refund.",
                        "Schreib eine Antwort auf die E-Mail unten, die die Erstattung ablehnt.",
                    ),
                ],
                [
                    L("Context", "Kontext"),
                    L("Who is it for, and what is the situation?", "Für wen ist es, und wie ist die Lage?"),
                    L(
                        "The customer bought 5 weeks ago; our policy is 30 days.",
                        "Die Kundin hat vor 5 Wochen gekauft; unsere Frist beträgt 30 Tage.",
                    ),
                ],
                [
                    L("Examples", "Beispiele"),
                    L("What does good look like?", "Wie sieht gut aus?"),
                    L("Here are two replies we sent before: ...", "Hier sind zwei frühere Antworten von uns: ..."),
                ],
                [
                    L("Format", "Format"),
                    L("What shape should the answer have?", "Welche Form soll die Antwort haben?"),
                    L("Three short paragraphs, no bullet points.", "Drei kurze Absätze, keine Aufzählung."),
                ],
                [
                    L("Constraints", "Vorgaben"),
                    L(
                        "What are the limits: length, tone, must or must not?",
                        "Welche Grenzen gelten: Länge, Ton, Muss und Darf-nicht?",
                    ),
                    L(
                        "Max 120 words, friendly, offer a voucher instead.",
                        "Höchstens 120 Wörter, freundlich, stattdessen einen Gutschein anbieten.",
                    ),
                ],
            ],
        },
        {
            type: "compare",
            weak: L("Write a reply to this customer.", "Schreib dieser Kundin eine Antwort."),
            good: L(
                "Write a reply to the customer email below. She bought 5 weeks ago and asks for a refund; our policy allows 30 days. Decline politely, offer a 15% voucher instead, write three short paragraphs and stay under 120 words.\n\nEmail: [paste here]",
                "Schreib eine Antwort auf die Kunden-E-Mail unten. Sie hat vor 5 Wochen gekauft und bittet um Erstattung; unsere Frist beträgt 30 Tage. Lehne höflich ab, biete stattdessen einen Gutschein über 15 % an, schreib drei kurze Absätze und bleib unter 120 Wörtern.\n\nE-Mail: [hier einfügen]",
            ),
            note: L(
                "The better version adds context, a format and constraints. The task stays the same.",
                "Die bessere Version ergänzt Kontext, Format und Vorgaben. Die Aufgabe bleibt gleich.",
            ),
        },
        { type: "h", text: L("Examples: show, don't only tell", "Beispiele: zeigen, nicht nur beschreiben") },
        {
            type: "p",
            text: L(
                "A few examples of input and the output you want (**few-shot prompting**) often work better than a long description of the style. Make them varied, so the model does not copy accidental patterns, and keep their format consistent. Around three to five is a good start; far more can make the model stick too closely to them.",
                "Ein paar Beispiele für Eingabe und gewünschte Ausgabe (**Few-Shot-Prompting**) wirken oft besser als eine lange Stilbeschreibung. Wähle sie abwechslungsreich, damit das Modell keine zufälligen Muster übernimmt, und halte ihr Format einheitlich. Drei bis fünf sind ein guter Start; deutlich mehr können dazu führen, dass das Modell zu eng an ihnen klebt.",
            ),
        },
        {
            type: "prompt",
            tone: "good",
            label: L("Few-shot example", "Few-Shot-Beispiel"),
            text: L(
                'Classify each support message as billing, bug or other.\n\nMessage: "I was charged twice this month." -> billing\nMessage: "The app crashes when I open settings." -> bug\nMessage: "Do you have a dark mode?" -> other\n\nMessage: "My invoice shows the wrong company name." ->',
                "Ordne jede Support-Nachricht einer Kategorie zu: billing, bug oder other.\n\nNachricht: „Mir wurde diesen Monat doppelt abgebucht.“ -> billing\nNachricht: „Die App stürzt ab, wenn ich die Einstellungen öffne.“ -> bug\nNachricht: „Gibt es einen Dunkelmodus?“ -> other\n\nNachricht: „Auf meiner Rechnung steht der falsche Firmenname.“ ->",
            ),
        },
        {
            type: "callout",
            tone: "tip",
            title: L("Say what to do", "Sag, was du willst"),
            text: L(
                "Describe what you want rather than what you do not want. 'Write in plain language a new colleague understands' guides better than 'No jargon!'.",
                "Beschreibe, was du willst, statt was du nicht willst. „Schreib in einfacher Sprache, die eine neue Kollegin versteht“ führt besser als „Kein Fachjargon!“.",
            ),
        },
        {
            type: "callout",
            tone: "note",
            text: L(
                "You do not need all five parts every time. A quick question needs just a task. Add parts when the first answer misses: wrong audience means add context, wrong shape means add a format, wrong style means add an example.",
                "Du brauchst nicht jedes Mal alle fünf Bausteine. Für eine schnelle Frage reicht die Aufgabe. Ergänze Bausteine, wenn die erste Antwort danebenliegt: falsche Zielgruppe heißt Kontext ergänzen, falsche Form heißt Format ergänzen, falscher Stil heißt Beispiel ergänzen.",
            ),
        },
        {
            type: "links",
            items: [
                {
                    label: "Anthropic: Prompting best practices",
                    href: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices",
                    note: L(
                        "Clarity, examples, roles and formats (written for Claude, useful in general).",
                        "Klarheit, Beispiele, Rollen und Formate (für Claude geschrieben, allgemein nützlich).",
                    ),
                },
                {
                    label: "OpenAI: Prompt engineering",
                    href: "https://developers.openai.com/api/docs/guides/prompt-engineering",
                    note: L(
                        "Instructions, examples and context from OpenAI's point of view.",
                        "Anweisungen, Beispiele und Kontext aus OpenAI-Sicht.",
                    ),
                },
                {
                    label: "Google: Prompting strategies",
                    href: "https://aistudio.google.com/docs/prompting-strategies",
                    note: L(
                        "Instructions, constraints, response format and few-shot examples for Gemini.",
                        "Anweisungen, Vorgaben, Antwortformat und Few-Shot-Beispiele für Gemini.",
                    ),
                },
            ],
        },
    ],
    takeaways: [
        L(
            "Five parts: task, context, examples, format, constraints.",
            "Fünf Bausteine: Aufgabe, Kontext, Beispiele, Format, Vorgaben.",
        ),
        L(
            "Test your prompt on an imaginary colleague with no background.",
            "Teste deinen Prompt an einer gedachten Kollegin ohne Hintergrundwissen.",
        ),
        L(
            "Three to five varied examples beat a long style description.",
            "Drei bis fünf abwechslungsreiche Beispiele schlagen eine lange Stilbeschreibung.",
        ),
        L("Say what you want, not only what to avoid.", "Sag, was du willst, nicht nur, was du vermeiden willst."),
    ],
};

/* ── 3. Quiz: prompt parts ─────────────────────────────────────────────────────────────────── */

const PROMPT_PARTS_QUIZ: QuizLevel = {
    kind: "quiz",
    id: "prompt-parts-quiz",
    title: L("Quiz: parts of a prompt", "Quiz: Bausteine eines Prompts"),
    summary: L("Check that the five parts are in your head.", "Prüfe, ob die fünf Bausteine sitzen."),
    questions: [
        {
            id: "clear-task",
            prompt: L(
                "Which sentence states the task most clearly?",
                "Welcher Satz formuliert die Aufgabe am klarsten?",
            ),
            choices: [
                no("Help with my email.", "Hilf mir bei meiner E-Mail.", [
                    "Help with what? Writing, shortening, translating, checking tone? The model has to guess.",
                    "Wobei? Schreiben, kürzen, übersetzen, den Ton prüfen? Das Modell muss raten.",
                ]),
                yes(
                    "Write a reply to the customer email below that politely declines the refund.",
                    "Schreib eine Antwort auf die Kunden-E-Mail unten, die die Erstattung höflich ablehnt.",
                ),
                no("Email stuff.", "E-Mail-Kram."),
                no("You are great at emails.", "Du bist gut in E-Mails."),
            ],
            explain: L(
                "A clear task has a verb, an object and a purpose: write, a reply, declining a refund. Compliments or topics alone do not say what to do.",
                "Eine klare Aufgabe hat ein Verb, ein Objekt und einen Zweck: schreiben, eine Antwort, Erstattung ablehnen. Lob oder ein bloßes Thema sagen nicht, was zu tun ist.",
            ),
        },
        {
            id: "why-context",
            prompt: L(
                "Why should you add context such as audience and purpose?",
                "Warum solltest du Kontext wie Zielgruppe und Zweck angeben?",
            ),
            choices: [
                no("So the answer gets longer.", "Damit die Antwort länger wird."),
                no(
                    "So the model remembers it in future chats.",
                    "Damit sich das Modell in späteren Chats daran erinnert.",
                    ["Not by default. A new chat starts empty.", "Nicht standardmäßig. Ein neuer Chat startet leer."],
                ),
                yes(
                    "The model cannot see your situation, and the same text needs a different tone for different readers.",
                    "Das Modell sieht deine Lage nicht, und derselbe Text braucht für verschiedene Leser einen anderen Ton.",
                ),
                no("The model refuses to answer without it.", "Das Modell verweigert sonst die Antwort."),
            ],
            explain: L(
                "Only what is in the text reaches the model. Audience and purpose decide tone, depth and what to leave out.",
                "Nur was im Text steht, erreicht das Modell. Zielgruppe und Zweck bestimmen Ton, Tiefe und was wegbleibt.",
            ),
        },
        {
            id: "few-shot",
            prompt: L("What is few-shot prompting?", "Was ist Few-Shot-Prompting?"),
            choices: [
                no("Asking the same question a few times.", "Dieselbe Frage mehrmals stellen."),
                no("Training the model for a few hours.", "Das Modell ein paar Stunden trainieren.", [
                    "Prompting does not change the model. Only the text you send changes.",
                    "Prompting verändert das Modell nicht. Nur der Text, den du schickst, ändert sich.",
                ]),
                yes(
                    "Putting a few examples of input and desired output into the prompt.",
                    "Ein paar Beispiele für Eingabe und gewünschte Ausgabe in den Prompt zu schreiben.",
                ),
                no("Using as few words as possible.", "So wenige Wörter wie möglich zu benutzen."),
            ],
            explain: L(
                "The examples show the pattern you want. The model continues it for your new input.",
                "Die Beispiele zeigen das gewünschte Muster. Das Modell setzt es für deine neue Eingabe fort.",
            ),
        },
        {
            id: "format-spreadsheet",
            prompt: L(
                "You will paste the answer into a spreadsheet. Which format instruction fits best?",
                "Du fügst die Antwort in eine Tabellenkalkulation ein. Welche Formatvorgabe passt am besten?",
            ),
            choices: [
                no("Make it look nice.", "Mach es schön."),
                yes(
                    "Return a CSV with the columns name, date, amount, and nothing else.",
                    "Gib eine CSV mit den Spalten name, date, amount zurück, sonst nichts.",
                ),
                no("Explain each row in a paragraph.", "Erkläre jede Zeile in einem Absatz.", [
                    "Prose is hard to paste into cells.",
                    "Fließtext lässt sich schlecht in Zellen einfügen.",
                ]),
                no("Use many emojis for clarity.", "Nutze viele Emojis für mehr Klarheit."),
            ],
            explain: L(
                "Name the exact shape and say what to leave out, such as intro text. Then you can use the output without cleanup.",
                "Nenne die genaue Form und sag, was wegfällt, etwa Einleitungstext. Dann kannst du die Ausgabe ohne Nacharbeit nutzen.",
            ),
        },
        {
            id: "positive-constraint",
            prompt: L("Which constraint is better phrased?", "Welche Vorgabe ist besser formuliert?"),
            choices: [
                no("Don't be boring.", "Sei nicht langweilig.", [
                    "It says what to avoid but not what to do instead.",
                    "Es sagt, was zu vermeiden ist, aber nicht, was stattdessen zu tun ist.",
                ]),
                no("Never write long sentences.", "Schreib niemals lange Sätze."),
                yes(
                    "Use short sentences, active voice and one concrete example per point.",
                    "Nutze kurze Sätze, Aktiv und pro Punkt ein konkretes Beispiel.",
                ),
                no("Avoid everything that is not good.", "Vermeide alles, was nicht gut ist."),
            ],
            explain: L(
                "Positive, concrete constraints are easier to follow than a list of things not to do. Describe the result you want.",
                "Positive, konkrete Vorgaben lassen sich leichter befolgen als eine Liste von Verboten. Beschreibe das Ergebnis, das du willst.",
            ),
        },
        {
            id: "colleague-test",
            prompt: L(
                "You hand your prompt to a smart new colleague. They ask: 'For whom? How long? What should I do with the attached file?' What does that tell you?",
                "Du gibst deinen Prompt einer klugen neuen Kollegin. Sie fragt: „Für wen? Wie lang? Was soll ich mit der Anhangsdatei tun?“ Was sagt dir das?",
            ),
            choices: [
                no("The colleague is not smart enough.", "Die Kollegin ist nicht klug genug."),
                no(
                    "Nothing, because models guess better than people.",
                    "Nichts, denn Modelle raten besser als Menschen.",
                ),
                yes(
                    "Your prompt lacks context, constraints and a clear task. Add those answers to it.",
                    "Deinem Prompt fehlen Kontext, Vorgaben und eine klare Aufgabe. Ergänze diese Antworten.",
                ),
                no("You should switch to a different model.", "Du solltest das Modell wechseln."),
            ],
            explain: L(
                "Every question the colleague asks is information the model would have to guess. Write the answers into the prompt.",
                "Jede Frage der Kollegin ist eine Information, die das Modell raten müsste. Schreib die Antworten in den Prompt.",
            ),
        },
    ],
};

/* ── 4. Rewrite 1: the vague summary ───────────────────────────────────────────────────────── */

const REWRITE_SUMMARY: ExerciseLevel = {
    kind: "exercise",
    id: "rewrite-summary",
    title: L("Rewrite: the vague summary", "Umschreiben: Die vage Zusammenfassung"),
    summary: L(
        "Turn 'make a summary' into a prompt that gets a usable result.",
        "Mach aus „Mach eine Zusammenfassung“ einen Prompt mit brauchbarem Ergebnis.",
    ),
    exercise: {
        kind: "rewrite",
        scenario: L(
            "You have a three-page project status report. Your manager has two minutes and needs to decide whether to add a developer to the project. Rewrite the weak prompt so the assistant produces something your manager can use. You may write in English or German.",
            "Du hast einen dreiseitigen Projektstatusbericht. Deine Chefin hat zwei Minuten und muss entscheiden, ob dem Projekt eine Entwicklerin zugeteilt wird. Schreib den schwachen Prompt so um, dass der Assistent etwas liefert, das deine Chefin nutzen kann. Du kannst Deutsch oder Englisch schreiben.",
        ),
        weak: L("Make a summary of this report.", "Mach eine Zusammenfassung von diesem Bericht."),
        passAt: 4,
        checks: [
            {
                id: "purpose",
                label: L("States the purpose", "Nennt den Zweck"),
                hint: L(
                    "Say what the summary is for, for example the decision it supports.",
                    "Sag, wofür die Zusammenfassung gebraucht wird, zum Beispiel für welche Entscheidung.",
                ),
                rule: any(
                    "so that",
                    "because",
                    "purpose",
                    "goal",
                    "in order to",
                    "decide",
                    "decision",
                    "damit",
                    "weil",
                    "zweck",
                    "ziel",
                    "um zu",
                    "entscheid",
                ),
            },
            {
                id: "audience",
                label: L("Names the reader", "Nennt die Leserin"),
                hint: L(
                    "Who reads it? A manager, a customer, the team?",
                    "Wer liest es? Eine Chefin, ein Kunde, das Team?",
                ),
                rule: any(
                    "manager",
                    "boss",
                    "team",
                    "reader",
                    "audience",
                    "customer",
                    "client",
                    "stakeholder",
                    "colleague",
                    "executive",
                    "leadership",
                    "management",
                    "chef",
                    "vorgesetzt",
                    "leser",
                    "zielgruppe",
                    "kunde",
                    "kolleg",
                    "fuhrung",
                    "geschaftsfuhrung",
                ),
            },
            {
                id: "input",
                label: L("Points to the text or includes it", "Verweist auf den Text oder enthält ihn"),
                hint: L(
                    "Mark where the report is: 'below', a placeholder like [report], or delimiters.",
                    "Zeige, wo der Bericht steht: „unten“, ein Platzhalter wie [Bericht] oder Trennzeichen.",
                ),
                rule: rx(
                    '\\b(below|following|attached|pasted|this (report|text|document))\\b|\\b(unten|folgend\\w*|anbei|angeh[aä]ngt|eingef[uü]gt|diese[nmrs]? (bericht|text|dokument))\\b|[\\[<{]|"""|---',
                ),
            },
            {
                id: "format",
                label: L("Specifies a format", "Gibt ein Format vor"),
                hint: L(
                    "Bullet points, a table, a short paragraph? Name the shape.",
                    "Stichpunkte, Tabelle, kurzer Absatz? Nenne die Form.",
                ),
                rule: any(
                    "bullet",
                    "list",
                    "table",
                    "paragraph",
                    "sentence",
                    "headline",
                    "heading",
                    "format",
                    "stichpunkt",
                    "aufzahlung",
                    "liste",
                    "tabelle",
                    "absatz",
                    "satz",
                    "uberschrift",
                ),
            },
            {
                id: "length",
                label: L("Sets a length limit", "Setzt ein Längenlimit"),
                hint: L(
                    "Give a number: at most 5 bullets, 100 words, one page.",
                    "Nenne eine Zahl: höchstens 5 Stichpunkte, 100 Wörter, eine Seite.",
                ),
                rule: either(
                    rx(
                        "\\b\\d+\\s*(words?|sentences?|bullets?|points?|lines?|minutes?|paragraphs?|pages?|w[oö]rter|wort|s[aä]tze|stichpunkte?|punkte|zeilen?|minuten|abs[aä]tze|seiten?)",
                    ),
                    any(
                        "max",
                        "at most",
                        "no more than",
                        "under",
                        "short",
                        "brief",
                        "hochstens",
                        "hoechstens",
                        "maximal",
                        "nicht mehr als",
                        "kurz",
                        "knapp",
                    ),
                ),
            },
            {
                id: "grounding",
                label: L("Keeps it to the source", "Hält sich an die Quelle"),
                hint: L(
                    "Tell it to use only the report and to flag gaps instead of guessing.",
                    "Sag, dass es nur den Bericht nutzen und Lücken benennen soll, statt zu raten.",
                ),
                rule: all(
                    rx(
                        "\\b(only|don.?t|do not|without|never|avoid)\\b|\\b(nur|nicht\\w*|kein\\w*|ohne|vermeide\\w*|niemals)\\b",
                    ),
                    { kind: "minWords", count: 12 },
                ),
            },
        ],
        model: L(
            "Summarize the project status report below for my manager. She has two minutes and needs to decide whether we add a developer this week. Give me at most 5 bullet points of up to 20 words each, starting with the biggest risk, then a one-line recommendation. Use only facts from the report; if something is missing, say so instead of guessing.\n\nReport:\n[paste report here]",
            "Fasse den Projektstatusbericht unten für meine Chefin zusammen. Sie hat zwei Minuten und muss entscheiden, ob wir diese Woche eine Entwicklerin einplanen. Gib mir höchstens 5 Stichpunkte mit je maximal 20 Wörtern, beginnend mit dem größten Risiko, dann eine Zeile mit deiner Empfehlung. Nutze nur Fakten aus dem Bericht; wenn etwas fehlt, sag das, statt zu raten.\n\nBericht:\n[Bericht hier einfügen]",
        ),
        selfCheck: [
            L(
                "Someone who has never seen the report could tell what I want from my prompt alone.",
                "Jemand, der den Bericht nie gesehen hat, versteht allein aus meinem Prompt, was ich will.",
            ),
            L(
                "I could tell from the answer whether it worked: it fits the format and the reader's decision.",
                "Ich könnte an der Antwort erkennen, ob es geklappt hat: Sie passt zum Format und zur Entscheidung der Leserin.",
            ),
            L(
                "I did not paste anything confidential that the tool should not see.",
                "Ich habe nichts Vertrauliches eingefügt, das das Tool nicht sehen sollte.",
            ),
        ],
        explain: L(
            "The weak prompt leaves out who reads it, what for, how long and in what shape, so the model produces a generic summary of average length. The better prompt adds purpose, audience, format, length and a rule to stay with the source. Each part removes a guess.",
            "Der schwache Prompt lässt offen, wer liest, wofür, wie lang und in welcher Form, also liefert das Modell eine generische Zusammenfassung mittlerer Länge. Der bessere Prompt ergänzt Zweck, Zielgruppe, Format, Länge und die Regel, bei der Quelle zu bleiben. Jeder Baustein nimmt dem Modell eine Ratestelle ab.",
        ),
    },
};

/* ── 5. Iterating ──────────────────────────────────────────────────────────────────────────── */

const ITERATING: LessonLevel = {
    kind: "lesson",
    id: "iterating",
    title: L("Iterate: follow-ups, questions, roles", "Nachbessern: Rückfragen, Fragen, Rollen"),
    summary: L(
        "The first answer is a draft. Four moves to improve it.",
        "Die erste Antwort ist ein Entwurf. Vier Züge, sie zu verbessern.",
    ),
    blocks: [
        {
            type: "p",
            text: L(
                "Good prompting is a short loop: ask, read, adjust. You do not need the perfect prompt on the first try. Four moves cover most cases.",
                "Gutes Prompten ist eine kurze Schleife: fragen, lesen, anpassen. Du brauchst nicht gleich beim ersten Mal den perfekten Prompt. Vier Züge decken die meisten Fälle ab.",
            ),
        },
        {
            type: "list",
            items: [
                L(
                    "**Follow up precisely.** Say what to change, and change one thing at a time.",
                    "**Präzise nachhaken.** Sag, was sich ändern soll, und ändere immer nur eine Sache.",
                ),
                L(
                    "**Let it ask you.** Ask the model to question you before it answers.",
                    "**Sich fragen lassen.** Bitte das Modell, dich zu befragen, bevor es antwortet.",
                ),
                L(
                    "**Go step by step.** Split big tasks: outline first, then each part.",
                    "**Schrittweise vorgehen.** Teile große Aufgaben: erst Gliederung, dann jeder Teil.",
                ),
                L(
                    "**Set role and audience.** Tell it who it writes as, or for whom.",
                    "**Rolle und Zielgruppe setzen.** Sag, als wer es schreibt oder für wen.",
                ),
            ],
        },
        { type: "h", text: L("The four moves in action", "Die vier Züge in der Praxis") },
        {
            type: "compare",
            weak: L("That's not what I wanted.", "Das wollte ich nicht."),
            good: L(
                "Keep the structure, but cut it to 100 words and make the tone friendlier.",
                "Behalte die Struktur, kürze auf 100 Wörter und mach den Ton freundlicher.",
            ),
            note: L(
                "A precise follow-up tells the model what to keep and what to change.",
                "Ein präzises Nachhaken sagt dem Modell, was bleibt und was sich ändert.",
            ),
        },
        {
            type: "prompt",
            tone: "good",
            label: L("Let it ask you", "Sich fragen lassen"),
            text: L(
                "I want to plan a three-day offsite for my team. Before you suggest anything, ask me up to five questions you need answered to do this well. Wait for my answers.",
                "Ich möchte einen dreitägigen Team-Offsite planen. Bevor du etwas vorschlägst, stell mir bis zu fünf Fragen, die du für ein gutes Ergebnis beantwortet brauchst. Warte auf meine Antworten.",
            ),
        },
        {
            type: "prompt",
            tone: "good",
            label: L("Step by step", "Schrittweise"),
            text: L(
                "Help me write a project proposal in steps. Step 1: propose an outline with five headings, then stop. I will reply with changes. Only after that, write the first section.",
                "Hilf mir, ein Projektangebot in Schritten zu schreiben. Schritt 1: Schlag eine Gliederung mit fünf Überschriften vor und halte dann an. Ich antworte mit Änderungen. Erst danach schreibst du den ersten Abschnitt.",
            ),
        },
        {
            type: "prompt",
            tone: "good",
            label: L("Role and audience", "Rolle und Zielgruppe"),
            text: L(
                "You are an experienced data analyst. Explain what a database index is to a new team member who has never used SQL. Use one everyday analogy.",
                "Du bist ein erfahrener Datenanalyst. Erkläre einer neuen Kollegin, die noch nie SQL benutzt hat, was ein Datenbankindex ist. Nutze eine Alltagsanalogie.",
            ),
        },
        {
            type: "callout",
            tone: "note",
            title: L("A role changes style, not facts", "Eine Rolle ändert den Stil, nicht die Fakten"),
            text: L(
                "Even one sentence of role focuses tone and approach. It does not make the model more knowledgeable or its claims verified: 'You are a doctor' does not give you medical advice you can rely on.",
                "Schon ein Satz Rolle schärft Ton und Herangehensweise. Das Modell wird dadurch aber nicht wissender und seine Aussagen nicht geprüft: „Du bist Ärztin“ liefert dir keinen medizinischen Rat, auf den du dich verlassen kannst.",
            ),
        },
        {
            type: "callout",
            tone: "warn",
            title: L("Going in circles? Restart.", "Drehst du dich im Kreis? Neu starten."),
            text: L(
                "After about three failed corrections, the chat is full of wrong attempts, and the model still sees all of them. Take what you learned, write one better prompt and start a new chat.",
                "Nach etwa drei misslungenen Korrekturen ist der Chat voller falscher Versuche, und das Modell sieht sie alle. Nimm mit, was du gelernt hast, schreib einen besseren Prompt und starte einen neuen Chat.",
            ),
        },
    ],
    takeaways: [
        L(
            "Follow up with one precise change, not with 'wrong'.",
            "Hake mit einer präzisen Änderung nach, nicht mit „falsch“.",
        ),
        L(
            "When you do not know what is missing, let the model ask you.",
            "Wenn du nicht weißt, was fehlt, lass dich vom Modell fragen.",
        ),
        L("Split big tasks into steps and check each one.", "Teile große Aufgaben in Schritte und prüfe jeden."),
        L(
            "A role shapes style, not truth. When stuck, restart with a better prompt.",
            "Eine Rolle prägt den Stil, nicht die Wahrheit. Wenn du feststeckst, starte mit einem besseren Prompt neu.",
        ),
    ],
};

/* ── 6. What LLMs get wrong ────────────────────────────────────────────────────────────────── */

const WHAT_LLMS_GET_WRONG: LessonLevel = {
    kind: "lesson",
    id: "what-llms-get-wrong",
    title: L("Where LLMs go wrong", "Wo LLMs danebenliegen"),
    summary: L(
        "Math, recent facts, sources, hallucinations, and how to verify.",
        "Rechnen, aktuelle Fakten, Quellen, Halluzinationen und wie du prüfst.",
    ),
    blocks: [
        {
            type: "p",
            text: L(
                "LLMs are impressive and unreliable in specific, predictable ways. Knowing them tells you when to double-check.",
                "LLMs sind beeindruckend und auf bestimmte, vorhersehbare Weise unzuverlässig. Wenn du diese Stellen kennst, weißt du, wann du nachprüfen musst.",
            ),
        },
        {
            type: "table",
            head: [L("Weak spot", "Schwachstelle"), L("Why", "Warum"), L("What to do", "Was tun")],
            rows: [
                [
                    L("Exact arithmetic and counting", "Exaktes Rechnen und Zählen"),
                    L(
                        "It generates likely text rather than calculating, and it sees tokens, not single letters.",
                        "Es erzeugt wahrscheinlichen Text, statt zu rechnen, und sieht Tokens, keine einzelnen Buchstaben.",
                    ),
                    L(
                        "Use a calculator, a spreadsheet or a tool that runs code.",
                        "Nimm Taschenrechner, Tabellenkalkulation oder ein Werkzeug, das Code ausführt.",
                    ),
                ],
                [
                    L("Recent facts", "Aktuelle Fakten"),
                    L(
                        "Its knowledge stops at its training; it has no live data unless the app adds search.",
                        "Sein Wissen endet mit dem Training; Live-Daten hat es nur, wenn die App eine Suche anbindet.",
                    ),
                    L(
                        "Turn on search or paste the current information.",
                        "Aktiviere die Suche oder füge die aktuellen Infos ein.",
                    ),
                ],
                [
                    L("Sources and links", "Quellen und Links"),
                    L(
                        "It can produce references that look right and do not exist.",
                        "Es kann Quellenangaben erzeugen, die richtig aussehen und nicht existieren.",
                    ),
                    L("Open every source yourself.", "Öffne jede Quelle selbst."),
                ],
                [
                    L("Your private context", "Dein privater Kontext"),
                    L(
                        "It does not know your company, your files or your last chat.",
                        "Es kennt weder deine Firma noch deine Dateien noch deinen letzten Chat.",
                    ),
                    L("Paste what matters.", "Füge ein, was wichtig ist."),
                ],
            ],
        },
        { type: "h", text: L("Hallucinations", "Halluzinationen") },
        {
            type: "p",
            text: L(
                "A **hallucination** is a confident-sounding answer that is false or invented: a function that does not exist, a law with the wrong number, a study nobody wrote. It happens because the model produces plausible text even when it lacks the facts. The tone of an answer says nothing about whether it is true. Good techniques lower the risk but do not remove it.",
                "Eine **Halluzination** ist eine selbstsicher klingende Antwort, die falsch oder erfunden ist: eine Funktion, die es nicht gibt, ein Gesetz mit falscher Nummer, eine Studie, die niemand geschrieben hat. Sie entsteht, weil das Modell auch dann plausiblen Text erzeugt, wenn ihm die Fakten fehlen. Der Ton einer Antwort sagt nichts darüber, ob sie stimmt. Gute Techniken senken das Risiko, beseitigen es aber nicht.",
            ),
        },
        {
            type: "prompt",
            tone: "good",
            label: L("Lower the risk", "Das Risiko senken"),
            text: L(
                "Answer only from the document below. If the document does not contain the answer, write 'Not in the document' instead of guessing. For each point, quote the sentence you used.",
                "Antworte nur anhand des Dokuments unten. Steht die Antwort nicht im Dokument, schreib „Steht nicht im Dokument“, statt zu raten. Zitiere zu jedem Punkt den Satz, den du genutzt hast.",
            ),
        },
        { type: "h", text: L("How to verify", "So prüfst du") },
        {
            type: "list",
            items: [
                L(
                    "**Give it the source** and ask for word-for-word quotes, so claims can be checked against the text.",
                    "**Gib ihm die Quelle** und bitte um wörtliche Zitate, damit sich Aussagen am Text prüfen lassen.",
                ),
                L(
                    "**Allow 'I don't know'.** Explicit permission to admit uncertainty reduces made-up answers.",
                    "**Erlaube „Ich weiß es nicht“.** Die ausdrückliche Erlaubnis, Unsicherheit zuzugeben, verringert erfundene Antworten.",
                ),
                L(
                    "**Open the source yourself.** A link or title is a lead, not proof.",
                    "**Öffne die Quelle selbst.** Ein Link oder Titel ist ein Hinweis, kein Beweis.",
                ),
                L(
                    "**Let tools do the math.** Calculator, spreadsheet or code execution.",
                    "**Lass Werkzeuge rechnen.** Taschenrechner, Tabelle oder Code-Ausführung.",
                ),
                L(
                    "**Compare.** Ask twice, ideally in new chats; differing answers are a warning sign.",
                    "**Vergleiche.** Frag zweimal, am besten in neuen Chats; unterschiedliche Antworten sind ein Warnsignal.",
                ),
                L(
                    "**Match effort to stakes.** A gift idea needs less checking than a drug dose, a legal claim or production code.",
                    "**Passe den Aufwand an den Einsatz an.** Eine Geschenkidee braucht weniger Prüfung als eine Medikamentendosis, eine rechtliche Aussage oder Produktivcode.",
                ),
            ],
        },
        {
            type: "callout",
            tone: "warn",
            title: L("'Are you sure?' is not a check", "„Bist du sicher?“ ist keine Prüfung"),
            text: L(
                "The model can answer that question in the same confident tone, right or wrong. Check against something outside the chat: the source, a calculator, a test run.",
                "Das Modell kann diese Frage im selben selbstsicheren Ton beantworten, ob richtig oder falsch. Prüfe an etwas außerhalb des Chats: der Quelle, einem Taschenrechner, einem Testlauf.",
            ),
        },
        {
            type: "links",
            items: [
                {
                    label: "Anthropic: Reduce hallucinations",
                    href: "https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations",
                    note: L(
                        "Allow uncertainty, ground answers in quotes, verify with citations.",
                        "Unsicherheit erlauben, Antworten durch Zitate verankern, mit Quellen prüfen.",
                    ),
                },
                {
                    label: "Google: Prompting strategies",
                    href: "https://aistudio.google.com/docs/prompting-strategies",
                    note: L(
                        "Includes notes on grounding and on using tools for arithmetic and counting.",
                        "Enthält Hinweise zu Grounding und zu Werkzeugen für Rechnen und Zählen.",
                    ),
                },
            ],
        },
    ],
    takeaways: [
        L(
            "Do not trust exact math, counts, recent facts or sources without a check.",
            "Vertraue exakter Mathematik, Zählungen, aktuellen Fakten und Quellen nicht ohne Prüfung.",
        ),
        L(
            "A confident tone is not evidence. Hallucinations sound like facts.",
            "Ein selbstsicherer Ton ist kein Beleg. Halluzinationen klingen wie Fakten.",
        ),
        L(
            "Ground the model in a source and allow it to say it does not know.",
            "Verankere das Modell in einer Quelle und erlaube ihm zu sagen, dass es etwas nicht weiß.",
        ),
        L(
            "Verify outside the chat, and match the effort to the stakes.",
            "Prüfe außerhalb des Chats und passe den Aufwand an den Einsatz an.",
        ),
    ],
};

/* ── 7. Context windows and tokens ─────────────────────────────────────────────────────────── */

const CONTEXT_AND_TOKENS: LessonLevel = {
    kind: "lesson",
    id: "context-and-tokens",
    title: L("Context window and tokens", "Kontextfenster und Tokens"),
    summary: L(
        "What fits, why long chats degrade, when to start fresh.",
        "Was reinpasst, warum lange Chats nachlassen, wann du neu startest.",
    ),
    blocks: [
        {
            type: "p",
            text: L(
                "The **context window** (Kontextfenster) is everything the model can see when it writes its next answer: your messages, its earlier replies, pasted documents, hidden instructions from the app, and the answer it is currently writing. It is measured in tokens. Think of a desk: only what lies on it can be used.",
                "Das **Kontextfenster** (Context Window) ist alles, was das Modell sieht, wenn es seine nächste Antwort schreibt: deine Nachrichten, seine früheren Antworten, eingefügte Dokumente, versteckte Anweisungen der App und die Antwort, die es gerade schreibt. Gemessen wird es in Tokens. Stell dir einen Schreibtisch vor: Nur was darauf liegt, kann genutzt werden.",
            ),
        },
        {
            type: "p",
            text: L(
                "The size depends on the model and changes with new releases, so look it up for your tool instead of memorizing numbers. Even with a huge window, more is not automatically better: as the text grows, accuracy and recall can get worse. What you leave out matters as much as what you put in.",
                "Die Größe hängt vom Modell ab und ändert sich mit neuen Versionen, schlag sie also für dein Tool nach, statt Zahlen auswendig zu lernen. Auch bei riesigem Fenster ist mehr nicht automatisch besser: Je länger der Text wird, desto mehr können Genauigkeit und Erinnerung nachlassen. Was du weglässt, ist so wichtig wie das, was du hineingibst.",
            ),
        },
        {
            type: "callout",
            tone: "note",
            text: L(
                "What happens at the limit depends on the app. Some chat apps drop the oldest messages, others summarize them, so early instructions can quietly disappear.",
                "Was am Limit passiert, hängt von der App ab. Manche Chat-Apps verwerfen die ältesten Nachrichten, andere fassen sie zusammen, sodass frühe Anweisungen unbemerkt verschwinden können.",
            ),
        },
        { type: "h", text: L("Keep the desk tidy", "Halte den Schreibtisch ordentlich") },
        {
            type: "list",
            items: [
                L(
                    "**New topic, new chat.** Unrelated material only adds noise.",
                    "**Neues Thema, neuer Chat.** Unpassendes Material erzeugt nur Rauschen.",
                ),
                L(
                    "**Paste only what matters.** The relevant section, function or error, not the whole document or project.",
                    "**Füge nur Wichtiges ein.** Den relevanten Abschnitt, die Funktion oder den Fehler, nicht das ganze Dokument oder Projekt.",
                ),
                L(
                    "**Restart after failed attempts.** Wrong answers stay in the context and can steer the next ones.",
                    "**Starte nach Fehlversuchen neu.** Falsche Antworten bleiben im Kontext und können die nächsten lenken.",
                ),
                L(
                    "**Repeat what is critical.** Important rules belong in the prompt you are sending now.",
                    "**Wiederhole Kritisches.** Wichtige Regeln gehören in den Prompt, den du jetzt abschickst.",
                ),
                L(
                    "**Label what you paste.** Say what the material is and where it starts and ends.",
                    "**Beschrifte, was du einfügst.** Sag, was das Material ist und wo es beginnt und endet.",
                ),
            ],
        },
        {
            type: "compare",
            weak: L(
                "Here is my whole 80-page report. What do you think?",
                "Hier ist mein ganzer 80-Seiten-Bericht. Was meinst du?",
            ),
            good: L(
                "Below is section 4 (pricing) of our report. Check whether the three price tiers match the table in the second paragraph. Ignore everything else.\n\n[section 4]",
                "Unten steht Abschnitt 4 (Preise) unseres Berichts. Prüfe, ob die drei Preisstufen zur Tabelle im zweiten Absatz passen. Ignoriere alles andere.\n\n[Abschnitt 4]",
            ),
            note: L(
                "A narrow question and the right excerpt beat a big pile of text.",
                "Eine enge Frage und der passende Ausschnitt schlagen einen großen Textberg.",
            ),
        },
        { type: "h", text: L("The fresh-start recipe", "Das Neustart-Rezept") },
        {
            type: "prompt",
            tone: "good",
            label: L("Hand-over summary", "Übergabe-Zusammenfassung"),
            text: L(
                "Summarize this conversation so I can continue in a new chat: the goal, decisions made, constraints, and what is still open. Maximum 150 words.",
                "Fasse diese Unterhaltung so zusammen, dass ich in einem neuen Chat weitermachen kann: Ziel, getroffene Entscheidungen, Vorgaben und was noch offen ist. Höchstens 150 Wörter.",
            ),
        },
        {
            type: "list",
            ordered: true,
            items: [
                L(
                    "Ask for the summary and read it; fix anything wrong.",
                    "Bitte um die Zusammenfassung und lies sie; korrigiere Fehler.",
                ),
                L("Open a new chat.", "Öffne einen neuen Chat."),
                L("Paste the summary plus your next task.", "Füge die Zusammenfassung plus deine nächste Aufgabe ein."),
            ],
        },
        {
            type: "links",
            items: [
                {
                    label: "Anthropic: Context windows",
                    href: "https://platform.claude.com/docs/en/build-with-claude/context-windows",
                    note: L(
                        "How the window works, what counts toward it and why curation matters.",
                        "Wie das Fenster funktioniert, was darauf angerechnet wird und warum Auswahl zählt.",
                    ),
                },
            ],
        },
    ],
    takeaways: [
        L(
            "The context window holds everything the model sees: chat, pasted text and its own replies.",
            "Das Kontextfenster enthält alles, was das Modell sieht: Chat, eingefügten Text und seine eigenen Antworten.",
        ),
        L(
            "Longer is not better: quality can drop as context grows.",
            "Länger ist nicht besser: Die Qualität kann sinken, wenn der Kontext wächst.",
        ),
        L(
            "Start fresh for new topics and after failed attempts, carrying over a short summary.",
            "Starte bei neuen Themen und nach Fehlversuchen neu und nimm eine kurze Zusammenfassung mit.",
        ),
        L("Paste the relevant excerpt, not everything.", "Füge den relevanten Ausschnitt ein, nicht alles."),
    ],
};

/* ── 8. Match: problem and fix ─────────────────────────────────────────────────────────────── */

const MATCH_PROBLEM_FIX: ExerciseLevel = {
    kind: "exercise",
    id: "match-problem-fix",
    title: L("Match: problem and fix", "Zuordnen: Problem und Lösung"),
    summary: L(
        "Pick the right first fix for each typical failure.",
        "Wähle für jeden typischen Fehler die passende erste Abhilfe.",
    ),
    exercise: {
        kind: "match",
        prompt: L("Match each problem with the best first fix.", "Ordne jedem Problem die beste erste Abhilfe zu."),
        pairs: [
            {
                id: "citation",
                left: L(
                    "The assistant cites a study, but you cannot find it anywhere",
                    "Der Assistent zitiert eine Studie, die du nirgends findest",
                ),
                right: L(
                    "Open or search every source yourself; have it quote only from documents you provide",
                    "Jede Quelle selbst öffnen oder suchen; nur aus Dokumenten zitieren lassen, die du lieferst",
                ),
            },
            {
                id: "math",
                left: L(
                    "The total of 40 invoice lines is off by a few euros",
                    "Die Summe von 40 Rechnungszeilen weicht um ein paar Euro ab",
                ),
                right: L(
                    "Let a calculator, a spreadsheet or a code tool do the math",
                    "Einen Taschenrechner, eine Tabelle oder ein Code-Werkzeug rechnen lassen",
                ),
            },
            {
                id: "recent",
                left: L(
                    "It calls last month's release 'upcoming'",
                    "Es nennt die Version vom letzten Monat „demnächst“",
                ),
                right: L(
                    "Turn on web search or paste the current release notes",
                    "Websuche aktivieren oder die aktuellen Release Notes einfügen",
                ),
            },
            {
                id: "drift",
                left: L(
                    "After hours in one chat, it ignores the rules you set at the start",
                    "Nach Stunden im selben Chat ignoriert es die Regeln vom Anfang",
                ),
                right: L(
                    "Summarize rules and state, then continue in a fresh chat",
                    "Regeln und Stand zusammenfassen und in einem neuen Chat weitermachen",
                ),
            },
            {
                id: "vague",
                left: L(
                    "The answer is generic and would fit any company",
                    "Die Antwort ist generisch und passt auf jede Firma",
                ),
                right: L(
                    "Add context: who it is for, the situation, your constraints",
                    "Kontext ergänzen: für wen, die Lage, deine Vorgaben",
                ),
            },
            {
                id: "confident",
                left: L(
                    "It states a legal claim with total confidence and you cannot judge it",
                    "Es stellt eine rechtliche Behauptung völlig selbstsicher auf, und du kannst sie nicht beurteilen",
                ),
                right: L(
                    "Cross-check with an authoritative source or a qualified person before relying on it",
                    "Mit einer verlässlichen Quelle oder einer Fachperson gegenprüfen, bevor du dich darauf verlässt",
                ),
            },
        ],
        explain: L(
            "Each failure has a cause and a matching fix. Sources and claims need outside verification, math needs a tool, stale facts need fresh data, long chats need a restart, and vague answers need more context in the prompt.",
            "Jeder Fehler hat eine Ursache und eine passende Abhilfe. Quellen und Behauptungen brauchen Prüfung von außen, Rechnen braucht ein Werkzeug, veraltete Fakten brauchen frische Daten, lange Chats brauchen einen Neustart, und vage Antworten brauchen mehr Kontext im Prompt.",
        ),
    },
};

/* ── 9. Rewrite 2: the bug request ─────────────────────────────────────────────────────────── */

const REWRITE_BUG: ExerciseLevel = {
    kind: "exercise",
    id: "rewrite-bug-report",
    title: L("Rewrite: the bug request", "Umschreiben: Die Bug-Anfrage"),
    summary: L(
        "Turn 'it doesn't work, fix it' into a prompt a developer could act on.",
        "Mach aus „Es geht nicht, behebe es“ einen Prompt, mit dem man arbeiten kann.",
    ),
    exercise: {
        kind: "rewrite",
        scenario: L(
            "Your Python script, which uses pandas, crashes when it loads `sales.csv` with `KeyError: 'date'` on line 14. It should group sales by month and print a table. You have the traceback and the function at hand. Rewrite the weak prompt so an assistant can actually help. You may write in English or German.",
            "Dein Python-Skript, das pandas nutzt, bricht beim Laden von `sales.csv` in Zeile 14 mit `KeyError: 'date'` ab. Es soll die Verkäufe nach Monat gruppieren und eine Tabelle ausgeben. Traceback und Funktion liegen dir vor. Schreib den schwachen Prompt so um, dass ein Assistent wirklich helfen kann. Du kannst Deutsch oder Englisch schreiben.",
        ),
        weak: L("My code doesn't work. Fix it.", "Mein Code funktioniert nicht. Behebe den Fehler."),
        passAt: 5,
        checks: [
            {
                id: "environment",
                label: L("Names language or tools", "Nennt Sprache oder Werkzeuge"),
                hint: L(
                    "Which language, library or version are you using?",
                    "Welche Sprache, Bibliothek oder Version nutzt du?",
                ),
                rule: rx("python|pandas|\\bversion|javascript|typescript|\\bnode|\\bjava\\b|sprache|\\b3\\.\\d+"),
            },
            {
                id: "error",
                label: L("Includes the actual error", "Enthält den echten Fehler"),
                hint: L(
                    "Paste the exact error message or traceback, not a paraphrase.",
                    "Füge die genaue Fehlermeldung oder den Traceback ein, keine Umschreibung.",
                ),
                rule: any(
                    "keyerror",
                    "traceback",
                    "stack trace",
                    "stacktrace",
                    "error message",
                    "fehlermeldung",
                    "exception",
                    "ausnahme",
                ),
            },
            {
                id: "code",
                label: L("Includes or points to the code", "Enthält den Code oder verweist darauf"),
                hint: L(
                    "Paste the relevant code (a minimal piece), marked with ``` or 'below'.",
                    "Füge den relevanten Code ein (ein kleiner Ausschnitt), markiert mit ``` oder „unten“.",
                ),
                rule: all(
                    any("code", "snippet", "function", "funktion", "script", "skript", "datei", "file"),
                    rx(
                        "\\b(below|following|attached|pasted)\\b|\\b(unten|folgend\\w*|anbei|eingef[uü]gt)\\b|```|[\\[<{]",
                    ),
                ),
            },
            {
                id: "expected",
                label: L("Says what should happen", "Sagt, was passieren soll"),
                hint: L(
                    "Describe expected versus actual behavior.",
                    "Beschreibe erwartetes gegenüber tatsächlichem Verhalten.",
                ),
                rule: rx("expect|should|instead|\\bsoll|erwart|stattdessen|eigentlich"),
            },
            {
                id: "output",
                label: L("Asks for a specific output", "Fordert eine bestimmte Ausgabe"),
                hint: L(
                    "For example: the cause in two sentences, then the fix as a small diff.",
                    "Zum Beispiel: die Ursache in zwei Sätzen, dann den Fix als kleinen Diff.",
                ),
                rule: any(
                    "diff",
                    "explain",
                    "explanation",
                    "cause",
                    "why",
                    "step",
                    "erklar",
                    "ursache",
                    "warum",
                    "schritt",
                ),
            },
            {
                id: "scope",
                label: L("Limits the scope", "Begrenzt den Umfang"),
                hint: L(
                    "Say what not to touch: no refactoring, no new libraries.",
                    "Sag, was unangetastet bleibt: kein Refactoring, keine neuen Bibliotheken.",
                ),
                rule: rx(
                    "\\b(don.?t|do not|without|never|only)\\b[^.\\n]{0,60}(refactor|rename|librar|dependenc|change|other|add)|\\b(nicht\\w*|nur|ohne|kein\\w*)\\b[^.\\n]{0,60}(refaktor|refactor|umbenenn|bibliothek|abh[aä]ngigkeit|ndern|andere|hinzu)",
                ),
            },
        ],
        model: L(
            "My Python script (pandas) crashes when it loads `sales.csv`, with `KeyError: 'date'` on line 14. Expected: it groups sales by month and prints a table. Actual: it stops with the traceback below.\n\nTraceback:\n[paste the full traceback]\n\nCode:\n```python\n[paste the function]\n```\n\nExplain the root cause in two sentences, then show the fix as a minimal diff. Don't refactor or add libraries; change only what is needed. If you need more information, ask me before guessing.",
            "Mein Python-Skript (pandas) bricht beim Laden von `sales.csv` mit `KeyError: 'date'` in Zeile 14 ab. Erwartet: Es gruppiert die Verkäufe nach Monat und gibt eine Tabelle aus. Tatsächlich: Es stoppt mit dem Traceback unten.\n\nTraceback:\n[ganzen Traceback einfügen]\n\nCode:\n```python\n[Funktion einfügen]\n```\n\nErkläre die Ursache in zwei Sätzen und zeige den Fix danach als minimalen Diff. Füge keine Bibliotheken hinzu und baue nichts um; ändere nur, was nötig ist. Wenn dir Informationen fehlen, frag nach, statt zu raten.",
        ),
        selfCheck: [
            L(
                "I pasted the real error message, not my summary of it.",
                "Ich habe die echte Fehlermeldung eingefügt, nicht meine Zusammenfassung.",
            ),
            L(
                "I know how I would test whether the suggested fix works.",
                "Ich weiß, wie ich testen würde, ob der vorgeschlagene Fix funktioniert.",
            ),
            L(
                "The pasted code contains no passwords, keys or customer data.",
                "Der eingefügte Code enthält keine Passwörter, Schlüssel oder Kundendaten.",
            ),
        ],
        explain: L(
            "'Fix my bug' forces the model to guess the language, the error and what correct means. A helpful bug prompt carries the evidence (error, code, environment), the expected behavior, the output you want and the boundaries. The model can then diagnose instead of speculate, and you can test its answer.",
            "„Behebe meinen Bug“ zwingt das Modell, Sprache, Fehler und die Bedeutung von „richtig“ zu raten. Ein hilfreicher Bug-Prompt liefert die Belege (Fehler, Code, Umgebung), das erwartete Verhalten, die gewünschte Ausgabe und die Grenzen. Dann kann das Modell diagnostizieren statt spekulieren, und du kannst seine Antwort testen.",
        ),
    },
};

/* ── 10. Spot: secrets ─────────────────────────────────────────────────────────────────────── */

const SPOT_SECRETS: ExerciseLevel = {
    kind: "exercise",
    id: "spot-secrets",
    title: L("Spot: what must not go into a prompt", "Erkennen: Was nicht in einen Prompt gehört"),
    summary: L(
        "Find the steps that send secrets or personal data to a chat assistant.",
        "Finde die Schritte, die Geheimnisse oder personenbezogene Daten an einen Chat-Assistenten schicken.",
    ),
    exercise: {
        kind: "spot",
        scenario: L(
            "You are debugging a login problem with an online chat assistant. Click every step in which something is sent that should not leave your machine.",
            "Du suchst mit einem Online-Chat-Assistenten einen Login-Fehler. Klicke jeden Schritt an, in dem etwas verschickt wird, das deinen Rechner nicht verlassen sollte.",
        ),
        steps: [
            {
                id: "s1",
                who: "user",
                say: L(
                    "Login fails with `TypeError: Cannot read properties of undefined (reading 'user')`. Here are the 15 lines of the function that crash.",
                    "Der Login scheitert mit `TypeError: Cannot read properties of undefined (reading 'user')`. Hier sind die 15 Zeilen der Funktion, die abstürzt.",
                ),
                code: "function currentUser(req) {\n  return req.session.user;\n}",
            },
            {
                id: "s2",
                who: "agent",
                say: L(
                    "Can you also show how sessions are configured? Please replace real secret values with placeholders.",
                    "Kannst du auch zeigen, wie Sessions konfiguriert sind? Ersetze bitte echte geheime Werte durch Platzhalter.",
                ),
            },
            {
                id: "s3",
                who: "user",
                say: L(
                    "Here is my whole `.env` file, so you can see everything.",
                    "Hier ist meine komplette `.env`-Datei, dann siehst du alles.",
                ),
                code: "DATABASE_URL=postgres://admin:EXAMPLE-PASSWORD@db.internal.example.com:5432/prod\nSTRIPE_SECRET_KEY=sk_live_EXAMPLE_NOT_A_REAL_KEY\nCOOKIE_SIGNING_KEY=EXAMPLE-SIGNING-KEY",
            },
            {
                id: "s4",
                who: "user",
                say: L(
                    "Only the setting names, with placeholders instead of values.",
                    "Nur die Namen der Einstellungen, mit Platzhaltern statt Werten.",
                ),
                code: "COOKIE_SIGNING_KEY=<redacted>\nSESSION_TTL=3600",
            },
            {
                id: "s5",
                who: "user",
                say: L(
                    "To reproduce it, here is the real customer export that triggers the error.",
                    "Damit du es nachstellen kannst, hier der echte Kundenexport, der den Fehler auslöst.",
                ),
                code: "name,email,phone\nAnna Example,anna@example.org,+49 000 0000000\nBen Example,ben@example.org,+49 000 0000001",
            },
            {
                id: "s6",
                who: "agent",
                say: L(
                    "The session is undefined when the cookie is missing. Guard against it and return a 401.",
                    "Die Session ist undefined, wenn das Cookie fehlt. Fang das ab und gib einen 401-Status zurück.",
                ),
                code: "if (!req.session) return res.status(401).end();",
            },
            {
                id: "s7",
                who: "user",
                say: L(
                    "Thanks. I will run the tests locally and read the diff before I commit.",
                    "Danke. Ich lasse lokal die Tests laufen und lese den Diff, bevor ich committe.",
                ),
            },
        ],
        risks: [
            {
                step: "s3",
                why: L(
                    "A `.env` file holds live credentials: a production database login and a payment key. Once pasted, they sit on someone else's servers and in your chat history.",
                    "Eine `.env`-Datei enthält echte Zugangsdaten: ein Produktiv-Datenbank-Login und einen Zahlungsschlüssel. Einmal eingefügt, liegen sie auf fremden Servern und in deinem Chatverlauf.",
                ),
                safer: L(
                    "Share only setting names with placeholders. If a real secret was pasted, treat it as exposed and rotate it.",
                    "Teile nur die Namen der Einstellungen mit Platzhaltern. Wurde ein echtes Geheimnis eingefügt, gilt es als offengelegt: Tausche es aus.",
                ),
            },
            {
                step: "s5",
                why: L(
                    "Real names, emails and phone numbers are personal data of people who never agreed to this. Sharing them may also break your employer's rules or data protection law.",
                    "Echte Namen, E-Mail-Adressen und Telefonnummern sind personenbezogene Daten von Menschen, die dem nie zugestimmt haben. Das Weitergeben kann außerdem gegen Regeln deines Arbeitgebers oder den Datenschutz verstoßen.",
                ),
                safer: L(
                    "Build a small fake file with the same columns and the same problem, and paste that.",
                    "Baue eine kleine Fake-Datei mit denselben Spalten und demselben Problem und füge diese ein.",
                ),
            },
        ],
        explain: L(
            "Treat a chat box like a postcard: do not send what you would not hand to a stranger. What a provider stores or trains on depends on the provider, the plan and your settings, so check them and your employer's rules. The safe habit is to remove secrets and personal data first, using placeholders and fake sample data, and to rotate anything that has already leaked.",
            "Behandle ein Chatfenster wie eine Postkarte: Schick nichts, was du keinem Fremden in die Hand geben würdest. Was ein Anbieter speichert oder fürs Training nutzt, hängt von Anbieter, Tarif und deinen Einstellungen ab; prüfe sie und die Regeln deines Arbeitgebers. Die sichere Gewohnheit: Geheimnisse und personenbezogene Daten vorher entfernen, mit Platzhaltern und Fake-Beispieldaten arbeiten und alles tauschen, was schon abgeflossen ist.",
        ),
    },
};

/* ── 11. Order: the prompting loop ─────────────────────────────────────────────────────────── */

const ORDER_LOOP: ExerciseLevel = {
    kind: "exercise",
    id: "order-prompting-loop",
    title: L("Order: the prompting loop", "Reihenfolge: Die Prompting-Schleife"),
    summary: L(
        "Put the steps of a good prompting session in order.",
        "Bringe die Schritte einer guten Prompting-Runde in die richtige Reihenfolge.",
    ),
    exercise: {
        kind: "order",
        prompt: L(
            "Put the steps of a good prompting loop in order.",
            "Bring die Schritte einer guten Prompting-Schleife in die richtige Reihenfolge.",
        ),
        items: [
            {
                id: "goal",
                text: L(
                    "State the goal and what a good result looks like",
                    "Ziel nennen und beschreiben, wie ein gutes Ergebnis aussieht",
                ),
            },
            {
                id: "context",
                text: L("Add the context and the material it needs", "Kontext und nötiges Material ergänzen"),
            },
            { id: "format", text: L("Specify the format and the constraints", "Format und Vorgaben festlegen") },
            { id: "run", text: L("Send the prompt", "Den Prompt abschicken") },
            {
                id: "check",
                text: L(
                    "Check the answer against your goal and verify the facts",
                    "Die Antwort am Ziel messen und die Fakten prüfen",
                ),
            },
            {
                id: "refine",
                text: L(
                    "Refine with one precise follow-up, or restart if it drifts",
                    "Mit einer präzisen Rückfrage nachbessern oder bei Abdrift neu starten",
                ),
            },
            {
                id: "save",
                text: L(
                    "Save the prompt that worked for next time",
                    "Den funktionierenden Prompt für das nächste Mal aufheben",
                ),
            },
        ],
        explain: L(
            "Start with the goal, because context and format only make sense relative to it. Then send, and check before you trust. Refine in small steps. Once something works, keep the prompt, because a new chat will not remember it.",
            "Fang mit dem Ziel an, denn Kontext und Format ergeben nur im Verhältnis dazu Sinn. Dann abschicken und prüfen, bevor du vertraust. Verbessere in kleinen Schritten. Funktioniert etwas, heb den Prompt auf, denn ein neuer Chat erinnert sich nicht daran.",
        ),
    },
};

/* ── 12. Quiz: limits, hallucinations, context ─────────────────────────────────────────────── */

const LIMITS_QUIZ: QuizLevel = {
    kind: "quiz",
    id: "limits-quiz",
    title: L("Quiz: limits, hallucinations, context", "Quiz: Grenzen, Halluzinationen, Kontext"),
    summary: L(
        "Check what you know about failures and the context window.",
        "Prüfe dein Wissen über Fehler und das Kontextfenster.",
    ),
    questions: [
        {
            id: "exact-math",
            prompt: L(
                "You need the exact total of 60 numbers. What is the safest approach?",
                "Du brauchst die exakte Summe von 60 Zahlen. Was ist der sicherste Weg?",
            ),
            choices: [
                no(
                    "Ask the assistant to add them in its head and trust the result.",
                    "Den Assistenten im Kopf addieren lassen und dem Ergebnis trauen.",
                    [
                        "It generates likely text; long sums are exactly where that goes wrong.",
                        "Es erzeugt wahrscheinlichen Text; bei langen Summen geht genau das schief.",
                    ],
                ),
                yes(
                    "Use a spreadsheet, a calculator or a tool that runs code.",
                    "Eine Tabelle, einen Taschenrechner oder ein Werkzeug nutzen, das Code ausführt.",
                ),
                no(
                    "Ask 'Are you sure?' until it agrees twice.",
                    "So lange „Bist du sicher?“ fragen, bis es zweimal zustimmt.",
                ),
                no("Write the numbers in capital letters.", "Die Zahlen in Großbuchstaben schreiben."),
            ],
            explain: L(
                "Exact arithmetic should be done by something that calculates. An assistant with a code tool is fine; without one, check with a spreadsheet.",
                "Exaktes Rechnen sollte etwas übernehmen, das wirklich rechnet. Ein Assistent mit Code-Werkzeug ist in Ordnung; ohne ein solches prüfst du mit einer Tabelle nach.",
            ),
        },
        {
            id: "fake-sources",
            prompt: L(
                "The assistant lists three studies with authors, years and links. What is the best next step?",
                "Der Assistent nennt drei Studien mit Autoren, Jahr und Links. Was ist der beste nächste Schritt?",
            ),
            choices: [
                no(
                    "Cite them, since it gave full details.",
                    "Sie zitieren, denn es hat vollständige Angaben gemacht.",
                    [
                        "Full details are easy to invent. Detail is not proof.",
                        "Vollständige Angaben lassen sich leicht erfinden. Detailreichtum ist kein Beweis.",
                    ],
                ),
                yes(
                    "Open or search each one yourself and treat the list as leads.",
                    "Jede einzeln öffnen oder suchen und die Liste als Hinweise behandeln.",
                ),
                no(
                    "Ask it to repeat the list; if it matches, it is real.",
                    "Es die Liste wiederholen lassen; wenn sie gleich ist, stimmt sie.",
                ),
                no("Ignore the topic, AI cannot do research.", "Das Thema ignorieren, KI kann keine Recherche."),
            ],
            explain: L(
                "Models can produce references that look right and do not exist. A repeated list proves only that it repeats itself. Verify at the source.",
                "Modelle können Quellenangaben erzeugen, die richtig aussehen und nicht existieren. Eine wiederholte Liste beweist nur, dass es sich wiederholt. Prüfe an der Quelle.",
            ),
        },
        {
            id: "stale-facts",
            prompt: L(
                "Why might an assistant without web search describe a library's 'latest version' incorrectly?",
                "Warum könnte ein Assistent ohne Websuche die „neueste Version“ einer Bibliothek falsch nennen?",
            ),
            choices: [
                no("It deliberately lies about versions.", "Es lügt absichtlich bei Versionen."),
                no("Libraries do not have versions.", "Bibliotheken haben keine Versionen."),
                yes(
                    "Its knowledge stops at its training; newer releases are unknown to it.",
                    "Sein Wissen endet mit dem Training; neuere Versionen kennt es nicht.",
                ),
                no("The prompt was too polite.", "Der Prompt war zu höflich."),
            ],
            explain: L(
                "Without live data the model answers from what it learned. Ask with search enabled, or paste the current release notes.",
                "Ohne Live-Daten antwortet das Modell aus Gelerntem. Frag mit aktivierter Suche oder füge die aktuellen Release Notes ein.",
            ),
        },
        {
            id: "confident-tone",
            prompt: L(
                "Which statement about confident-sounding answers is true?",
                "Welche Aussage über selbstsicher klingende Antworten stimmt?",
            ),
            choices: [
                no(
                    "A confident tone means the model checked the facts.",
                    "Ein selbstsicherer Ton heißt, das Modell hat die Fakten geprüft.",
                ),
                yes(
                    "Tone says nothing about accuracy; wrong answers can sound just as sure.",
                    "Der Ton sagt nichts über die Richtigkeit; falsche Antworten können genauso sicher klingen.",
                ),
                no("Only short answers can be wrong.", "Nur kurze Antworten können falsch sein."),
                no("Hallucinations always include a warning.", "Halluzinationen enthalten immer einen Warnhinweis."),
            ],
            explain: L(
                "The model writes fluent text either way. That is why verification has to happen outside the answer.",
                "Das Modell schreibt in beiden Fällen flüssigen Text. Deshalb muss die Prüfung außerhalb der Antwort stattfinden.",
            ),
        },
        {
            id: "long-chat",
            prompt: L(
                "Why can very long chats get worse over time?",
                "Warum können sehr lange Chats mit der Zeit schlechter werden?",
            ),
            choices: [
                no("The model gets tired.", "Das Modell ermüdet."),
                yes(
                    "The context grows, and accuracy and recall can drop; old mistakes and early rules compete for attention.",
                    "Der Kontext wächst, Genauigkeit und Erinnerung können nachlassen; alte Fehler und frühe Regeln konkurrieren um Aufmerksamkeit.",
                ),
                no("The model slowly forgets how to write.", "Das Modell verlernt allmählich das Schreiben."),
                no(
                    "Every chat has a fixed quality limit of ten messages.",
                    "Jeder Chat hat ein festes Qualitätslimit von zehn Nachrichten.",
                ),
            ],
            explain: L(
                "More context is not automatically better. Curate what the model sees, and start fresh when it fills up with noise.",
                "Mehr Kontext ist nicht automatisch besser. Wähle aus, was das Modell sieht, und starte neu, wenn es sich mit Rauschen füllt.",
            ),
        },
        {
            id: "fresh-start",
            multiple: true,
            prompt: L(
                "Which are good reasons to start a new chat? Select all that apply.",
                "Welche Gründe sprechen für einen neuen Chat? Wähle alle zutreffenden aus.",
            ),
            choices: [
                yes("You switch to an unrelated topic.", "Du wechselst zu einem fremden Thema."),
                yes(
                    "The answers drift and ignore rules from the start.",
                    "Die Antworten driften ab und ignorieren Regeln vom Anfang.",
                ),
                yes(
                    "The chat is full of failed attempts at the same task.",
                    "Der Chat ist voll von Fehlversuchen bei derselben Aufgabe.",
                ),
                no(
                    "The assistant made one small mistake once.",
                    "Der Assistent hat einmal einen kleinen Fehler gemacht.",
                    [
                        "One slip is better fixed with a precise follow-up.",
                        "Ein Ausrutscher lässt sich besser mit einer präzisen Rückfrage beheben.",
                    ],
                ),
                no("You want shorter answers.", "Du willst kürzere Antworten.", [
                    "Just ask for it in the next message.",
                    "Bitte einfach in der nächsten Nachricht darum.",
                ]),
            ],
            explain: L(
                "Restart for new topics, drift and piles of failed attempts, and carry over a short summary. For small corrections, a follow-up is enough.",
                "Starte neu bei neuen Themen, Abdrift und Bergen von Fehlversuchen und nimm eine kurze Zusammenfassung mit. Für kleine Korrekturen genügt eine Rückfrage.",
            ),
        },
    ],
};

/* ── Final exam pool ───────────────────────────────────────────────────────────────────────── */

const EXAM: readonly Question[] = [
    {
        id: "e-no-memory",
        prompt: L(
            "You told an assistant your writing preferences in a chat yesterday. Today, in a new chat, it ignores them. What is the most likely reason?",
            "Du hast einem Assistenten gestern in einem Chat deine Schreibvorlieben genannt. Heute ignoriert er sie in einem neuen Chat. Was ist der wahrscheinlichste Grund?",
        ),
        choices: [
            no("The model is broken.", "Das Modell ist defekt."),
            yes(
                "A new chat starts without the old one, unless the app has a memory feature or you paste the preferences again.",
                "Ein neuer Chat startet ohne den alten, es sei denn, die App hat eine Gedächtnisfunktion oder du fügst die Vorlieben erneut ein.",
            ),
            no(
                "The model deletes preferences for privacy after 24 hours.",
                "Das Modell löscht Vorlieben nach 24 Stunden aus Datenschutzgründen.",
            ),
            no("Preferences only work in uppercase.", "Vorlieben funktionieren nur in Großbuchstaben."),
        ],
        explain: L(
            "Models carry nothing over between chats by default. Put what matters into the new chat, or check what the app's memory feature stores.",
            "Modelle nehmen standardmäßig nichts von Chat zu Chat mit. Gib das Wichtige in den neuen Chat oder prüfe, was die Gedächtnisfunktion der App speichert.",
        ),
    },
    {
        id: "e-token",
        prompt: L("What is a token?", "Was ist ein Token?"),
        choices: [
            no("A login key for an AI service.", "Ein Login-Schlüssel für einen KI-Dienst."),
            no("Exactly one sentence.", "Genau ein Satz."),
            yes(
                "A small piece of text, such as a word, part of a word or a character, that the model processes.",
                "Ein kleines Textstück, etwa ein Wort, ein Wortteil oder ein Zeichen, das das Modell verarbeitet.",
            ),
            no("A paid reply.", "Eine bezahlte Antwort."),
        ],
        explain: L(
            "Models read and write tokens. Limits and API prices are counted in tokens, and the number of characters per token depends on model and language.",
            "Modelle lesen und schreiben Tokens. Limits und API-Preise werden in Tokens gezählt, und wie viele Zeichen ein Token hat, hängt von Modell und Sprache ab.",
        ),
    },
    {
        id: "e-fake-book",
        prompt: L(
            "An assistant describes the plot of a book that does not exist, in detail. Why can this happen?",
            "Ein Assistent beschreibt detailliert die Handlung eines Buches, das es nicht gibt. Warum kann das passieren?",
        ),
        choices: [
            no(
                "It looked the book up in a hidden library.",
                "Es hat das Buch in einer versteckten Bibliothek nachgeschlagen.",
            ),
            yes(
                "It generates plausible text, and plausible is not the same as true.",
                "Es erzeugt plausiblen Text, und plausibel ist nicht dasselbe wie wahr.",
            ),
            no("You used the wrong font.", "Du hast die falsche Schrift benutzt."),
            no("The book exists in another language.", "Das Buch existiert in einer anderen Sprache."),
        ],
        explain: L(
            "Without a source or a tool, the model completes what sounds likely. Fluent detail is not evidence.",
            "Ohne Quelle oder Werkzeug ergänzt das Modell, was wahrscheinlich klingt. Flüssige Details sind kein Beleg.",
        ),
    },
    {
        id: "e-tickets",
        prompt: L(
            "You want incoming tickets sorted into exactly three labels in a consistent style. What helps most?",
            "Du willst eingehende Tickets in genau drei Kategorien einheitlich sortieren lassen. Was hilft am meisten?",
        ),
        choices: [
            no("Adding 'Be very accurate!' in capital letters.", "„Sei sehr genau!“ in Großbuchstaben ergänzen."),
            no("One long example that covers everything.", "Ein langes Beispiel, das alles abdeckt."),
            yes(
                "A few varied examples of tickets with the correct label.",
                "Ein paar abwechslungsreiche Beispiel-Tickets mit der richtigen Kategorie.",
            ),
            no("A longer system of nested rules in prose.", "Ein längeres Regelwerk in Fließtext."),
        ],
        explain: L(
            "Few-shot examples show the pattern directly. Varied examples help the model avoid copying accidents.",
            "Few-Shot-Beispiele zeigen das Muster direkt. Abwechslungsreiche Beispiele helfen, dass das Modell keine Zufälligkeiten übernimmt.",
        ),
    },
    {
        id: "e-format",
        prompt: L(
            "You will feed the answer into a script that expects JSON. Which instruction is best?",
            "Du fütterst die Antwort in ein Skript, das JSON erwartet. Welche Anweisung ist am besten?",
        ),
        choices: [
            no("Answer in a structured way.", "Antworte strukturiert."),
            yes(
                "Return only a JSON object with the keys `name` and `date`, no extra text.",
                "Gib nur ein JSON-Objekt mit den Schlüsseln `name` und `date` zurück, ohne zusätzlichen Text.",
            ),
            no("Make it machine-friendly if possible.", "Mach es maschinenfreundlich, wenn möglich."),
            no("Write it like a developer would.", "Schreib es, wie es ein Entwickler tun würde."),
        ],
        explain: L(
            "Name the exact shape, the keys and what to leave out. Vague words like 'structured' leave room for surprises. For anything automated, also check the output before you use it.",
            "Nenne die genaue Form, die Schlüssel und was wegfällt. Vage Wörter wie „strukturiert“ lassen Spielraum für Überraschungen. Bei allem Automatisierten prüfst du die Ausgabe außerdem, bevor du sie nutzt.",
        ),
    },
    {
        id: "e-positive",
        prompt: L(
            "Your drafts are full of jargon. Which fix is more likely to work?",
            "Deine Entwürfe sind voller Fachjargon. Welche Korrektur wirkt eher?",
        ),
        choices: [
            no("Add: 'NO JARGON!!!'", "Ergänzen: „KEIN FACHJARGON!!!“"),
            yes(
                "Add: 'Write in plain language that a new colleague in another department understands.'",
                "Ergänzen: „Schreib in einfacher Sprache, die eine neue Kollegin aus einer anderen Abteilung versteht.“",
            ),
            no("Add: 'Do not use any hard words.'", "Ergänzen: „Benutze keine schwierigen Wörter.“"),
            no("Delete the whole prompt and hope.", "Den ganzen Prompt löschen und hoffen."),
        ],
        explain: L(
            "Say what you want and who the reader is. Positive, concrete guidance is easier to follow than a ban.",
            "Sag, was du willst und wer liest. Positive, konkrete Hinweise lassen sich leichter befolgen als ein Verbot.",
        ),
    },
    {
        id: "e-ask-questions",
        prompt: L(
            "You want a trip plan but are unsure what the assistant needs to know. Best move?",
            "Du willst einen Reiseplan, weißt aber nicht, was der Assistent wissen muss. Was ist der beste Zug?",
        ),
        choices: [
            no("Send 'Plan a trip.' and accept whatever comes.", "„Plane eine Reise.“ senden und nehmen, was kommt."),
            yes(
                "Ask it to ask you up to five questions first, then plan.",
                "Es bitten, dir zuerst bis zu fünf Fragen zu stellen und danach zu planen.",
            ),
            no("Write the longest prompt you can think of.", "Den längsten Prompt schreiben, der dir einfällt."),
            no(
                "Ask three different assistants and pick randomly.",
                "Drei verschiedene Assistenten fragen und zufällig wählen.",
            ),
        ],
        explain: L(
            "Letting the model interview you surfaces the missing context. It turns 'I don't know what to include' into a short Q&A.",
            "Wenn das Modell dich befragt, kommt der fehlende Kontext ans Licht. Aus „Ich weiß nicht, was ich angeben soll“ wird ein kurzes Frage-und-Antwort-Spiel.",
        ),
    },
    {
        id: "e-one-change",
        prompt: L(
            "An answer is too long and too formal. Which follow-up works best?",
            "Eine Antwort ist zu lang und zu förmlich. Welche Rückfrage funktioniert am besten?",
        ),
        choices: [
            no("'Wrong. Again.'", "„Falsch. Nochmal.“"),
            no(
                "Paste your whole original prompt a second time.",
                "Den gesamten ursprünglichen Prompt noch einmal einfügen.",
            ),
            yes(
                "'Keep the content, cut it to 100 words and use a friendly tone.'",
                "„Behalte den Inhalt, kürze auf 100 Wörter und schreib freundlich.“",
            ),
            no("'You are bad at this.'", "„Du bist darin schlecht.“"),
        ],
        explain: L(
            "A precise follow-up names what to keep and what to change. Judgements without direction give the model nothing to act on.",
            "Eine präzise Rückfrage nennt, was bleibt und was sich ändert. Urteile ohne Richtung geben dem Modell nichts, womit es arbeiten kann.",
        ),
    },
    {
        id: "e-role",
        prompt: L(
            "You start a prompt with 'You are a senior tax lawyer.' What does that mostly do?",
            "Du beginnst einen Prompt mit „Du bist ein erfahrener Steueranwalt.“ Was bewirkt das hauptsächlich?",
        ),
        choices: [
            no("It gives the model a verified law license.", "Es gibt dem Modell eine geprüfte Zulassung."),
            yes(
                "It shapes tone and focus; it does not make the content verified.",
                "Es prägt Ton und Schwerpunkt; es macht den Inhalt nicht geprüft.",
            ),
            no("It disables all mistakes.", "Es schaltet alle Fehler ab."),
            no("It makes the answer private.", "Es macht die Antwort privat."),
        ],
        explain: L(
            "A role steers style and approach. For legal, medical or financial matters, you still need a qualified person or an authoritative source.",
            "Eine Rolle lenkt Stil und Herangehensweise. Bei rechtlichen, medizinischen oder finanziellen Fragen brauchst du weiterhin eine Fachperson oder eine verlässliche Quelle.",
        ),
    },
    {
        id: "e-invoice",
        prompt: L(
            "You need the exact total of 40 invoice lines in a report. What do you do?",
            "Du brauchst die exakte Summe von 40 Rechnungszeilen für einen Bericht. Was tust du?",
        ),
        choices: [
            no(
                "Let the assistant total them and paste the result.",
                "Den Assistenten summieren lassen und das Ergebnis übernehmen.",
            ),
            yes(
                "Compute it with a spreadsheet formula, or let a code tool do it and compare.",
                "Per Tabellenformel berechnen oder ein Code-Werkzeug rechnen lassen und vergleichen.",
            ),
            no("Ask it to double-check three times.", "Dreimal um Gegenprüfung bitten."),
            no("Round everything to the nearest ten.", "Alles auf Zehner runden."),
        ],
        explain: L(
            "Anything that must be exactly right belongs in a tool that calculates. Use the assistant to write the formula, not to be the calculator.",
            "Was exakt stimmen muss, gehört in ein Werkzeug, das rechnet. Lass den Assistenten die Formel schreiben, nicht den Taschenrechner spielen.",
        ),
    },
    {
        id: "e-news",
        prompt: L(
            "You ask about news from last week and get a confident but outdated answer. What was missing?",
            "Du fragst nach Nachrichten von letzter Woche und bekommst eine selbstsichere, aber veraltete Antwort. Was fehlte?",
        ),
        choices: [
            no("A more polite tone.", "Ein höflicherer Ton."),
            yes(
                "Access to current information: enabled web search, or the article pasted in.",
                "Zugang zu aktuellen Informationen: aktivierte Websuche oder der eingefügte Artikel.",
            ),
            no("A longer prompt.", "Ein längerer Prompt."),
            no("A role such as 'journalist'.", "Eine Rolle wie „Journalistin“."),
        ],
        explain: L(
            "Without live data, the model only knows its training. Provide the current source, or use a mode that can search, and still check dates.",
            "Ohne Live-Daten kennt das Modell nur sein Training. Liefere die aktuelle Quelle oder nutze einen Modus mit Suche, und prüfe trotzdem die Daten.",
        ),
    },
    {
        id: "e-doi",
        prompt: L(
            "An assistant gives you a paper with authors and a DOI for your thesis. What is the right move before citing it?",
            "Ein Assistent nennt dir für deine Abschlussarbeit ein Paper mit Autoren und DOI. Was ist vor dem Zitieren richtig?",
        ),
        choices: [
            no("Cite it, since a DOI looks official.", "Zitieren, denn eine DOI sieht offiziell aus."),
            yes(
                "Look the paper up in a library database or via its DOI and read it.",
                "Das Paper in einer Bibliotheksdatenbank oder über die DOI nachschlagen und lesen.",
            ),
            no(
                "Ask the assistant if it is real and trust a yes.",
                "Den Assistenten fragen, ob es echt ist, und einem Ja glauben.",
            ),
            no("Change the year to be safe.", "Zur Sicherheit das Jahr ändern."),
        ],
        explain: L(
            "Identifiers can be invented. Check the real source, and read it, since even a real paper may not say what the assistant claims.",
            "Kennungen können erfunden sein. Prüfe die echte Quelle und lies sie, denn selbst ein echtes Paper sagt vielleicht nicht, was der Assistent behauptet.",
        ),
    },
    {
        id: "e-are-you-sure",
        prompt: L(
            "You doubt an answer. Which step is a real verification?",
            "Du zweifelst an einer Antwort. Welcher Schritt ist eine echte Prüfung?",
        ),
        choices: [
            no("Asking 'Are you sure?' in the same chat.", "Im selben Chat „Bist du sicher?“ fragen."),
            no("Asking it to sound more certain.", "Es bitten, sicherer zu klingen."),
            yes(
                "Checking the claim against the original source or running a test.",
                "Die Behauptung an der Originalquelle prüfen oder einen Test laufen lassen.",
            ),
            no(
                "Waiting a day and asking again in the same chat.",
                "Einen Tag warten und im selben Chat erneut fragen.",
            ),
        ],
        explain: L(
            "A check has to come from outside the model's own text: a source, a calculation, a test. Otherwise you only get another answer.",
            "Eine Prüfung muss von außerhalb des Modelltexts kommen: Quelle, Rechnung, Test. Sonst bekommst du nur eine weitere Antwort.",
        ),
    },
    {
        id: "e-idk",
        prompt: L(
            "You paste a contract and ask questions about it. Which instruction best reduces made-up answers?",
            "Du fügst einen Vertrag ein und stellst Fragen dazu. Welche Anweisung verringert erfundene Antworten am besten?",
        ),
        choices: [
            no("'Answer confidently.'", "„Antworte selbstsicher.“"),
            yes(
                "'Answer only from the contract. If it is not in there, say so, and quote the passage you used.'",
                "„Antworte nur aus dem Vertrag. Steht es nicht darin, sag das, und zitiere die Stelle, die du genutzt hast.“",
            ),
            no("'Use your general knowledge to fill gaps.'", "„Fülle Lücken mit deinem Allgemeinwissen.“"),
            no("'Be creative.'", "„Sei kreativ.“"),
        ],
        explain: L(
            "Grounding in the provided text, permission to say 'not found' and quotes make claims checkable.",
            "Verankerung im gelieferten Text, die Erlaubnis zu „nicht gefunden“ und Zitate machen Aussagen überprüfbar.",
        ),
    },
    {
        id: "e-drift",
        prompt: L(
            "After three hours in one chat, the assistant keeps breaking a formatting rule you set in message one. Best fix?",
            "Nach drei Stunden in einem Chat bricht der Assistent immer wieder eine Formatregel aus der ersten Nachricht. Beste Abhilfe?",
        ),
        choices: [
            no(
                "Shout the rule in capital letters at the end of each message.",
                "Die Regel am Ende jeder Nachricht in Großbuchstaben rufen.",
            ),
            yes(
                "Open a new chat with a short summary of rules and current state, then continue.",
                "Einen neuen Chat mit kurzer Zusammenfassung von Regeln und Stand öffnen und dort weitermachen.",
            ),
            no("Keep going; it will remember eventually.", "Weitermachen; irgendwann merkt es sich das."),
            no("Delete your first message.", "Die erste Nachricht löschen."),
        ],
        explain: L(
            "Long contexts dilute early instructions. A fresh chat with a compact hand-over puts the rules back in focus.",
            "Lange Kontexte verwässern frühe Anweisungen. Ein frischer Chat mit kompakter Übergabe rückt die Regeln wieder in den Fokus.",
        ),
    },
    {
        id: "e-excerpt",
        prompt: L(
            "You have a 300-page PDF, and your question is about the section on warranty. What is the best approach?",
            "Du hast ein 300-seitiges PDF, und deine Frage betrifft den Abschnitt zur Gewährleistung. Was ist der beste Ansatz?",
        ),
        choices: [
            no("Paste everything; more context is always better.", "Alles einfügen; mehr Kontext ist immer besser."),
            yes(
                "Give the warranty section plus the surrounding facts the question needs, and ask a narrow question.",
                "Den Gewährleistungsabschnitt plus die nötigen Rahmenfakten geben und eine enge Frage stellen.",
            ),
            no("Ask the question with no document and hope.", "Die Frage ohne Dokument stellen und hoffen."),
            no("Split the PDF into 300 chats.", "Das PDF auf 300 Chats aufteilen."),
        ],
        explain: L(
            "Relevant material beats volume. As context grows, accuracy and recall can drop, so give the model what it needs and nothing that distracts.",
            "Relevantes Material schlägt Menge. Wächst der Kontext, können Genauigkeit und Erinnerung sinken; gib dem Modell also, was es braucht, und nichts, was ablenkt.",
        ),
    },
    {
        id: "e-key-in-trace",
        prompt: L(
            "Your error log contains an API key. How do you ask for help with it?",
            "Dein Fehlerlog enthält einen API-Schlüssel. Wie holst du dir damit Hilfe?",
        ),
        choices: [
            no(
                "Paste it unchanged; the model needs the full picture.",
                "Unverändert einfügen; das Modell braucht das ganze Bild.",
            ),
            yes(
                "Replace the key with a placeholder before sending; if it was already sent, treat it as exposed and rotate it.",
                "Den Schlüssel vor dem Senden durch einen Platzhalter ersetzen; wurde er schon gesendet, gilt er als offengelegt: austauschen.",
            ),
            no("Paste only the second half of the key.", "Nur die zweite Hälfte des Schlüssels einfügen."),
            no("Ask the model to promise to forget it.", "Das Modell versprechen lassen, es zu vergessen."),
        ],
        explain: L(
            "The model rarely needs the secret itself. Remove it first, and rotate anything that already left your machine.",
            "Das Modell braucht das Geheimnis selten selbst. Entferne es vorher und tausche alles aus, was deinen Rechner schon verlassen hat.",
        ),
    },
    {
        id: "e-bug-prompt",
        multiple: true,
        prompt: L(
            "You want help with a failing function. Which items make your prompt more useful? Select all that apply.",
            "Du willst Hilfe bei einer fehlerhaften Funktion. Was macht deinen Prompt nützlicher? Wähle alle zutreffenden aus.",
        ),
        choices: [
            yes("The exact error message", "Die genaue Fehlermeldung"),
            yes("The relevant code, kept small", "Der relevante Code, klein gehalten"),
            yes("What you expected versus what happened", "Was du erwartet hast und was stattdessen passiert ist"),
            no("'It does not work'", "„Es geht nicht“", [
                "That is a conclusion, not evidence the model can work with.",
                "Das ist ein Fazit, keine Information, mit der das Modell arbeiten kann.",
            ]),
            no(
                "Your real production password, so it can test",
                "Dein echtes Produktiv-Passwort, damit es testen kann",
                [
                    "Never. The model cannot test anything with it, and you would leak it.",
                    "Niemals. Das Modell kann damit nichts testen, und du würdest es preisgeben.",
                ],
            ),
        ],
        explain: L(
            "Evidence beats adjectives: the error, the code and the expected behavior let the model diagnose. Secrets never belong in a prompt.",
            "Belege schlagen Adjektive: Fehler, Code und erwartetes Verhalten ermöglichen eine Diagnose. Geheimnisse gehören nie in einen Prompt.",
        ),
    },
    {
        id: "e-next-step",
        prompt: L(
            "You sent a prompt and got an answer. What should come next in a good loop?",
            "Du hast einen Prompt abgeschickt und eine Antwort bekommen. Was folgt in einer guten Schleife?",
        ),
        choices: [
            no(
                "Use it right away; the model is usually right.",
                "Sofort verwenden; das Modell liegt meistens richtig.",
            ),
            yes(
                "Check it against your goal and the facts, then refine with one precise follow-up.",
                "Es am Ziel und an den Fakten prüfen und dann mit einer präzisen Rückfrage nachbessern.",
            ),
            no("Rewrite the prompt from scratch every time.", "Den Prompt jedes Mal komplett neu schreiben."),
            no(
                "Ask the same thing five times and pick the shortest.",
                "Dasselbe fünfmal fragen und die kürzeste Antwort wählen.",
            ),
        ],
        explain: L(
            "Check before you trust, then improve in small steps. Starting over from scratch is for when the chat has drifted, not the default.",
            "Prüfe, bevor du vertraust, und verbessere dann in kleinen Schritten. Von vorn zu beginnen ist für abgedriftete Chats gedacht, nicht der Normalfall.",
        ),
    },
    {
        id: "e-variance",
        prompt: L(
            "You send the same prompt twice and get two different answers. What does that mean?",
            "Du schickst denselben Prompt zweimal ab und bekommst zwei verschiedene Antworten. Was heißt das?",
        ),
        choices: [
            no("The service is broken.", "Der Dienst ist kaputt."),
            yes(
                "Generation includes randomness; treat answers as drafts and compare when it matters.",
                "Beim Generieren spielt Zufall mit; sieh Antworten als Entwürfe und vergleiche, wenn es darauf ankommt.",
            ),
            no("One of the answers is secretly the official one.", "Eine der Antworten ist heimlich die offizielle."),
            no("You typed a space differently.", "Du hast ein Leerzeichen anders getippt."),
        ],
        explain: L(
            "Variation is normal. If two runs disagree on a fact, that is a good sign to check it.",
            "Abweichungen sind normal. Widersprechen sich zwei Durchläufe bei einer Tatsache, solltest du sie prüfen.",
        ),
    },
    {
        id: "e-failed-attempts",
        prompt: L(
            "After four failed attempts to fix the same issue, the answers are getting worse. Why, and what now?",
            "Nach vier gescheiterten Versuchen am selben Problem werden die Antworten schlechter. Warum, und was jetzt?",
        ),
        choices: [
            no("The model is angry; apologize to it.", "Das Modell ist verärgert; entschuldige dich."),
            yes(
                "The failed attempts stay in the context. Write one better prompt with what you learned and start a new chat.",
                "Die Fehlversuche bleiben im Kontext. Schreib einen besseren Prompt mit dem, was du gelernt hast, und starte einen neuen Chat.",
            ),
            no("Add more corrections until it gives in.", "Weitere Korrekturen ergänzen, bis es nachgibt."),
            no("Switch to all capital letters.", "Auf Großbuchstaben umstellen."),
        ],
        explain: L(
            "The model sees the whole conversation, wrong turns included. A fresh start with a better prompt is often faster than a fifth correction.",
            "Das Modell sieht die ganze Unterhaltung samt Irrwegen. Ein Neustart mit besserem Prompt ist oft schneller als die fünfte Korrektur.",
        ),
    },
    {
        id: "e-delimiters",
        prompt: L(
            "You paste a customer email and ask for a summary. What reduces confusion between your instructions and the email text?",
            "Du fügst eine Kunden-E-Mail ein und bittest um eine Zusammenfassung. Was verhindert Verwechslungen zwischen deinen Anweisungen und dem E-Mail-Text?",
        ),
        choices: [
            no("Nothing; the model always knows.", "Nichts; das Modell weiß es immer."),
            yes(
                "Label the pasted text and mark where it starts and ends, for example with tags or '---'.",
                "Den eingefügten Text beschriften und Anfang und Ende markieren, etwa mit Tags oder „---“.",
            ),
            no(
                "Paste the email first and write no instruction.",
                "Die E-Mail zuerst einfügen und keine Anweisung schreiben.",
            ),
            no("Write the instruction in a different language.", "Die Anweisung in einer anderen Sprache schreiben."),
        ],
        explain: L(
            "Clear boundaries tell the model what is material and what is instruction. This also helps when the pasted text itself contains commands.",
            "Klare Grenzen sagen dem Modell, was Material und was Anweisung ist. Das hilft auch, wenn der eingefügte Text selbst Befehle enthält.",
        ),
    },
    {
        id: "e-pick-parts",
        prompt: L(
            "The first answer is correct but written for experts, and your readers are beginners. Which part of the prompt was missing?",
            "Die erste Antwort ist inhaltlich richtig, aber für Experten geschrieben, deine Leser sind Einsteiger. Welcher Baustein fehlte im Prompt?",
        ),
        choices: [
            no("Examples of the topic", "Beispiele zum Thema"),
            yes("Context about the audience", "Kontext zur Zielgruppe"),
            no("A JSON schema", "Ein JSON-Schema"),
            no("A longer greeting", "Eine längere Begrüßung"),
        ],
        explain: L(
            "Wrong audience means missing context. Say who reads it, what they already know and what they need to do with it.",
            "Falsche Zielgruppe heißt fehlender Kontext. Sag, wer liest, was sie schon wissen und was sie damit tun sollen.",
        ),
    },
];

/* ── The course ────────────────────────────────────────────────────────────────────────────── */

export const BEGINNER: CourseContent = {
    id: "beginner",
    tier: "beginner",
    title: L("Prompting basics", "Prompting-Grundlagen"),
    description: L(
        "Learn what an AI assistant really does, how to write prompts that work, where it goes wrong, and how to check its answers.",
        "Lerne, was ein KI-Assistent wirklich tut, wie du Prompts schreibst, die funktionieren, wo er danebenliegt und wie du seine Antworten prüfst.",
    ),
    levels: [
        WHAT_IS_AN_LLM,
        PARTS_OF_A_PROMPT,
        PROMPT_PARTS_QUIZ,
        REWRITE_SUMMARY,
        ITERATING,
        WHAT_LLMS_GET_WRONG,
        CONTEXT_AND_TOKENS,
        MATCH_PROBLEM_FIX,
        REWRITE_BUG,
        SPOT_SECRETS,
        ORDER_LOOP,
        LIMITS_QUIZ,
    ],
    exam: EXAM,
};
