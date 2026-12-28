import { code, L, r } from "./build";
import type { Level } from "./types";

/** Beginner, part three: crates and Cargo.toml. */
export const BEGINNER_THIRD: readonly Level[] = [
    {
        id: "cargo-crates",
        title: L("Cargo.toml and crates", "Cargo.toml und Crates"),
        summary: L(
            "Dependencies, versions, features and `cargo add`",
            "Abhängigkeiten, Versionen, Features und `cargo add`",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "A **crate** is what Rust compiles in one go: a program (it has `fn main`, usually in `src/main.rs`) or a library other code uses (`src/lib.rs`). Public libraries are published on **crates.io**. The file `Cargo.toml` describes your project: `[package]` holds its name, version and Rust **edition**, and `[dependencies]` lists the crates it needs, one per line.",
                    "Eine **Crate** ist das, was Rust in einem Durchgang kompiliert: ein Programm (mit `fn main`, meist in `src/main.rs`) oder eine Bibliothek, die anderer Code benutzt (`src/lib.rs`). Öffentliche Bibliotheken werden auf **crates.io** veröffentlicht. Die Datei `Cargo.toml` beschreibt dein Projekt: `[package]` enthält Name, Version und Rust-**Edition**, und `[dependencies]` listet die benötigten Crates auf, eine pro Zeile.",
                ),
            },
            {
                type: "code",
                code: code(r`
[package]
name = "hello"
version = "0.1.0"
edition = "2024"

[dependencies]
rand = "0.10"
serde = { version = "1.0.200", features = ["derive"] }`),
                caption: L(
                    "A plain version, or a table in `{ }` when you also want **features**: parts of a crate that are switched off until you ask for them.",
                    "Eine bloße Version, oder eine Tabelle in `{ }`, wenn du auch **Features** willst: Teile einer Crate, die ausgeschaltet sind, bis du sie anforderst.",
                ),
            },
            {
                type: "text",
                text: L(
                    'A version has three numbers, `major.minor.patch`. `"1.0.200"` means **at least** 1.0.200 and **below** 2.0.0, because a new major number may break your code. Before 1.0 the middle number plays that role: `"0.10"` allows 0.10.x, not 0.11. The exact versions that were chosen are written to `Cargo.lock`, so every build uses the same ones until you run `cargo update`.',
                    'Eine Version hat drei Zahlen, `major.minor.patch`. `"1.0.200"` heißt **mindestens** 1.0.200 und **unter** 2.0.0, denn eine neue Major-Zahl darf deinen Code brechen. Vor 1.0 spielt die mittlere Zahl diese Rolle: `"0.10"` erlaubt 0.10.x, nicht 0.11. Die genau gewählten Versionen stehen in `Cargo.lock`, sodass jeder Build dieselben nutzt, bis du `cargo update` ausführst.',
                ),
            },
            {
                type: "text",
                text: L(
                    "You rarely type these lines by hand: `cargo add rand` writes the newest version into `[dependencies]`, `cargo add serde --features derive` switches a feature on, and `cargo remove rand` takes it out again. (`cargo install` is something else: it installs a finished program on your computer.) In code you name the crate first: `rand::random()`, or `use serde::Serialize;`, which brings the name into the file so that `Serialize` is enough afterwards. A `-` in a crate name becomes `_` in code.",
                    "Diese Zeilen tippst du selten selbst: `cargo add rand` schreibt die neueste Version in `[dependencies]`, `cargo add serde --features derive` schaltet ein Feature ein, und `cargo remove rand` nimmt die Crate wieder heraus. (`cargo install` ist etwas anderes: Es installiert ein fertiges Programm auf deinem Rechner.) Im Code nennst du zuerst die Crate: `rand::random()`, oder `use serde::Serialize;`, was den Namen in die Datei holt, sodass danach `Serialize` reicht. Aus einem `-` im Crate-Namen wird im Code ein `_`.",
                ),
            },
            {
                type: "note",
                tone: "tip",
                text: L(
                    "Crates used only by tests and examples go under `[dev-dependencies]` (`cargo add --dev`). They are not part of your finished program.",
                    "Crates, die nur Tests und Beispiele brauchen, kommen unter `[dev-dependencies]` (`cargo add --dev`). Sie gehören nicht zum fertigen Programm.",
                ),
            },
        ],
        tasks: [
            {
                id: "t1",
                kind: "choice",
                variant: "concept",
                prompt: L(
                    'Which version may Cargo use for `serde = "1.0.200"`?',
                    'Welche Version darf Cargo für `serde = "1.0.200"` verwenden?',
                ),
                options: [
                    {
                        label: L("Only 1.0.200", "Nur 1.0.200"),
                        why: L(
                            'A bare version is a lower bound, not an exact one; `"=1.0.200"` would be exact.',
                            'Eine bloße Version ist eine Untergrenze, keine exakte Angabe; exakt wäre `"=1.0.200"`.',
                        ),
                    },
                    {
                        label: L("1.0.200 or any newer 1.x", "1.0.200 oder jede neuere 1.x"),
                        correct: true,
                    },
                    {
                        label: L("Any version from 1.0.200 up, 2.0 included", "Jede Version ab 1.0.200, auch 2.0"),
                        why: L(
                            "A new major number may break code, so Cargo never crosses it on its own.",
                            "Eine neue Major-Zahl darf Code brechen, deshalb überschreitet Cargo sie nie von selbst.",
                        ),
                    },
                    {
                        label: L("Any 1.x, older ones too", "Jede 1.x, auch ältere"),
                        why: L(
                            "The number you wrote is the oldest version allowed.",
                            "Die Zahl, die du geschrieben hast, ist die älteste erlaubte Version.",
                        ),
                    },
                ],
                hint: L(
                    "The number you write is a minimum. Which of the three numbers must stay the same?",
                    "Die Zahl, die du schreibst, ist ein Minimum. Welche der drei Zahlen muss gleich bleiben?",
                ),
                explain: L(
                    'A version written like this accepts everything compatible: at least 1.0.200 and below 2.0.0. For a `0.x` crate, `"0.10"` stays below 0.11.',
                    'Eine so geschriebene Version nimmt alles Kompatible: mindestens 1.0.200 und unter 2.0.0. Bei einer `0.x`-Crate bleibt `"0.10"` unter 0.11.',
                ),
            },
            {
                id: "t2",
                kind: "lines",
                prompt: L("Which line does Cargo reject?", "Welche Zeile lehnt Cargo ab?"),
                code: code(r`
[package]
name = "hello"
version = "0.1.0"
edition = "2024"

[dependencies]
rand = 0.10`),
                answer: [7],
                error: code(r`
error: invalid type: floating point §0.1§, expected a version string like "0.9.8" or a detailed dependency like { version = "0.9.8" }
 --> Cargo.toml:7:8
  |
7 | rand = 0.10
  |        ^^^^`),
                wrong: {
                    3: L(
                        "The package's own version is a string with three numbers: that is right.",
                        "Die Version des Pakets selbst ist ein String mit drei Zahlen: Das stimmt so.",
                    ),
                    4: L("`2024` is a real edition.", "`2024` ist eine echte Edition."),
                },
                hint: L(
                    "Compare how the two versions in the file are written.",
                    "Vergleiche, wie die beiden Versionen in der Datei geschrieben sind.",
                ),
                explain: L(
                    'A version is text and needs quotes: `rand = "0.10"`. Without them TOML reads a decimal number, in which `0.10` is the same as `0.1`.',
                    'Eine Version ist Text und braucht Anführungszeichen: `rand = "0.10"`. Ohne sie liest TOML eine Kommazahl, und darin ist `0.10` dasselbe wie `0.1`.',
                ),
            },
            {
                id: "t3",
                kind: "fix",
                prompt: L(
                    "`main.rs` has `use serde::Serialize;` and `#[derive(Serialize)]`, but the derive macro is not found. Which line 7 of `Cargo.toml` fixes it?",
                    "In `main.rs` stehen `use serde::Serialize;` und `#[derive(Serialize)]`, aber das Derive-Makro wird nicht gefunden. Welche Zeile 7 der `Cargo.toml` behebt das?",
                ),
                code: code(r`
[package]
name = "hello"
version = "0.1.0"
edition = "2024"

[dependencies]
serde = "1"`),
                error: code(r`
error: cannot find derive macro §Serialize§ in this scope
 --> src/main.rs:3:10
  |
3 | #[derive(Serialize)]
  |          ^^^^^^^^^
  |
note: §Serialize§ is a trait, not a derive macro`),
                target: [7, 7],
                options: [
                    {
                        code: `serde = "2"`,
                        message: code(r`
error: failed to select a version for the requirement §serde = "^2"§
candidate versions found which didn't match: 1.0.230, 1.0.228, 1.0.227, ...
location searched: crates.io index`),
                    },
                    {
                        code: `serde = ["derive"]`,
                        message: code(r`
error: invalid type: sequence, expected a version string like "0.9.8" or a detailed dependency like { version = "0.9.8" }
 --> Cargo.toml:7:9
  |
7 | serde = ["derive"]
  |         ^^^^^^^^^^`),
                    },
                    { code: `serde = { version = "1", features = ["derive"] }`, ok: true },
                    {
                        code: `serde = { version = "1", derive = true }`,
                        message: code(r`
warning: Cargo.toml: unused manifest key: dependencies.serde.derive

error: cannot find derive macro §Serialize§ in this scope
 --> src/main.rs:3:10`),
                    },
                ],
                hint: L(
                    "The derive macro of `serde` is an optional part of the crate. How is such a part switched on?",
                    "Das Derive-Makro von `serde` ist ein optionaler Teil der Crate. Wie schaltet man so einen Teil ein?",
                ),
                explain: L(
                    "`serde` ships its derive macros behind the feature `derive`. A dependency with features is written as a table with `version` and `features`, or added with `cargo add serde --features derive`.",
                    "`serde` liefert seine Derive-Makros hinter dem Feature `derive`. Eine Abhängigkeit mit Features schreibt man als Tabelle mit `version` und `features` oder fügt sie mit `cargo add serde --features derive` hinzu.",
                ),
            },
            {
                id: "t4",
                kind: "choice",
                variant: "compile",
                prompt: L(
                    "The `[dependencies]` section of this project is empty. Does it compile?",
                    "Der Abschnitt `[dependencies]` dieses Projekts ist leer. Kompiliert es?",
                ),
                code: code(r`
fn main() {
    let n: u32 = rand::random();
    println!("{n}");
}`),
                result: "error",
                options: [
                    {
                        label: L("Yes, `rand` is part of Rust", "Ja, `rand` gehört zu Rust"),
                        why: L(
                            "The standard library has no random numbers; `rand` is a crate from crates.io.",
                            "Die Standardbibliothek hat keine Zufallszahlen; `rand` ist eine Crate von crates.io.",
                        ),
                    },
                    {
                        label: L("Yes, Cargo downloads it on the fly", "Ja, Cargo lädt sie nebenbei herunter"),
                        why: L(
                            "Cargo only downloads what `Cargo.toml` lists.",
                            "Cargo lädt nur herunter, was in `Cargo.toml` steht.",
                        ),
                    },
                    {
                        label: L("No: `rand` is not a dependency", "Nein: `rand` ist keine Abhängigkeit"),
                        correct: true,
                    },
                    {
                        label: L("No: it needs `use rand;` first", "Nein: Es braucht zuerst `use rand;`"),
                        why: L(
                            "A full path such as `rand::random` needs no `use`. The crate itself is missing.",
                            "Ein voller Pfad wie `rand::random` braucht kein `use`. Die Crate selbst fehlt.",
                        ),
                    },
                ],
                hint: L(
                    "Where does the compiler learn which crates this project may use?",
                    "Woher weiß der Compiler, welche Crates dieses Projekt benutzen darf?",
                ),
                explain: L(
                    "The compiler reports `E0433`, it cannot find a crate called `rand`, and suggests `cargo add rand`. Only crates listed in `Cargo.toml` (and the standard library) exist for your code.",
                    "Der Compiler meldet `E0433`, er findet keine Crate namens `rand`, und schlägt `cargo add rand` vor. Für deinen Code gibt es nur die Crates aus `Cargo.toml` (und die Standardbibliothek).",
                ),
            },
            {
                id: "t5",
                kind: "blank",
                prompt: L(
                    "Add the crate `rand` to the project's dependencies.",
                    "Füge die Crate `rand` zu den Abhängigkeiten des Projekts hinzu.",
                ),
                code: "$ cargo __1__ rand",
                blanks: [{ accept: ["add"], choices: ["add", "install", "new", "update"] }],
                wrong: {
                    install: L(
                        "`cargo install` installs a program on your computer; it does not touch `Cargo.toml`.",
                        "`cargo install` installiert ein Programm auf deinem Rechner; `Cargo.toml` bleibt unverändert.",
                    ),
                    new: L("`cargo new` creates a new project.", "`cargo new` legt ein neues Projekt an."),
                    update: L(
                        "`cargo update` moves the versions in `Cargo.lock` forward; it adds no crate.",
                        "`cargo update` hebt die Versionen in `Cargo.lock` an; es fügt keine Crate hinzu.",
                    ),
                },
                hint: L(
                    "The command is named after what you want to do with the dependency.",
                    "Der Befehl heißt nach dem, was du mit der Abhängigkeit tun willst.",
                ),
                explain: L(
                    "`cargo add rand` looks up the newest version on crates.io and writes it into `[dependencies]`. The next build downloads and compiles it.",
                    "`cargo add rand` schlägt die neueste Version auf crates.io nach und trägt sie in `[dependencies]` ein. Der nächste Build lädt und kompiliert sie.",
                ),
            },
        ],
    },
];

