import { m, same } from "@mastery/i18n/text";

import { code, L, program, r } from "./build";
import type { Level } from "./types";

/** Beginner, part two: control flow, ownership, slices, borrowing, text, structs and enums. */
export const BEGINNER_SECOND: readonly Level[] = [
    {
        id: "control-flow",
        title: L("Control flow", "Kontrollfluss"),
        summary: L("`if` as an expression, `loop`, `while` and `for`", "`if` als Ausdruck, `loop`, `while` und `for`"),
        lesson: [
            {
                type: "text",
                text: L(
                    '`if` needs a `bool` (no "truthy" numbers) and is an **expression**: `let x = if c { 1 } else { 2 };`. Loops: `loop` runs until you `break` (and can `break` with a value), `while` checks a condition, `for` walks over anything iterable. `1..4` is the range 1, 2, 3; `1..=4` includes the 4.',
                    "`if` braucht einen `bool` (keine „wahren“ Zahlen) und ist ein **Ausdruck**: `let x = if c { 1 } else { 2 };`. Schleifen: `loop` läuft bis zum `break` (das auch einen Wert mitgeben kann), `while` prüft eine Bedingung, `for` läuft über alles Iterierbare. `1..4` ist die Spanne 1, 2, 3; `1..=4` schließt die 4 ein.",
                ),
            },
            {
                type: "code",
                play: true,
                code: code(r`
fn main() {
    let mut n = 0;
    let found = loop {
        n += 1;
        if n * n > 50 {
            break n;
        }
    };
    for i in (1..=3).rev() {
        println!("{i}");
    }
    println!("first n with n*n > 50: {found}");
}`),
                output: "3\n2\n1\nfirst n with n*n > 50: 8",
                caption: L("`.rev()` walks the range backwards.", "`.rev()` durchläuft die Spanne rückwärts."),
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
    let mut sum = 0;
    for i in 1..4 {
        sum += i;
    }
    println!("{sum}");
}`),
                options: [
                    { label: "10", why: L("`1..4` stops before 4.", "`1..4` hört vor der 4 auf.") },
                    { label: "6", correct: true },
                    {
                        label: "9",
                        why: L(
                            "That is 2 + 3 + 4. `1..4` starts at 1 and stops before 4.",
                            "Das ist 2 + 3 + 4. `1..4` beginnt bei 1 und hört vor der 4 auf.",
                        ),
                    },
                    {
                        label: "4",
                        why: L("That is the end of the range, not a sum.", "Das ist das Ende der Spanne, keine Summe."),
                    },
                ],
                hint: L("`1..4` stops before 4.", "`1..4` endet vor der 4."),
                explain: L(
                    "`1..4` yields 1, 2 and 3, and 1 + 2 + 3 = 6. Write `1..=4` to include the end.",
                    "`1..4` liefert 1, 2 und 3, und 1 + 2 + 3 = 6. Mit `1..=4` ist das Ende eingeschlossen.",
                ),
            },
            {
                id: "t2",
                kind: "lines",
                prompt: L("Which line does the compiler reject?", "Welche Zeile lehnt der Compiler ab?"),
                code: code(r`
fn main() {
    let n = 3;
    if n {
        println!("non-zero");
    }
}`),
                answer: [3],
                error: code(r`
error[E0308]: mismatched types
 --> src/main.rs:3:8
  |
3 |     if n {
  |        ^ expected §bool§, found integer`),
                wrong: {
                    2: L(
                        "Declaring a number is fine. The trouble is how it is used.",
                        "Eine Zahl zu deklarieren ist in Ordnung. Das Problem ist, wie sie benutzt wird.",
                    ),
                },
                hint: L(
                    "What type does `if` expect as its condition? A number is never true or false by itself in Rust.",
                    "Welchen Typ erwartet `if` als Bedingung? Eine Zahl ist in Rust nie von selbst wahr oder falsch.",
                ),
                explain: L(
                    "Conditions must be `bool`. Rust has no truthiness: write `if n != 0`.",
                    "Bedingungen müssen `bool` sein. Rust kennt keine „Wahrheit“ von Zahlen: Schreibe `if n != 0`.",
                ),
            },
            {
                id: "t3",
                kind: "choice",
                variant: "output",
                mono: true,
                prompt: L("What does this program print?", "Was gibt dieses Programm aus?"),
                code: code(r`
fn main() {
    let mut n = 0;
    let result = loop {
        n += 3;
        if n > 10 {
            break n * 2;
        }
    };
    println!("{result}");
}`),
                options: [
                    {
                        label: "12",
                        why: L(
                            "`break n * 2` hands over the doubled value.",
                            "`break n * 2` gibt den verdoppelten Wert zurück.",
                        ),
                    },
                    { label: "24", correct: true },
                    {
                        label: "11",
                        why: L(
                            "`n` jumps in steps of three: 3, 6, 9, 12.",
                            "`n` springt in Dreierschritten: 3, 6, 9, 12.",
                        ),
                    },
                    {
                        label: L("It never ends", "Es endet nie"),
                        why: L("`n` passes 10 after four rounds.", "`n` überschreitet 10 nach vier Runden."),
                    },
                ],
                hint: L(
                    "Follow `n` step by step: 3, 6, 9, ... `break` hands a value back out of the loop.",
                    "Verfolge `n` Schritt für Schritt: 3, 6, 9, ... `break` gibt einen Wert aus der Schleife zurück.",
                ),
                explain: L(
                    "`n` becomes 3, 6, 9, 12; at 12 the condition holds and `break n * 2` makes the whole `loop` evaluate to 24.",
                    "`n` wird 3, 6, 9, 12; bei 12 gilt die Bedingung, und `break n * 2` lässt die ganze `loop` zu 24 auswerten.",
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
    let big = true;
    let label = if big { "large" } else { 0 };
    println!("{label}");
}`),
                error: code(r`
error[E0308]: §if§ and §else§ have incompatible types
 --> src/main.rs:3:43
  |
3 |     let label = if big { "large" } else { 0 };
  |                          -------          ^ expected §&str§, found integer
  |                          |
  |                          expected because of this`),
                target: [3, 3],
                options: [
                    {
                        code: `    let label = if big { "large" } else { 0.0 };`,
                        message: code(r`
error[E0308]: §if§ and §else§ have incompatible types
 --> src/main.rs:3:43
  |
3 |     let label = if big { "large" } else { 0.0 };
  |                          -------          ^^^ expected §&str§, found floating-point number
  |                          |
  |                          expected because of this`),
                    },
                    {
                        code: `    let label = if big { "large" };`,
                        message: code(r`
error[E0317]: §if§ may be missing an §else§ clause
 --> src/main.rs:3:17
  |
3 |     let label = if big { "large" };
  |                 ^^^^^^^^^-------^^
  |                 |        |
  |                 |        found here
  |                 expected §&str§, found §()§`),
                    },
                    { code: `    let label = if big { "large" } else { "small" };`, ok: true },
                ],
                hint: L(
                    "Both branches of an `if` expression must have the same type.",
                    "Beide Zweige eines `if`-Ausdrucks müssen denselben Typ haben.",
                ),
                explain: L(
                    "Both branches of an `if` used as a value must have the same type, and without `else` the missing branch is `()`.",
                    "Beide Zweige eines `if`, das als Wert dient, müssen denselben Typ haben, und ohne `else` ist der fehlende Zweig `()`.",
                ),
            },
            {
                id: "t5",
                kind: "blank",
                prompt: L(
                    "Fill in the range so the program prints 1, 2 and 3.",
                    "Setze die Spanne so ein, dass 1, 2 und 3 ausgegeben werden.",
                ),
                code: code(r`
fn main() {
    for i in __1__ {
        println!("{i}");
    }
}`),
                blanks: [{ accept: ["1..=3", "1..4"], choices: ["1..3", "1..=3", "1..4", "0..3"] }],
                wrong: {
                    "1..3": L(
                        "`1..3` stops before 3: it prints 1 and 2.",
                        "`1..3` endet vor der 3: Es gibt 1 und 2 aus.",
                    ),
                    "0..3": L("`0..3` prints 0, 1 and 2.", "`0..3` gibt 0, 1 und 2 aus."),
                },
                hint: L(
                    "`a..b` leaves `b` out, `a..=b` includes it.",
                    "`a..b` lässt `b` aus, `a..=b` schließt es ein.",
                ),
                explain: L(
                    "`1..=3` and `1..4` both give 1, 2, 3. `1..3` stops at 2, and `0..3` starts at 0.",
                    "`1..=3` und `1..4` ergeben beide 1, 2, 3. `1..3` hört bei 2 auf, und `0..3` beginnt bei 0.",
                ),
            },
        ],
    },
    {
        id: "ownership-move",
        title: L("Ownership and moves", "Ownership und Moves"),
        summary: L("One owner, moves, `Copy` and `clone`", "Ein Eigentümer, Moves, `Copy` und `clone`"),
        lesson: [
            {
                type: "text",
                text: L(
                    "Rust's central idea: **every value has exactly one owner**, and when the owner goes out of scope the value is dropped (memory freed). Assigning or passing a value to a function **moves** ownership; the old name can no longer be used. Types that live entirely on the stack and are cheap to copy (`i32`, `bool`, `char`, `f64`, tuples of those) implement `Copy` and are copied instead.",
                    "Rusts zentrale Idee: **Jeder Wert hat genau einen Eigentümer**, und wenn der Eigentümer den Gültigkeitsbereich verlässt, wird der Wert freigegeben. Zuweisen oder Übergeben an eine Funktion **verschiebt** (move) das Eigentum; der alte Name ist danach nicht mehr nutzbar. Typen, die komplett auf dem Stack liegen und billig zu kopieren sind (`i32`, `bool`, `char`, `f64`, Tupel daraus), implementieren `Copy` und werden stattdessen kopiert.",
                ),
            },
            {
                type: "code",
                play: true,
                code: program`
fn main() {
    let s = String::from("hi"); // ${L("heap data, owned by s", "Daten auf dem Heap, sie gehören s")}
    let t = s;                  // ${L("moved: t owns it now", "verschoben: jetzt gehören sie t")}
    // println!("{s}");         // error[E0382]: ${L("s was moved", "s wurde verschoben")}
    let u = t.clone();          // ${L("an explicit deep copy", "eine ausdrückliche tiefe Kopie")}
    println!("{t} {u}");
}`,
                output: "hi hi",
                caption: L(
                    '`String::from("hi")` turns the quoted text into a `String`: a text with an owner that can grow. The level *String and &str* compares the two.',
                    '`String::from("hi")` macht aus dem Text in Anführungszeichen einen `String`: einen Text mit Eigentümer, der wachsen kann. Das Level *String und &str* vergleicht die beiden.',
                ),
            },
            {
                type: "error",
                message: code(r`
error[E0382]: borrow of moved value: §s§
 --> src/main.rs:4:16
  |
2 |     let s = String::from("hi");
  |         - move occurs because §s§ has type §String§, which does not implement the §Copy§ trait
3 |     let t = s;
  |             - value moved here
4 |     println!("{s}");
  |                ^ value borrowed here after move`),
                caption: L(
                    "The message for uncommenting the `println!`: it names where the value moved.",
                    "Die Meldung, wenn du das `println!` einkommentierst: Sie nennt die Stelle des Moves.",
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
    let s = String::from("hi");
    let t = s;
    println!("{s}");
}`),
                answer: [4],
                error: code(r`
error[E0382]: borrow of moved value: §s§
 --> src/main.rs:4:16
  |
2 |     let s = String::from("hi");
  |         - move occurs because §s§ has type §String§, which does not implement the §Copy§ trait
3 |     let t = s;
  |             - value moved here
4 |     println!("{s}");
  |                ^ value borrowed here after move`),
                wrong: {
                    3: L(
                        "The move in line 3 is allowed. The error is where the old name is used afterwards.",
                        "Der Move in Zeile 3 ist erlaubt. Der Fehler liegt dort, wo der alte Name danach benutzt wird.",
                    ),
                },
                hint: L(
                    "A `String` has exactly one owner. Who owns the text after line 3?",
                    "Ein `String` hat genau einen Eigentümer. Wem gehört der Text nach Zeile 3?",
                ),
                explain: L(
                    "Line 3 moved the `String` into `t`. Line 4 then uses `s`, which no longer owns anything. The error points at the use, and the notes tell you where the move happened.",
                    "Zeile 3 hat den `String` nach `t` verschoben. Zeile 4 nutzt dann `s`, das nichts mehr besitzt. Der Fehler zeigt auf die Verwendung, die Hinweise sagen, wo der Move passierte.",
                ),
            },
            {
                id: "t2",
                kind: "choice",
                variant: "compile",
                prompt: L("Does this compile?", "Kompiliert das?"),
                code: code(r`
fn main() {
    let a = 5;
    let b = a;
    println!("{a} {b}");
}`),
                result: "compiles",
                options: [
                    {
                        label: L("No: `a` was moved into `b`", "Nein: `a` wurde nach `b` verschoben"),
                        why: L(
                            "Integers are `Copy`: the assignment copies them.",
                            "Ganzzahlen sind `Copy`: Die Zuweisung kopiert sie.",
                        ),
                    },
                    { label: L("Yes, it prints `5 5`", "Ja, es gibt `5 5` aus"), correct: true },
                    {
                        label: L("No: you need `a.clone()`", "Nein: Du brauchst `a.clone()`"),
                        why: L("`clone` is not needed for `Copy` types.", "Für `Copy`-Typen braucht es kein `clone`."),
                    },
                    {
                        label: L("Yes, but `b` is 0", "Ja, aber `b` ist 0"),
                        why: L("A copy has the same value.", "Eine Kopie hat denselben Wert."),
                    },
                ],
                hint: L(
                    "Is an `i32` moved or copied on assignment?",
                    "Wird ein `i32` bei der Zuweisung verschoben oder kopiert?",
                ),
                explain: L(
                    "`i32` implements `Copy`, so `let b = a;` copies the value and both names stay usable. A `String` is not `Copy`, which is why the same code with a `String` fails.",
                    "`i32` implementiert `Copy`, also kopiert `let b = a;` den Wert, und beide Namen bleiben nutzbar. Ein `String` ist nicht `Copy`, darum scheitert derselbe Code mit einem `String`.",
                ),
            },
            {
                id: "t3",
                kind: "fix",
                prompt: L(
                    "Replace line 7 so the program compiles and `name` stays usable.",
                    "Ersetze Zeile 7, sodass das Programm kompiliert und `name` nutzbar bleibt.",
                ),
                code: code(r`
fn consume(s: String) {
    println!("{s}");
}

fn main() {
    let name = String::from("Ferris");
    consume(name);
    println!("{name}");
}`),
                error: code(r`
error[E0382]: borrow of moved value: §name§
 --> src/main.rs:8:16
  |
6 |     let name = String::from("Ferris");
  |         ---- move occurs because §name§ has type §String§, which does not implement the §Copy§ trait
7 |     consume(name);
  |             ---- value moved here
8 |     println!("{name}");
  |                ^^^^ value borrowed here after move
  |
note: consider changing this parameter type in function §consume§ to borrow instead if owning the value isn't necessary
 --> src/main.rs:1:15
  |
1 | fn consume(s: String) {
  |    -------    ^^^^^^ this parameter takes ownership of the value
  |    |
  |    in this function`),
                target: [7, 7],
                options: [
                    {
                        code: "    consume(&name);",
                        message: code(r`
error[E0308]: mismatched types
 --> src/main.rs:7:13
  |
7 |     consume(&name);
  |     ------- ^^^^^ expected §String§, found §&String§
  |     |
  |     arguments to this function are incorrect`),
                    },
                    { code: "    consume(name.clone());", ok: true },
                    {
                        code: "    consume(name.as_str());",
                        message: code(r`
error[E0308]: mismatched types
 --> src/main.rs:7:13
  |
7 |     consume(name.as_str());
  |     ------- ^^^^^^^^^^^^^ expected §String§, found §&str§
  |     |
  |     arguments to this function are incorrect`),
                    },
                    {
                        code: "    consume(name, name);",
                        message: code(r`
error[E0061]: this function takes 1 argument but 2 arguments were supplied
 --> src/main.rs:7:5
  |
7 |     consume(name, name);
  |     ^^^^^^^       ---- unexpected argument #2 of type §String§`),
                    },
                ],
                hint: L(
                    "`consume` wants a `String` of its own. How do you hand it one and still keep yours?",
                    "`consume` will einen eigenen `String`. Wie gibst du ihm einen und behältst trotzdem deinen?",
                ),
                explain: L(
                    "`consume` takes ownership, so `name` is gone afterwards. Handing over a `clone()` keeps the original. (Often the better design is to borrow instead, which you will learn in *Borrowing and references*.)",
                    "`consume` übernimmt das Eigentum, danach ist `name` weg. Ein `clone()` zu übergeben behält das Original. (Oft ist es besser, stattdessen zu borgen; das lernst du in *Borgen und Referenzen*.)",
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
    let a = String::from("hi");
    let mut b = a.clone();
    b.push('!');
    println!("{a} {b}");
}`),
                options: [
                    {
                        label: "hi! hi!",
                        why: L(
                            "`clone` made an independent copy; pushing to `b` does not touch `a`.",
                            "`clone` hat eine unabhängige Kopie gemacht; ein `push` auf `b` ändert `a` nicht.",
                        ),
                    },
                    { label: "hi hi!", correct: true },
                    { label: "hi hi", why: L("`b.push('!')` appended to `b`.", "`b.push('!')` hat an `b` angehängt.") },
                    {
                        label: L("It does not compile: `a` was moved", "Es kompiliert nicht: `a` wurde verschoben"),
                        why: L(
                            "`clone()` only borrows `a` and returns a new `String`.",
                            "`clone()` borgt `a` nur und liefert einen neuen `String`.",
                        ),
                    },
                ],
                hint: L(
                    "`clone` makes an independent copy. Changing one does not touch the other.",
                    "`clone` erzeugt eine unabhängige Kopie. Eine Änderung an der einen berührt die andere nicht.",
                ),
                explain: L(
                    "`clone` copies the heap data, so `a` and `b` are two separate strings. Only `b` gets the `!`.",
                    "`clone` kopiert die Heap-Daten, also sind `a` und `b` zwei getrennte Strings. Nur `b` bekommt das `!`.",
                ),
            },
            {
                id: "t5",
                kind: "choice",
                variant: "concept",
                mono: true,
                prompt: L(
                    "After `let y = x;`, which `x` can no longer be used?",
                    "Welches `x` kann nach `let y = x;` nicht mehr benutzt werden?",
                ),
                options: [
                    { label: "let x = 5;", why: L("`i32` is `Copy`.", "`i32` ist `Copy`.") },
                    { label: "let x = 'a';", why: L("`char` is `Copy`.", "`char` ist `Copy`.") },
                    { label: "let x = String::new();", correct: true },
                    {
                        label: "let x = (1, 2.5);",
                        why: L(
                            "A tuple is `Copy` when all of its parts are.",
                            "Ein Tupel ist `Copy`, wenn alle seine Teile es sind.",
                        ),
                    },
                ],
                hint: L(
                    "Which of these types owns memory on the heap and is therefore not `Copy`?",
                    "Welcher dieser Typen besitzt Speicher auf dem Heap und ist deshalb nicht `Copy`?",
                ),
                explain: L(
                    "`String` owns heap memory and is not `Copy`, so assignment moves it. Plain numbers, `bool`, `char` and tuples of them are copied.",
                    "`String` besitzt Heap-Speicher und ist nicht `Copy`, also verschiebt die Zuweisung ihn. Einfache Zahlen, `bool`, `char` und Tupel daraus werden kopiert.",
                ),
            },
        ],
    },
    {
        id: "slices",
        title: L("Arrays, vectors and slices", "Arrays, Vektoren und Slices"),
        summary: L(
            "`[T; N]`, `Vec<T>`, `&[T]` and out-of-range indexes",
            "`[T; N]`, `Vec<T>`, `&[T]` und Indizes außerhalb des Bereichs",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "An **array** `[i32; 3]` has a size that is part of its type and lives on the stack. A **`Vec<i32>`** grows and lives on the heap. A **slice** `&[i32]` is a borrowed view of a run of items in either of them: a pointer plus a length, never an owner. Functions that only read a sequence should take `&[T]`: they then accept arrays, vectors and parts of both.",
                    "Ein **Array** `[i32; 3]` hat eine Größe, die Teil seines Typs ist, und liegt auf dem Stack. Ein **`Vec<i32>`** wächst und liegt auf dem Heap. Ein **Slice** `&[i32]` ist eine geborgte Sicht auf eine Folge von Elementen in einem von beiden: ein Zeiger plus eine Länge, nie ein Eigentümer. Funktionen, die eine Folge nur lesen, sollten `&[T]` nehmen: Dann akzeptieren sie Arrays, Vektoren und Teile von beiden.",
                ),
            },
            {
                type: "text",
                text: L(
                    "`vec![10, 20, 30]` creates a vector. `v[0]` reads its first item (counting starts at 0), `v.len()` counts the items and `v.push(40)` appends one, which needs `let mut v`. A `&` in front of a value **borrows** it: the function gets to look at it, and the owner keeps it. This is a *shared* borrow, for reading only. `&a[1..3]` borrows only the items at index 1 and 2. (`&mut` is a borrow that may also change the value. The next level is all about borrowing.)",
                    "`vec![10, 20, 30]` legt einen Vektor an. `v[0]` liest das erste Element (gezählt wird ab 0), `v.len()` zählt die Elemente und `v.push(40)` hängt eines an, wofür es `let mut v` braucht. Ein `&` vor einem Wert **borgt** ihn: Die Funktion darf ihn ansehen, und der Eigentümer behält ihn. Das ist ein *geteilter* Borrow, nur zum Lesen. `&a[1..3]` borgt nur die Elemente an Index 1 und 2. (`&mut` ist ein Borrow, der den Wert auch ändern darf. Im nächsten Level geht es ganz ums Borgen.)",
                ),
            },
            {
                type: "code",
                play: true,
                code: code(r`
fn total(xs: &[i32]) -> i32 {
    xs.iter().sum()
}

fn main() {
    let array = [1, 2, 3, 4, 5];
    let vector = vec![10, 20, 30];
    println!("{}", total(&array));
    println!("{}", total(&vector));
    println!("{}", total(&array[1..3]));
}`),
                output: "15\n60\n5",
                caption: L(
                    "`xs.iter()` walks over the items one by one, and `.sum()` adds them up. Iterators get a level of their own in Everyday Rust.",
                    "`xs.iter()` geht die Elemente einzeln durch, und `.sum()` addiert sie. Iteratoren bekommen in „Rust im Alltag“ ein eigenes Level.",
                ),
            },
            {
                type: "note",
                tone: "warn",
                text: L(
                    "Indexing past the end is not undefined behaviour as in C: it **panics** at run time (`index out of bounds`). Use `.get(i)` to get an `Option` instead: `Some(item)`, or `None` when there is no such item. You meet `Option` again in *Structs, enums and match*.",
                    "Ein Index hinter dem Ende ist kein undefiniertes Verhalten wie in C: Es **panickt** zur Laufzeit (`index out of bounds`). Mit `.get(i)` bekommst du stattdessen ein `Option`: `Some(element)`, oder `None`, wenn es das Element nicht gibt. `Option` begegnet dir in *Structs, Enums und match* wieder.",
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
    let a = [10, 20, 30, 40, 50];
    let s = &a[1..4];
    println!("{} {}", s.len(), s[0]);
}`),
                options: [
                    {
                        label: "4 20",
                        why: L(
                            "`1..4` stops before index 4: it holds three items, not four.",
                            "`1..4` hört vor Index 4 auf: Es enthält drei Elemente, nicht vier.",
                        ),
                    },
                    {
                        label: "3 10",
                        why: L(
                            "The slice starts at index 1, so its first item is 20.",
                            "Der Slice beginnt bei Index 1, sein erstes Element ist also 20.",
                        ),
                    },
                    { label: "3 20", correct: true },
                    {
                        label: "4 10",
                        why: L(
                            "Both numbers are off: the range has three items and starts at 20.",
                            "Beide Zahlen stimmen nicht: Der Bereich hat drei Elemente und beginnt bei 20.",
                        ),
                    },
                ],
                hint: L("`1..4` covers the indexes 1, 2 and 3.", "`1..4` umfasst die Indizes 1, 2 und 3."),
                explain: L(
                    "`&a[1..4]` is indexes 1, 2 and 3: `[20, 30, 40]`. Its length is 3 and `s[0]` is 20.",
                    "`&a[1..4]` sind die Indizes 1, 2 und 3: `[20, 30, 40]`. Die Länge ist 3 und `s[0]` ist 20.",
                ),
            },
            {
                id: "t2",
                kind: "choice",
                variant: "output",
                prompt: L("What happens when this program runs?", "Was passiert, wenn dieses Programm läuft?"),
                code: code(r`
fn main() {
    let v = vec![1, 2, 3];
    let i = v.len();
    println!("{}", v[i]);
}`),
                result: "panic",
                options: [
                    {
                        label: L("It prints `3`", "Es gibt `3` aus"),
                        why: L(
                            "Indexes start at 0, so the last item is `v[2]`; 3 is the length.",
                            "Indizes beginnen bei 0, das letzte Element ist also `v[2]`; 3 ist die Länge.",
                        ),
                    },
                    {
                        label: L("It prints `0`", "Es gibt `0` aus"),
                        why: L(
                            "Rust never invents a default value for a missing element.",
                            "Rust erfindet nie einen Standardwert für ein fehlendes Element.",
                        ),
                    },
                    {
                        label: L("It panics: index out of bounds", "Es panickt: index out of bounds"),
                        correct: true,
                    },
                    {
                        label: L("It does not compile", "Es kompiliert nicht"),
                        why: L(
                            "The compiler does not know the length of a `Vec`; the check happens at run time.",
                            "Der Compiler kennt die Länge eines `Vec` nicht; die Prüfung passiert zur Laufzeit.",
                        ),
                    },
                ],
                hint: L(
                    "A vector with 3 items has the indexes 0, 1 and 2. Is that checked when compiling or when running?",
                    "Ein Vektor mit 3 Elementen hat die Indizes 0, 1 und 2. Wird das beim Kompilieren oder beim Ausführen geprüft?",
                ),
                explain: L(
                    "The valid indexes of a vector of 3 items are 0, 1 and 2. `v[3]` panics with `index out of bounds: the len is 3 but the index is 3`. `v.get(3)` would return `None`.",
                    "Die gültigen Indizes eines Vektors mit 3 Elementen sind 0, 1 und 2. `v[3]` panickt mit `index out of bounds: the len is 3 but the index is 3`. `v.get(3)` würde `None` liefern.",
                ),
            },
            {
                id: "t3",
                kind: "fix",
                prompt: L(
                    "Replace line 4 so the program compiles.",
                    "Ersetze Zeile 4, sodass das Programm kompiliert.",
                ),
                code: code(r`
fn total(xs: &[i32]) -> i32 { xs.iter().sum() }
fn main() {
    let v = vec![1, 2, 3];
    println!("{}", total(v));
}`),
                error: code(r`
error[E0308]: mismatched types
 --> src/main.rs:4:26
  |
4 |     println!("{}", total(v));
  |                    ----- ^ expected §&[i32]§, found §Vec<{integer}>§
  |                    |
  |                    arguments to this function are incorrect
  |
  = note: expected reference §&[i32]§
                found struct §Vec<{integer}>§
help: consider borrowing here
  |
4 |     println!("{}", total(&v));
  |                          +`),
                target: [4, 4],
                options: [
                    {
                        code: `    println!("{}", total(v.clone()));`,
                        message: code(r`
error[E0308]: mismatched types
 --> src/main.rs:4:26
  |
4 |     println!("{}", total(v.clone()));
  |                    ----- ^^^^^^^^^ expected §&[i32]§, found §Vec<{integer}>§
  |                    |
  |                    arguments to this function are incorrect`),
                    },
                    { code: `    println!("{}", total(&v));`, ok: true },
                    {
                        code: `    println!("{}", total(&mut v));`,
                        why: L(
                            "`&mut v` needs `let mut v`, and `total` only reads: a shared borrow is all it needs.",
                            "`&mut v` braucht `let mut v`, und `total` liest nur: Ein geteilter Borrow reicht.",
                        ),
                    },
                ],
                hint: L(
                    "`total` asks for a borrowed slice `&[i32]`, but gets the whole `Vec` by value.",
                    "`total` verlangt einen geborgten Slice `&[i32]`, bekommt aber den ganzen `Vec` als Wert.",
                ),
                explain: L(
                    "`total` takes a slice, a borrowed view. `&v` borrows the vector and coerces to `&[i32]`; passing `v` or a clone would hand over an owned `Vec`. (`{integer}` in the message is how rustc writes a number type it has not pinned down yet.)",
                    "`total` nimmt einen Slice, eine geborgte Sicht. `&v` borgt den Vektor und wird zu `&[i32]`; `v` oder ein Klon würde einen eigenen `Vec` übergeben. (`{integer}` in der Meldung ist rustcs Schreibweise für einen Zahlentyp, der noch nicht festgelegt ist.)",
                ),
            },
            {
                id: "t4",
                kind: "blank",
                prompt: L(
                    "Return a slice of the first two items.",
                    "Gib einen Slice der ersten beiden Elemente zurück.",
                ),
                code: code(r`
fn first_two(xs: &[i32]) -> &[i32] {
    &xs[__1__]
}`),
                blanks: [{ accept: ["..2", "0..2"], choices: ["..2", "..=2", "1..2", "2.."] }],
                wrong: {
                    "..=2": L(
                        "`..=2` includes index 2: that is three items.",
                        "`..=2` schließt Index 2 ein: Das sind drei Elemente.",
                    ),
                    "1..2": L("`1..2` is only the item at index 1.", "`1..2` ist nur das Element an Index 1."),
                    "2..": L(
                        "`2..` starts at index 2 and runs to the end.",
                        "`2..` beginnt bei Index 2 und läuft bis zum Ende.",
                    ),
                },
                hint: L(
                    "The end of a range is left out, unless you write `..=`.",
                    "Das Ende eines Bereichs gehört nicht dazu, außer du schreibst `..=`.",
                ),
                explain: L(
                    "`..2` (or `0..2`) is index 0 and 1. `..=2` would include index 2, `1..2` is one item, and `2..` starts at the third.",
                    "`..2` (oder `0..2`) sind Index 0 und 1. `..=2` würde Index 2 einschließen, `1..2` ist ein Element, und `2..` beginnt beim dritten.",
                ),
            },
            {
                id: "t5",
                kind: "arrange",
                prompt: L(
                    "Put the lines in order so the program prints the sum of the first two items.",
                    "Bringe die Zeilen in Reihenfolge, sodass das Programm die Summe der ersten beiden Elemente ausgibt.",
                ),
                lines: [
                    "fn main() {",
                    "    let v = vec![5, 3, 8];",
                    "    let part = &v[..2];",
                    "    let total: i32 = part.iter().sum();",
                    `    println!("{total}");`,
                    "}",
                ],
                start: [0, 3, 1, 4, 2, 5],
                output: "8",
                hint: L(
                    "Every name has to be declared before the line that uses it: `v`, then `part`, then `total`.",
                    "Jeder Name muss vor der Zeile deklariert sein, die ihn benutzt: erst `v`, dann `part`, dann `total`.",
                ),
                explain: L(
                    "Each line needs the one before: the vector, then a slice of it, then the sum of the slice, then the print.",
                    "Jede Zeile braucht die vorige: der Vektor, dann ein Slice davon, dann die Summe des Slice, dann die Ausgabe.",
                ),
            },
        ],
    },
    {
        id: "borrowing",
        title: L("Borrowing and references", "Borgen und Referenzen"),
        summary: L("`&`, `&mut` and the one-writer rule", "`&`, `&mut` und die Ein-Schreiber-Regel"),
        lesson: [
            {
                type: "text",
                text: L(
                    "A reference **borrows** a value without owning it. `&T` is a shared (read-only) borrow, `&mut T` an exclusive one. The borrow checker enforces one rule: at any moment you may have **either any number of `&` or exactly one `&mut`**, never both, and a reference may never outlive its value.",
                    "Eine Referenz **borgt** einen Wert, ohne ihn zu besitzen. `&T` ist ein geteilter (lesender) Borrow, `&mut T` ein exklusiver. Der Borrow Checker erzwingt eine Regel: Zu jedem Zeitpunkt gibt es **entweder beliebig viele `&` oder genau ein `&mut`**, nie beides, und eine Referenz darf ihren Wert nie überleben.",
                ),
            },
            {
                type: "code",
                play: true,
                code: code(r`
fn len_of(s: &String) -> usize {
    s.len()
}

fn shout(s: &mut String) {
    s.push('!');
}

fn main() {
    let mut text = String::from("hey");
    println!("{}", len_of(&text));
    shout(&mut text);
    println!("{text}");
}`),
                output: "3\nhey!",
            },
            {
                type: "text",
                text: L(
                    "The tasks use the vector from the last level. Appending changes it, so `v.push(4)` needs `&mut` access to the whole vector, even while something else only looks at one item.",
                    "Die Aufgaben benutzen den Vektor aus dem letzten Level. Anhängen ändert ihn, also braucht `v.push(4)` `&mut`-Zugriff auf den ganzen Vektor, auch wenn etwas anderes nur ein Element ansieht.",
                ),
            },
            {
                type: "note",
                tone: "tip",
                text: L(
                    "A borrow lasts until its **last use**, not until the end of the block (non-lexical lifetimes). Often the fix for a borrow error is simply to finish using the reference earlier, or to create it later.",
                    "Ein Borrow dauert bis zu seiner **letzten Verwendung**, nicht bis zum Blockende (Non-Lexical Lifetimes). Oft hilft gegen einen Borrow-Fehler schon, die Referenz früher zum letzten Mal zu benutzen oder sie erst später anzulegen.",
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
    let mut v = vec![1, 2, 3];
    let first = &v[0];
    v.push(4);
    println!("{first}");
}`),
                answer: [4],
                error: code(r`
error[E0502]: cannot borrow §v§ as mutable because it is also borrowed as immutable
 --> src/main.rs:4:5
  |
3 |     let first = &v[0];
  |                  - immutable borrow occurs here
4 |     v.push(4);
  |     ^^^^^^^^^ mutable borrow occurs here
5 |     println!("{first}");
  |                ----- immutable borrow later used here`),
                wrong: {
                    3: L(
                        "A shared borrow is always allowed by itself. The clash comes when `v` is changed while the borrow is alive.",
                        "Ein geteilter Borrow ist für sich immer erlaubt. Der Konflikt entsteht, wenn `v` geändert wird, solange der Borrow lebt.",
                    ),
                    5: L(
                        "Line 5 only reads `first`. It is the reason the borrow is still alive, but the compiler reports the change in between.",
                        "Zeile 5 liest `first` nur. Sie ist der Grund, warum der Borrow noch lebt, aber der Compiler meldet die Änderung dazwischen.",
                    ),
                },
                hint: L(
                    "`first` borrows from `v` and is still used in line 5. What does `push` need from `v`?",
                    "`first` borgt von `v` und wird in Zeile 5 noch benutzt. Was braucht `push` von `v`?",
                ),
                explain: L(
                    "`first` borrows into the vector. `push` may reallocate and move all elements, which would leave `first` dangling, so a `&mut` is not allowed while `first` is still used on line 5.",
                    "`first` borgt in den Vektor hinein. `push` kann neu allozieren und alle Elemente verschieben, wodurch `first` ins Leere zeigen würde; daher ist ein `&mut` nicht erlaubt, solange `first` in Zeile 5 noch benutzt wird.",
                ),
            },
            {
                id: "t2",
                kind: "arrange",
                prompt: L(
                    "Put the lines in an order the borrow checker accepts.",
                    "Bringe die Zeilen in eine Reihenfolge, die der Borrow Checker akzeptiert.",
                ),
                lines: [
                    "fn main() {",
                    "    let mut v = vec![1, 2, 3];",
                    "    let first = &v[0];",
                    `    println!("{first}");`,
                    "    v.push(4);",
                    "}",
                ],
                start: [0, 4, 2, 1, 3, 5],
                accept: [[0, 1, 4, 2, 3, 5]],
                output: "1",
                hint: L(
                    "A borrow ends after its last use. When `push` runs, `first` must either be done with or not exist yet.",
                    "Ein Borrow endet nach seiner letzten Verwendung. Wenn `push` läuft, darf `first` nicht mehr gebraucht werden oder noch gar nicht existieren.",
                ),
                explain: L(
                    "The borrow `first` must end before `v.push(4)`: use it first, then push. Pushing before borrowing also works, because then nothing is borrowed during the push.",
                    "Der Borrow `first` muss vor `v.push(4)` enden: erst benutzen, dann pushen. Auch erst pushen und dann borgen geht, denn dann ist während des `push` nichts geborgt.",
                ),
            },
            {
                id: "t3",
                kind: "choice",
                variant: "compile",
                prompt: L("Does this compile?", "Kompiliert das?"),
                code: code(r`
fn main() {
    let mut s = String::from("hi");
    let r = &s;
    println!("{r}");
    s.push('!');
    println!("{s}");
}`),
                result: "compiles",
                options: [
                    {
                        label: L(
                            "No: `s` is borrowed by `r` when `push` runs",
                            "Nein: `s` ist durch `r` geborgt, wenn `push` läuft",
                        ),
                        why: L(
                            "`r` is not used after line 4, so its borrow has ended.",
                            "`r` wird nach Zeile 4 nicht mehr benutzt, der Borrow ist also zu Ende.",
                        ),
                    },
                    {
                        label: L("Yes, it prints `hi` and then `hi!`", "Ja, es gibt `hi` und dann `hi!` aus"),
                        correct: true,
                    },
                    {
                        label: L("No: `println!` moves `r`", "Nein: `println!` verschiebt `r`"),
                        why: L("`println!` only borrows its arguments.", "`println!` borgt seine Argumente nur."),
                    },
                    {
                        label: L("Yes, but only with `mut r`", "Ja, aber nur mit `mut r`"),
                        why: L("`r` is never reassigned.", "`r` wird nie neu zugewiesen."),
                    },
                ],
                hint: L("Where is `r` used for the last time?", "Wo wird `r` zum letzten Mal benutzt?"),
                explain: L(
                    "A borrow lasts until its last use. `r` is last used on line 4, so line 5 may mutate `s`.",
                    "Ein Borrow dauert bis zur letzten Verwendung. `r` wird zuletzt in Zeile 4 benutzt, also darf Zeile 5 `s` ändern.",
                ),
            },
            {
                id: "t4",
                kind: "fix",
                prompt: L(
                    "Replace line 1 so the function may change the string.",
                    "Ersetze Zeile 1, damit die Funktion den String ändern darf.",
                ),
                code: code(r`
fn add_exclaim(s: &String) {
    s.push('!');
}

fn main() {
    let mut text = String::from("hi");
    add_exclaim(&mut text);
    println!("{text}");
}`),
                error: code(r`
error[E0596]: cannot borrow §*s§ as mutable, as it is behind a §&§ reference
 --> src/main.rs:2:5
  |
2 |     s.push('!');
  |     ^ §s§ is a §&§ reference, so it cannot be borrowed as mutable
  |
help: consider changing this to be a mutable reference
  |
1 | fn add_exclaim(s: &mut String) {
  |                    +++`),
                target: [1, 1],
                options: [
                    {
                        code: "fn add_exclaim(s: String) {",
                        message: code(r`
error[E0308]: mismatched types
 --> src/main.rs:7:17
  |
7 |     add_exclaim(&mut text);
  |     ----------- ^^^^^^^^^ expected §String§, found §&mut String§
  |     |
  |     arguments to this function are incorrect`),
                    },
                    { code: "fn add_exclaim(s: &mut String) {", ok: true },
                    {
                        code: "fn add_exclaim(mut s: &String) {",
                        message: code(r`
error[E0596]: cannot borrow §*s§ as mutable, as it is behind a §&§ reference
 --> src/main.rs:2:5
  |
2 |     s.push('!');
  |     ^ §s§ is a §&§ reference, so it cannot be borrowed as mutable`),
                    },
                    {
                        code: "fn add_exclaim(s: &str) {",
                        message: code(r`
error[E0599]: no method named §push§ found for reference §&str§ in the current scope
 --> src/main.rs:2:7
  |
2 |     s.push('!');
  |       ^^^^ method not found in §&str§`),
                    },
                ],
                hint: L(
                    "The caller already passes `&mut text`. The parameter type has to match that.",
                    "Der Aufrufer übergibt schon `&mut text`. Der Parametertyp muss dazu passen.",
                ),
                explain: L(
                    "Changing data through a reference needs a `&mut` reference. A `mut` on the parameter name only lets you re-point the reference itself.",
                    "Daten über eine Referenz zu ändern braucht eine `&mut`-Referenz. Ein `mut` am Parametername erlaubt nur, die Referenz selbst umzubiegen.",
                ),
            },
            {
                id: "t5",
                kind: "choice",
                variant: "concept",
                prompt: L(
                    "How many `&mut` borrows of one value may be alive at the same time?",
                    "Wie viele `&mut`-Borrows desselben Werts dürfen gleichzeitig leben?",
                ),
                options: [
                    {
                        label: L("Any number", "Beliebig viele"),
                        why: L(
                            "That would allow two writers to change the same data.",
                            "Das ließe zwei Schreiber dieselben Daten ändern.",
                        ),
                    },
                    {
                        label: L("Exactly one, and no `&` next to it", "Genau einen, und kein `&` daneben"),
                        correct: true,
                    },
                    {
                        label: L(
                            "Two, if they are in different functions",
                            "Zwei, wenn sie in verschiedenen Funktionen liegen",
                        ),
                        why: L(
                            "The rule does not care about functions, only about overlapping lifetimes.",
                            "Die Regel kümmert sich nicht um Funktionen, nur um sich überlappende Lebensdauern.",
                        ),
                    },
                    {
                        label: L(
                            "One, but shared borrows may coexist",
                            "Einen, aber geteilte Borrows dürfen daneben existieren",
                        ),
                        why: L(
                            "A reader would see data change underneath it.",
                            "Ein Leser sähe, wie sich die Daten unter ihm ändern.",
                        ),
                    },
                ],
                hint: L(
                    "The rule is: many readers or one writer, never both.",
                    "Die Regel lautet: viele Leser oder ein Schreiber, nie beides.",
                ),
                explain: L(
                    "Either many readers or one writer. That one rule rules out data races and iterator invalidation at compile time.",
                    "Entweder viele Leser oder ein Schreiber. Diese eine Regel schließt Data Races und ungültige Iteratoren schon zur Compilezeit aus.",
                ),
            },
        ],
    },
    {
        id: "string-and-str",
        title: L(m`${same("String")} and ${same("&str")}`, m`${same("String")} und ${same("&str")}`),
        summary: L(
            "Owned text, borrowed text and which one a function should take",
            "Eigener Text, geborgter Text und welchen eine Funktion nehmen sollte",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    'Rust has two main types for text, and you have seen both. A **`String`** owns its text: the characters live on the heap, it can grow, and it is freed with its owner. A **`&str`** (say "string slice") is a borrowed view of text that lives somewhere else: a pointer and a length, like the slice `&[i32]` of a vector. A text in quotes such as `"hello"` is a `&str`: it points at bytes stored inside the program itself.',
                    'Rust hat zwei wichtige Typen für Text, und beide hast du schon gesehen. Ein **`String`** besitzt seinen Text: Die Zeichen liegen auf dem Heap, er kann wachsen und wird mit seinem Eigentümer freigegeben. Ein **`&str`** (gesprochen „String Slice“) ist eine geborgte Sicht auf Text, der anderswo liegt: ein Zeiger und eine Länge, wie der Slice `&[i32]` eines Vektors. Ein Text in Anführungszeichen wie `"hello"` ist ein `&str`: Er zeigt auf Bytes, die im Programm selbst gespeichert sind.',
                ),
            },
            {
                type: "code",
                play: true,
                code: program`
fn first_three(text: &str) -> &str {
    &text[0..3]
}

fn main() {
    let literal: &str = "hello"; // ${L("borrowed: the text is part of the program", "geborgt: Der Text ist Teil des Programms")}
    let mut owned = String::from(literal); // ${L("an own copy on the heap", "eine eigene Kopie auf dem Heap")}
    owned.push('!'); // ${L("one character", "ein Zeichen")}
    owned.push_str(" there"); // ${L("a piece of text", "ein Stück Text")}
    println!("{owned}");

    // ${L("&owned works where a &str is expected", "&owned passt, wo ein &str erwartet wird")}
    println!("{} {}", first_three(&owned), first_three(literal));

    let joined = owned + ", " + literal; // ${L("+ takes the String on its left", "+ nimmt sich den String links")}
    println!("{joined}");
}`,
                output: "hello! there\nhel hel\nhello! there, hello",
            },
            {
                type: "text",
                text: L(
                    'From `&str` to `String`: `String::from(s)`, `s.to_string()` or `s.to_owned()`. The other way costs nothing: `&owned` or `&owned[0..3]` borrows it as a `&str`. So a function that only **reads** text takes `&str` and works with both; it takes or returns a `String` when it needs to own the text. `a + &b` moves `a` and appends a borrow of `b`; `format!("{a}{b}")` builds a new `String` and moves neither.',
                    'Von `&str` zu `String`: `String::from(s)`, `s.to_string()` oder `s.to_owned()`. Der Rückweg kostet nichts: `&owned` oder `&owned[0..3]` borgt ihn als `&str`. Eine Funktion, die Text nur **liest**, nimmt also `&str` und arbeitet mit beiden; einen `String` nimmt oder liefert sie, wenn sie den Text besitzen muss. `a + &b` verschiebt `a` und hängt einen Borrow von `b` an; `format!("{a}{b}")` baut einen neuen `String` und verschiebt keinen der beiden.',
                ),
            },
            {
                type: "note",
                tone: "tip",
                text: L(
                    "`len()` counts **bytes**, and so do the numbers in `&s[0..3]`. For English letters that is one byte each; letters like `é` take more, and a cut in the middle of one panics.",
                    "`len()` zählt **Bytes**, ebenso die Zahlen in `&s[0..3]`. Bei englischen Buchstaben ist es je ein Byte; Buchstaben wie `é` brauchen mehr, und ein Schnitt mitten hindurch panickt.",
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
    let mut name = String::from("Rust");
    name.push_str("acean");
    let start: &str = &name[0..4];
    println!("{start} {name} {}", name.len());
}`),
                options: [
                    { label: "Rust Rustacean 9", correct: true },
                    {
                        label: "Rust Rustacean 4",
                        why: L(
                            "`name.len()` measures the whole `String`, not the slice `start`.",
                            "`name.len()` misst den ganzen `String`, nicht den Slice `start`.",
                        ),
                    },
                    {
                        label: "Rust Rust 4",
                        why: L(
                            "`push_str` changed `name`: the text was appended.",
                            "`push_str` hat `name` verändert: Der Text wurde angehängt.",
                        ),
                    },
                    {
                        label: "Rusta Rustacean 9",
                        why: L(
                            "`0..4` stops before byte 4, so the slice has four letters.",
                            "`0..4` hört vor Byte 4 auf, der Slice hat also vier Buchstaben.",
                        ),
                    },
                ],
                hint: L(
                    "First find out what `name` holds after `push_str`. The range `0..4` covers four bytes.",
                    "Finde zuerst heraus, was `name` nach `push_str` enthält. Der Bereich `0..4` umfasst vier Bytes.",
                ),
                explain: L(
                    "`push_str` makes `name` `Rustacean`, nine bytes long. `&name[0..4]` borrows its first four: `Rust`.",
                    "`push_str` macht `name` zu `Rustacean`, neun Bytes lang. `&name[0..4]` borgt die ersten vier: `Rust`.",
                ),
            },
            {
                id: "t2",
                kind: "lines",
                prompt: L("Which line does the compiler reject?", "Welche Zeile lehnt der Compiler ab?"),
                code: code(r`
fn main() {
    let mut greeting = "hi";
    greeting.push('!');
    println!("{greeting}");
}`),
                answer: [3],
                error: code(r`
error[E0599]: no method named §push§ found for reference §&str§ in the current scope
 --> src/main.rs:3:14
  |
3 |     greeting.push('!');
  |              ^^^^ method not found in §&str§`),
                wrong: {
                    2: L(
                        "A `let mut` with a text in quotes is fine. Ask what type `greeting` gets.",
                        "Ein `let mut` mit einem Text in Anführungszeichen ist in Ordnung. Frage dich, welchen Typ `greeting` bekommt.",
                    ),
                    4: L("Printing a `&str` is fine.", "Einen `&str` auszugeben ist in Ordnung."),
                },
                hint: L(
                    "What is the type of a text in quotes? Can that type grow?",
                    "Welchen Typ hat ein Text in Anführungszeichen? Kann dieser Typ wachsen?",
                ),
                explain: L(
                    'A literal is a `&str`, a view it cannot grow; `mut` only lets `greeting` point at another text. To append, start with a `String`: `String::from("hi")`.',
                    'Ein Literal ist ein `&str`, eine Sicht, die nicht wachsen kann; `mut` erlaubt nur, dass `greeting` auf einen anderen Text zeigt. Zum Anhängen beginne mit einem `String`: `String::from("hi")`.',
                ),
            },
            {
                id: "t3",
                kind: "fix",
                prompt: L(
                    "Replace line 1 so that both calls compile.",
                    "Ersetze Zeile 1, sodass beide Aufrufe kompilieren.",
                ),
                code: code(r`
fn shout(s: &String) -> String {
    s.to_uppercase()
}

fn main() {
    let name = String::from("ferris");
    println!("{}", shout(&name));
    println!("{}", shout("crab"));
}`),
                error: code(r`
error[E0308]: mismatched types
 --> src/main.rs:8:26
  |
8 |     println!("{}", shout("crab"));
  |                    ----- ^^^^^^ expected §&String§, found §&str§
  |                    |
  |                    arguments to this function are incorrect
  |
  = note: expected reference §&String§
             found reference §&'static str§`),
                target: [1, 1],
                options: [
                    {
                        code: "fn shout(s: String) -> String {",
                        message: code(r`
error[E0308]: mismatched types
 --> src/main.rs:7:26
  |
7 |     println!("{}", shout(&name));
  |                    ----- ^^^^^ expected §String§, found §&String§
  |                    |
  |                    arguments to this function are incorrect`),
                    },
                    { code: "fn shout(s: &str) -> String {", ok: true },
                    {
                        code: "fn shout(s: &mut String) -> String {",
                        message: code(r`
error[E0308]: mismatched types
 --> src/main.rs:7:26
  |
7 |     println!("{}", shout(&name));
  |                    ----- ^^^^^ types differ in mutability
  |                    |
  |                    arguments to this function are incorrect
  |
  = note: expected mutable reference §&mut String§
                     found reference §&String§`),
                    },
                    {
                        code: "fn shout(s: str) -> String {",
                        message: code(r`
error[E0277]: the size for values of type §str§ cannot be known at compilation time
 --> src/main.rs:1:13
  |
1 | fn shout(s: str) -> String {
  |             ^^^ doesn't have a size known at compile-time`),
                    },
                ],
                hint: L(
                    "Which parameter type accepts a borrowed `String` and a text in quotes?",
                    "Welcher Parametertyp nimmt einen geborgten `String` und einen Text in Anführungszeichen?",
                ),
                explain: L(
                    '`&str` accepts both: `&name` is turned into a `&str` automatically, and `"crab"` already is one. `&String` would force every caller to own a `String` first.',
                    '`&str` nimmt beides: `&name` wird automatisch zu einem `&str`, und `"crab"` ist schon einer. `&String` würde jeden Aufrufer zwingen, erst einen `String` zu besitzen.',
                ),
            },
            {
                id: "t4",
                kind: "blank",
                prompt: L(
                    "Make an owned copy of the text, then borrow it again.",
                    "Mach aus dem Text eine eigene Kopie und borge sie dann wieder.",
                ),
                code: code(r`
fn main() {
    let literal = "crab";
    let owned: String = literal.__1__();
    let view: &str = __2__owned;
    println!("{owned} {view}");
}`),
                blanks: [
                    { accept: ["to_string", "to_owned"], choices: ["to_string", "clone", "len", "chars"] },
                    { accept: ["&"], choices: ["&", "*", "mut "] },
                ],
                wrong: {
                    clone: L(
                        "Cloning a `&str` only copies the reference: you get a `&str` again, not a `String`.",
                        "`clone` auf einem `&str` kopiert nur die Referenz: Du bekommst wieder einen `&str`, keinen `String`.",
                    ),
                    len: L(
                        "`len` returns a number, the count of bytes.",
                        "`len` liefert eine Zahl, die Anzahl der Bytes.",
                    ),
                    chars: L(
                        "`chars` gives the characters one by one, not a `String`.",
                        "`chars` liefert die Zeichen einzeln, keinen `String`.",
                    ),
                    "*": L(
                        "`*owned` is the bare text `str`, which has no fixed size. You want a reference to it.",
                        "`*owned` ist der blanke Text `str` ohne feste Größe. Du willst eine Referenz darauf.",
                    ),
                    "mut ": L("`mut` alone does not borrow anything.", "`mut` allein borgt nichts."),
                },
                hint: L(
                    "The first gap turns a `&str` into a `String`. The second one borrows.",
                    "Die erste Lücke macht aus einem `&str` einen `String`. Die zweite borgt.",
                ),
                explain: L(
                    "`to_string()` (or `to_owned()`) copies the text into a new `String`. `&owned` borrows that `String` as a `&str`, without copying.",
                    "`to_string()` (oder `to_owned()`) kopiert den Text in einen neuen `String`. `&owned` borgt diesen `String` als `&str`, ohne zu kopieren.",
                ),
            },
            {
                id: "t5",
                kind: "choice",
                variant: "compile",
                prompt: L("Does this compile?", "Kompiliert das?"),
                code: code(r`
fn main() {
    let a = String::from("ab");
    let b = String::from("cd");
    let c = a + &b;
    println!("{a} {c}");
}`),
                result: "error",
                options: [
                    {
                        label: L("Yes, it prints `ab abcd`", "Ja, es gibt `ab abcd` aus"),
                        why: L(
                            "`+` does not copy its left side; it takes it over.",
                            "`+` kopiert seine linke Seite nicht, es übernimmt sie.",
                        ),
                    },
                    {
                        label: L("No: `a` was moved by `+`", "Nein: `a` wurde durch `+` verschoben"),
                        correct: true,
                    },
                    {
                        label: L("No: two strings cannot be added", "Nein: Zwei Strings lassen sich nicht addieren"),
                        why: L(
                            "A `String` plus a `&str` is allowed, and `&b` counts as one.",
                            "Ein `String` plus ein `&str` ist erlaubt, und `&b` zählt als solcher.",
                        ),
                    },
                    {
                        label: L("No: `b` was moved by `+`", "Nein: `b` wurde durch `+` verschoben"),
                        why: L("`&b` only lends `b`.", "`&b` verleiht `b` nur."),
                    },
                ],
                hint: L(
                    "Look at the two sides of `+`: one has a `&`, the other does not.",
                    "Sieh dir die beiden Seiten von `+` an: Die eine hat ein `&`, die andere nicht.",
                ),
                explain: L(
                    'The `String` left of `+` is moved and reused for the result, so `a` is gone. `format!("{a}{b}")` would keep both.',
                    'Der `String` links von `+` wird verschoben und für das Ergebnis weiterverwendet, `a` ist also weg. `format!("{a}{b}")` würde beide behalten.',
                ),
            },
        ],
    },
    {
        id: "structs-enums",
        title: L("Structs, enums and match", "Structs, Enums und match"),
        summary: L(
            "Your own types, methods and exhaustive matching",
            "Eigene Typen, Methoden und vollständiges Matchen",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "A `struct` groups named fields; `impl` adds methods (`&self` borrows, `&mut self` borrows mutably, `self` takes ownership). An `enum` is one of several variants, and each can carry its own data. `match` takes a value apart and must be **exhaustive**: the compiler refuses a `match` that forgets a variant.",
                    "Ein `struct` bündelt benannte Felder; `impl` fügt Methoden hinzu (`&self` borgt, `&mut self` borgt veränderlich, `self` übernimmt das Eigentum). Ein `enum` ist eine von mehreren Varianten, und jede kann eigene Daten tragen. `match` zerlegt einen Wert und muss **vollständig** sein: Der Compiler lehnt ein `match` ab, das eine Variante vergisst.",
                ),
            },
            {
                type: "code",
                play: true,
                code: code(r`
#[derive(Debug)]
enum Shape {
    Circle(f64),
    Rect { w: f64, h: f64 },
}

impl Shape {
    fn area(&self) -> f64 {
        match self {
            Shape::Circle(r) => 3.14 * r * r,
            Shape::Rect { w, h } => w * h,
        }
    }
}

fn main() {
    let shapes = [Shape::Circle(1.0), Shape::Rect { w: 2.0, h: 3.0 }];
    for s in &shapes {
        println!("{:?} has area {}", s, s.area());
    }
}`),
                output: "Circle(1.0) has area 3.14\nRect { w: 2.0, h: 3.0 } has area 6",
                caption: L(
                    "`#[derive(Debug)]` lets `{:?}` print a value of your own type, handy while developing.",
                    "`#[derive(Debug)]` erlaubt es, mit `{:?}` einen Wert deines eigenen Typs auszugeben, praktisch beim Entwickeln.",
                ),
            },
            {
                type: "text",
                text: L(
                    "`Option<T>` is an enum from the standard library: `Some(value)` or `None`. Rust has no `null`; a value that may be missing says so in its type.",
                    "`Option<T>` ist ein Enum der Standardbibliothek: `Some(wert)` oder `None`. Rust hat kein `null`; ein Wert, der fehlen kann, sagt das in seinem Typ.",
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
struct Point {
    x: i32,
    y: i32,
}

impl Point {
    fn sum(&self) -> i32 {
        self.x + self.y
    }
}

fn main() {
    let p = Point { x: 3, y: 4 };
    println!("{}", p.sum());
}`),
                options: [
                    {
                        label: "34",
                        why: L(
                            "`+` adds numbers, it does not join digits.",
                            "`+` addiert Zahlen, es hängt keine Ziffern aneinander.",
                        ),
                    },
                    { label: "7", correct: true },
                    {
                        label: "12",
                        why: L(
                            "The method adds, it does not multiply.",
                            "Die Methode addiert, sie multipliziert nicht.",
                        ),
                    },
                    {
                        label: L("It does not compile: `p` is not `mut`", "Es kompiliert nicht: `p` ist nicht `mut`"),
                        why: L(
                            "`&self` only reads, so no `mut` is needed.",
                            "`&self` liest nur, also ist kein `mut` nötig.",
                        ),
                    },
                ],
                hint: L(
                    "`&self` only reads the fields. The method adds them.",
                    "`&self` liest die Felder nur. Die Methode addiert sie.",
                ),
                explain: L(
                    "`&self` borrows the point read-only, so `p` stays usable and needs no `mut`. The method adds the fields: 3 + 4.",
                    "`&self` borgt den Punkt nur lesend, also bleibt `p` nutzbar und braucht kein `mut`. Die Methode addiert die Felder: 3 + 4.",
                ),
            },
            {
                id: "t2",
                kind: "lines",
                prompt: L("Which line does the compiler reject?", "Welche Zeile lehnt der Compiler ab?"),
                code: code(r`
enum Direction {
    North,
    South,
    East,
}

fn main() {
    let d = Direction::East;
    let name = match d {
        Direction::North => "n",
        Direction::South => "s",
    };
    println!("{name}");
}`),
                answer: [9],
                error: code(r`
error[E0004]: non-exhaustive patterns: §Direction::East§ not covered
  --> src/main.rs:9:22
   |
 9 |     let name = match d {
   |                      ^ pattern §Direction::East§ not covered
   |
note: §Direction§ defined here
  --> src/main.rs:1:6
   |
 1 | enum Direction {
   |      ^^^^^^^^^
...
 4 |     East,
   |     ---- not covered`),
                wrong: {
                    8: L(
                        "`Direction::East` is a valid value. The problem is that nothing handles it later.",
                        "`Direction::East` ist ein gültiger Wert. Das Problem ist, dass ihn später niemand behandelt.",
                    ),
                    11: L(
                        "This arm is fine. An arm is missing, and the compiler reports that at the `match` itself.",
                        "Dieser Zweig ist in Ordnung. Es fehlt ein Zweig, und das meldet der Compiler am `match` selbst.",
                    ),
                },
                hint: L(
                    "Count the variants of `Direction`, then the arms of the `match`.",
                    "Zähle die Varianten von `Direction` und dann die Zweige des `match`.",
                ),
                explain: L(
                    '`match` must handle every variant. Add `Direction::East => "e"` or a catch-all `_ => …`. Prefer the explicit arm: when you add a variant later, the compiler shows every `match` that needs updating.',
                    '`match` muss jede Variante behandeln. Ergänze `Direction::East => "e"` oder einen Auffangarm `_ => …`. Der explizite Arm ist besser: Kommt später eine Variante hinzu, zeigt der Compiler jedes `match`, das angepasst werden muss.',
                ),
            },
            {
                id: "t3",
                kind: "fix",
                prompt: L(
                    "Replace line 7 so the program compiles.",
                    "Ersetze Zeile 7, sodass das Programm kompiliert.",
                ),
                code: code(r`
struct User {
    name: String,
    active: bool,
}

fn main() {
    let u = User { name: String::from("ana") };
    println!("{}", u.name);
}`),
                error: code(r`
error[E0063]: missing field §active§ in initializer of §User§
 --> src/main.rs:7:13
  |
7 |     let u = User { name: String::from("ana") };
  |             ^^^^ missing §active§`),
                target: [7, 7],
                options: [
                    {
                        code: `    let u = User { name: "ana", active: true };`,
                        message: code(r`
error[E0308]: mismatched types
 --> src/main.rs:7:26
  |
7 |     let u = User { name: "ana", active: true };
  |                          ^^^^^ expected §String§, found §&str§
  |
help: try using a conversion method
  |
7 |     let u = User { name: "ana".to_string(), active: true };
  |                               ++++++++++++`),
                    },
                    { code: `    let u = User { name: String::from("ana"), active: true };`, ok: true },
                    {
                        code: `    let u = User::new("ana");`,
                        message: code(r`
error[E0599]: no associated function or constant named §new§ found for struct §User§ in the current scope
 --> src/main.rs:7:19
  |
1 | struct User {
  | ----------- associated function or constant §new§ not found for this struct
...
7 |     let u = User::new("ana");
  |                   ^^^ associated function or constant not found in §User§`),
                    },
                ],
                hint: L(
                    "Every field of a struct needs a value when you build it.",
                    "Jedes Feld eines Structs braucht beim Erzeugen einen Wert.",
                ),
                explain: L(
                    "A struct literal must set every field, and `name` is a `String`, not a `&str`.",
                    "Ein Struct-Literal muss jedes Feld setzen, und `name` ist ein `String`, kein `&str`.",
                ),
            },
            {
                id: "t4",
                kind: "blank",
                prompt: L("Complete the match on the `Option`.", "Vervollständige das `match` auf dem `Option`."),
                code: code(r`
fn main() {
    let maybe: Option<i32> = Some(3);
    match maybe {
        __1__(n) => println!("got {n}"),
        __2__ => println!("nothing"),
    }
}`),
                blanks: [
                    { accept: ["Some"], choices: ["Some", "Ok", "None", "Err"] },
                    { accept: ["None"], choices: ["Some", "Ok", "None", "Err"] },
                ],
                wrong: {
                    Ok: L(
                        "`Ok` is a variant of `Result`, not of `Option`.",
                        "`Ok` ist eine Variante von `Result`, nicht von `Option`.",
                    ),
                    Err: L(
                        "`Err` is a variant of `Result`, not of `Option`.",
                        "`Err` ist eine Variante von `Result`, nicht von `Option`.",
                    ),
                    None: L(
                        "`None` carries no value, so it cannot bind `n`.",
                        "`None` trägt keinen Wert und kann deshalb kein `n` binden.",
                    ),
                    Some: L("`Some` always carries a value: `Some(n)`.", "`Some` trägt immer einen Wert: `Some(n)`."),
                },
                hint: L(
                    "An `Option` is either `Some(value)` or `None`. `Ok` and `Err` belong to `Result`.",
                    "Ein `Option` ist entweder `Some(wert)` oder `None`. `Ok` und `Err` gehören zu `Result`.",
                ),
                explain: L(
                    "`Option` has exactly two variants: `Some(value)` and `None`. `Ok` and `Err` belong to `Result`.",
                    "`Option` hat genau zwei Varianten: `Some(wert)` und `None`. `Ok` und `Err` gehören zu `Result`.",
                ),
            },
            {
                id: "t5",
                kind: "choice",
                variant: "output",
                mono: true,
                prompt: L("What does this program print?", "Was gibt dieses Programm aus?"),
                code: code(r`
enum Shape {
    Circle(f64),
    Rect(f64, f64),
}

fn area(s: &Shape) -> f64 {
    match s {
        Shape::Circle(r) => 3.0 * r * r,
        Shape::Rect(w, h) => w * h,
    }
}

fn main() {
    println!("{} {}", area(&Shape::Circle(2.0)), area(&Shape::Rect(2.0, 5.0)));
}`),
                options: [
                    { label: "12 10", correct: true },
                    {
                        label: "12.0 10.0",
                        why: L(
                            "`{}` prints a whole `f64` without `.0`; `{:?}` would print `12.0`.",
                            "`{}` gibt einen ganzen `f64` ohne `.0` aus; `{:?}` würde `12.0` ausgeben.",
                        ),
                    },
                    {
                        label: "6 10",
                        why: L("The circle uses `3.0 * r * r` with r = 2.", "Der Kreis nutzt `3.0 * r * r` mit r = 2."),
                    },
                    {
                        label: L(
                            "It does not compile: `r` is a reference",
                            "Es kompiliert nicht: `r` ist eine Referenz",
                        ),
                        why: L(
                            "`f64 * &f64` is implemented, so arithmetic on references works.",
                            "`f64 * &f64` ist implementiert, Rechnen mit Referenzen funktioniert also.",
                        ),
                    },
                ],
                hint: L(
                    "The program uses 3.0 for pi. Work out each `match` arm with the given numbers.",
                    "Das Programm rechnet mit 3.0 für Pi. Rechne jeden `match`-Zweig mit den Zahlen durch.",
                ),
                explain: L(
                    "`Circle(2.0)`: 3 × 2 × 2 = 12. `Rect(2.0, 5.0)`: 2 × 5 = 10. `{}` prints a whole `f64` without `.0`.",
                    "`Circle(2.0)`: 3 × 2 × 2 = 12. `Rect(2.0, 5.0)`: 2 × 5 = 10. `{}` gibt einen ganzen `f64` ohne `.0` aus.",
                ),
            },
        ],
    },
];
