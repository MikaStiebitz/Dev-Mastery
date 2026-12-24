import { code, L, r } from "./build";
import type { Level } from "./types";

/** Beginner, part three: slices, the borrowed view into an array or a vector. */
export const BEGINNER_THIRD: readonly Level[] = [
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
            },
            {
                type: "note",
                tone: "warn",
                text: L(
                    "Indexing past the end is not undefined behaviour as in C: it **panics** at run time (`index out of bounds`). Use `.get(i)` to get an `Option` instead.",
                    "Ein Index hinter dem Ende ist kein undefiniertes Verhalten wie in C: Es **panickt** zur Laufzeit (`index out of bounds`). Mit `.get(i)` bekommst du stattdessen ein `Option`.",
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
