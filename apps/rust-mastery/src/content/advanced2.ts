import { code, L, program, r } from "./build";
import type { Level } from "./types";

/** Advanced, part two: error handling, modules and tests. */
export const ADVANCED_SECOND: readonly Level[] = [
    {
        id: "error-handling",
        title: L("Error handling", "Fehlerbehandlung"),
        summary: L("Own error types, `From` and `Box<dyn Error>`", "Eigene Fehlertypen, `From` und `Box<dyn Error>`"),
        lesson: [
            {
                type: "text",
                text: L(
                    'Real programs mix errors from several sources. The usual answers: an **enum** of your own with one variant per source, plus `impl From<SourceError> for MyError` so `?` converts automatically; or `Box<dyn std::error::Error>` as a catch-all when you only want to report (read it as "a box holding any kind of error"; `Box` and `dyn` come up again in Systems Rust). `main` itself may return `Result<(), E>`: an `Err` makes the program print it and exit with a failure code.',
                    "Echte Programme mischen Fehler aus mehreren Quellen. Die üblichen Antworten: ein eigenes **Enum** mit einer Variante pro Quelle plus `impl From<QuellFehler> for MeinFehler`, damit `?` automatisch umwandelt; oder `Box<dyn std::error::Error>` als Sammelbecken, wenn du nur berichten willst (lies es als „eine Box mit irgendeiner Art von Fehler“; `Box` und `dyn` kommen in Systems-Rust wieder). `main` selbst darf `Result<(), E>` zurückgeben: Ein `Err` lässt das Programm ihn ausgeben und mit Fehlercode enden.",
                ),
            },
            {
                type: "code",
                play: true,
                code: program`
use std::error::Error;

fn parse_sum(a: &str, b: &str) -> Result<i32, Box<dyn Error>> {
    let x: i32 = a.parse()?;
    let y: i32 = b.parse()?;
    Ok(x + y)
}

fn main() -> Result<(), Box<dyn Error>> {
    println!("{}", parse_sum("2", "40")?);
    println!("{}", parse_sum("2", "x")?); // ${L("returns the error from main", "gibt den Fehler aus main zurück")}
    Ok(())
}`,
                caption: L(
                    "The second call fails: the program prints the error and exits with status 1.",
                    "Der zweite Aufruf scheitert: Das Programm gibt den Fehler aus und endet mit Status 1.",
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
use std::num::ParseIntError;

fn parse_double(s: &str) -> Result<i32, ParseIntError> {
    let n: i32 = s.trim().parse()?;
    Ok(n * 2)
}

fn main() {
    println!("{:?}", parse_double(" 21 "));
    println!("{}", parse_double("x").is_err());
}`),
                options: [
                    { label: "Ok(42)\ntrue", correct: true },
                    {
                        label: "42\ntrue",
                        why: L("`{:?}` shows the `Ok(…)` wrapper.", "`{:?}` zeigt den `Ok(…)`-Wrapper."),
                    },
                    {
                        label: "Err(..)\ntrue",
                        why: L(
                            "`trim()` removes the spaces, so the first call succeeds.",
                            "`trim()` entfernt die Leerzeichen, der erste Aufruf gelingt also.",
                        ),
                    },
                    {
                        label: "Ok(42)\nfalse",
                        why: L(
                            '`"x"` is not a number, so the second result is an error.',
                            '`"x"` ist keine Zahl, das zweite Ergebnis ist also ein Fehler.',
                        ),
                    },
                ],
                hint: L(
                    "`trim` removes the spaces, so the first text parses. For `x` the `?` returns the error early.",
                    "`trim` entfernt die Leerzeichen, also lässt sich der erste Text parsen. Bei `x` gibt `?` den Fehler früh zurück.",
                ),
                explain: L(
                    '`trim()` makes `" 21 "` parse to 21, doubled to 42. `"x"` fails, `?` returns the `Err`, and `is_err()` is true.',
                    '`trim()` lässt `" 21 "` zu 21 parsen, verdoppelt 42. `"x"` scheitert, `?` gibt den `Err` zurück, und `is_err()` ist true.',
                ),
            },
            {
                id: "t2",
                kind: "lines",
                prompt: L("Which line does the compiler reject?", "Welche Zeile lehnt der Compiler ab?"),
                code: code(r`
use std::fs;

fn read_len(path: &str) -> Result<usize, String> {
    let text = fs::read_to_string(path)?;
    Ok(text.len())
}

fn main() {
    println!("{:?}", read_len("x.txt"));
}`),
                answer: [4],
                error: code(r`
error[E0277]: §?§ couldn't convert the error to §String§
 --> src/main.rs:4:40
  |
3 | fn read_len(path: &str) -> Result<usize, String> {
  |                            --------------------- expected §String§ because of this
4 |     let text = fs::read_to_string(path)?;
  |                ------------------------^ the trait §From<std::io::Error>§ is not implemented for §String§
  |                |
  |                this can't be annotated with §?§ because it has type §Result<_, std::io::Error>§`),
                wrong: {
                    3: L(
                        "The signature is valid. The trouble is that line 4 produces a different error type.",
                        "Die Signatur ist gültig. Das Problem ist, dass Zeile 4 einen anderen Fehlertyp erzeugt.",
                    ),
                    5: L("`Ok(text.len())` matches the return type.", "`Ok(text.len())` passt zum Rückgabetyp."),
                },
                hint: L(
                    "`read_to_string` fails with an `io::Error`. The function promises `String` as its error type. Can `?` turn one into the other?",
                    "`read_to_string` scheitert mit einem `io::Error`. Die Funktion verspricht `String` als Fehlertyp. Kann `?` das eine in das andere umwandeln?",
                ),
                explain: L(
                    "`?` converts the error with `From`, and there is no `From<io::Error>` for `String`. Convert it yourself: `.map_err(|e| e.to_string())?`.",
                    "`?` wandelt den Fehler mit `From` um, und es gibt kein `From<io::Error>` für `String`. Wandle ihn selbst um: `.map_err(|e| e.to_string())?`.",
                ),
            },
            {
                id: "t3",
                kind: "fix",
                prompt: L(
                    "Replace line 4 so the program compiles and `read_len` returns the error to its caller.",
                    "Ersetze Zeile 4, sodass das Programm kompiliert und `read_len` den Fehler an den Aufrufer zurückgibt.",
                ),
                code: code(r`
use std::fs;

fn read_len(path: &str) -> Result<usize, String> {
    let text = fs::read_to_string(path)?;
    Ok(text.len())
}

fn main() {
    println!("{:?}", read_len("x.txt"));
}`),
                error: code(r`
error[E0277]: §?§ couldn't convert the error to §String§
 --> src/main.rs:4:40
  |
3 | fn read_len(path: &str) -> Result<usize, String> {
  |                            --------------------- expected §String§ because of this
4 |     let text = fs::read_to_string(path)?;
  |                ------------------------^ the trait §From<std::io::Error>§ is not implemented for §String§
  |                |
  |                this can't be annotated with §?§ because it has type §Result<_, std::io::Error>§`),
                target: [4, 4],
                options: [
                    {
                        code: "    let text = fs::read_to_string(path).unwrap();",
                        why: L(
                            "It compiles, but a missing file now panics the whole program instead of returning an `Err`.",
                            "Es kompiliert, aber eine fehlende Datei lässt nun das ganze Programm panicken, statt einen `Err` zu liefern.",
                        ),
                    },
                    { code: "    let text = fs::read_to_string(path).map_err(|e| e.to_string())?;", ok: true },
                    {
                        code: "    let text = fs::read_to_string(path).ok()?;",
                        message: code(r`
error[E0277]: the §?§ operator can only be used on §Result§s, not §Option§s, in a function that returns §Result§
 --> src/main.rs:4:45
  |
3 | fn read_len(path: &str) -> Result<usize, String> {
  | ------------------------------------------------ this function returns a §Result§
4 |     let text = fs::read_to_string(path).ok()?;
  |                                             ^ use §.ok_or(...)?§ to provide an error compatible with §Result<usize, String>§`),
                    },
                ],
                hint: L(
                    "Turn the `io::Error` into a `String` before `?` sees it.",
                    "Mach aus dem `io::Error` einen `String`, bevor `?` ihn sieht.",
                ),
                explain: L(
                    "`map_err` converts the error type on the way, so `?` finds a `String`. `unwrap` hides the problem by crashing; `.ok()?` throws the error away and cannot even be used here.",
                    "`map_err` wandelt den Fehlertyp unterwegs um, sodass `?` einen `String` findet. `unwrap` versteckt das Problem durch Absturz; `.ok()?` wirft den Fehler weg und ist hier nicht einmal erlaubt.",
                ),
            },
            {
                id: "t4",
                kind: "blank",
                prompt: L(
                    "Which trait lets `?` turn a `ParseIntError` into an `AppError`?",
                    "Welcher Trait lässt `?` einen `ParseIntError` in einen `AppError` verwandeln?",
                ),
                code: code(r`
use std::num::ParseIntError;

#[derive(Debug)]
enum AppError {
    Parse(ParseIntError),
}

impl __1__<ParseIntError> for AppError {
    fn from(e: ParseIntError) -> Self {
        AppError::Parse(e)
    }
}

fn double(s: &str) -> Result<i32, AppError> {
    let n: i32 = s.parse()?;
    Ok(n * 2)
}

fn main() {
    println!("{:?}", double("4"));
}`),
                blanks: [{ accept: ["From"], choices: ["From", "Into", "TryFrom", "Error"] }],
                wrong: {
                    Into: L(
                        "`Into` comes for free once `From` exists. `?` looks for `From`, and the method here is called `from`.",
                        "`Into` gibt es gratis, sobald `From` existiert. `?` sucht nach `From`, und die Methode hier heißt `from`.",
                    ),
                    TryFrom: L(
                        "`TryFrom` is for conversions that can fail. Its method is `try_from`.",
                        "`TryFrom` ist für Umwandlungen, die scheitern können. Die Methode heißt `try_from`.",
                    ),
                    Error: L(
                        "`Error` describes an error type. It converts nothing.",
                        "`Error` beschreibt einen Fehlertyp. Es wandelt nichts um.",
                    ),
                },
                hint: L(
                    "`?` converts the error with `from`. Look at the method name inside the `impl`.",
                    "`?` wandelt den Fehler mit `from` um. Sieh dir den Methodennamen im `impl` an.",
                ),
                explain: L(
                    "`?` calls `From::from` on the error. Implementing `From<ParseIntError> for AppError` is all it takes; `Into` is then available for free.",
                    "`?` ruft `From::from` auf dem Fehler auf. `From<ParseIntError> for AppError` zu implementieren genügt; `Into` gibt es dann geschenkt.",
                ),
            },
            {
                id: "t5",
                kind: "choice",
                variant: "concept",
                prompt: L(
                    "`fn main() -> Result<(), Box<dyn Error>>` hits an `Err` through `?`. What happens?",
                    "`fn main() -> Result<(), Box<dyn Error>>` stößt über `?` auf einen `Err`. Was passiert?",
                ),
                options: [
                    {
                        label: L(
                            "The program prints the error and exits with a failure code",
                            "Das Programm gibt den Fehler aus und endet mit Fehlercode",
                        ),
                        correct: true,
                    },
                    {
                        label: L("It panics with a backtrace", "Es panickt mit Backtrace"),
                        why: L("Returning an `Err` is not a panic.", "Einen `Err` zurückzugeben ist kein Panic."),
                    },
                    {
                        label: L(
                            "The error is ignored and `main` continues",
                            "Der Fehler wird ignoriert und `main` läuft weiter",
                        ),
                        why: L(
                            "`?` returns from the function immediately.",
                            "`?` kehrt sofort aus der Funktion zurück.",
                        ),
                    },
                    {
                        label: L(
                            "It does not compile: `main` must return `()`",
                            "Es kompiliert nicht: `main` muss `()` zurückgeben",
                        ),
                        why: L("`main` may return `Result`.", "`main` darf `Result` zurückgeben."),
                    },
                ],
                hint: L(
                    "`main` may return a `Result`. Rust then deals with an `Err` itself when the program ends.",
                    "`main` darf ein `Result` zurückgeben. Rust kümmert sich dann selbst um ein `Err`, wenn das Programm endet.",
                ),
                explain: L(
                    "The runtime prints `Error: …` (using `Debug`) and sets exit status 1. That makes `?` in `main` convenient for small tools.",
                    "Die Laufzeit gibt `Error: …` aus (mit `Debug`) und setzt Exit-Status 1. Das macht `?` in `main` für kleine Werkzeuge bequem.",
                ),
            },
        ],
    },
    {
        id: "modules-tests",
        title: L("Modules and tests", "Module und Tests"),
        summary: L("`mod`, `pub`, `use` and `cargo test`", "`mod`, `pub`, `use` und `cargo test`"),
        lesson: [
            {
                type: "text",
                text: L(
                    "Code is organised in **modules** (`mod shop { … }` or a file `shop.rs`). Everything is **private by default**: only `pub` items are visible outside their module. `use` brings a path into scope (`use std::collections::HashMap;`). Tests live next to the code in a `#[cfg(test)] mod tests` with `#[test]` functions; `cargo test` compiles and runs them, and `assert_eq!(left, right)` fails the test when the two differ, showing both values.",
                    "Code ist in **Modulen** organisiert (`mod shop { … }` oder eine Datei `shop.rs`). Alles ist **standardmäßig privat**: Nur `pub`-Elemente sind außerhalb ihres Moduls sichtbar. `use` holt einen Pfad in den Gültigkeitsbereich (`use std::collections::HashMap;`). Tests stehen neben dem Code in einem `#[cfg(test)] mod tests` mit `#[test]`-Funktionen; `cargo test` kompiliert und startet sie, und `assert_eq!(links, rechts)` lässt den Test scheitern, wenn die beiden sich unterscheiden, und zeigt dann beide Werte.",
                ),
            },
            {
                type: "code",
                code: program`
pub fn add(a: i32, b: i32) -> i32 {
    a + b
}

#[cfg(test)]
mod tests {
    use super::*; // ${L("the parent module's items", "alles aus dem übergeordneten Modul")}

    #[test]
    fn adds_two_numbers() {
        assert_eq!(add(2, 2), 4);
    }
}`,
                caption: L(
                    "`cargo test` runs `adds_two_numbers`; the module is not compiled into normal builds.",
                    "`cargo test` führt `adds_two_numbers` aus; das Modul wird in normalen Builds nicht mitkompiliert.",
                ),
            },
        ],
        tasks: [
            {
                id: "t1",
                kind: "lines",
                prompt: L("Which line does the compiler reject?", "Welche Zeile lehnt der Compiler ab?"),
                code: code(r`
mod shop {
    fn price() -> u32 {
        42
    }
}

fn main() {
    println!("{}", shop::price());
}`),
                answer: [8],
                error: code(r`
error[E0603]: function §price§ is private
 --> src/main.rs:8:26
  |
8 |     println!("{}", shop::price());
  |                          ^^^^^ private function
  |
note: the function §price§ is defined here
 --> src/main.rs:2:5
  |
2 |     fn price() -> u32 {
  |     ^^^^^^^^^^^^^^^^^`),
                wrong: {
                    2: L(
                        "Defining a private function is allowed. The error is where it is called from outside.",
                        "Eine private Funktion zu definieren ist erlaubt. Der Fehler liegt dort, wo sie von außen aufgerufen wird.",
                    ),
                },
                hint: L(
                    "Items in a module are private unless they are marked otherwise.",
                    "Elemente in einem Modul sind privat, solange sie nicht anders markiert sind.",
                ),
                explain: L(
                    "Items are private to their module unless marked `pub`. Make it `pub fn price()`.",
                    "Elemente sind privat für ihr Modul, solange sie nicht `pub` sind. Mache daraus `pub fn price()`.",
                ),
            },
            {
                id: "t2",
                kind: "fix",
                prompt: L("Replace line 1 so `HashMap` is found.", "Ersetze Zeile 1, sodass `HashMap` gefunden wird."),
                code: code(r`
fn main() {
    let mut m = HashMap::new();
    m.insert("a", 1);
    println!("{}", m["a"]);
}`),
                error: code(r`
error[E0433]: cannot find type §HashMap§ in this scope
 --> src/main.rs:2:17
  |
2 |     let mut m = HashMap::new();
  |                 ^^^^^^^ use of undeclared type §HashMap§
  |
help: consider importing this struct
  |
1 + use std::collections::HashMap;`),
                target: [1, 1],
                options: [
                    {
                        code: "use std::HashMap;\n\nfn main() {",
                        message: code(r`
error[E0432]: unresolved import §std::HashMap§
 --> src/main.rs:1:5
  |
1 | use std::HashMap;
  |     ^^^^^-------
  |          |
  |          no §HashMap§ in the root
  |
help: consider importing this struct instead
  |
1 | use std::collections::HashMap;
  |          +++++++++++++`),
                    },
                    { code: "use std::collections::HashMap;\n\nfn main() {", ok: true },
                    {
                        code: "use collections::HashMap;\n\nfn main() {",
                        message: code(r`
error[E0432]: unresolved import §collections§
 --> src/main.rs:1:5
  |
1 | use collections::HashMap;
  |     ^^^^^^^^^^^
  |
help: a similar path exists
  |
1 | use std::collections::HashMap;
  |     +++++`),
                    },
                ],
                hint: L(
                    "`HashMap` is not in the prelude. It lives in `std::collections`.",
                    "`HashMap` ist nicht im Prelude. Es liegt in `std::collections`.",
                ),
                explain: L(
                    "`HashMap` is not in the prelude. Its full path is `std::collections::HashMap`, and a `use` before `main` brings it into scope.",
                    "`HashMap` steckt nicht im Prelude. Der volle Pfad ist `std::collections::HashMap`, und ein `use` vor `main` holt es in den Gültigkeitsbereich.",
                ),
            },
            {
                id: "t3",
                kind: "choice",
                variant: "concept",
                prompt: L("What does `cargo test` report for this code?", "Was meldet `cargo test` für diesen Code?"),
                code: code(r`
fn add(a: i32, b: i32) -> i32 {
    a + b
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds() {
        assert_eq!(add(2, 2), 5);
    }
}`),
                options: [
                    {
                        label: L("The test `adds` passes", "Der Test `adds` besteht"),
                        why: L("`add(2, 2)` is 4, not 5.", "`add(2, 2)` ist 4, nicht 5."),
                    },
                    {
                        label: L(
                            "The test fails and shows `left: 4` and `right: 5`",
                            "Der Test scheitert und zeigt `left: 4` und `right: 5`",
                        ),
                        correct: true,
                    },
                    {
                        label: L("It does not compile: `add` is private", "Es kompiliert nicht: `add` ist privat"),
                        why: L(
                            "A child module sees its parent's private items through `use super::*`.",
                            "Ein Kindmodul sieht die privaten Elemente seines Elternmoduls über `use super::*`.",
                        ),
                    },
                    {
                        label: L("No test is run: there is no `main`", "Kein Test läuft: Es gibt kein `main`"),
                        why: L(
                            "`cargo test` builds its own test harness with its own `main`.",
                            "`cargo test` baut ein eigenes Test-Harness mit eigenem `main`.",
                        ),
                    },
                ],
                hint: L(
                    "`add(2, 2)` is 4. `assert_eq!` compares that with 5.",
                    "`add(2, 2)` ist 4. `assert_eq!` vergleicht das mit 5.",
                ),
                explain: L(
                    "`assert_eq!(left, right)` panics when they differ, and the panic is how a test fails. A child module may use its parent's private items.",
                    "`assert_eq!(links, rechts)` panickt bei Ungleichheit, und dieses Panic ist, wie ein Test scheitert. Ein Kindmodul darf die privaten Elemente seines Elternmoduls nutzen.",
                ),
            },
            {
                id: "t4",
                kind: "blank",
                prompt: L(
                    "Which attribute marks a function as a test?",
                    "Welches Attribut markiert eine Funktion als Test?",
                ),
                code: code(r`
#[cfg(test)]
mod tests {
    #[__1__]
    fn it_works() {
        assert_eq!(2 + 2, 4);
    }
}`),
                blanks: [{ accept: ["test"], choices: ["test", "cfg(test)", "check", "assert"] }],
                wrong: {
                    "cfg(test)": L(
                        "`#[cfg(test)]` compiles code only for tests. It does not mark a function as a test.",
                        "`#[cfg(test)]` kompiliert Code nur für Tests. Es markiert keine Funktion als Test.",
                    ),
                    check: L("There is no attribute `check`.", "Ein Attribut `check` gibt es nicht."),
                    assert: L(
                        "`assert!` is a macro you use inside a test, not an attribute.",
                        "`assert!` ist ein Makro, das du im Test benutzt, kein Attribut.",
                    ),
                },
                hint: L(
                    "`#[cfg(test)]` only decides whether the module is compiled. The attribute on the function is shorter.",
                    "`#[cfg(test)]` entscheidet nur, ob das Modul kompiliert wird. Das Attribut an der Funktion ist kürzer.",
                ),
                explain: L(
                    "`#[test]` marks a test function; `#[cfg(test)]` belongs on the module and only compiles it for `cargo test`.",
                    "`#[test]` markiert eine Testfunktion; `#[cfg(test)]` gehört an das Modul und kompiliert es nur für `cargo test`.",
                ),
            },
            {
                id: "t5",
                kind: "choice",
                variant: "concept",
                prompt: L(
                    "Who can see an item that has no visibility keyword?",
                    "Wer kann ein Element sehen, das kein Sichtbarkeits-Schlüsselwort trägt?",
                ),
                options: [
                    {
                        label: L("Everyone who depends on the crate", "Jeder, der vom Crate abhängt"),
                        why: L("That would be `pub`.", "Das wäre `pub`."),
                    },
                    {
                        label: L(
                            "Only the module it is defined in (and its child modules)",
                            "Nur das Modul, in dem es definiert ist (und dessen Kindmodule)",
                        ),
                        correct: true,
                    },
                    {
                        label: L("Only the file it is written in", "Nur die Datei, in der es steht"),
                        why: L(
                            "Visibility follows modules, not files: one file can hold several modules.",
                            "Sichtbarkeit folgt Modulen, nicht Dateien: Eine Datei kann mehrere Module enthalten.",
                        ),
                    },
                    {
                        label: L("Nobody, not even the same module", "Niemand, nicht einmal dasselbe Modul"),
                        why: L(
                            "Private items are usable inside their own module.",
                            "Private Elemente sind im eigenen Modul nutzbar.",
                        ),
                    },
                ],
                hint: L(
                    "Private is the default in Rust. The question is how far private reaches.",
                    "Privat ist in Rust der Standard. Die Frage ist, wie weit privat reicht.",
                ),
                explain: L(
                    "Private by default keeps the public surface small and deliberate: `pub` is a promise to your users.",
                    "Standardmäßig privat hält die öffentliche Oberfläche klein und bewusst: `pub` ist ein Versprechen an deine Nutzer.",
                ),
            },
        ],
    },
];
