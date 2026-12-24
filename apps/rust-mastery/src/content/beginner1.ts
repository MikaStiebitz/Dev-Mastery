import { code, L, program, r } from "./build";
import type { Level } from "./types";

/** Beginner, part one: the toolchain, bindings, types and functions. */
export const BEGINNER_FIRST: readonly Level[] = [
    {
        id: "hello-cargo",
        title: L("Hello, Cargo", "Hallo, Cargo"),
        summary: L("`fn main`, `println!` and the cargo commands", "`fn main`, `println!` und die cargo-Befehle"),
        lesson: [
            {
                type: "text",
                text: L(
                    "Every Rust program starts in `fn main`. `println!` prints a line. The `!` says it is a **macro**, not a normal function: it can take any number of arguments and checks the format string while compiling.",
                    "Jedes Rust-Programm beginnt in `fn main`. `println!` gibt eine Zeile aus. Das `!` verrät, dass es ein **Makro** ist und keine normale Funktion: Es nimmt beliebig viele Argumente und prüft den Formatstring schon beim Kompilieren.",
                ),
            },
            {
                type: "code",
                play: true,
                code: code(r`
fn main() {
    let name = "Ferris";
    println!("Hello, {name}!");
    println!("{} + {} = {}", 1, 2, 1 + 2);
}`),
                output: "Hello, Ferris!\n1 + 2 = 3",
                caption: L(
                    "`{}` is a placeholder; `{name}` takes the variable of that name.",
                    "`{}` ist ein Platzhalter; `{name}` nimmt die Variable mit diesem Namen.",
                ),
            },
            {
                type: "text",
                text: L(
                    "You rarely call `rustc` yourself. **Cargo** is Rust's build tool: `cargo new hello` creates a project, `cargo run` builds and runs it, `cargo build` only builds, `cargo check` only checks that it compiles (the fastest way to see compiler errors).",
                    "`rustc` rufst du selten selbst auf. **Cargo** ist Rusts Build-Werkzeug: `cargo new hello` legt ein Projekt an, `cargo run` baut und startet es, `cargo build` baut nur, `cargo check` prüft nur, ob es kompiliert (der schnellste Weg zu den Compilerfehlern).",
                ),
            },
            {
                type: "note",
                tone: "tip",
                text: L(
                    "Read compiler errors from the top. The first message is usually the real one; the rest often follow from it.",
                    "Lies Compilerfehler von oben. Die erste Meldung ist meist die eigentliche; die übrigen folgen oft aus ihr.",
                ),
            },
        ],
        tasks: [
            {
                id: "t1",
                kind: "choice",
                variant: "concept",
                prompt: L("What does the `!` in `println!` mean?", "Was bedeutet das `!` in `println!`?"),
                options: [
                    {
                        label: L("The function never returns", "Die Funktion kehrt nie zurück"),
                        why: L(
                            "That would be the return type `!`, which is a different thing.",
                            "Das wäre der Rückgabetyp `!`, eine andere Sache.",
                        ),
                    },
                    { label: L("It is a macro call", "Es ist ein Makro-Aufruf"), correct: true },
                    {
                        label: L("The call is unsafe", "Der Aufruf ist unsafe"),
                        why: L("`unsafe` is a keyword, never a `!`.", "`unsafe` ist ein Schlüsselwort, nie ein `!`."),
                    },
                    {
                        label: L("It negates the text", "Es negiert den Text"),
                        why: L(
                            "Text cannot be negated, and `!` after a name is not an operator.",
                            "Text lässt sich nicht negieren, und `!` hinter einem Namen ist kein Operator.",
                        ),
                    },
                ],
                hint: L(
                    "Compare it with a normal call like `add(1, 2)`. `println!` takes any number of arguments, which no plain function can.",
                    "Vergleiche mit einem normalen Aufruf wie `add(1, 2)`. `println!` nimmt beliebig viele Argumente, das kann keine normale Funktion.",
                ),
                explain: L(
                    "`name!(…)` always calls a macro. Macros run during compilation, which is why `println!` can reject a wrong format string before the program ever starts.",
                    "`name!(…)` ruft immer ein Makro auf. Makros laufen beim Kompilieren, deshalb kann `println!` einen falschen Formatstring ablehnen, bevor das Programm überhaupt startet.",
                ),
            },
            {
                id: "t2",
                kind: "choice",
                variant: "output",
                mono: true,
                prompt: L("What does this program print?", "Was gibt dieses Programm aus?"),
                code: code(r`
fn main() {
    let who = "Ferris";
    println!("Hello, {who}!");
    println!("{} + {} = {}", 1, 2, 1 + 2);
}`),
                options: [
                    {
                        label: "Hello, {who}!\n1 + 2 = 3",
                        why: L(
                            "`{who}` is replaced by the variable's value.",
                            "`{who}` wird durch den Wert der Variablen ersetzt.",
                        ),
                    },
                    { label: "Hello, Ferris!\n1 + 2 = 3", correct: true },
                    {
                        label: "Hello, Ferris!\n{} + {} = {}",
                        why: L(
                            "The three `{}` take the three arguments in order.",
                            "Die drei `{}` nehmen die drei Argumente der Reihe nach.",
                        ),
                    },
                    {
                        label: "Hello, Ferris!\n1 + 2 = 1 + 2",
                        why: L(
                            "`1 + 2` is an expression: it is evaluated first and then printed.",
                            "`1 + 2` ist ein Ausdruck: Er wird erst berechnet und dann ausgegeben.",
                        ),
                    },
                ],
                hint: L(
                    "`{who}` is replaced by the variable of that name, and each `{}` by the next argument after the text.",
                    "`{who}` wird durch die Variable mit diesem Namen ersetzt, jedes `{}` durch das nächste Argument nach dem Text.",
                ),
                explain: L(
                    "`{who}` reads the variable straight from the surrounding code, and the three `{}` are filled from the arguments, the last one with the sum 3.",
                    "`{who}` liest die Variable direkt aus dem Code ringsum, und die drei `{}` werden aus den Argumenten gefüllt, das letzte mit der Summe 3.",
                ),
            },
            {
                id: "t3",
                kind: "lines",
                prompt: L(
                    "Click the line the compiler complains about first.",
                    "Klicke die Zeile, über die sich der Compiler zuerst beschwert.",
                ),
                code: code(r`
fn main() {
    let name = "Rust"
    println!("Hello, {name}");
}`),
                answer: [2],
                error: code(r`
error: expected §;§, found §println§
 --> src/main.rs:2:22
  |
2 |     let name = "Rust"
  |                      ^ help: add §;§ here
3 |     println!("Hello, {name}");
  |     ------- unexpected token`),
                hint: L("Statements in Rust end with something.", "Anweisungen in Rust enden mit etwas."),
                wrong: {
                    3: L(
                        "Line 3 is fine by itself. The compiler stumbles over what is missing before it.",
                        "Zeile 3 ist für sich in Ordnung. Der Compiler stolpert über das, was davor fehlt.",
                    ),
                },
                explain: L(
                    "A `let` statement ends with `;`. The compiler only notices when it meets the next token, but it points at the end of the line where the semicolon belongs.",
                    "Eine `let`-Anweisung endet mit `;`. Der Compiler merkt es erst beim nächsten Token, zeigt aber auf das Zeilenende, an das das Semikolon gehört.",
                ),
            },
            {
                id: "t4",
                kind: "fix",
                prompt: L(
                    "This does not compile. Which change fixes it?",
                    "Das kompiliert nicht. Welche Änderung behebt es?",
                ),
                code: code(r`
fn main() {
    println("Hello, Rust!");
}`),
                error: code(r`
error[E0423]: cannot find function §println§ in this scope
 --> src/main.rs:2:5
  |
2 |     println("Hello, Rust!");
  |     ^^^^^^^ not found in this scope
  |
  = note: a macro named §println§ exists in another namespace
help: use §!§ to invoke the macro
  |
2 |     println!("Hello, Rust!");
  |            +`),
                target: [2, 2],
                options: [
                    {
                        code: `    print("Hello, Rust!");`,
                        message: code(r`
error[E0423]: cannot find function §print§ in this scope
 --> src/main.rs:2:5
  |
2 |     print("Hello, Rust!");
  |     ^^^^^ not found in this scope
  |
  = note: a macro named §print§ exists in another namespace`),
                    },
                    { code: `    println!("Hello, Rust!");`, ok: true },
                    {
                        code: `    println.("Hello, Rust!");`,
                        message: code(r`
error: unexpected token: §(§
 --> src/main.rs:2:13
  |
2 |     println.("Hello, Rust!");
  |             ^`),
                    },
                    {
                        code: `    @println("Hello, Rust!");`,
                        message: code(r`
error: expected expression, found §@§
 --> src/main.rs:2:5
  |
2 |     @println("Hello, Rust!");
  |     ^ expected expression`),
                    },
                ],
                hint: L(
                    "The message says there is a macro named `println`, but no function. How is a macro called?",
                    "Die Meldung sagt: Es gibt ein Makro namens `println`, aber keine Funktion. Wie ruft man ein Makro auf?",
                ),
                explain: L(
                    "`println` is a macro, so it is invoked with `!`. The compiler even suggests the fix in its `help:` line.",
                    "`println` ist ein Makro und wird deshalb mit `!` aufgerufen. Der Compiler schlägt die Lösung sogar in der `help:`-Zeile vor.",
                ),
            },
            {
                id: "t5",
                kind: "blank",
                prompt: L(
                    "Which cargo command builds the project and runs it?",
                    "Welcher cargo-Befehl baut das Projekt und startet es?",
                ),
                code: "$ cargo __1__",
                blanks: [{ accept: ["run"], choices: ["run", "check", "new", "build"] }],
                wrong: {
                    build: L(
                        "`cargo build` compiles the project but does not start it.",
                        "`cargo build` kompiliert das Projekt, startet es aber nicht.",
                    ),
                    check: L(
                        "`cargo check` only looks for errors. It does not even produce a program.",
                        "`cargo check` sucht nur nach Fehlern. Es entsteht nicht einmal ein Programm.",
                    ),
                    new: L("`cargo new` creates a fresh project.", "`cargo new` legt ein neues Projekt an."),
                },
                hint: L(
                    "`build` only compiles and `check` only checks. One command does both steps: compile and start.",
                    "`build` kompiliert nur und `check` prüft nur. Ein Befehl macht beide Schritte: kompilieren und starten.",
                ),
                explain: L(
                    "`cargo run` builds if needed and then starts the program. `cargo build` only builds, `cargo check` only type-checks (fast, no binary), `cargo new` creates a project.",
                    "`cargo run` baut bei Bedarf und startet dann das Programm. `cargo build` baut nur, `cargo check` prüft nur die Typen (schnell, ohne Programmdatei), `cargo new` legt ein Projekt an.",
                ),
            },
        ],
    },
    {
        id: "variables",
        title: L("Variables and mutability", "Variablen und Veränderlichkeit"),
        summary: L("`let`, `mut`, shadowing and `const`", "`let`, `mut`, Shadowing und `const`"),
        lesson: [
            {
                type: "text",
                text: L(
                    "`let` creates a binding, and bindings are **immutable by default**. To change a value later you must say so with `mut`. That is not bureaucracy: when you read a function, every binding without `mut` is guaranteed to keep its value.",
                    "`let` legt eine Bindung an, und Bindungen sind **standardmäßig unveränderlich**. Willst du einen Wert später ändern, musst du `mut` sagen. Das ist keine Bürokratie: Beim Lesen einer Funktion steht fest, dass jede Bindung ohne `mut` ihren Wert behält.",
                ),
            },
            {
                type: "code",
                play: true,
                code: program`
fn main() {
    let mut score = 10;
    score += 5;

    let score = score * 2; // ${L("shadowing: a new binding with the same name", "Shadowing: eine neue Bindung mit demselben Namen")}
    println!("{score}");
}`,
                output: "30",
                caption: L(
                    "`let` can reuse a name (shadowing). The new binding may even have another type; `mut` never allows that.",
                    "`let` kann einen Namen wiederverwenden (Shadowing). Die neue Bindung darf sogar einen anderen Typ haben; `mut` erlaubt das nie.",
                ),
            },
            {
                type: "text",
                text: L(
                    "`const MAX: u32 = 100;` is a constant: always immutable, its type is mandatory, and its value must be known at compile time. Constants are written in SCREAMING_SNAKE_CASE.",
                    "`const MAX: u32 = 100;` ist eine Konstante: immer unveränderlich, der Typ ist Pflicht, und der Wert muss zur Compilezeit feststehen. Konstanten schreibt man in SCREAMING_SNAKE_CASE.",
                ),
            },
        ],
        tasks: [
            {
                id: "t1",
                kind: "lines",
                prompt: L("Which line does the compiler reject?", "Welche Zeile lehnt der Compiler ab?"),
                code: code(r`
fn main() {
    let count = 1;
    count = count + 1;
    println!("{count}");
}`),
                answer: [3],
                error: code(r`
error[E0384]: cannot assign twice to immutable variable §count§
 --> src/main.rs:3:5
  |
2 |     let count = 1;
  |         ----- first assignment to §count§
3 |     count = count + 1;
  |     ^^^^^^^^^^^^^^^^^ cannot assign twice to immutable variable
  |
help: consider making this binding mutable
  |
2 |     let mut count = 1;
  |         +++`),
                wrong: {
                    2: L(
                        "Line 2 only declares `count`. That is allowed; the question is what happens to it later.",
                        "Zeile 2 deklariert `count` nur. Das ist erlaubt; die Frage ist, was später damit passiert.",
                    ),
                    4: L("Reading `count` is always allowed.", "`count` zu lesen ist immer erlaubt."),
                },
                hint: L(
                    "Look at how `count` is declared. May it change afterwards?",
                    "Sieh dir an, wie `count` deklariert ist. Darf es sich danach ändern?",
                ),
                explain: L(
                    "`count` was bound without `mut`, so line 3 may not give it a second value. The compiler even shows where to put the `mut`.",
                    "`count` wurde ohne `mut` gebunden, also darf Zeile 3 ihr keinen zweiten Wert geben. Der Compiler zeigt sogar, wo das `mut` hingehört.",
                ),
            },
            {
                id: "t2",
                kind: "choice",
                variant: "output",
                mono: true,
                prompt: L("What does this program print?", "Was gibt dieses Programm aus?"),
                code: code(r`
fn main() {
    let x = 5;
    let x = x * 2;
    {
        let x = x + 1;
        println!("inner {x}");
    }
    println!("outer {x}");
}`),
                options: [
                    {
                        label: "inner 6\nouter 10",
                        why: L(
                            "The inner `x` starts from the outer one, which is already 10.",
                            "Das innere `x` geht vom äußeren aus, und das ist schon 10.",
                        ),
                    },
                    {
                        label: "inner 11\nouter 11",
                        why: L(
                            "The inner binding only lives inside the braces; afterwards the outer `x` is back.",
                            "Die innere Bindung lebt nur in den Klammern; danach gilt wieder das äußere `x`.",
                        ),
                    },
                    { label: "inner 11\nouter 10", correct: true },
                    {
                        label: L(
                            "It does not compile: `x` is declared three times",
                            "Es kompiliert nicht: `x` wird dreimal deklariert",
                        ),
                        why: L("Shadowing is allowed on purpose.", "Shadowing ist ausdrücklich erlaubt."),
                    },
                ],
                hint: L(
                    "Each `let x` creates a new `x` that hides the old one. The inner one only lives until its closing brace.",
                    "Jedes `let x` erzeugt ein neues `x`, das das alte verdeckt. Das innere lebt nur bis zur schließenden Klammer.",
                ),
                explain: L(
                    "`x` is 5, then 10 (shadowed). Inside the block a new `x` is 11 and disappears at the closing brace, so the last line sees the 10 again.",
                    "`x` ist 5, dann 10 (Shadowing). Im Block ist ein neues `x` gleich 11 und verschwindet an der schließenden Klammer; die letzte Zeile sieht wieder die 10.",
                ),
            },
            {
                id: "t3",
                kind: "choice",
                variant: "compile",
                prompt: L("Does this compile?", "Kompiliert das?"),
                code: code(r`
fn main() {
    let mut spaces = "   ";
    spaces = spaces.len();
    println!("{spaces}");
}`),
                result: "error",
                options: [
                    {
                        label: L("Yes, it prints 3", "Ja, es gibt 3 aus"),
                        why: L(
                            "`mut` allows a new value, not a new type.",
                            "`mut` erlaubt einen neuen Wert, aber keinen neuen Typ.",
                        ),
                    },
                    {
                        label: L(
                            "No: a variable keeps its type, even with `mut`",
                            "Nein: Eine Variable behält ihren Typ, auch mit `mut`",
                        ),
                        correct: true,
                    },
                    {
                        label: L("No: `len` does not exist on text", "Nein: `len` gibt es für Text nicht"),
                        why: L(
                            "`&str` has a `len` method; it returns the length in bytes.",
                            "`&str` hat eine Methode `len`; sie liefert die Länge in Bytes.",
                        ),
                    },
                    {
                        label: L("Yes, it prints 0", "Ja, es gibt 0 aus"),
                        why: L(
                            "It would be 3 if it compiled, but it does not.",
                            "Es wäre 3, wenn es kompilierte, aber es kompiliert nicht.",
                        ),
                    },
                ],
                hint: L(
                    "`spaces` starts as text, but `len()` returns its length, a number. What does `mut` allow?",
                    "`spaces` ist zuerst Text, `len()` liefert aber seine Länge, eine Zahl. Was erlaubt `mut`?",
                ),
                explain: L(
                    "`spaces` is a `&str`; `len()` gives a `usize`, and assigning it is error E0308 (mismatched types). With shadowing (`let spaces = spaces.len();`) it would work, because that creates a new variable.",
                    "`spaces` ist ein `&str`; `len()` liefert ein `usize`, und die Zuweisung ist der Fehler E0308 (mismatched types). Mit Shadowing (`let spaces = spaces.len();`) ginge es, denn das legt eine neue Variable an.",
                ),
            },
            {
                id: "t4",
                kind: "blank",
                prompt: L("Declare a compile-time constant.", "Deklariere eine Konstante zur Compilezeit."),
                code: code(r`
__1__ MAX_POINTS: u32 = 100_000;

fn main() {
    println!("{MAX_POINTS}");
}`),
                blanks: [{ accept: ["const"], choices: ["let", "const", "mut", "var"] }],
                wrong: {
                    let: L(
                        "`let` is not allowed outside a function.",
                        "`let` ist außerhalb einer Funktion nicht erlaubt.",
                    ),
                    mut: L(
                        "`mut` does not declare anything by itself. A variable that may change is declared with `let mut`.",
                        "`mut` deklariert allein nichts. Eine Variable, die sich ändern darf, deklariert man mit `let mut`.",
                    ),
                    var: L("Rust has no `var` keyword.", "Rust kennt kein Schlüsselwort `var`."),
                },
                hint: L(
                    "`let` belongs inside functions. This line stands outside `main`.",
                    "`let` gehört in Funktionen. Diese Zeile steht außerhalb von `main`.",
                ),
                explain: L(
                    "`const` needs an explicit type and works at the top level too. `let` only exists inside functions, and `var` is not a Rust keyword.",
                    "`const` verlangt einen expliziten Typ und geht auch auf oberster Ebene. `let` gibt es nur in Funktionen, und `var` ist kein Rust-Schlüsselwort.",
                ),
            },
            {
                id: "t5",
                kind: "fix",
                prompt: L(
                    "The compiler rejects line 4. Replace line 2 so it compiles.",
                    "Der Compiler lehnt Zeile 4 ab. Ersetze Zeile 2, sodass es kompiliert.",
                ),
                code: code(r`
fn main() {
    let total = 0;
    for n in 1..=3 {
        total += n;
    }
    println!("{total}");
}`),
                error: code(r`
error[E0384]: cannot assign twice to immutable variable §total§
 --> src/main.rs:4:9
  |
2 |     let total = 0;
  |         ----- first assignment to §total§
3 |     for n in 1..=3 {
4 |         total += n;
  |         ^^^^^^^^^^ cannot assign twice to immutable variable
  |
help: consider making this binding mutable
  |
2 |     let mut total = 0;
  |         +++`),
                target: [2, 2],
                options: [
                    {
                        code: "    let total: i32 = 0;",
                        message: code(r`
error[E0384]: cannot assign twice to immutable variable §total§
 --> src/main.rs:4:9
  |
2 |     let total: i32 = 0;
  |         ----- first assignment to §total§
3 |     for n in 1..=3 {
4 |         total += n;
  |         ^^^^^^^^^^ cannot assign twice to immutable variable`),
                    },
                    { code: "    let mut total = 0;", ok: true },
                    {
                        code: "    mut total = 0;",
                        message: code(r`
error: invalid variable declaration
 --> src/main.rs:2:5
  |
2 |     mut total = 0;
  |     ^^^`),
                        why: L(
                            "`mut` does not declare anything by itself. A variable that may change is declared with `let mut`.",
                            "`mut` deklariert allein nichts. Eine Variable, die sich ändern darf, deklariert man mit `let mut`.",
                        ),
                    },
                    {
                        code: "    let total = 0u32;",
                        message: code(r`
error[E0384]: cannot assign twice to immutable variable §total§
 --> src/main.rs:4:9
  |
2 |     let total = 0u32;
  |         ----- first assignment to §total§
3 |     for n in 1..=3 {
4 |         total += n;
  |         ^^^^^^^^^^ cannot assign twice to immutable variable`),
                    },
                ],
                hint: L(
                    "The `for` loop runs `total += n` once for n = 1, 2 and 3, so `total` changes. What does a variable need for that?",
                    "Die `for`-Schleife führt `total += n` einmal für n = 1, 2 und 3 aus, `total` ändert sich also. Was braucht eine Variable dafür?",
                ),
                explain: L(
                    "The loop changes `total`, so the binding must be `let mut`. Naming the type (`: i32`, `0u32`) does not change mutability, and `mut` without `let` is not a declaration.",
                    "Die Schleife ändert `total`, also muss die Bindung `let mut` sein. Den Typ zu nennen (`: i32`, `0u32`) ändert nichts an der Veränderlichkeit, und `mut` ohne `let` ist keine Deklaration.",
                ),
            },
        ],
    },
    {
        id: "types",
        title: L("Types and inference", "Typen und Typinferenz"),
        summary: L(
            "Integers, floats, `char`, tuples, arrays and `as`",
            "Ganzzahlen, Gleitkomma, `char`, Tupel, Arrays und `as`",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "Rust is statically typed, but you rarely write types: the compiler infers them. Integers default to `i32`, floats to `f64`. There are signed (`i8`…`i128`, `isize`) and unsigned (`u8`…`u128`, `usize`) integers, `bool`, and `char` (a single Unicode character in single quotes).",
                    "Rust ist statisch typisiert, aber du schreibst Typen selten hin: Der Compiler leitet sie ab. Ganzzahlen sind standardmäßig `i32`, Gleitkommazahlen `f64`. Es gibt vorzeichenbehaftete (`i8`…`i128`, `isize`) und vorzeichenlose (`u8`…`u128`, `usize`) Ganzzahlen, `bool` und `char` (ein einzelnes Unicode-Zeichen in einfachen Anführungszeichen).",
                ),
            },
            {
                type: "code",
                play: true,
                code: program`
fn main() {
    let tuple: (i32, f64, char) = (500, 6.4, 'x');
    let array = [10, 20, 30];
    let big = 300_i32;

    println!("{} {}", tuple.0, array[1]);
    println!("{}", big as u8); // ${L("`as` converts on purpose and may wrap", "`as` wandelt bewusst um und kann überlaufen")}
}`,
                output: "500 20\n44",
            },
            {
                type: "text",
                text: L(
                    "There are **no implicit conversions** between number types: `i32 + i64` is an error. Convert explicitly with `as` (may lose information) or `.into()` / `try_into()` (when it is lossless or checked). Tuples group values of different types, arrays hold a fixed number of values of one type: `[i32; 3]`.",
                    "Zwischen Zahlentypen gibt es **keine impliziten Umwandlungen**: `i32 + i64` ist ein Fehler. Wandle ausdrücklich um, mit `as` (kann Information verlieren) oder `.into()` / `try_into()` (wenn verlustfrei bzw. geprüft). Tupel bündeln Werte verschiedener Typen, Arrays halten eine feste Anzahl Werte eines Typs: `[i32; 3]`.",
                ),
            },
            {
                type: "note",
                tone: "warn",
                text: L(
                    "Arithmetic that overflows at run time (a `u8` holding 255, plus 1) **panics** in a debug build (`cargo run`) and **wraps around** to 0 in a release build (`cargo run --release`). Say what you mean instead: `checked_add` returns an `Option` (`None` on overflow; more on `Option` later), `wrapping_add` wraps on purpose, `saturating_add` stops at the maximum.",
                    "Rechnen, das zur Laufzeit überläuft (ein `u8` mit 255, plus 1), **panickt** im Debug-Build (`cargo run`) und **läuft** im Release-Build (`cargo run --release`) auf 0 **über**. Sag lieber, was du meinst: `checked_add` liefert ein `Option` (`None` bei Überlauf; mehr zu `Option` später), `wrapping_add` läuft absichtlich über, `saturating_add` bleibt beim Maximum stehen.",
                ),
            },
        ],
        tasks: [
            {
                id: "t1",
                kind: "choice",
                variant: "compile",
                prompt: L("Does this compile?", "Kompiliert das?"),
                code: code(r`
fn main() {
    let a: i32 = 5;
    let b: i64 = 10;
    println!("{}", a + b);
}`),
                result: "error",
                options: [
                    {
                        label: L("Yes, it prints 15", "Ja, es gibt 15 aus"),
                        why: L("Rust never widens numbers on its own.", "Rust erweitert Zahlen nie von allein."),
                    },
                    {
                        label: L(
                            "No: `i32` and `i64` are different types",
                            "Nein: `i32` und `i64` sind verschiedene Typen",
                        ),
                        correct: true,
                    },
                    {
                        label: L("Yes, but with a warning", "Ja, aber mit einer Warnung"),
                        why: L(
                            "A type mismatch is an error, not a warning.",
                            "Ein Typkonflikt ist ein Fehler, keine Warnung.",
                        ),
                    },
                    {
                        label: L("No: `println!` cannot print numbers", "Nein: `println!` kann keine Zahlen ausgeben"),
                        why: L("It can; the problem is the addition.", "Kann es; das Problem ist die Addition."),
                    },
                ],
                hint: L(
                    "Rust never converts between number types by itself.",
                    "Rust wandelt Zahlentypen nie von allein um.",
                ),
                explain: L(
                    "Error E0308 (mismatched types): `a + b` needs two values of the same type. Write `a as i64 + b` or `i64::from(a) + b`.",
                    "Fehler E0308 (mismatched types): `a + b` braucht zwei Werte desselben Typs. Schreibe `a as i64 + b` oder `i64::from(a) + b`.",
                ),
            },
            {
                id: "t2",
                kind: "choice",
                variant: "output",
                mono: true,
                prompt: L("What does this program print?", "Was gibt dieses Programm aus?"),
                code: code(r`
fn main() {
    let t = (500, 6.4, 'x');
    let (_, b, c) = t;
    println!("{} {} {}", t.0, b, c);
    let arr = [1, 2, 3, 4, 5];
    println!("{} {}", arr[1], arr.len());
}`),
                options: [
                    {
                        label: "500 6.4 x\n1 5",
                        why: L(
                            "Indexing starts at 0: `arr[1]` is the second element.",
                            "Indizes beginnen bei 0: `arr[1]` ist das zweite Element.",
                        ),
                    },
                    { label: "500 6.4 x\n2 5", correct: true },
                    {
                        label: "500 6.4 x\n2 4",
                        why: L(
                            "`len()` counts all elements, not the last index.",
                            "`len()` zählt alle Elemente, nicht den letzten Index.",
                        ),
                    },
                    {
                        label: "500 6.4 x\n3 5",
                        why: L("`arr[1]` is 2, the second element.", "`arr[1]` ist 2, das zweite Element."),
                    },
                ],
                hint: L(
                    "Indexes start at 0, for tuples (`t.0`) and for arrays (`arr[1]`).",
                    "Indizes beginnen bei 0, bei Tupeln (`t.0`) und bei Arrays (`arr[1]`).",
                ),
                explain: L(
                    "Destructuring takes the tuple apart (`_` ignores the first part), `t.0` reads a field by position, and arrays are indexed from 0: `arr[1]` is 2, the length is 5.",
                    "Destrukturieren zerlegt das Tupel (`_` ignoriert den ersten Teil), `t.0` liest ein Feld nach Position, und Arrays werden ab 0 indiziert: `arr[1]` ist 2, die Länge ist 5.",
                ),
            },
            {
                id: "t3",
                kind: "blank",
                prompt: L("Which type can hold 3 000 000 000?", "Welcher Typ kann 3 000 000 000 aufnehmen?"),
                code: code(r`
fn main() {
    let big: __1__ = 3_000_000_000;
    println!("{big}");
}`),
                blanks: [{ accept: ["u32", "i64", "u64"], choices: ["i32", "u8", "u32", "i64"] }],
                hint: L("`i32` tops out at about 2.1 billion.", "`i32` endet bei etwa 2,1 Milliarden."),
                wrong: {
                    i32: L("`i32` ends at 2 147 483 647.", "`i32` endet bei 2 147 483 647."),
                    u8: L("`u8` only holds 0 to 255.", "`u8` fasst nur 0 bis 255."),
                },
                explain: L(
                    "`i32` holds up to 2 147 483 647 and `u8` only 255; the literal would not fit, which the compiler reports as an error. `u32` (up to about 4.29 billion) and `i64` both fit.",
                    "`i32` reicht bis 2 147 483 647 und `u8` nur bis 255; das Literal passt nicht hinein, was der Compiler als Fehler meldet. `u32` (bis etwa 4,29 Milliarden) und `i64` passen beide.",
                ),
            },
            {
                id: "t4",
                kind: "choice",
                variant: "output",
                mono: true,
                prompt: L("What do the casts produce?", "Was ergeben die Umwandlungen?"),
                code: code(r`
fn main() {
    let x = 300_i32;
    let y = x as u8;
    let z = 7.9_f64 as i32;
    println!("{y} {z}");
}`),
                options: [
                    {
                        label: "255 8",
                        why: L(
                            "`as` wraps integers around; it does not saturate, and floats are truncated, not rounded.",
                            "`as` lässt Ganzzahlen überlaufen statt zu begrenzen, und Kommazahlen werden abgeschnitten, nicht gerundet.",
                        ),
                    },
                    {
                        label: "44 8",
                        why: L(
                            "300 wraps to 44 correctly, but `7.9 as i32` cuts off the fraction: 7.",
                            "300 wird richtig zu 44, aber `7.9 as i32` schneidet den Bruch ab: 7.",
                        ),
                    },
                    { label: "44 7", correct: true },
                    {
                        label: L(
                            "It does not compile: `as` cannot shrink numbers",
                            "Es kompiliert nicht: `as` kann Zahlen nicht verkleinern",
                        ),
                        why: L(
                            "`as` is exactly the tool for that, at your own risk.",
                            "`as` ist genau das Werkzeug dafür, auf eigenes Risiko.",
                        ),
                    },
                ],
                hint: L(
                    "`as` never rounds, and between integers it does not clamp. For the `u8`, think of what is left after 256. For the float, the decimals are cut off.",
                    "`as` rundet nie, und zwischen Ganzzahlen begrenzt es nicht. Überlege beim `u8`, was nach 256 übrig bleibt. Bei der Kommazahl fallen die Nachkommastellen weg.",
                ),
                explain: L(
                    "300 does not fit into a `u8`; `as` keeps the low 8 bits: 300 − 256 = 44. Float to integer cuts off the fraction: 7. Use `u8::try_from(x)` when you want to notice that a value does not fit.",
                    "300 passt nicht in ein `u8`; `as` behält die unteren 8 Bit: 300 − 256 = 44. Von Kommazahl zu Ganzzahl wird der Bruch abgeschnitten: 7. Mit `u8::try_from(x)` merkst du, wenn ein Wert nicht passt.",
                ),
            },
            {
                id: "t5",
                kind: "lines",
                prompt: L("Which line fails to compile?", "Welche Zeile lässt sich nicht kompilieren?"),
                code: code(r`
fn main() {
    let numbers = [1, 2, 3];
    let first: u8 = numbers[0];
    let total: i32 = first + 1;
    println!("{total}");
}`),
                answer: [4],
                error: code(r`
error[E0308]: mismatched types
 --> src/main.rs:4:22
  |
4 |     let total: i32 = first + 1;
  |                ---   ^^^^^^^^^ expected §i32§, found §u8§
  |                |
  |                expected due to this
  |
help: you can convert a §u8§ to an §i32§
  |
4 |     let total: i32 = (first + 1).into();
  |                      +         ++++++++`),
                wrong: {
                    3: L(
                        "Line 3 works: the literals in the array have no fixed type yet, so they become `u8`.",
                        "Zeile 3 funktioniert: Die Literale im Array haben noch keinen festen Typ und werden deshalb zu `u8`.",
                    ),
                },
                hint: L(
                    "Follow the types: what type is `first`, and what type is `total` supposed to be?",
                    "Verfolge die Typen: Welchen Typ hat `first`, und welchen soll `total` haben?",
                ),
                explain: L(
                    "Line 3 makes the whole array `[u8; 3]`, so `first + 1` is a `u8`, and a `u8` is not an `i32`. The fix is `i32::from(first) + 1`.",
                    "Zeile 3 macht das ganze Array zu `[u8; 3]`, also ist `first + 1` ein `u8`, und ein `u8` ist kein `i32`. Die Lösung ist `i32::from(first) + 1`.",
                ),
            },
        ],
    },
    {
        id: "functions",
        title: L("Functions and expressions", "Funktionen und Ausdrücke"),
        summary: L(
            "Parameters, return values and the missing semicolon",
            "Parameter, Rückgabewerte und das fehlende Semikolon",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    'Parameters always carry a type; a return type follows `->`. Rust is **expression-based**: almost everything has a value, and the last expression of a block, **without** a semicolon, is the block\'s value. A `;` turns an expression into a statement whose value is `()` (the unit type, "nothing").',
                    "Parameter tragen immer einen Typ; der Rückgabetyp folgt nach `->`. Rust ist **ausdrucksbasiert**: Fast alles hat einen Wert, und der letzte Ausdruck eines Blocks **ohne** Semikolon ist der Wert des Blocks. Ein `;` macht aus einem Ausdruck eine Anweisung mit dem Wert `()` (dem Unit-Typ, „nichts“).",
                ),
            },
            {
                type: "code",
                play: true,
                code: program`
fn add(a: i32, b: i32) -> i32 {
    a + b // ${L("no semicolon: this is the return value", "kein Semikolon: das ist der Rückgabewert")}
}

fn main() {
    let y = {
        let x = 3;
        x + 1
    };
    println!("{} {}", add(2, 3), y);
}`,
                output: "5 4",
            },
            {
                type: "note",
                tone: "warn",
                text: L(
                    'The classic beginner error: `a + b;` with a semicolon makes the function return `()`, and the compiler says "expected `i32`, found `()`".',
                    "Der klassische Anfängerfehler: `a + b;` mit Semikolon lässt die Funktion `()` zurückgeben, und der Compiler sagt „expected `i32`, found `()`“.",
                ),
            },
        ],
        tasks: [
            {
                id: "t1",
                kind: "choice",
                variant: "output",
                mono: true,
                prompt: L("What does this program print?", "Was gibt dieses Programm aus?"),
                code: code(r`
fn double(n: i32) -> i32 {
    n * 2
}

fn main() {
    let x = double(4);
    println!("{}", double(x));
}`),
                options: [
                    { label: "8", why: L("`double` is applied twice.", "`double` wird zweimal angewendet.") },
                    { label: "16", correct: true },
                    {
                        label: "4",
                        why: L("That is the argument of the first call.", "Das ist das Argument des ersten Aufrufs."),
                    },
                    {
                        label: L("It does not compile", "Es kompiliert nicht"),
                        why: L(
                            "The tail expression `n * 2` is the return value.",
                            "Der Ausdruck `n * 2` am Ende ist der Rückgabewert.",
                        ),
                    },
                ],
                hint: L(
                    "`double` runs twice: once for `x`, once more inside `println!`.",
                    "`double` läuft zweimal: einmal für `x`, einmal in `println!`.",
                ),
                explain: L(
                    "`double(4)` is 8, and `double(8)` is 16. The body has no `return` and no semicolon: its last expression is the result.",
                    "`double(4)` ist 8 und `double(8)` ist 16. Der Rumpf hat weder `return` noch Semikolon: Sein letzter Ausdruck ist das Ergebnis.",
                ),
            },
            {
                id: "t2",
                kind: "fix",
                prompt: L(
                    "Replace line 2 so the program compiles.",
                    "Ersetze Zeile 2, sodass das Programm kompiliert.",
                ),
                code: code(r`
fn square(n: i32) -> i32 {
    n * n;
}

fn main() {
    println!("{}", square(3));
}`),
                error: code(r`
error[E0308]: mismatched types
 --> src/main.rs:1:22
  |
1 | fn square(n: i32) -> i32 {
  |    ------            ^^^ expected §i32§, found §()§
  |    |
  |    implicitly returns §()§ as its body has no tail or §return§ expression
2 |     n * n;
  |          - help: remove this semicolon to return this value`),
                target: [2, 2],
                options: [
                    {
                        code: "    return;",
                        message: code(r`
error[E0069]: §return;§ in a function whose return type is not §()§
 --> src/main.rs:2:5
  |
1 | fn square(n: i32) -> i32 {
  |                      --- expected §i32§ because of this return type
2 |     return;
  |     ^^^^^^ return type is not §()§`),
                    },
                    { code: "    n * n", ok: true },
                    {
                        code: "    let result = n * n;",
                        message: code(r`
error[E0308]: mismatched types
 --> src/main.rs:1:22
  |
1 | fn square(n: i32) -> i32 {
  |    ------            ^^^ expected §i32§, found §()§
  |    |
  |    implicitly returns §()§ as its body has no tail or §return§ expression`),
                    },
                ],
                hint: L(
                    "The last line of a function is its return value, but only as an expression. What turns an expression into a statement?",
                    "Die letzte Zeile einer Funktion ist ihr Rückgabewert, aber nur als Ausdruck. Was macht aus einem Ausdruck eine Anweisung?",
                ),
                explain: L(
                    "Without the semicolon `n * n` is the block's value and so the return value. With it, the body ends in a statement and returns `()`.",
                    "Ohne Semikolon ist `n * n` der Wert des Blocks und damit der Rückgabewert. Mit Semikolon endet der Rumpf in einer Anweisung und gibt `()` zurück.",
                ),
            },
            {
                id: "t3",
                kind: "blank",
                prompt: L("Add the return type arrow.", "Setze den Pfeil des Rückgabetyps ein."),
                code: code(r`
fn add(a: i32, b: i32) __1__ i32 {
    a + b
}

fn main() {
    println!("{}", add(2, 3));
}`),
                blanks: [{ accept: ["->"], choices: ["->", "=>", ":", "::"] }],
                wrong: {
                    "=>": L(
                        "`=>` separates pattern and code in a `match` arm.",
                        "`=>` trennt in einem `match`-Zweig Muster und Code.",
                    ),
                    ":": L(
                        "`:` gives a parameter or a variable its type, not a function its return type.",
                        "`:` gibt einem Parameter oder einer Variable den Typ, nicht einer Funktion den Rückgabetyp.",
                    ),
                    "::": L("`::` is a path, as in `String::from`.", "`::` ist ein Pfad, wie in `String::from`."),
                },
                hint: L(
                    "One of these arrows belongs to `match`, the other to return types.",
                    "Einer dieser Pfeile gehört zu `match`, der andere zu Rückgabetypen.",
                ),
                explain: L(
                    "`->` separates the parameter list from the return type. `=>` belongs to `match`, `:` to type annotations.",
                    "`->` trennt die Parameterliste vom Rückgabetyp. `=>` gehört zu `match`, `:` zu Typangaben.",
                ),
            },
            {
                id: "t4",
                kind: "choice",
                variant: "concept",
                mono: true,
                prompt: L(
                    "Which of these is an expression, with a value of its own?",
                    "Welches davon ist ein Ausdruck mit eigenem Wert?",
                ),
                options: [
                    {
                        label: "let x = 5;",
                        why: L(
                            "A `let` is a statement; it has no value.",
                            "Ein `let` ist eine Anweisung; es hat keinen Wert.",
                        ),
                    },
                    {
                        label: "x + 1;",
                        why: L(
                            "The semicolon turns the expression into a statement.",
                            "Das Semikolon macht den Ausdruck zur Anweisung.",
                        ),
                    },
                    { label: "x + 1", correct: true },
                    {
                        label: "fn f() {}",
                        why: L(
                            "An item (a function definition), not an expression.",
                            "Ein Element (eine Funktionsdefinition), kein Ausdruck.",
                        ),
                    },
                ],
                hint: L("A semicolon at the end throws the value away.", "Ein Semikolon am Ende wirft den Wert weg."),
                explain: L(
                    "`x + 1` has a value. Adding `;` throws the value away and makes it a statement of type `()`. That is exactly why the last line of a function body decides what it returns.",
                    "`x + 1` hat einen Wert. Mit `;` wird der Wert verworfen und daraus eine Anweisung vom Typ `()`. Genau deshalb entscheidet die letzte Zeile eines Funktionsrumpfs, was zurückgegeben wird.",
                ),
            },
            {
                id: "t5",
                kind: "choice",
                variant: "output",
                mono: true,
                prompt: L("What does this program print?", "Was gibt dieses Programm aus?"),
                code: code(r`
fn main() {
    let y = {
        let x = 3;
        x + 1
    };
    let z = if y > 3 { y * 10 } else { 0 };
    println!("{y} {z}");
}`),
                options: [
                    {
                        label: "3 30",
                        why: L("The block's value is `x + 1`, not `x`.", "Der Wert des Blocks ist `x + 1`, nicht `x`."),
                    },
                    {
                        label: "4 0",
                        why: L(
                            "`y > 3` is true for 4, so the first branch is taken.",
                            "`y > 3` gilt für 4, also wird der erste Zweig genommen.",
                        ),
                    },
                    { label: "4 40", correct: true },
                    {
                        label: L(
                            "It does not compile: a block has no value",
                            "Es kompiliert nicht: Ein Block hat keinen Wert",
                        ),
                        why: L(
                            "In Rust a block, and `if`, are expressions.",
                            "In Rust sind ein Block und auch `if` Ausdrücke.",
                        ),
                    },
                ],
                hint: L(
                    "A block has the value of its last line without a semicolon. `if` is an expression too.",
                    "Ein Block hat den Wert seiner letzten Zeile ohne Semikolon. Auch `if` ist ein Ausdruck.",
                ),
                explain: L(
                    "The block evaluates to `x + 1` = 4, and `if` is an expression too: it yields 40. Both branches of an `if` that is used as a value must have the same type.",
                    "Der Block ergibt `x + 1` = 4, und auch `if` ist ein Ausdruck: Es liefert 40. Beide Zweige eines `if`, das als Wert genutzt wird, müssen denselben Typ haben.",
                ),
            },
        ],
    },
];
