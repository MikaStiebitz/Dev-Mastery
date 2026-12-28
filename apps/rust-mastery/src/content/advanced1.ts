import { m, same } from "@mastery/i18n/text";

import { code, L, program, r } from "./build";
import type { Level } from "./types";

/** Advanced, part one: iterators, Option and Result, collections, lifetimes, generics and traits. */
export const ADVANCED_FIRST: readonly Level[] = [
    {
        id: "iterators-closures",
        title: L("Iterators and closures", "Iteratoren und Closures"),
        summary: L(
            "`map`, `filter`, `collect`, laziness and `move`",
            "`map`, `filter`, `collect`, Faulheit und `move`",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "An **iterator** produces items one by one. Adapters like `map` and `filter` are **lazy**: they build a recipe and do nothing until a *consumer* such as `collect`, `sum` or a `for` loop pulls items through. A **closure** is an anonymous function that can capture variables from its surroundings: `|x| x + offset`. By default it borrows them; with `move` it takes ownership, which is what a thread or a returned closure needs. The consumer `find` stops at the first item that passes a test and returns it in an `Option`: `Some(item)`, or `None` if nothing passes.",
                    "Ein **Iterator** liefert Elemente nacheinander. Adapter wie `map` und `filter` sind **faul** (lazy): Sie bauen ein Rezept und tun nichts, bis ein *Konsument* wie `collect`, `sum` oder eine `for`-Schleife Elemente durchzieht. Eine **Closure** ist eine anonyme Funktion, die Variablen aus ihrer Umgebung einfangen kann: `|x| x + offset`. Standardmäßig borgt sie sie; mit `move` übernimmt sie das Eigentum, was ein Thread oder eine zurückgegebene Closure braucht. Der Consumer `find` hält beim ersten Element an, das einen Test besteht, und gibt es in einem `Option` zurück: `Some(element)`, oder `None`, wenn keines besteht.",
                ),
            },
            {
                type: "code",
                play: true,
                code: program`
fn main() {
    let offset = 10;
    let add = |x: i32| x + offset; // ${L("borrows offset", "leiht sich offset")}

    let v = vec![1, 2, 3, 4];
    let big: Vec<i32> = v.iter().map(|&x| add(x)).filter(|x| x % 2 == 0).collect();
    println!("{:?}", big);
}`,
                output: "[12, 14]",
            },
            {
                type: "note",
                tone: "tip",
                text: L(
                    '`iter()` yields `&T`, `iter_mut()` yields `&mut T`, `into_iter()` yields `T` and consumes the collection. Many "expected `i32`, found `&i32`" errors are fixed by `.copied()` or `.cloned()`. A `*` in front of a reference gives the value behind it. `filter` hands its closure a reference to each item, so after `iter()` that is a `&&T`, and `**n` is the item itself.',
                    "`iter()` liefert `&T`, `iter_mut()` liefert `&mut T`, `into_iter()` liefert `T` und verbraucht die Sammlung. Viele Fehler „expected `i32`, found `&i32`“ behebt `.copied()` oder `.cloned()`. Ein `*` vor einer Referenz liefert den Wert dahinter. `filter` gibt seiner Closure eine Referenz auf jedes Element, nach `iter()` ist das also ein `&&T`, und `**n` ist das Element selbst.",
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
    let v = vec![1, 2, 3, 4, 5, 6];
    let s: i32 = v.iter().filter(|n| **n % 2 == 0).map(|n| n * n).sum();
    println!("{s}");
}`),
                options: [
                    {
                        label: "91",
                        why: L(
                            "`filter` keeps only the even numbers before they are squared.",
                            "`filter` behält nur die geraden Zahlen, bevor sie quadriert werden.",
                        ),
                    },
                    {
                        label: "12",
                        why: L(
                            "That is the plain sum of the even numbers; they are squared first.",
                            "Das ist die einfache Summe der geraden Zahlen; sie werden vorher quadriert.",
                        ),
                    },
                    { label: "56", correct: true },
                    { label: "20", why: L("4 + 16 + 36, not 4 + 16.", "4 + 16 + 36, nicht 4 + 16.") },
                ],
                hint: L(
                    "First keep the even numbers, then square each one, then add them up.",
                    "Erst die geraden Zahlen behalten, dann jede quadrieren, dann addieren.",
                ),
                explain: L(
                    "Evens are 2, 4, 6; squared 4, 16, 36; their sum is 56.",
                    "Gerade sind 2, 4, 6; quadriert 4, 16, 36; die Summe ist 56.",
                ),
            },
            {
                id: "t2",
                kind: "choice",
                variant: "output",
                mono: true,
                prompt: L(
                    "In which order does this program print its lines?",
                    "In welcher Reihenfolge gibt dieses Programm seine Zeilen aus?",
                ),
                code: code(r`
fn main() {
    let v = vec![1, 2, 3];
    let doubled = v.iter().map(|n| {
        println!("map {n}");
        n * 2
    });
    println!("start");
    let total: i32 = doubled.sum();
    println!("total {total}");
}`),
                options: [
                    {
                        label: "map 1\nmap 2\nmap 3\nstart\ntotal 12",
                        why: L(
                            "`map` alone does nothing; it only describes the work.",
                            "`map` allein tut nichts; es beschreibt nur die Arbeit.",
                        ),
                    },
                    { label: "start\nmap 1\nmap 2\nmap 3\ntotal 12", correct: true },
                    {
                        label: "start\ntotal 12",
                        why: L(
                            "`sum` pulls every item through `map`, which prints.",
                            "`sum` zieht jedes Element durch `map`, und das gibt aus.",
                        ),
                    },
                    {
                        label: "start\nmap 3\nmap 2\nmap 1\ntotal 12",
                        why: L("Items are produced front to back.", "Elemente werden von vorn nach hinten erzeugt."),
                    },
                ],
                hint: L(
                    "Iterators are lazy: `map` does nothing until something asks for the items.",
                    "Iteratoren sind faul: `map` tut nichts, bis jemand die Elemente abfragt.",
                ),
                explain: L(
                    "Iterator adapters are lazy: `start` prints first, and the closure only runs when `sum` consumes the iterator.",
                    "Iterator-Adapter sind faul: `start` kommt zuerst, und die Closure läuft erst, wenn `sum` den Iterator verbraucht.",
                ),
            },
            {
                id: "t3",
                kind: "lines",
                prompt: L("Which line does the compiler reject?", "Welche Zeile lehnt der Compiler ab?"),
                code: code(r`
fn main() {
    let name = String::from("ana");
    let greet = move || println!("hi {name}");
    greet();
    println!("{name}");
}`),
                answer: [5],
                error: code(r`
error[E0382]: borrow of moved value: §name§
 --> src/main.rs:5:16
  |
2 |     let name = String::from("ana");
  |         ---- move occurs because §name§ has type §String§, which does not implement the §Copy§ trait
3 |     let greet = move || println!("hi {name}");
  |                 -------               ---- variable moved due to use in closure
  |                 |
  |                 value moved into closure here
4 |     greet();
5 |     println!("{name}");
  |                ^^^^ value borrowed here after move`),
                wrong: {
                    3: L(
                        "A `move` closure is allowed. It takes `name`, and the error is the use after that.",
                        "Eine `move`-Closure ist erlaubt. Sie nimmt sich `name`, und der Fehler ist die Verwendung danach.",
                    ),
                    4: L("Calling the closure is fine.", "Die Closure aufzurufen ist in Ordnung."),
                },
                hint: L("What does `move` do with `name` in line 3?", "Was macht `move` in Zeile 3 mit `name`?"),
                explain: L(
                    "`move` gave the closure ownership of `name`. Without `move` it would only borrow, and line 5 would be fine.",
                    "`move` hat der Closure das Eigentum an `name` gegeben. Ohne `move` würde sie nur borgen, und Zeile 5 wäre in Ordnung.",
                ),
            },
            {
                id: "t4",
                kind: "fix",
                prompt: L(
                    "Replace line 3 so the program compiles.",
                    "Ersetze Zeile 3, sodass das Programm kompiliert.",
                ),
                code: code(r`
fn main() {
    let v = vec![1, 2, 3, 4];
    let evens: Vec<i32> = v.iter().filter(|n| *n % 2 == 0).collect();
    println!("{:?}", evens);
}`),
                error: code(r`
error[E0277]: a value of type §Vec<i32>§ cannot be built from an iterator over elements of type §&{integer}§
 --> src/main.rs:3:60
  |
3 |     let evens: Vec<i32> = v.iter().filter(|n| *n % 2 == 0).collect();
  |                                                            ^^^^^^^ value of type §Vec<i32>§ cannot be built from §std::iter::Iterator<Item=&{integer}>§`),
                target: [3, 3],
                options: [
                    {
                        code: "    let evens: Vec<i32> = v.iter().filter(|n| *n % 2 == 0).collect::<Vec<&i32>>();",
                        message: code(r`
error[E0308]: mismatched types
 --> src/main.rs:3:27
  |
3 |     let evens: Vec<i32> = v.iter().filter(|n| *n % 2 == 0).collect::<Vec<&i32>>();
  |                --------   ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^ expected §Vec<i32>§, found §Vec<&i32>§
  |                |
  |                expected due to this`),
                    },
                    {
                        code: "    let evens: Vec<i32> = v.iter().filter(|n| *n % 2 == 0).copied().collect();",
                        ok: true,
                    },
                    {
                        code: "    let evens: Vec<i32> = v.iter().filter(|n| *n % 2 == 0).to_vec();",
                        message: code(r`
error[E0599]: no method named §to_vec§ found for struct §Filter<I, P>§ in the current scope
 --> src/main.rs:3:60
  |
3 |     let evens: Vec<i32> = v.iter().filter(|n| *n % 2 == 0).to_vec();
  |                           -                                ^^^^^^ method not found in §Filter<std::slice::Iter<'_, {integer}>, {closure@src/main.rs:3:43: 3:46}>§
  |                           |
  |                           method §to_vec§ is available on §&[{integer}]§`),
                    },
                ],
                hint: L(
                    "`v.iter()` yields `&i32`, but the target is a `Vec<i32>`. Something has to turn the references into values.",
                    "`v.iter()` liefert `&i32`, das Ziel ist aber ein `Vec<i32>`. Etwas muss aus den Referenzen Werte machen.",
                ),
                explain: L(
                    "`iter()` yields `&i32`, and a `Vec<i32>` cannot be built from references. `copied()` turns each `&i32` into an `i32` before collecting (or use `into_iter()` on an owned vector). The message says `&{integer}` because rustc has not pinned the number type down yet.",
                    "`iter()` liefert `&i32`, und aus Referenzen lässt sich kein `Vec<i32>` bauen. `copied()` macht vor dem Sammeln aus jedem `&i32` ein `i32` (oder nimm `into_iter()` auf einem besessenen Vektor). In der Meldung steht `&{integer}`, weil rustc den Zahlentyp noch nicht festgelegt hat.",
                ),
            },
            {
                id: "t5",
                kind: "choice",
                variant: "concept",
                prompt: L("What does `move` in front of a closure do?", "Was bewirkt `move` vor einer Closure?"),
                options: [
                    {
                        label: L(
                            "The closure takes ownership of (or copies) every variable it uses",
                            "Die Closure übernimmt das Eigentum an (oder kopiert) jeder Variable, die sie nutzt",
                        ),
                        correct: true,
                    },
                    {
                        label: L("The closure runs on another thread", "Die Closure läuft in einem anderen Thread"),
                        why: L(
                            "Threads are started with `thread::spawn`; `move` only decides how variables are captured.",
                            "Threads startet man mit `thread::spawn`; `move` bestimmt nur, wie Variablen eingefangen werden.",
                        ),
                    },
                    {
                        label: L(
                            "The closure may no longer be called twice",
                            "Die Closure darf nicht mehr zweimal aufgerufen werden",
                        ),
                        why: L(
                            "Whether it can be called again depends on what the body does with the captured values, not on `move`.",
                            "Ob man sie noch einmal aufrufen kann, hängt davon ab, was der Rumpf mit den eingefangenen Werten tut, nicht von `move`.",
                        ),
                    },
                    {
                        label: L("The closure is stored on the heap", "Die Closure liegt auf dem Heap"),
                        why: L(
                            "Closures are ordinary values; where they live is up to you.",
                            "Closures sind gewöhnliche Werte; wo sie liegen, bestimmst du.",
                        ),
                    },
                ],
                hint: L(
                    "Without `move` a closure borrows what it uses. With `move` it does not borrow.",
                    "Ohne `move` borgt eine Closure, was sie benutzt. Mit `move` borgt sie nicht.",
                ),
                explain: L(
                    "`move` switches capturing from borrowing to owning. You need it when the closure outlives the current function: in `thread::spawn`, or when returning a closure.",
                    "`move` stellt das Einfangen von Borgen auf Besitzen um. Du brauchst es, wenn die Closure die aktuelle Funktion überlebt: bei `thread::spawn` oder beim Zurückgeben einer Closure.",
                ),
            },
        ],
    },
    {
        id: "option-result",
        title: L(
            m`Option, Result and the ${same("?")} operator`,
            m`Option, Result und der ${same("?")}-Operator`,
        ),
        summary: L("Missing values and errors as ordinary types", "Fehlende Werte und Fehler als gewöhnliche Typen"),
        lesson: [
            {
                type: "text",
                text: L(
                    "Rust has no `null` and no exceptions. A value that may be absent is an `Option<T>` (`Some(v)` or `None`); an operation that may fail returns a `Result<T, E>` (`Ok(v)` or `Err(e)`). The compiler makes you handle both cases. `unwrap()` and `expect()` skip that and **panic** on `None`/`Err`: fine in tests and prototypes, a smell in library code.",
                    "Rust kennt weder `null` noch Exceptions. Ein Wert, der fehlen kann, ist ein `Option<T>` (`Some(v)` oder `None`); eine Operation, die scheitern kann, liefert ein `Result<T, E>` (`Ok(v)` oder `Err(e)`). Der Compiler zwingt dich, beide Fälle zu behandeln. `unwrap()` und `expect()` umgehen das und **panicken** bei `None`/`Err`: in Tests und Prototypen in Ordnung, in Bibliotheken ein schlechtes Zeichen.",
                ),
            },
            {
                type: "code",
                play: true,
                code: program`
use std::num::ParseIntError;

fn parse_double(s: &str) -> Result<i32, ParseIntError> {
    let n: i32 = s.trim().parse()?; // ${L("on Err: return it right away", "bei Err: sofort zurückgeben")}
    Ok(n * 2)
}

fn main() {
    println!("{:?}", parse_double("21"));
    if let Err(e) = parse_double("x") {
        println!("error: {e}");
    }
}`,
                output: "Ok(42)\nerror: invalid digit found in string",
                caption: L(
                    "`?` returns early with the error, or unwraps the `Ok` value.",
                    "`?` kehrt sofort mit dem Fehler zurück oder packt den `Ok`-Wert aus.",
                ),
            },
            {
                type: "text",
                text: L(
                    "`?` only works in a function whose return type can carry the error: `Result` for `Result`, `Option` for `Option`. Handy combinators: `map`, `and_then`, `unwrap_or`, `ok_or`, `ok()`. Some take a closure, as in the last level: `map(|n| n * 2)` applies it to the value inside `Some` or `Ok` and leaves `None` or `Err` as it is.",
                    "`?` funktioniert nur in einer Funktion, deren Rückgabetyp den Fehler tragen kann: `Result` für `Result`, `Option` für `Option`. Praktische Kombinatoren: `map`, `and_then`, `unwrap_or`, `ok_or`, `ok()`. Manche nehmen eine Closure wie im letzten Level: `map(|n| n * 2)` wendet sie auf den Wert in `Some` oder `Ok` an und lässt `None` oder `Err`, wie es ist.",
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
fn parse(s: &str) -> Option<i32> {
    s.parse().ok()
}

fn main() {
    println!("{:?} {:?}", parse("42"), parse("x"));
}`),
                options: [
                    {
                        label: "42 x",
                        why: L("`{:?}` prints the `Option` wrapper too.", "`{:?}` gibt auch den `Option`-Wrapper aus."),
                    },
                    { label: "Some(42) None", correct: true },
                    {
                        label: "Ok(42) Err(..)",
                        why: L(
                            "`ok()` turned the `Result` into an `Option`.",
                            "`ok()` hat das `Result` in ein `Option` verwandelt.",
                        ),
                    },
                    {
                        label: "Some(42) Some(0)",
                        why: L(
                            "A failed parse is `None`; there is no default.",
                            "Ein fehlgeschlagenes Parsen ist `None`; es gibt keinen Standardwert.",
                        ),
                    },
                ],
                hint: L(
                    "`parse()` returns a `Result`. `.ok()` turns `Ok(n)` into `Some(n)` and any `Err` into `None`.",
                    "`parse()` liefert ein `Result`. `.ok()` macht aus `Ok(n)` ein `Some(n)` und aus jedem `Err` ein `None`.",
                ),
                explain: L(
                    "`ok()` converts `Result<T, E>` into `Option<T>` and discards the error. The return type `Option<i32>` tells `s.parse()` to produce an `i32`.",
                    "`ok()` wandelt `Result<T, E>` in `Option<T>` um und wirft den Fehler weg. Der Rückgabetyp `Option<i32>` sagt `s.parse()`, dass ein `i32` herauskommen soll.",
                ),
            },
            {
                id: "t2",
                kind: "lines",
                prompt: L("Which line does the compiler reject?", "Welche Zeile lehnt der Compiler ab?"),
                code: code(r`
use std::fs::File;

fn main() {
    let f = File::open("data.txt")?;
    println!("{:?}", f);
}`),
                answer: [4],
                error: code(r`
error[E0277]: the §?§ operator can only be used in a function that returns §Result§ or §Option§ (or another type that implements §FromResidual§)
 --> src/main.rs:4:35
  |
3 | fn main() {
  | --------- this function should return §Result§ or §Option§ to accept §?§
4 |     let f = File::open("data.txt")?;
  |                                   ^ cannot use the §?§ operator in a function that returns §()§`),
                wrong: {
                    1: L("The import is correct.", "Der Import ist korrekt."),
                    5: L("Printing a `File` with `{:?}` works.", "Ein `File` mit `{:?}` auszugeben funktioniert."),
                },
                hint: L(
                    "`?` returns the error to the caller. What does `main` return here?",
                    "`?` gibt den Fehler an den Aufrufer zurück. Was gibt `main` hier zurück?",
                ),
                explain: L(
                    "`main` returns `()`, so there is nowhere to send the error. Either `match` on the result, or declare `fn main() -> Result<(), std::io::Error>`.",
                    "`main` gibt `()` zurück, also gibt es keinen Ort, an den der Fehler gehen könnte. Entweder `match` auf das Ergebnis, oder `fn main() -> Result<(), std::io::Error>` deklarieren.",
                ),
            },
            {
                id: "t3",
                kind: "fix",
                prompt: L(
                    "Replace line 3 so the function compiles.",
                    "Ersetze Zeile 3, sodass die Funktion kompiliert.",
                ),
                code: code(r`
fn first_even(v: &[i32]) -> Option<i32> {
    let x = v.iter().find(|n| *n % 2 == 0);
    x
}

fn main() {
    println!("{:?}", first_even(&[1, 3, 4, 5]));
}`),
                error: code(r`
error[E0308]: mismatched types
 --> src/main.rs:3:5
  |
1 | fn first_even(v: &[i32]) -> Option<i32> {
  |                             ----------- expected §Option<i32>§ because of return type
2 |     let x = v.iter().find(|n| *n % 2 == 0);
3 |     x
  |     ^ expected §Option<i32>§, found §Option<&i32>§
  |
  = note: expected enum §Option<_>§
             found enum §Option<&_>§`),
                target: [3, 3],
                options: [
                    {
                        code: "    *x",
                        message: code(r`
error[E0614]: type §Option<&i32>§ cannot be dereferenced
 --> src/main.rs:3:5
  |
3 |     *x
  |     ^^ can't be dereferenced`),
                    },
                    { code: "    x.copied()", ok: true },
                    {
                        code: "    x.unwrap()",
                        message: code(r`
error[E0308]: mismatched types
 --> src/main.rs:3:5
  |
1 | fn first_even(v: &[i32]) -> Option<i32> {
  |                             ----------- expected §Option<i32>§ because of return type
2 |     let x = v.iter().find(|n| *n % 2 == 0);
3 |     x.unwrap()
  |     ^^^^^^^^^^ expected §Option<i32>§, found §&i32§`),
                    },
                    {
                        code: "    x.map(|n| n)",
                        message: code(r`
error[E0308]: mismatched types
 --> src/main.rs:3:5
  |
1 | fn first_even(v: &[i32]) -> Option<i32> {
  |                             ----------- expected §Option<i32>§ because of return type
2 |     let x = v.iter().find(|n| *n % 2 == 0);
3 |     x.map(|n| n)
  |     ^^^^^^^^^^^^ expected §Option<i32>§, found §Option<&i32>§`),
                    },
                ],
                hint: L(
                    "`iter()` hands out references, so `find` returns `Option<&i32>`. The function promises `Option<i32>`.",
                    "`iter()` gibt Referenzen heraus, also liefert `find` ein `Option<&i32>`. Die Funktion verspricht `Option<i32>`.",
                ),
                explain: L(
                    "`iter()` yields references, so `find` returns `Option<&i32>`. `copied()` turns it into `Option<i32>` (for `Copy` types; `cloned()` is the general form).",
                    "`iter()` liefert Referenzen, also gibt `find` ein `Option<&i32>` zurück. `copied()` macht daraus `Option<i32>` (für `Copy`-Typen; `cloned()` ist die allgemeine Form).",
                ),
            },
            {
                id: "t4",
                kind: "choice",
                variant: "output",
                mono: true,
                prompt: L("What does this program print?", "Was gibt dieses Programm aus?"),
                code: code(r`
fn main() {
    let a: Option<i32> = None;
    let b = Some(5);
    println!("{} {}", a.unwrap_or(0), b.map(|n| n * 2).unwrap_or(0));
}`),
                options: [
                    { label: "0 10", correct: true },
                    {
                        label: "None 10",
                        why: L("`unwrap_or(0)` replaces `None` by 0.", "`unwrap_or(0)` ersetzt `None` durch 0."),
                    },
                    { label: "0 5", why: L("`map` doubles the 5 first.", "`map` verdoppelt erst die 5.") },
                    {
                        label: L("It panics on `None`", "Es panickt bei `None`"),
                        why: L("`unwrap_or` never panics; `unwrap` does.", "`unwrap_or` panickt nie; `unwrap` schon."),
                    },
                ],
                hint: L(
                    "`unwrap_or(0)` uses the 0 only for `None`. `map` changes the value inside a `Some`.",
                    "`unwrap_or(0)` nimmt die 0 nur bei `None`. `map` ändert den Wert in einem `Some`.",
                ),
                explain: L(
                    "`unwrap_or(0)` supplies a default. `b.map(|n| n * 2)` is `Some(10)`, whose `unwrap_or` is 10.",
                    "`unwrap_or(0)` liefert einen Standardwert. `b.map(|n| n * 2)` ist `Some(10)`, dessen `unwrap_or` ist 10.",
                ),
            },
            {
                id: "t5",
                kind: "choice",
                variant: "output",
                prompt: L("What happens when `None.unwrap()` runs?", "Was passiert, wenn `None.unwrap()` läuft?"),
                code: code(r`
fn main() {
    let v: Option<i32> = None;
    println!("before");
    let n = v.unwrap();
    println!("{n}");
}`),
                result: "panic",
                options: [
                    {
                        label: L("It does not compile", "Es kompiliert nicht"),
                        why: L(
                            "The compiler cannot know the value is `None`; the type is fine.",
                            "Der Compiler kann nicht wissen, dass der Wert `None` ist; der Typ ist in Ordnung.",
                        ),
                    },
                    {
                        label: L(
                            "It prints `before`, then panics and the program ends",
                            "Es gibt `before` aus, panickt dann und das Programm endet",
                        ),
                        correct: true,
                    },
                    {
                        label: L("It prints `before` and `0`", "Es gibt `before` und `0` aus"),
                        why: L(
                            "There is no default value; `unwrap` has no fallback.",
                            "Es gibt keinen Standardwert; `unwrap` hat keine Ersatzlösung.",
                        ),
                    },
                    {
                        label: L("It prints `before` and `None`", "Es gibt `before` und `None` aus"),
                        why: L(
                            "`n` would have to be an `i32`; `None` has no `i32` to give.",
                            "`n` müsste ein `i32` sein; `None` hat kein `i32` zu geben.",
                        ),
                    },
                ],
                hint: L(
                    "The program runs line by line. `unwrap` on `None` fails at run time, not when compiling.",
                    "Das Programm läuft Zeile für Zeile. `unwrap` auf `None` scheitert zur Laufzeit, nicht beim Kompilieren.",
                ),
                explain: L(
                    "`unwrap` panics, and the message names the cause: called `Option::unwrap()` on a `None` value. In real code prefer `match`, `if let`, `unwrap_or` or `?`.",
                    "`unwrap` panickt, und die Meldung nennt den Grund: „called `Option::unwrap()` on a `None` value“. In echtem Code besser `match`, `if let`, `unwrap_or` oder `?`.",
                ),
            },
        ],
    },
    {
        id: "collections",
        title: L("Collections and strings", "Collections und Strings"),
        summary: L("`Vec`, `String` vs `&str` and `HashMap`", "`Vec`, `String` gegen `&str` und `HashMap`"),
        lesson: [
            {
                type: "text",
                text: L(
                    "`Vec<T>` is a growable array on the heap; `v[i]` panics when out of range, `v.get(i)` returns an `Option`. Looping decides ownership: `for x in &v` borrows, `for x in &mut v` borrows mutably, `for x in v` **consumes** the vector. `String` is an owned, growable UTF-8 text; `&str` is a borrowed view into text. `HashMap<K, V>` stores pairs; the `entry` API updates a value in place.",
                    "`Vec<T>` ist ein wachsendes Array auf dem Heap; `v[i]` panickt außerhalb des Bereichs, `v.get(i)` liefert ein `Option`. Die Schleife entscheidet über das Eigentum: `for x in &v` borgt, `for x in &mut v` borgt veränderlich, `for x in v` **verbraucht** den Vektor. `String` ist ein besessener, wachsender UTF-8-Text; `&str` ist eine geborgte Sicht auf Text. `HashMap<K, V>` speichert Paare; die `entry`-API ändert einen Wert direkt.",
                ),
            },
            {
                type: "code",
                play: true,
                code: code(r`
use std::collections::HashMap;

fn main() {
    let mut v = vec![3, 1, 2];
    v.sort();
    println!("{:?} {:?}", v, v.get(9));

    let mut counts = HashMap::new();
    for c in "hello".chars() {
        *counts.entry(c).or_insert(0) += 1;
    }
    println!("{}", counts[&'l']);
}`),
                output: "[1, 2, 3] None\n2",
            },
            {
                type: "note",
                tone: "warn",
                text: L(
                    "Strings are UTF-8: `s[0]` is not allowed, and a slice `&s[0..2]` panics if it cuts a multi-byte character in half. Use `.chars()` to walk characters.",
                    "Strings sind UTF-8: `s[0]` ist nicht erlaubt, und ein Slice `&s[0..2]` panickt, wenn es ein Zeichen aus mehreren Bytes zerschneidet. Mit `.chars()` läufst du über Zeichen.",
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
    let mut v = vec![10, 20, 30];
    v.push(40);
    let last = v.pop();
    println!("{:?} {:?} {}", last, v.get(5), v.len());
}`),
                options: [
                    {
                        label: "40 None 3",
                        why: L(
                            "`pop` returns an `Option`, printed as `Some(40)`.",
                            "`pop` liefert ein `Option`, das als `Some(40)` erscheint.",
                        ),
                    },
                    { label: "Some(40) None 3", correct: true },
                    {
                        label: "Some(40) None 4",
                        why: L("`pop` removed the 40 again.", "`pop` hat die 40 wieder entfernt."),
                    },
                    {
                        label: L("It panics at `v.get(5)`", "Es panickt bei `v.get(5)`"),
                        why: L(
                            "`get` returns `None` instead of panicking; `v[5]` would panic.",
                            "`get` liefert `None` statt zu panicken; `v[5]` würde panicken.",
                        ),
                    },
                ],
                hint: L(
                    "`pop` removes the last item and returns it in an `Option`. `get` with an index that does not exist returns `None`.",
                    "`pop` entfernt das letzte Element und gibt es in einem `Option` zurück. `get` mit einem Index, den es nicht gibt, liefert `None`.",
                ),
                explain: L(
                    "`push` adds 40, `pop` removes and returns it as `Some(40)`, `get(5)` is `None` (only three elements left), and `len()` is 3.",
                    "`push` fügt 40 an, `pop` entfernt es und gibt `Some(40)` zurück, `get(5)` ist `None` (nur noch drei Elemente), und `len()` ist 3.",
                ),
            },
            {
                id: "t2",
                kind: "lines",
                prompt: L("Which line does the compiler reject?", "Welche Zeile lehnt der Compiler ab?"),
                code: code(r`
fn main() {
    let names = vec![String::from("a"), String::from("b")];
    for n in names {
        println!("{n}");
    }
    println!("{}", names.len());
}`),
                answer: [6],
                error: code(r`
error[E0382]: borrow of moved value: §names§
 --> src/main.rs:6:20
  |
2 |     let names = vec![String::from("a"), String::from("b")];
  |         ----- move occurs because §names§ has type §Vec<String>§, which does not implement the §Copy§ trait
3 |     for n in names {
  |              ----- §names§ moved due to this implicit call to §.into_iter()§
...
6 |     println!("{}", names.len());
  |                    ^^^^^ value borrowed here after move
  |
help: consider iterating over a slice of the §Vec<String>§'s content to avoid moving into the §for§ loop
  |
3 |     for n in &names {
  |              +`),
                wrong: {
                    3: L(
                        "The loop itself is allowed: it moves `names`. The error is the later use.",
                        "Die Schleife selbst ist erlaubt: Sie verschiebt `names`. Der Fehler ist die spätere Verwendung.",
                    ),
                },
                hint: L(
                    "`for n in names` takes the vector itself, not a reference to it.",
                    "`for n in names` nimmt den Vektor selbst, nicht eine Referenz darauf.",
                ),
                explain: L(
                    "`for n in names` calls `into_iter()`, which takes the vector by value. Loop over `&names` to keep it.",
                    "`for n in names` ruft `into_iter()` auf, das den Vektor als Wert nimmt. Schleife über `&names`, um ihn zu behalten.",
                ),
            },
            {
                id: "t3",
                kind: "choice",
                variant: "output",
                prompt: L("What happens when this program runs?", "Was passiert, wenn dieses Programm läuft?"),
                code: code(r`
fn main() {
    let s = String::from("héllo");
    let first = &s[0..2];
    println!("{first}");
}`),
                result: "panic",
                options: [
                    {
                        label: L("It prints `hé`", "Es gibt `hé` aus"),
                        why: L(
                            "Slice ranges count bytes, not characters, and `é` takes two bytes.",
                            "Slice-Bereiche zählen Bytes, nicht Zeichen, und `é` braucht zwei Bytes.",
                        ),
                    },
                    {
                        label: L("It prints `h`", "Es gibt `h` aus"),
                        why: L(
                            "The range asks for two bytes; it does not round down.",
                            "Der Bereich verlangt zwei Bytes; er rundet nicht ab.",
                        ),
                    },
                    {
                        label: L("It does not compile", "Es kompiliert nicht"),
                        why: L(
                            "The range is valid for the type; the problem only shows with this text at run time.",
                            "Der Bereich ist für den Typ gültig; das Problem zeigt sich erst mit diesem Text zur Laufzeit.",
                        ),
                    },
                    {
                        label: L(
                            "It panics: byte 2 is inside the character `é`",
                            "Es panickt: Byte 2 liegt mitten im Zeichen `é`",
                        ),
                        correct: true,
                    },
                ],
                hint: L(
                    "Ranges on a string count bytes, not characters. `é` takes two bytes in UTF-8.",
                    "Bereiche in einem String zählen Bytes, nicht Zeichen. `é` belegt in UTF-8 zwei Bytes.",
                ),
                explain: L(
                    "`h` is byte 0, `é` occupies bytes 1 and 2, so ending the slice at 2 would cut it in half: `end byte index 2 is not a char boundary`. Use `s.chars().take(2).collect::<String>()` for characters.",
                    "`h` ist Byte 0, `é` belegt die Bytes 1 und 2, ein Slice-Ende bei 2 würde es zerschneiden: `end byte index 2 is not a char boundary`. Für Zeichen nimm `s.chars().take(2).collect::<String>()`.",
                ),
            },
            {
                id: "t4",
                kind: "choice",
                variant: "output",
                mono: true,
                prompt: L("What does this program print?", "Was gibt dieses Programm aus?"),
                code: code(r`
use std::collections::HashMap;

fn main() {
    let text = "a b a c a b";
    let mut counts = HashMap::new();
    for w in text.split(' ') {
        *counts.entry(w).or_insert(0) += 1;
    }
    println!("{} {} {}", counts["a"], counts["b"], counts["c"]);
}`),
                options: [
                    {
                        label: "1 1 1",
                        why: L(
                            "`entry(w).or_insert(0)` finds the existing counter and `+= 1` raises it.",
                            "`entry(w).or_insert(0)` findet den vorhandenen Zähler, und `+= 1` erhöht ihn.",
                        ),
                    },
                    { label: "3 2 1", correct: true },
                    { label: "2 2 1", why: L("There are three `a` in the text.", "Es gibt drei `a` im Text.") },
                    {
                        label: "3 1 2",
                        why: L("`b` appears twice and `c` once.", "`b` kommt zweimal vor und `c` einmal."),
                    },
                ],
                hint: L(
                    "`entry(w).or_insert(0)` starts every new word at 0, then `+= 1` counts it.",
                    "`entry(w).or_insert(0)` beginnt jedes neue Wort bei 0, dann zählt `+= 1` es.",
                ),
                explain: L(
                    "`entry(key).or_insert(0)` returns a mutable reference to the counter (creating it at 0 if the key is new), and `*… += 1` increments through it: a=3, b=2, c=1.",
                    "`entry(key).or_insert(0)` liefert eine veränderliche Referenz auf den Zähler (und legt ihn mit 0 an, wenn der Schlüssel neu ist), `*… += 1` erhöht ihn darüber: a=3, b=2, c=1.",
                ),
            },
            {
                id: "t5",
                kind: "blank",
                prompt: L(
                    "Which method returns an `Option` instead of panicking when the index is out of range?",
                    "Welche Methode liefert ein `Option`, statt bei einem Index außerhalb des Bereichs zu panicken?",
                ),
                code: code(r`
fn main() {
    let v = vec![1, 2, 3];
    match v.__1__(7) {
        Some(n) => println!("{n}"),
        None => println!("out of range"),
    }
}`),
                blanks: [{ accept: ["get"], choices: ["get", "at", "find", "index"] }],
                wrong: {
                    at: L("A `Vec` has no method `at`.", "Ein `Vec` hat keine Methode `at`."),
                    find: L(
                        "`find` belongs to iterators and takes a closure, not an index.",
                        "`find` gehört zu Iteratoren und nimmt eine Closure, keinen Index.",
                    ),
                    index: L(
                        "`index` is what `v[7]` calls: it panics when the index is out of range.",
                        "`index` ist das, was `v[7]` aufruft: Es panickt bei einem Index außerhalb des Bereichs.",
                    ),
                },
                hint: L(
                    "`v[7]` would panic. The safe method has a short name and returns `Option<&T>`.",
                    "`v[7]` würde panicken. Die sichere Methode hat einen kurzen Namen und liefert `Option<&T>`.",
                ),
                explain: L(
                    "`v.get(i)` is the checked access. `v[i]` panics, and `at` does not exist on `Vec`.",
                    "`v.get(i)` ist der geprüfte Zugriff. `v[i]` panickt, und `at` gibt es für `Vec` nicht.",
                ),
            },
        ],
    },
    {
        id: "lifetimes",
        title: L("Lifetimes", "Lebensdauern"),
        summary: L(
            "`'a`, elision and references that must not dangle",
            "`'a`, Elision und Referenzen, die nicht ins Leere zeigen dürfen",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "A **lifetime** is the stretch of code during which a reference is valid. Usually the compiler infers them. When a function returns a reference, it must know which input it comes from, and when it cannot guess you write it down: `fn longest<'a>(a: &'a str, b: &'a str) -> &'a str` says \"the result is valid only while **both** inputs are\". Annotations never change how long anything lives; they only describe relations so the checker can prove references stay valid.",
                    "Eine **Lebensdauer** (lifetime) ist der Codeabschnitt, in dem eine Referenz gültig ist. Meist leitet der Compiler sie ab. Gibt eine Funktion eine Referenz zurück, muss er wissen, aus welcher Eingabe sie stammt, und wenn er das nicht erraten kann, schreibst du es hin: `fn longest<'a>(a: &'a str, b: &'a str) -> &'a str` sagt „das Ergebnis ist nur so lange gültig, wie **beide** Eingaben gültig sind“. Annotationen ändern nie, wie lange etwas lebt; sie beschreiben nur Beziehungen, damit der Checker beweisen kann, dass Referenzen gültig bleiben.",
                ),
            },
            {
                type: "code",
                play: true,
                code: code(r`
fn longest<'a>(a: &'a str, b: &'a str) -> &'a str {
    if a.len() >= b.len() { a } else { b }
}

fn first_word(s: &str) -> &str {
    s.split(' ').next().unwrap_or("")
}

fn main() {
    println!("{} {}", longest("tree", "ox"), first_word("hello world"));
}`),
                output: "tree hello",
                caption: L(
                    "`first_word` needs no annotation: with exactly one input reference, the output gets its lifetime (lifetime elision).",
                    "`first_word` braucht keine Annotation: Bei genau einer Eingabe-Referenz bekommt die Ausgabe deren Lebensdauer (Lifetime-Elision).",
                ),
            },
        ],
        tasks: [
            {
                id: "t1",
                kind: "lines",
                prompt: L(
                    "Which line borrows a value that does not live long enough?",
                    "Welche Zeile borgt einen Wert, der nicht lange genug lebt?",
                ),
                code: code(r`
fn main() {
    let r;
    {
        let x = 5;
        r = &x;
    }
    println!("{r}");
}`),
                answer: [5],
                error: code(r`
error[E0597]: §x§ does not live long enough
 --> src/main.rs:5:13
  |
4 |         let x = 5;
  |             - binding §x§ declared here
5 |         r = &x;
  |             ^^ borrowed value does not live long enough
6 |     }
  |     - §x§ dropped here while still borrowed
7 |     println!("{r}");
  |                - borrow later used here`),
                wrong: {
                    2: L(
                        "Declaring `r` without a value is allowed, as long as it gets one before it is read.",
                        "`r` ohne Wert zu deklarieren ist erlaubt, solange es vor dem Lesen einen bekommt.",
                    ),
                    7: L(
                        "Line 7 is where the dangling reference would be used, but the compiler points at the borrow itself.",
                        "In Zeile 7 würde die hängende Referenz benutzt, aber der Compiler zeigt auf den Borrow selbst.",
                    ),
                },
                hint: L(
                    "`x` is dropped at the closing brace in line 6. Where was a reference to it created?",
                    "`x` wird an der schließenden Klammer in Zeile 6 freigegeben. Wo wurde eine Referenz darauf erzeugt?",
                ),
                explain: L(
                    "`x` is dropped at the closing brace on line 6, but `r` is used afterwards on line 7: a dangling reference. Rust refuses it instead of reading freed memory.",
                    "`x` wird an der schließenden Klammer in Zeile 6 freigegeben, aber `r` wird danach in Zeile 7 benutzt: eine hängende Referenz. Rust lehnt das ab, statt freigegebenen Speicher zu lesen.",
                ),
            },
            {
                id: "t2",
                kind: "fix",
                prompt: L(
                    "Replace line 1 so the function compiles.",
                    "Ersetze Zeile 1, sodass die Funktion kompiliert.",
                ),
                code: code(r`
fn longest(a: &str, b: &str) -> &str {
    if a.len() >= b.len() { a } else { b }
}

fn main() {
    println!("{}", longest("tree", "ox"));
}`),
                error: code(r`
error[E0106]: missing lifetime specifier
 --> src/main.rs:1:33
  |
1 | fn longest(a: &str, b: &str) -> &str {
  |               ----     ----     ^ expected named lifetime parameter
  |
  = help: this function's return type contains a borrowed value, but the signature does not say whether it is borrowed from §a§ or §b§
help: consider introducing a named lifetime parameter
  |
1 | fn longest<'a>(a: &'a str, b: &'a str) -> &'a str {
  |           ++++     ++          ++          ++`),
                target: [1, 1],
                options: [
                    {
                        code: "fn longest(a: &str, b: &str) -> String {",
                        message: code(r`
error[E0308]: mismatched types
 --> src/main.rs:2:29
  |
1 | fn longest(a: &str, b: &str) -> String {
  |                                 ------ expected §String§ because of return type
2 |     if a.len() >= b.len() { a } else { b }
  |                             ^ expected §String§, found §&str§`),
                    },
                    { code: "fn longest<'a>(a: &'a str, b: &'a str) -> &'a str {", ok: true },
                    {
                        code: "fn longest(a: &str, b: &str) -> &'a str {",
                        message: code(r`
error[E0261]: use of undeclared lifetime name §'a§
 --> src/main.rs:1:34
  |
1 | fn longest(a: &str, b: &str) -> &'a str {
  |                                  ^^ undeclared lifetime`),
                    },
                    {
                        code: "fn longest(a: &str, b: &str) -> &'static str {",
                        message: code(r`
error: lifetime may not live long enough
 --> src/main.rs:2:29
  |
1 | fn longest(a: &str, b: &str) -> &'static str {
  |               - let's call the lifetime of this reference §'1§
2 |     if a.len() >= b.len() { a } else { b }
  |                             ^ returning this value requires that §'1§ must outlive §'static§`),
                    },
                ],
                hint: L(
                    "With two references coming in, the compiler cannot tell which one the result borrows from. You have to name the relation.",
                    "Bei zwei Referenzen als Eingabe weiß der Compiler nicht, von welcher das Ergebnis borgt. Du musst die Beziehung benennen.",
                ),
                explain: L(
                    "With two input references the compiler cannot tell which one the result borrows from. `<'a>` ties both inputs and the output to the same lifetime: the result is valid only as long as both inputs are.",
                    "Bei zwei Eingabe-Referenzen kann der Compiler nicht erkennen, aus welcher das Ergebnis geborgt ist. `<'a>` bindet beide Eingaben und die Ausgabe an dieselbe Lebensdauer: Das Ergebnis ist nur so lange gültig wie beide Eingaben.",
                ),
            },
            {
                id: "t3",
                kind: "choice",
                variant: "compile",
                prompt: L(
                    "Does this compile without any lifetime annotation?",
                    "Kompiliert das ohne jede Lifetime-Annotation?",
                ),
                code: code(r`
fn first_word(s: &str) -> &str {
    s.split(' ').next().unwrap_or("")
}

fn main() {
    println!("{}", first_word("hello world"));
}`),
                result: "compiles",
                options: [
                    {
                        label: L(
                            "No: a returned reference always needs `'a`",
                            "Nein: Eine zurückgegebene Referenz braucht immer `'a`",
                        ),
                        why: L(
                            "Elision fills it in for the common cases.",
                            "Elision ergänzt es für die üblichen Fälle.",
                        ),
                    },
                    {
                        label: L(
                            "Yes: with a single input reference the output borrows from it",
                            "Ja: Bei genau einer Eingabe-Referenz borgt die Ausgabe von ihr",
                        ),
                        correct: true,
                    },
                    {
                        label: L(
                            'No: `unwrap_or("")` returns a local',
                            'Nein: `unwrap_or("")` gibt etwas Lokales zurück',
                        ),
                        why: L(
                            "A string literal is `&'static str`, which outlives everything.",
                            "Ein String-Literal ist `&'static str` und überlebt alles.",
                        ),
                    },
                    {
                        label: L("Yes, but only in release builds", "Ja, aber nur in Release-Builds"),
                        why: L(
                            "Lifetime checking does not depend on the build profile.",
                            "Die Lifetime-Prüfung hängt nicht vom Build-Profil ab.",
                        ),
                    },
                ],
                hint: L(
                    "Count the references among the parameters. One of the elision rules covers exactly this case.",
                    "Zähle die Referenzen unter den Parametern. Eine der Elisionsregeln deckt genau diesen Fall ab.",
                ),
                explain: L(
                    "Elision rule: if there is exactly one input lifetime, it is given to all output references. That is why `first_word` works as written, while `longest(a, b)` needs help.",
                    "Elisionsregel: Gibt es genau eine Eingabe-Lifetime, bekommen alle Ausgabe-Referenzen sie. Darum funktioniert `first_word` so, während `longest(a, b)` Hilfe braucht.",
                ),
            },
            {
                id: "t4",
                kind: "blank",
                prompt: L(
                    "Fill in the lifetime of the returned reference.",
                    "Setze die Lebensdauer der zurückgegebenen Referenz ein.",
                ),
                code: code(r`
fn longer<'a>(x: &'a str, y: &'a str) -> &__1__ str {
    if x.len() > y.len() { x } else { y }
}

fn main() {
    println!("{}", longer("ab", "c"));
}`),
                blanks: [{ accept: ["'a"], choices: ["'a", "'static", "a", "'b"] }],
                wrong: {
                    "'static": L(
                        "`'static` would promise a reference that lives for the whole program. `x` and `y` only live for `'a`.",
                        "`'static` würde eine Referenz versprechen, die das ganze Programm über lebt. `x` und `y` leben nur `'a` lang.",
                    ),
                    a: L(
                        "The name of a lifetime starts with an apostrophe.",
                        "Der Name einer Lebensdauer beginnt mit einem Apostroph.",
                    ),
                    "'b": L(
                        "No lifetime `'b` was declared in the angle brackets.",
                        "Eine Lebensdauer `'b` wurde in den spitzen Klammern nicht deklariert.",
                    ),
                },
                hint: L(
                    "The result is one of the two inputs. Which lifetime do both of them carry?",
                    "Das Ergebnis ist eine der beiden Eingaben. Welche Lebensdauer tragen beide?",
                ),
                explain: L(
                    "The result borrows from `x` or `y`, whose lifetime is `'a`. `'static` would promise it lives for the whole program, which a parameter cannot guarantee.",
                    "Das Ergebnis borgt von `x` oder `y`, deren Lebensdauer `'a` ist. `'static` würde versprechen, dass es das ganze Programm lang lebt, was ein Parameter nicht garantieren kann.",
                ),
            },
            {
                id: "t5",
                kind: "choice",
                variant: "concept",
                prompt: L(
                    "What does `'a` in `fn f<'a>(x: &'a str) -> &'a str` tell the compiler?",
                    "Was sagt `'a` in `fn f<'a>(x: &'a str) -> &'a str` dem Compiler?",
                ),
                options: [
                    {
                        label: L(
                            "The result stays valid at most as long as `x`",
                            "Das Ergebnis bleibt höchstens so lange gültig wie `x`",
                        ),
                        correct: true,
                    },
                    {
                        label: L("`x` is kept alive longer", "`x` wird länger am Leben gehalten"),
                        why: L(
                            "Lifetimes describe, they never extend anything.",
                            "Lebensdauern beschreiben, sie verlängern nie etwas.",
                        ),
                    },
                    {
                        label: L("The function runs for `'a` seconds", "Die Funktion läuft `'a` Sekunden"),
                        why: L(
                            "Lifetimes are about how long references are valid in the code, not time.",
                            "Lebensdauern betreffen die Gültigkeit von Referenzen im Code, nicht Zeit.",
                        ),
                    },
                    {
                        label: L("The string is allocated on the heap", "Der String wird auf dem Heap angelegt"),
                        why: L(
                            "Where memory lives is unrelated to lifetime annotations.",
                            "Wo Speicher liegt, hat mit Lifetime-Annotationen nichts zu tun.",
                        ),
                    },
                ],
                hint: L(
                    "A lifetime annotation changes nothing at run time. It describes how two references relate.",
                    "Eine Lebensdauer-Annotation ändert zur Laufzeit nichts. Sie beschreibt, wie zwei Referenzen zusammenhängen.",
                ),
                explain: L(
                    "`'a` links output to input: the checker then makes sure the caller does not use the result after `x` is gone. Nothing happens at run time; it is a compile-time proof.",
                    "`'a` verknüpft Ausgabe und Eingabe: Der Checker stellt sicher, dass der Aufrufer das Ergebnis nicht benutzt, wenn `x` weg ist. Zur Laufzeit passiert nichts; es ist ein Beweis zur Compilezeit.",
                ),
            },
        ],
    },
    {
        id: "generics-traits",
        title: L("Generics and traits", "Generics und Traits"),
        summary: L("Shared behaviour, bounds and `derive`", "Gemeinsames Verhalten, Bounds und `derive`"),
        lesson: [
            {
                type: "text",
                text: L(
                    "A **trait** describes behaviour a type can have: `trait Speak { fn speak(&self) -> String; }`. `impl Speak for Dog` provides it. **Generics** write code once for many types, and **trait bounds** say what the type must be able to do: `fn talk<T: Speak>(x: &T)`. The compiler generates a specialised copy per concrete type (*monomorphisation*), so there is no run-time cost. `#[derive(Debug, Clone, PartialEq)]` writes common impls for you.",
                    "Ein **Trait** beschreibt Verhalten, das ein Typ haben kann: `trait Speak { fn speak(&self) -> String; }`. `impl Speak for Dog` liefert es. **Generics** schreiben Code einmal für viele Typen, und **Trait-Bounds** sagen, was der Typ können muss: `fn talk<T: Speak>(x: &T)`. Der Compiler erzeugt pro konkretem Typ eine spezialisierte Kopie (*Monomorphisierung*), es gibt also keine Laufzeitkosten. `#[derive(Debug, Clone, PartialEq)]` schreibt gängige Impls für dich.",
                ),
            },
            {
                type: "code",
                play: true,
                code: code(r`
use std::fmt::Display;

fn largest<T: PartialOrd + Copy>(items: &[T]) -> T {
    let mut best = items[0];
    for &i in items {
        if i > best {
            best = i;
        }
    }
    best
}

fn show<T: Display>(x: T) -> String {
    format!("<{x}>")
}

fn main() {
    println!("{} {}", largest(&[3, 9, 4]), show(largest(&[1.5, 0.5])));
}`),
                output: "9 <1.5>",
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
trait Speak {
    fn speak(&self) -> String;
}

struct Dog;
struct Cat;

impl Speak for Dog {
    fn speak(&self) -> String {
        "woof".to_string()
    }
}

impl Speak for Cat {
    fn speak(&self) -> String {
        "meow".to_string()
    }
}

fn talk<T: Speak>(x: &T) {
    println!("{}", x.speak());
}

fn main() {
    talk(&Dog);
    talk(&Cat);
}`),
                options: [
                    { label: "woof\nmeow", correct: true },
                    {
                        label: "meow\nwoof",
                        why: L(
                            "The calls run in the order written: `Dog` first.",
                            "Die Aufrufe laufen in der geschriebenen Reihenfolge: zuerst `Dog`.",
                        ),
                    },
                    {
                        label: "woof\nwoof",
                        why: L(
                            "Each call uses the `impl` of its own type.",
                            "Jeder Aufruf nutzt das `impl` seines eigenen Typs.",
                        ),
                    },
                    {
                        label: L(
                            "It does not compile: `talk` needs two versions",
                            "Es kompiliert nicht: `talk` braucht zwei Versionen",
                        ),
                        why: L(
                            "One generic function serves both types.",
                            "Eine generische Funktion bedient beide Typen.",
                        ),
                    },
                ],
                hint: L(
                    "`talk` calls `speak` of whichever type it gets.",
                    "`talk` ruft `speak` des Typs auf, den es gerade bekommt.",
                ),
                explain: L(
                    "`talk::<Dog>` and `talk::<Cat>` are compiled as separate specialised functions, each calling its type's `speak`.",
                    "`talk::<Dog>` und `talk::<Cat>` werden als getrennte spezialisierte Funktionen kompiliert, die jeweils das `speak` ihres Typs aufrufen.",
                ),
            },
            {
                id: "t2",
                kind: "lines",
                prompt: L("Which line does the compiler reject?", "Welche Zeile lehnt der Compiler ab?"),
                code: code(r`
fn largest<T>(a: T, b: T) -> T {
    if a > b { a } else { b }
}

fn main() {
    println!("{}", largest(3, 7));
}`),
                answer: [2],
                error: code(r`
error[E0369]: binary operation §>§ cannot be applied to type §T§
 --> src/main.rs:2:10
  |
2 |     if a > b { a } else { b }
  |        - ^ - T
  |        |
  |        T
  |
help: consider restricting type parameter §T§ with trait §PartialOrd§
  |
1 | fn largest<T: std::cmp::PartialOrd>(a: T, b: T) -> T {
  |             ++++++++++++++++++++++`),
                wrong: {
                    1: L(
                        "The signature is valid Rust. It just promises nothing about `T`, and the body needs more.",
                        "Die Signatur ist gültiges Rust. Sie verspricht nur nichts über `T`, und der Rumpf braucht mehr.",
                    ),
                    6: L(
                        "The call is fine: both arguments are integers.",
                        "Der Aufruf ist in Ordnung: Beide Argumente sind Ganzzahlen.",
                    ),
                },
                hint: L(
                    "`T` can be any type at all. Can every type be compared with `>`?",
                    "`T` kann jeder beliebige Typ sein. Lässt sich jeder Typ mit `>` vergleichen?",
                ),
                explain: L(
                    "A bare `T` could be any type, and most types cannot be compared. The body may only use what the bounds promise: add `T: PartialOrd`.",
                    "Ein nacktes `T` könnte jeder Typ sein, und die meisten Typen lassen sich nicht vergleichen. Der Rumpf darf nur nutzen, was die Bounds versprechen: Ergänze `T: PartialOrd`.",
                ),
            },
            {
                id: "t3",
                kind: "fix",
                prompt: L(
                    "Replace line 5 so the program compiles and prints the number.",
                    "Ersetze Zeile 5, sodass das Programm kompiliert und die Zahl ausgibt.",
                ),
                code: code(r`
struct Meters(f64);

fn main() {
    let m = Meters(2.5);
    println!("{}", m);
}`),
                error: code(r`
error[E0277]: §Meters§ doesn't implement §std::fmt::Display§
 --> src/main.rs:5:20
  |
5 |     println!("{}", m);
  |               --   ^ §Meters§ cannot be formatted with the default formatter
  |               |
  |               required by this formatting parameter
  |
help: the trait §std::fmt::Display§ is not implemented for §Meters§
 --> src/main.rs:1:1
  |
1 | struct Meters(f64);
  | ^^^^^^^^^^^^^
  = note: in format strings you may be able to use §{:?}§ (or §{:#?}§ for pretty-print) instead`),
                target: [5, 5],
                options: [
                    {
                        code: '    println!("{:?}", m);',
                        message: code(r`
error[E0277]: §Meters§ doesn't implement §Debug§
 --> src/main.rs:5:22
  |
5 |     println!("{:?}", m);
  |               ----   ^ §Meters§ cannot be formatted using §{:?}§ because it doesn't implement §Debug§
  |               |
  |               required by this formatting parameter
  |
  = help: the trait §Debug§ is not implemented for §Meters§
help: consider annotating §Meters§ with §#[derive(Debug)]§
  |
1 + #[derive(Debug)]
2 | struct Meters(f64);
  |`),
                    },
                    { code: '    println!("{}", m.0);', ok: true },
                    {
                        code: '    println!("{m}");',
                        message: code(r`
error[E0277]: §Meters§ doesn't implement §std::fmt::Display§
 --> src/main.rs:5:15
  |
5 |     println!("{m}");
  |               ^^^ §Meters§ cannot be formatted with the default formatter`),
                    },
                ],
                hint: L(
                    "`{}` needs the trait `Display`, which `Meters` does not have. The `f64` inside does.",
                    "`{}` braucht den Trait `Display`, den `Meters` nicht hat. Das `f64` darin hat ihn.",
                ),
                explain: L(
                    "`{}` needs `Display`, which you must implement yourself for your own types; `{:?}` needs `Debug`, which `#[derive(Debug)]` provides. Printing the inner `f64` (`m.0`) sidesteps both.",
                    "`{}` braucht `Display`, das du für eigene Typen selbst implementieren musst; `{:?}` braucht `Debug`, das `#[derive(Debug)]` liefert. Das innere `f64` (`m.0`) auszugeben umgeht beides.",
                ),
            },
            {
                id: "t4",
                kind: "blank",
                prompt: L(
                    "Which derive lets `{:?}` print the struct?",
                    "Welches `derive` erlaubt es, das Struct mit `{:?}` auszugeben?",
                ),
                code: code(r`
#[derive(__1__)]
struct Point {
    x: i32,
    y: i32,
}

fn main() {
    let p = Point { x: 1, y: 2 };
    println!("{:?}", p);
}`),
                blanks: [{ accept: ["Debug"], choices: ["Debug", "Display", "Print", "Clone"] }],
                wrong: {
                    Display: L(
                        "`Display` is for `{}` and cannot be derived. You write it by hand.",
                        "`Display` ist für `{}` und lässt sich nicht ableiten. Man schreibt es von Hand.",
                    ),
                    Print: L("Rust has no trait called `Print`.", "Rust hat keinen Trait namens `Print`."),
                    Clone: L(
                        "`Clone` copies a value. It prints nothing.",
                        "`Clone` kopiert einen Wert. Es gibt nichts aus.",
                    ),
                },
                hint: L("`{:?}` is the debug format.", "`{:?}` ist das Debug-Format."),
                explain: L(
                    "`{:?}` formats with the `Debug` trait. `Display` (for `{}`) cannot be derived, and `Print` does not exist.",
                    "`{:?}` formatiert mit dem Trait `Debug`. `Display` (für `{}`) lässt sich nicht ableiten, und `Print` gibt es nicht.",
                ),
            },
            {
                id: "t5",
                kind: "choice",
                variant: "concept",
                prompt: L(
                    "What does the compiler do with a generic function like `fn talk<T: Speak>(x: &T)`?",
                    "Was macht der Compiler mit einer generischen Funktion wie `fn talk<T: Speak>(x: &T)`?",
                ),
                options: [
                    {
                        label: L(
                            "It creates one specialised copy per concrete type used (monomorphisation)",
                            "Er erzeugt eine spezialisierte Kopie pro verwendetem konkreten Typ (Monomorphisierung)",
                        ),
                        correct: true,
                    },
                    {
                        label: L(
                            "It looks up the method in a table at run time",
                            "Er schlägt die Methode zur Laufzeit in einer Tabelle nach",
                        ),
                        why: L(
                            "That is dynamic dispatch (`dyn Speak`), not generics.",
                            "Das ist dynamischer Dispatch (`dyn Speak`), nicht Generics.",
                        ),
                    },
                    {
                        label: L(
                            "It erases the type and boxes the value",
                            "Er löscht den Typ und packt den Wert in eine Box",
                        ),
                        why: L(
                            "Rust does not box values behind your back.",
                            "Rust packt Werte nicht heimlich in Boxen.",
                        ),
                    },
                    {
                        label: L(
                            "It checks the bound only when the program runs",
                            "Er prüft den Bound erst, wenn das Programm läuft",
                        ),
                        why: L("Bounds are checked at compile time.", "Bounds werden zur Compilezeit geprüft."),
                    },
                ],
                hint: L(
                    "Generics cost nothing at run time. The work happens while compiling.",
                    "Generics kosten zur Laufzeit nichts. Die Arbeit passiert beim Kompilieren.",
                ),
                explain: L(
                    "Static dispatch: the call is resolved at compile time and can be inlined. The price is a larger binary when many types are used; `dyn Trait` trades that for run-time lookup.",
                    "Statischer Dispatch: Der Aufruf wird zur Compilezeit aufgelöst und kann inline werden. Der Preis ist eine größere Binärdatei bei vielen Typen; `dyn Trait` tauscht das gegen Laufzeit-Nachschlagen.",
                ),
            },
        ],
    },
];