/** Advanced, part three: the patterns `match` and its relatives understand. */
export const ADVANCED_THIRD: readonly Level[] = [
    {
        id: "patterns",
        title: L("Patterns: guards, bindings and let-else", "Muster: Guards, Bindungen und let-else"),
        summary: L(
            "Destructuring, `|`, ranges, `@`, `if let`, `while let`, `let else`",
            "Destrukturieren, `|`, Bereiche, `@`, `if let`, `while let`, `let else`",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "A **pattern** describes the shape of a value and names its parts. `match` tries the arms from top to bottom and runs the first that fits. An arm can combine alternatives (`1 | 2`), ranges (`13..=19`), a **guard** (`x if x > 0`) and a **binding** that keeps the value that matched (`n @ 1..=9`). `match` must be **exhaustive**: every possible value needs an arm, and the compiler checks it.",
                    "Ein **Muster** beschreibt die Form eines Werts und benennt seine Teile. `match` probiert die Zweige von oben nach unten und führt den ersten aus, der passt. Ein Zweig kann Alternativen (`1 | 2`), Bereiche (`13..=19`), einen **Guard** (`x if x > 0`) und eine **Bindung** kombinieren, die den passenden Wert behält (`n @ 1..=9`). `match` muss **erschöpfend** sein: Jeder mögliche Wert braucht einen Zweig, und der Compiler prüft das.",
                ),
            },
            {
                type: "code",
                play: true,
                code: code(r`
struct Point { x: i32, y: i32 }

fn main() {
    let p = Point { x: 0, y: 7 };
    match p {
        Point { x: 0, y } => println!("on the y axis at {y}"),
        Point { x, y: 0 } => println!("on the x axis at {x}"),
        Point { x, y } => println!("at {x}, {y}"),
    }

    let input = "42";
    let Ok(n) = input.parse::<i32>() else {
        println!("not a number");
        return;
    };
    println!("{n}");
}`),
                output: "on the y axis at 7\n42",
            },
            {
                type: "text",
                text: L(
                    "When one case is enough, use `if let` (one pattern, optional `else`) or `while let` (loop as long as it matches). `let … else` binds on success; when the pattern does not match, its `else` block **must leave** the surrounding code (return, break, panic): handy for early returns. `matches!(value, pattern)` gives a plain `bool`.",
                    "Reicht ein Fall, nimm `if let` (ein Muster, optional `else`) oder `while let` (Schleife, solange es passt). `let … else` bindet bei Erfolg; passt das Muster nicht, **muss der `else`-Block abbrechen** (return, break, panic): praktisch für frühe Rückgaben. `matches!(wert, muster)` liefert einen einfachen `bool`.",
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
fn main() {
    let n = 7;
    let s = match n {
        0 => "zero",
        x if x % 2 == 0 => "even",
        1..=9 => "small odd",
        _ => "big odd",
    };
    println!("{s}");
}`),
                options: [
                    {
                        label: "even",
                        why: L(
                            "7 % 2 is 1, so the guard is false and this arm is skipped.",
                            "7 % 2 ist 1, der Guard ist also falsch und dieser Zweig wird übersprungen.",
                        ),
                    },
                    { label: "small odd", correct: true },
                    {
                        label: "big odd",
                        why: L(
                            "`_` only catches what no earlier arm matched, and `1..=9` matches 7.",
                            "`_` fängt nur ab, was kein früherer Zweig traf, und `1..=9` trifft 7.",
                        ),
                    },
                    {
                        label: "zero",
                        why: L("7 is not 0.", "7 ist nicht 0."),
                    },
                ],
                hint: L(
                    "Arms are tried from top to bottom. The first one that matches wins.",
                    "Die Zweige werden von oben nach unten geprüft. Der erste passende gewinnt.",
                ),
                explain: L(
                    "Arms are tried in order. `0` does not fit, the guard `x % 2 == 0` is false for 7, and `1..=9` fits.",
                    "Die Zweige werden der Reihe nach probiert. `0` passt nicht, der Guard `x % 2 == 0` ist für 7 falsch, und `1..=9` passt.",
                ),
            },
            {
                id: "t2",
                kind: "lines",
                prompt: L("Which line does the compiler reject?", "Welche Zeile lehnt der Compiler ab?"),
                code: code(r`
enum Light { Red, Yellow, Green }
fn name(l: Light) -> &'static str {
    match l {
        Light::Red => "stop",
        Light::Green => "go",
    }
}
fn main() {
    println!("{}", name(Light::Red));
}`),
                answer: [3],
                error: code(r`
error[E0004]: non-exhaustive patterns: §Light::Yellow§ not covered
 --> src/main.rs:3:11
  |
3 |     match l {
  |           ^ pattern §Light::Yellow§ not covered
  |
note: §Light§ defined here
 --> src/main.rs:1:6
  |
1 | enum Light { Red, Yellow, Green }
  |      ^^^^^        ------ not covered
  = note: the matched value is of type §Light§
help: ensure that all possible cases are being handled by adding a match arm with a wildcard pattern or an explicit pattern as shown
  |
5 ~         Light::Green => "go",
6 ~         Light::Yellow => todo!(),`),
                wrong: {
                    1: L("The enum is declared correctly.", "Das Enum ist korrekt deklariert."),
                    5: L(
                        "This arm is fine. One is missing, and the compiler reports that at the `match`.",
                        "Dieser Zweig ist in Ordnung. Es fehlt einer, und das meldet der Compiler am `match`.",
                    ),
                },
                hint: L(
                    "Count the variants of `Light`, then the arms.",
                    "Zähle die Varianten von `Light` und dann die Zweige.",
                ),
                explain: L(
                    "`match` must cover every variant. Add an arm for `Light::Yellow`, or a `_` arm. Prefer the explicit arm: when someone adds a variant later, the compiler points at every `match` that needs a decision.",
                    "`match` muss jede Variante abdecken. Füge einen Zweig für `Light::Yellow` oder einen `_`-Zweig hinzu. Der ausdrückliche Zweig ist besser: Wenn später jemand eine Variante ergänzt, zeigt der Compiler auf jedes `match`, das eine Entscheidung braucht.",
                ),
            },
            {
                id: "t3",
                kind: "fix",
                prompt: L(
                    "Replace line 2 so the function compiles and returns 0 for text that is not a number.",
                    "Ersetze Zeile 2, sodass die Funktion kompiliert und für Text, der keine Zahl ist, 0 zurückgibt.",
                ),
                code: code(r`
fn parse(s: &str) -> i32 {
    let Ok(n) = s.parse::<i32>();
    n
}
fn main() {
    println!("{}", parse("42"));
}`),
                error: code(r`
error[E0005]: refutable pattern in local binding
 --> src/main.rs:2:9
  |
2 |     let Ok(n) = s.parse::<i32>();
  |         ^^^^^ pattern §Err(_)§ not covered
  |
  = note: §let§ bindings require an "irrefutable pattern", like a §struct§ or an §enum§ with only one variant
  = note: the matched value is of type §Result<i32, ParseIntError>§
help: you might want to use §let...else§ to handle the variant that isn't matched
  |
2 |     let Ok(n) = s.parse::<i32>() else { todo!() };
  |                                  ++++++++++++++++`),
                target: [2, 2],
                options: [
                    {
                        code: `    let Ok(n) = s.parse::<i32>() else { println!("bad") };`,
                        why: L(
                            "The `else` block must leave the surrounding code (`return`, `panic!` or, in a loop, `break`). A bare `println!` would fall through with no `n`.",
                            "Der `else`-Block muss den umgebenden Code verlassen (`return`, `panic!` oder in einer Schleife `break`). Ein einfaches `println!` liefe ohne `n` weiter.",
                        ),
                    },
                    { code: `    let Ok(n) = s.parse::<i32>() else { return 0 };`, ok: true },
                    {
                        code: `    let Some(n) = s.parse::<i32>().ok();`,
                        why: L(
                            "`Some(n)` is just as refutable: `None` is not covered. `let` needs an `else`, or use `match`.",
                            "`Some(n)` ist genauso widerlegbar: `None` ist nicht abgedeckt. `let` braucht ein `else`, oder nimm `match`.",
                        ),
                    },
                ],
                hint: L(
                    "`Ok(n)` does not cover every case. `let` needs to know what happens with an `Err`.",
                    "`Ok(n)` deckt nicht jeden Fall ab. `let` muss wissen, was bei einem `Err` passiert.",
                ),
                explain: L(
                    "`Ok(n)` can fail to match, so a plain `let` is not enough. `let … else` handles the other case, and its `else` must diverge: here `return 0`.",
                    "`Ok(n)` kann scheitern, ein einfaches `let` genügt also nicht. `let … else` behandelt den anderen Fall, und sein `else` muss abbrechen: hier `return 0`.",
                ),
            },
            {
                id: "t4",
                kind: "blank",
                prompt: L(
                    "Make the loop print 3, 2 and 1 and then stop.",
                    "Lass die Schleife 3, 2 und 1 ausgeben und dann aufhören.",
                ),
                code: code(r`
fn main() {
    let mut stack = vec![1, 2, 3];
    __1__ Some(top) = stack.pop() {
        println!("{top}");
    }
}`),
                blanks: [{ accept: ["while let"], choices: ["while let", "if let", "for", "loop let"] }],
                wrong: {
                    "if let": L(
                        "`if let` runs the block once at most. It would print only 3.",
                        "`if let` führt den Block höchstens einmal aus. Es würde nur 3 ausgeben.",
                    ),
                    for: L(
                        "`for` needs `in` and an iterator, not a pattern with `=`.",
                        "`for` braucht `in` und einen Iterator, kein Muster mit `=`.",
                    ),
                    "loop let": L("`loop let` does not exist in Rust.", "`loop let` gibt es in Rust nicht."),
                },
                hint: L(
                    "`pop` returns `Some(x)` until the vector is empty, then `None`. The loop should run as long as the pattern matches.",
                    "`pop` liefert `Some(x)`, bis der Vektor leer ist, dann `None`. Die Schleife soll laufen, solange das Muster passt.",
                ),
                explain: L(
                    "`while let` repeats as long as the pattern matches. `pop` returns `None` when the vector is empty, which ends the loop. `if let` would run once.",
                    "`while let` wiederholt, solange das Muster passt. `pop` liefert `None`, wenn der Vektor leer ist, und das beendet die Schleife. `if let` liefe nur einmal.",
                ),
            },
            {
                id: "t5",
                kind: "choice",
                variant: "output",
                mono: true,
                prompt: L(
                    "What does this program print, line by line?",
                    "Was gibt dieses Programm aus, Zeile für Zeile?",
                ),
                code: code(r`
fn main() {
    let ages = [3, 15, 42, 70];
    for a in ages {
        let label = match a {
            0..=12 => "child",
            n @ 13..=19 if n % 2 == 1 => "odd teen",
            13..=19 => "teen",
            20..=64 => "adult",
            _ => "senior",
        };
        println!("{label}");
    }
}`),
                options: [
                    {
                        label: "child\nteen\nadult\nsenior",
                        why: L(
                            "15 is odd, so the guarded `n @ 13..=19` arm comes first.",
                            "15 ist ungerade, der Zweig `n @ 13..=19` mit Guard kommt also zuerst.",
                        ),
                    },
                    { label: "child\nodd teen\nadult\nsenior", correct: true },
                    {
                        label: "child\nodd teen\nadult\nadult",
                        why: L(
                            "70 is outside `20..=64`, so it reaches `_`.",
                            "70 liegt außerhalb von `20..=64` und landet bei `_`.",
                        ),
                    },
                    {
                        label: "child\nteen\nteen\nsenior",
                        why: L(
                            "42 is not in `13..=19`; it is an adult.",
                            "42 liegt nicht in `13..=19`; es ist erwachsen.",
                        ),
                    },
                ],
                hint: L(
                    "For 15 the guard `n % 2 == 1` decides whether the first teen arm matches.",
                    "Bei 15 entscheidet der Guard `n % 2 == 1`, ob der erste Teen-Zweig passt.",
                ),
                explain: L(
                    "3 is a child. 15 is in `13..=19` and odd, so `n @ …` with its guard wins over the plain teen arm. 42 is an adult. 70 reaches `_`.",
                    "3 ist ein Kind. 15 liegt in `13..=19` und ist ungerade, also gewinnt `n @ …` mit Guard vor dem einfachen Teen-Zweig. 42 ist erwachsen. 70 erreicht `_`.",
                ),
            },
        ],
    },
];

/** Pro, part three: writing your own iterator. */
export const PRO_THIRD: readonly Level[] = [
    {
        id: "custom-iterators",
        title: L("Your own iterators", "Eigene Iteratoren"),
        summary: L(
            "`impl Iterator`, `type Item` and the methods you get for free",
            "`impl Iterator`, `type Item` und die Methoden, die du gratis bekommst",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "The `Iterator` trait needs two things from you: an **associated type** `Item` (what the iterator yields) and a method `next(&mut self) -> Option<Self::Item>` that returns the next item, or `None` when it is done. Everything else (`map`, `filter`, `take`, `sum`, `collect`, …) is a **provided method** built on `next`, so a type that implements `next` gets all of them. The iterator keeps its state in itself, which is why `next` takes `&mut self`.",
                    "Der Trait `Iterator` verlangt von dir zwei Dinge: einen **zugehörigen Typ** `Item` (was der Iterator liefert) und eine Methode `next(&mut self) -> Option<Self::Item>`, die das nächste Element liefert oder `None`, wenn Schluss ist. Alles andere (`map`, `filter`, `take`, `sum`, `collect`, …) sind **mitgelieferte Methoden** auf Basis von `next`; ein Typ mit `next` bekommt sie alle. Der Iterator hält seinen Zustand in sich selbst, deshalb nimmt `next` `&mut self`.",
                ),
            },
            {
                type: "code",
                play: true,
                code: code(r`
struct Countdown(u32);

impl Iterator for Countdown {
    type Item = u32;

    fn next(&mut self) -> Option<u32> {
        if self.0 == 0 {
            None
        } else {
            self.0 -= 1;
            Some(self.0 + 1)
        }
    }
}

fn main() {
    let v: Vec<u32> = Countdown(3).collect();
    println!("{:?}", v);
    let evens: u32 = Countdown(6).filter(|n| n % 2 == 0).sum();
    println!("{evens}");
}`),
                output: "[3, 2, 1]\n12",
            },
            {
                type: "note",
                tone: "tip",
                text: L(
                    "To make your *collection* usable in a `for` loop, implement `IntoIterator` for it (and for `&Collection`). To hide a long adapter chain in a return type, write `-> impl Iterator<Item = u32>`.",
                    "Damit deine *Sammlung* in einer `for`-Schleife nutzbar wird, implementiere `IntoIterator` dafür (und für `&Sammlung`). Um eine lange Adapterkette im Rückgabetyp zu verbergen, schreibe `-> impl Iterator<Item = u32>`.",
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
struct Countdown(u32);
impl Iterator for Countdown {
    type Item = u32;
    fn next(&mut self) -> Option<u32> {
        if self.0 == 0 { None } else { self.0 -= 1; Some(self.0 + 1) }
    }
}
fn main() {
    let v: Vec<u32> = Countdown(3).collect();
    println!("{:?}", v);
}`),
                options: [
                    {
                        label: "[2, 1, 0]",
                        why: L(
                            "`next` returns `self.0 + 1` after decrementing, so the first item is 3.",
                            "`next` gibt nach dem Verringern `self.0 + 1` zurück, das erste Element ist also 3.",
                        ),
                    },
                    { label: "[3, 2, 1]", correct: true },
                    {
                        label: "[3, 2, 1, 0]",
                        why: L(
                            "At 0 the iterator returns `None` and stops; 0 is never yielded.",
                            "Bei 0 gibt der Iterator `None` zurück und hört auf; 0 wird nie geliefert.",
                        ),
                    },
                    {
                        label: "[1, 2, 3]",
                        why: L(
                            "It counts down, so the order is 3, 2, 1.",
                            "Er zählt herunter, die Reihenfolge ist also 3, 2, 1.",
                        ),
                    },
                ],
                hint: L(
                    "Play `next` through by hand, starting with `self.0 == 3`.",
                    "Spiele `next` von Hand durch, beginnend mit `self.0 == 3`.",
                ),
                explain: L(
                    "`collect` calls `next` until it returns `None`: the state goes 3 → 2 → 1 → 0 and the yielded items are `2 + 1`, `1 + 1`, `0 + 1`.",
                    "`collect` ruft `next`, bis es `None` liefert: Der Zustand geht 3 → 2 → 1 → 0 und die gelieferten Elemente sind `2 + 1`, `1 + 1`, `0 + 1`.",
                ),
            },
            {
                id: "t2",
                kind: "lines",
                prompt: L("Which line does the compiler reject?", "Welche Zeile lehnt der Compiler ab?"),
                code: code(r`
struct Countdown(u32);
impl Iterator for Countdown {
    type Item = u32;
    fn next(&mut self) -> Option<u32> {
        if self.0 == 0 { None } else { self.0 -= 1; Some(self.0 + 1) }
    }
}
fn main() {
    let c = Countdown(2);
    println!("{:?}", c.next());
}`),
                answer: [10],
                error: code(r`
error[E0596]: cannot borrow §c§ as mutable, as it is not declared as mutable
  --> src/main.rs:10:22
   |
10 |     println!("{:?}", c.next());
   |                      ^ cannot borrow as mutable
   |
help: consider changing this to be mutable
   |
 9 |     let mut c = Countdown(2);
   |         +++`),
                wrong: {
                    4: L(
                        "The signature is the one the trait prescribes.",
                        "Die Signatur ist die, die der Trait vorschreibt.",
                    ),
                    9: L(
                        "Line 9 is where the fix goes (`let mut c`), but the compiler rejects the call that needs `&mut`.",
                        "In Zeile 9 kommt zwar die Korrektur hin (`let mut c`), der Compiler lehnt aber den Aufruf ab, der `&mut` braucht.",
                    ),
                },
                hint: L(
                    "Look at the signature of `next`: what kind of `self` does it take?",
                    "Sieh dir die Signatur von `next` an: Welche Art von `self` nimmt es?",
                ),
                explain: L(
                    "`next` takes `&mut self`, because asking for an item changes the iterator's state. The variable has to be `let mut c`.",
                    "`next` nimmt `&mut self`, denn ein Element anzufordern ändert den Zustand des Iterators. Die Variable muss `let mut c` sein.",
                ),
            },
            {
                id: "t3",
                kind: "fix",
                prompt: L(
                    "Replace line 2 so the program compiles.",
                    "Ersetze Zeile 2, sodass das Programm kompiliert.",
                ),
                code: code(r`
struct Evens(u32);
impl Iterator for Evens {
    fn next(&mut self) -> Option<u32> {
        self.0 += 2;
        Some(self.0)
    }
}
fn main() {
    let v: Vec<u32> = Evens(0).take(3).collect();
    println!("{:?}", v);
}`),
                error: code(r`
error[E0046]: not all trait items implemented, missing: §Item§
 --> src/main.rs:2:1
  |
2 | impl Iterator for Evens {
  | ^^^^^^^^^^^^^^^^^^^^^^^ missing §Item§ in implementation
  |
  = help: implement the missing item: §type Item = /* Type */;§`),
                target: [2, 2],
                options: [
                    {
                        code: `impl Iterator<Item = u32> for Evens {`,
                        why: L(
                            "In an `impl` header the trait takes no `Item = …`. The associated type is defined inside the block with `type Item = …;`.",
                            "Im Kopf eines `impl` bekommt der Trait kein `Item = …`. Der zugehörige Typ wird im Block mit `type Item = …;` definiert.",
                        ),
                    },
                    {
                        code: "impl Iterator for Evens {\n    const Item: u32 = 0;",
                        why: L(
                            "`Item` is an associated *type*: it needs `type Item = u32;`, not a constant.",
                            "`Item` ist ein zugehöriger *Typ*: Er braucht `type Item = u32;`, keine Konstante.",
                        ),
                    },
                    { code: "impl Iterator for Evens {\n    type Item = u32;", ok: true },
                ],
                hint: L(
                    "The trait `Iterator` has one associated type that every implementation must name.",
                    "Der Trait `Iterator` hat einen zugehörigen Typ, den jede Implementierung angeben muss.",
                ),
                explain: L(
                    "An `Iterator` implementation must say what it yields: `type Item = u32;`. `next` then returns `Option<Self::Item>`.",
                    "Eine `Iterator`-Implementierung muss sagen, was sie liefert: `type Item = u32;`. `next` gibt dann `Option<Self::Item>` zurück.",
                ),
            },
            {
                id: "t4",
                kind: "blank",
                prompt: L(
                    "Complete the iterator over the squares 1, 4 and 9.",
                    "Vervollständige den Iterator über die Quadrate 1, 4 und 9.",
                ),
                code: code(r`
struct Squares { n: u32 }

impl Iterator for Squares {
    type Item = u32;
    fn next(&mut self) -> __1__ {
        if self.n >= 3 {
            return None;
        }
        self.n += 1;
        __2__(self.n * self.n)
    }
}`),
                blanks: [
                    {
                        accept: ["Option<u32>", "Option<Self::Item>"],
                        choices: ["Option<u32>", "u32", "Option<&u32>", "Result<u32, ()>"],
                    },
                    { accept: ["Some"], choices: ["Some", "Ok", "None", "Box"] },
                ],
                wrong: {
                    u32: L(
                        "A plain `u32` could never say that the iterator is finished.",
                        "Ein blankes `u32` könnte nie sagen, dass der Iterator fertig ist.",
                    ),
                    "Option<&u32>": L(
                        "`Item` is `u32`, an owned number, not a reference.",
                        "`Item` ist `u32`, eine eigene Zahl, keine Referenz.",
                    ),
                    "Result<u32, ()>": L(
                        "The trait fixes the return type: `Option<Self::Item>`.",
                        "Der Trait legt den Rückgabetyp fest: `Option<Self::Item>`.",
                    ),
                    Ok: L(
                        "`Ok` belongs to `Result`. `next` returns an `Option`.",
                        "`Ok` gehört zu `Result`. `next` liefert ein `Option`.",
                    ),
                    None: L(
                        "`None` carries no value and takes no argument.",
                        "`None` trägt keinen Wert und nimmt kein Argument.",
                    ),
                    Box: L(
                        "`Box` is a pointer type, not a variant of `Option`.",
                        "`Box` ist ein Zeigertyp, keine Variante von `Option`.",
                    ),
                },
                hint: L(
                    "`next` returns either an item or the signal that there are no more.",
                    "`next` liefert entweder ein Element oder das Signal, dass keines mehr kommt.",
                ),
                explain: L(
                    "`next` returns `Option<Self::Item>`, here `Option<u32>`: `Some(value)` for an item and `None` for the end.",
                    "`next` gibt `Option<Self::Item>` zurück, hier `Option<u32>`: `Some(wert)` für ein Element und `None` für das Ende.",
                ),
            },
            {
                id: "t5",
                kind: "choice",
                variant: "concept",
                prompt: L(
                    "You implemented only `next` for `Countdown`. Why can you still call `.filter(..).sum()` on it?",
                    "Du hast für `Countdown` nur `next` implementiert. Warum kannst du trotzdem `.filter(..).sum()` aufrufen?",
                ),
                options: [
                    {
                        label: L(
                            "`filter`, `sum` and the others are provided methods of `Iterator`, written in terms of `next`",
                            "`filter`, `sum` und die anderen sind mitgelieferte Methoden von `Iterator`, geschrieben auf Basis von `next`",
                        ),
                        correct: true,
                    },
                    {
                        label: L(
                            "The compiler generates them by looking at the fields of `Countdown`",
                            "Der Compiler erzeugt sie anhand der Felder von `Countdown`",
                        ),
                        why: L(
                            "Nothing is generated from your fields; the methods already exist in the trait.",
                            "Aus deinen Feldern wird nichts erzeugt; die Methoden stehen schon im Trait.",
                        ),
                    },
                    {
                        label: L(
                            "Every struct in Rust has them automatically",
                            "Jedes Struct in Rust hat sie automatisch",
                        ),
                        why: L(
                            "Only types that implement `Iterator` have them; a plain struct does not.",
                            "Nur Typen mit `Iterator`-Implementierung haben sie; ein einfaches Struct nicht.",
                        ),
                    },
                    {
                        label: L(
                            "You must also implement `IntoIterator` first",
                            "Du musst zuerst auch `IntoIterator` implementieren",
                        ),
                        why: L(
                            "Every `Iterator` is already an `IntoIterator`; there is nothing more to implement.",
                            "Jeder `Iterator` ist schon ein `IntoIterator`; es ist nichts weiter zu implementieren.",
                        ),
                    },
                ],
                hint: L(
                    "The trait has one required method. Everything else is built on top of it.",
                    "Der Trait hat eine einzige Pflichtmethode. Alles andere baut darauf auf.",
                ),
                explain: L(
                    "A trait can ship default method bodies. `Iterator` has dozens, all built on `next`, so one small method unlocks the whole toolbox.",
                    "Ein Trait kann Standardimplementierungen mitbringen. `Iterator` hat Dutzende, alle auf `next` aufgebaut: Eine kleine Methode öffnet den ganzen Werkzeugkasten.",
                ),
            },
        ],
    },
];
