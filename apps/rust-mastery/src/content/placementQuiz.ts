import { L, m, same } from "@mastery/i18n/text";
import type { QuizQuestion } from "@mastery/app/quiz";

import { codeText } from "./codeText";

/**
 * The one-minute placement quiz (`@mastery/app/quiz`): spot checks across the three courses. The
 * right option comes first here; the quiz shuffles. The code answers were checked with rustc
 * (edition 2021).
 */

export const RUST_PLACEMENT_QUIZ: readonly QuizQuestion[] = [
    {
        id: "immutable",
        tier: "beginner",
        topic: L("Mutability", "Veränderbarkeit"),
        prompt: L("Does this compile?", "Kompiliert das?"),
        code: "let x = 5;\nx = 6;",
        options: [
            L("No: x is not declared mut", "Nein: x ist nicht mut"),
            L("Yes", "Ja"),
            L("Yes, with a warning", "Ja, mit einer Warnung"),
            L("Only in a release build", "Nur im Release-Build"),
        ],
        answer: 0,
    },
    {
        id: "move",
        tier: "beginner",
        topic: L("Ownership", "Ownership"),
        prompt: L("What happens?", "Was passiert?"),
        code: 'let a = String::from("hi");\nlet b = a;\nprintln!("{a}");',
        options: [
            L("Compile error: a was moved into b", "Compilerfehler: a wurde nach b verschoben"),
            L("It prints hi", "Es gibt hi aus"),
            L("It prints an empty line", "Es gibt eine leere Zeile aus"),
            L("It panics at runtime", "Es bricht zur Laufzeit ab (panic)"),
        ],
        answer: 0,
    },
    {
        id: "tail-expression",
        tier: "beginner",
        topic: L("Expressions", "Ausdrücke"),
        prompt: L("Why does this function need no return?", "Warum braucht diese Funktion kein return?"),
        code: "fn five() -> i32 {\n    5\n}",
        options: [
            L(
                "The last expression without ; is the value of the block",
                "Der letzte Ausdruck ohne ; ist der Wert des Blocks",
            ),
            L("Rust always returns 5 by default", "Rust gibt standardmäßig 5 zurück"),
            L("i32 functions return their first line", "i32-Funktionen geben ihre erste Zeile zurück"),
            L("It does, this is a compile error", "Braucht sie doch, das ist ein Compilerfehler"),
        ],
        answer: 0,
    },
    {
        id: "mut-borrow",
        tier: "beginner",
        topic: L("Borrowing", "Borrowing"),
        prompt: L(
            m`How many ${codeText("&mut")} references to one value may exist at the same time?`,
            m`Wie viele ${codeText("&mut")}-Referenzen auf einen Wert darf es gleichzeitig geben?`,
        ),
        options: [
            L("One", "Eine"),
            L("Any number", "Beliebig viele"),
            L("Two", "Zwei"),
            L("One per thread", "Eine pro Thread"),
        ],
        answer: 0,
    },
    {
        id: "exhaustive",
        tier: "beginner",
        topic: same("match"),
        prompt: L(
            "A match on an enum leaves out one variant and has no _ arm. What happens?",
            "Ein match über ein Enum lässt eine Variante aus und hat keinen _-Zweig. Was passiert?",
        ),
        options: [
            L("Compile error: not all patterns covered", "Compilerfehler: nicht alle Muster abgedeckt"),
            L("It runs and does nothing for that variant", "Es läuft und macht bei der Variante nichts"),
            L("It panics when that variant comes", "Es bricht ab, wenn die Variante kommt"),
            L("Only a warning", "Nur eine Warnung"),
        ],
        answer: 0,
    },
    {
        id: "question-mark",
        tier: "advanced",
        topic: L(m`The ${codeText("?")} operator`, m`Der ${codeText("?")}-Operator`),
        prompt: L(m`What does ${codeText("?")} do with an Err?`, m`Was macht ${codeText("?")} mit einem Err?`),
        options: [
            L("Returns it from the function right away", "Gibt ihn sofort aus der Funktion zurück"),
            L("Panics", "Löst einen panic aus"),
            L("Ignores it and goes on", "Ignoriert ihn und macht weiter"),
            L("Turns it into None", "Macht daraus None"),
        ],
        answer: 0,
    },
    {
        id: "unwrap-or",
        tier: "advanced",
        topic: same("Option"),
        prompt: L("What are the two results?", "Was sind die beiden Ergebnisse?"),
        code: "Some(3).unwrap_or(0)\nNone::<i32>.unwrap_or(0)",
        options: [
            L("3 and 0", "3 und 0"),
            L("3 and a panic", "3 und ein panic"),
            L("0 and 0", "0 und 0"),
            L(m`${codeText("Some(3)")} and 0`, m`${codeText("Some(3)")} und 0`),
        ],
        answer: 0,
    },
    {
        id: "iterator-sum",
        tier: "advanced",
        topic: L("Iterators", "Iteratoren"),
        prompt: L("What does this give?", "Was ergibt das?"),
        code: "(1..=4).map(|x| x * 2).sum::<i32>()",
        options: [same("20"), same("10"), same("12"), same("16")],
        answer: 0,
    },
    {
        id: "trait-bound",
        tier: "advanced",
        topic: L("Generics and traits", "Generics und Traits"),
        prompt: L(m`What does ${codeText("T: Display")} say here?`, m`Was sagt ${codeText("T: Display")} hier?`),
        code: "fn show<T: Display>(t: T) { … }",
        options: [
            L("T must implement the Display trait", "T muss den Trait Display implementieren"),
            L("T is a struct called Display", "T ist ein Struct namens Display"),
            L("t is printed automatically", "t wird automatisch ausgegeben"),
            L("T can be any type at all", "T kann jeder beliebige Typ sein"),
        ],
        answer: 0,
    },
    {
        id: "lifetime",
        tier: "advanced",
        topic: L("Lifetimes", "Lifetimes"),
        prompt: L(
            "How long may the returned reference be used?",
            "Wie lange darf die zurückgegebene Referenz benutzt werden?",
        ),
        code: "fn longest<'a>(x: &'a str, y: &'a str) -> &'a str",
        options: [
            L("As long as both x and y are still valid", "Solange x und y beide noch gültig sind"),
            L("Forever", "Für immer"),
            L("As long as x alone is valid", "Solange nur x gültig ist"),
            L("Only inside longest", "Nur innerhalb von longest"),
        ],
        answer: 0,
    },
    {
        id: "rc",
        tier: "pro",
        topic: same("Rc"),
        prompt: L(m`When do you reach for ${codeText("Rc<T>")}?`, m`Wann greifst du zu ${codeText("Rc<T>")}?`),
        options: [
            L("Several owners of one value, in one thread", "Mehrere Besitzer eines Werts, in einem Thread"),
            L("Sharing a value between threads", "Einen Wert zwischen Threads teilen"),
            L("Checking borrows at runtime", "Borrows zur Laufzeit prüfen"),
            L("One owner of a value on the heap", "Ein Besitzer eines Werts auf dem Heap"),
        ],
        answer: 0,
    },
    {
        id: "refcell-panic",
        tier: "pro",
        topic: L("Interior mutability", "Innere Veränderbarkeit"),
        prompt: L(
            m`Two ${codeText("borrow_mut()")} on the same RefCell at the same time:`,
            m`Zwei ${codeText("borrow_mut()")} auf dieselbe RefCell gleichzeitig:`,
        ),
        options: [
            L("Panic at runtime", "Panic zur Laufzeit"),
            L("Compile error", "Compilerfehler"),
            L("Both work", "Beide klappen"),
            L("The second one waits", "Der zweite wartet"),
        ],
        answer: 0,
    },
    {
        id: "dyn",
        tier: "pro",
        topic: L("Trait objects", "Trait-Objekte"),
        prompt: L(
            m`What does a ${codeText("Vec<Box<dyn Shape>>")} let you do?`,
            m`Was erlaubt ein ${codeText("Vec<Box<dyn Shape>>")}?`,
        ),
        options: [
            L(
                "Keep different types that implement Shape in one list",
                "Verschiedene Typen, die Shape implementieren, in einer Liste halten",
            ),
            L("Keep only one concrete type", "Nur einen konkreten Typ halten"),
            L("Skip all dynamic dispatch", "Ganz ohne dynamischen Aufruf auskommen"),
            L("Share the list between threads for free", "Die Liste gratis zwischen Threads teilen"),
        ],
        answer: 0,
    },
    {
        id: "arc-mutex",
        tier: "pro",
        topic: L("Shared state", "Geteilter Zustand"),
        prompt: L(
            "Several threads should change one counter. Which type?",
            "Mehrere Threads sollen einen Zähler ändern. Welcher Typ?",
        ),
        options: [
            codeText("Arc<Mutex<i32>>"),
            codeText("Rc<RefCell<i32>>"),
            codeText("Box<i32>"),
            codeText("&mut i32"),
        ],
        answer: 0,
    },
    {
        id: "spawn-move",
        tier: "pro",
        topic: L("Threads", "Threads"),
        prompt: L(
            m`${codeText('thread::spawn(|| println!("{v:?}"))')} fails because it borrows the local v. The usual fix?`,
            m`${codeText('thread::spawn(|| println!("{v:?}"))')} scheitert, weil es das lokale v ausleiht. Die übliche Lösung?`,
        ),
        options: [
            L(m`A move closure: ${codeText("move || …")}`, m`Eine move-Closure: ${codeText("move || …")}`),
            L("Mark v as mut", "v als mut markieren"),
            L("Wrap the closure in unsafe", "Die Closure in unsafe packen"),
            L(
                m`Call ${codeText("join()")} before ${codeText("spawn()")}`,
                m`${codeText("join()")} vor ${codeText("spawn()")} aufrufen`,
            ),
        ],
        answer: 0,
    },
];
