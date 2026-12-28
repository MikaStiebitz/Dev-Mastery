import { code, L, r } from "./build";
import type { Level } from "./types";

/** Pro, part one: smart pointers and interior mutability. The free start of the course. */
export const PRO_FREE: readonly Level[] = [
    {
        id: "smart-pointers",
        title: L("Box, Rc and Drop", "Box, Rc und Drop"),
        summary: L(
            "Heap values, shared ownership and drop order",
            "Heap-Werte, geteiltes Eigentum und Drop-Reihenfolge",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "`Box<T>` puts a value on the heap with a single owner, which is how a type can contain itself (a list node holding `Box<Node>`). `Rc<T>` is **reference counting**: `Rc::clone` does not copy the data, it adds an owner; the value is dropped when the last `Rc` goes away. `Rc` is for one thread only. Values are dropped in **reverse order of declaration**, and `impl Drop` lets a type run code at that moment.",
                    "`Box<T>` legt einen Wert mit einem einzigen Eigentümer auf den Heap, womit ein Typ sich selbst enthalten kann (ein Listenknoten mit `Box<Node>`). `Rc<T>` ist **Referenzzählung**: `Rc::clone` kopiert die Daten nicht, es fügt einen Eigentümer hinzu; der Wert wird freigegeben, wenn der letzte `Rc` verschwindet. `Rc` gilt nur für einen Thread. Werte werden in **umgekehrter Reihenfolge der Deklaration** freigegeben, und `impl Drop` lässt einen Typ in diesem Moment Code ausführen.",
                ),
            },
            {
                type: "code",
                play: true,
                code: code(r`
use std::rc::Rc;

enum List {
    Cons(i32, Box<List>),
    Nil,
}

fn main() {
    let list = List::Cons(1, Box::new(List::Cons(2, Box::new(List::Nil))));
    if let List::Cons(first, _) = &list {
        println!("first = {first}");
    }

    let a = Rc::new(String::from("shared"));
    let b = Rc::clone(&a);
    println!("{}", Rc::strong_count(&a));
    drop(b);
    println!("{}", Rc::strong_count(&a));
}`),
                output: "first = 1\n2\n1",
            },
            {
                type: "text",
                text: L(
                    "An `Rc` only gives read access. To change what it holds, wrap the value in a `RefCell`: `Rc::new(RefCell::new(5))`, then write through `borrow_mut()` and read through `borrow()`. The next level looks at this closely.",
                    "Ein `Rc` gibt nur Lesezugriff. Um seinen Inhalt zu ändern, verpacke den Wert in ein `RefCell`: `Rc::new(RefCell::new(5))`, dann schreibst du über `borrow_mut()` und liest über `borrow()`. Das nächste Level sieht sich das genau an.",
                ),
            },
        ],
        tasks: [
            {
                id: "t1",
                kind: "lines",
                prompt: L("Which line contains the problem?", "Welche Zeile enthält das Problem?"),
                code: code(r`
enum List {
    Cons(i32, List),
    Nil,
}

fn main() {
    let _l = List::Nil;
}`),
                answer: [2],
                error: code(r`
error[E0072]: recursive type §List§ has infinite size
 --> src/main.rs:1:1
  |
1 | enum List {
  | ^^^^^^^^^
2 |     Cons(i32, List),
  |               ---- recursive without indirection
  |
help: insert some indirection (e.g., a §Box§, §Rc§, or §&§) to break the cycle
  |
2 |     Cons(i32, Box<List>),
  |               ++++    +`),
                wrong: {
                    1: L(
                        "The compiler does start its message at line 1, but the cause is the field that makes the type contain itself.",
                        "Der Compiler beginnt seine Meldung zwar in Zeile 1, die Ursache ist aber das Feld, durch das der Typ sich selbst enthält.",
                    ),
                    7: L(
                        "`List::Nil` is a valid value. It is the type itself that cannot be laid out.",
                        "`List::Nil` ist ein gültiger Wert. Der Typ selbst lässt sich nicht anlegen.",
                    ),
                },
                hint: L(
                    "How many bytes does a `List` need if it contains another `List` directly?",
                    "Wie viele Bytes braucht eine `List`, wenn sie direkt eine weitere `List` enthält?",
                ),
                explain: L(
                    "A `List` that contains a `List` directly would need infinite space. A `Box<List>` is a pointer of fixed size, so the compiler can compute the size.",
                    "Eine `List`, die direkt eine `List` enthält, bräuchte unendlich viel Platz. Eine `Box<List>` ist ein Zeiger fester Größe, damit kann der Compiler die Größe berechnen.",
                ),
            },
            {
                id: "t2",
                kind: "choice",
                variant: "output",
                mono: true,
                prompt: L("What does this program print?", "Was gibt dieses Programm aus?"),
                code: code(r`
use std::rc::Rc;

fn main() {
    let a = Rc::new(String::from("shared"));
    let b = Rc::clone(&a);
    {
        let c = Rc::clone(&a);
        println!("{}", Rc::strong_count(&c));
    }
    println!("{} {}", Rc::strong_count(&a), b);
}`),
                options: [
                    {
                        label: "2\n1 shared",
                        why: L(
                            "Three owners exist inside the block: `a`, `b` and `c`.",
                            "Im Block gibt es drei Eigentümer: `a`, `b` und `c`.",
                        ),
                    },
                    {
                        label: "3\n3 shared",
                        why: L(
                            "`c` is dropped at the end of its block.",
                            "`c` wird am Ende seines Blocks freigegeben.",
                        ),
                    },
                    { label: "3\n2 shared", correct: true },
                    {
                        label: "1\n1 shared",
                        why: L(
                            "`Rc::clone` raises the count; it does not copy the string.",
                            "`Rc::clone` erhöht den Zähler; es kopiert den String nicht.",
                        ),
                    },
                ],
                hint: L(
                    "Every `Rc::clone` adds one owner. `c` is gone after the inner block.",
                    "Jedes `Rc::clone` fügt einen Eigentümer hinzu. `c` ist nach dem inneren Block weg.",
                ),
                explain: L(
                    "`a`, `b`, `c` own the same string: count 3. `c` goes out of scope, so the count falls back to 2 (`a` and `b`).",
                    "`a`, `b`, `c` besitzen denselben String: Zähler 3. `c` verlässt den Gültigkeitsbereich, der Zähler fällt auf 2 (`a` und `b`).",
                ),
            },
            {
                id: "t3",
                kind: "choice",
                variant: "output",
                mono: true,
                prompt: L(
                    "In which order does this program print?",
                    "In welcher Reihenfolge gibt dieses Programm aus?",
                ),
                code: code(r`
struct Noisy(&'static str);

impl Drop for Noisy {
    fn drop(&mut self) {
        println!("drop {}", self.0);
    }
}

fn main() {
    let _a = Noisy("a");
    let _b = Noisy("b");
    println!("end of main");
}`),
                options: [
                    {
                        label: "drop a\ndrop b\nend of main",
                        why: L(
                            "Drops happen when the scope ends, after the last statement.",
                            "Das Freigeben passiert am Ende des Gültigkeitsbereichs, nach der letzten Anweisung.",
                        ),
                    },
                    {
                        label: "end of main\ndrop a\ndrop b",
                        why: L(
                            "Locals are dropped in reverse order of declaration.",
                            "Lokale Variablen werden in umgekehrter Reihenfolge der Deklaration freigegeben.",
                        ),
                    },
                    { label: "end of main\ndrop b\ndrop a", correct: true },
                    {
                        label: "end of main",
                        why: L(
                            "A name starting with `_` is still a binding and still dropped (only a bare `_` drops at once).",
                            "Ein Name, der mit `_` beginnt, ist trotzdem eine Bindung und wird freigegeben (nur ein nacktes `_` gibt sofort frei).",
                        ),
                    },
                ],
                hint: L(
                    "Values are dropped at the end of their scope, in the reverse order of their declaration.",
                    "Werte werden am Ende ihres Gültigkeitsbereichs freigegeben, in umgekehrter Reihenfolge ihrer Deklaration.",
                ),
                explain: L(
                    "`main` ends: the locals are dropped last-declared first, so `b` before `a`. This reverse order is what lets a value refer to values declared before it.",
                    "`main` endet: Die lokalen Variablen werden zuletzt-deklariert-zuerst freigegeben, also `b` vor `a`. Diese umgekehrte Reihenfolge erlaubt es einem Wert, auf davor deklarierte Werte zu verweisen.",
                ),
            },
            {
                id: "t4",
                kind: "fix",
                prompt: L(
                    "Replace lines 4 to 6 so the shared number can be changed and printed.",
                    "Ersetze die Zeilen 4 bis 6, sodass die geteilte Zahl geändert und ausgegeben werden kann.",
                ),
                code: code(r`
use std::rc::Rc;

fn main() {
    let shared = Rc::new(5);
    *shared += 1;
    println!("{shared}");
}`),
                error: code(r`
error[E0594]: cannot assign to data in an §Rc§
 --> src/main.rs:5:5
  |
5 |     *shared += 1;
  |     ^^^^^^^^^^^^ cannot assign
  |
  = help: trait §DerefMut§ is required to modify through a dereference, but it is not implemented for §Rc<i32>§`),
                target: [4, 6],
                options: [
                    {
                        code: '    let shared = Rc::new(std::cell::Cell::new(5));\n    shared.set(shared.get() + 1);\n    println!("{shared}");',
                        message: code(r`
error[E0277]: §Cell<{integer}>§ doesn't implement §std::fmt::Display§
 --> src/main.rs:6:15
  |
6 |     println!("{shared}");
  |               ^^^^^^^^ §Cell<{integer}>§ cannot be formatted with the default formatter`),
                    },
                    {
                        code: '    let shared = Rc::new(std::cell::RefCell::new(5));\n    *shared.borrow_mut() += 1;\n    println!("{}", shared.borrow());',
                        ok: true,
                    },
                    {
                        code: '    let mut shared = Rc::new(5);\n    *shared += 1;\n    println!("{shared}");',
                        message: code(r`
error[E0594]: cannot assign to data in an §Rc§
 --> src/main.rs:5:5
  |
5 |     *shared += 1;
  |     ^^^^^^^^^^^^ cannot assign
  |
  = help: trait §DerefMut§ is required to modify through a dereference, but it is not implemented for §Rc<i32>§`),
                    },
                ],
                hint: L(
                    "`Rc` only hands out shared access. Which type allows changes behind a shared reference?",
                    "`Rc` gibt nur geteilten Zugriff heraus. Welcher Typ erlaubt Änderungen hinter einer geteilten Referenz?",
                ),
                explain: L(
                    "An `Rc` only hands out shared references, so its content is read-only. To change it, wrap the content in a type with **interior mutability**: `RefCell<T>` (checked at run time) or, for simple `Copy` values, `Cell<T>`.",
                    "Ein `Rc` gibt nur geteilte Referenzen heraus, sein Inhalt ist also schreibgeschützt. Um ihn zu ändern, verpacke den Inhalt in einen Typ mit **innerer Veränderlichkeit**: `RefCell<T>` (zur Laufzeit geprüft) oder bei einfachen `Copy`-Werten `Cell<T>`.",
                ),
            },
            {
                id: "t5",
                kind: "choice",
                variant: "concept",
                prompt: L("When do you choose `Rc<T>` over `Box<T>`?", "Wann wählst du `Rc<T>` statt `Box<T>`?"),
                options: [
                    {
                        label: L(
                            "When several parts of the program must own the same data (on one thread)",
                            "Wenn mehrere Programmteile dieselben Daten besitzen müssen (in einem Thread)",
                        ),
                        correct: true,
                    },
                    {
                        label: L("When the data is large", "Wenn die Daten groß sind"),
                        why: L(
                            "`Box` is enough for big values with one owner.",
                            "Für große Werte mit einem Eigentümer genügt `Box`.",
                        ),
                    },
                    {
                        label: L("When you need to mutate the data", "Wenn du die Daten ändern musst"),
                        why: L("`Rc` alone gives read-only access.", "`Rc` allein gibt nur Lesezugriff."),
                    },
                    {
                        label: L("When sharing data between threads", "Wenn Daten zwischen Threads geteilt werden"),
                        why: L("`Rc` is not thread-safe; use `Arc`.", "`Rc` ist nicht thread-sicher; nimm `Arc`."),
                    },
                ],
                hint: L(
                    "`Box` has one owner. `Rc` counts owners.",
                    "`Box` hat einen Eigentümer. `Rc` zählt Eigentümer.",
                ),
                explain: L(
                    "`Rc` buys shared ownership for the price of a counter. For one owner use `Box` or a plain value; for threads, `Arc`.",
                    "`Rc` kauft geteiltes Eigentum für den Preis eines Zählers. Für einen Eigentümer nimm `Box` oder einen einfachen Wert; für Threads `Arc`.",
                ),
            },
        ],
    },
    {
        id: "interior-mutability",
        title: L("Interior mutability", "Innere Veränderlichkeit"),
        summary: L(
            "`RefCell`, `Cell` and borrow rules checked at run time",
            "`RefCell`, `Cell` und Borrow-Regeln zur Laufzeit",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "Sometimes the borrow rules cannot be proven at compile time but you know the code is correct. `RefCell<T>` moves the check to **run time**: `borrow()` and `borrow_mut()` hand out guards, and if the rules would be broken (a second `borrow_mut` while one is alive) the program **panics**. `Cell<T>` is the light version for `Copy` values with `get`/`set`. `Rc<RefCell<T>>` is the classic combination: shared and changeable, on one thread.",
                    "Manchmal lassen sich die Borrow-Regeln nicht zur Compilezeit beweisen, obwohl du weißt, dass der Code korrekt ist. `RefCell<T>` verlegt die Prüfung auf die **Laufzeit**: `borrow()` und `borrow_mut()` geben Wächter heraus, und würden die Regeln verletzt (ein zweites `borrow_mut`, während eines lebt), **panickt** das Programm. `Cell<T>` ist die leichte Variante für `Copy`-Werte mit `get`/`set`. `Rc<RefCell<T>>` ist die klassische Kombination: geteilt und veränderbar, in einem Thread.",
                ),
            },
            {
                type: "code",
                play: true,
                code: code(r`
use std::cell::RefCell;
use std::rc::Rc;

fn main() {
    let log = Rc::new(RefCell::new(Vec::new()));
    let writer = Rc::clone(&log);
    writer.borrow_mut().push("one");
    log.borrow_mut().push("two");
    println!("{:?}", log.borrow());
}`),
                output: '["one", "two"]',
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
use std::cell::RefCell;
use std::rc::Rc;

fn main() {
    let log = Rc::new(RefCell::new(Vec::new()));
    let a = Rc::clone(&log);
    a.borrow_mut().push("one");
    log.borrow_mut().push("two");
    println!("{:?} {}", log.borrow(), Rc::strong_count(&log));
}`),
                options: [
                    { label: '["one", "two"] 2', correct: true },
                    {
                        label: '["two"] 2',
                        why: L(
                            "Both handles point to the same `Vec`, so both pushes are kept.",
                            "Beide Handles zeigen auf denselben `Vec`, beide Pushes bleiben erhalten.",
                        ),
                    },
                    {
                        label: '["one", "two"] 1',
                        why: L("`log` and `a` are two owners.", "`log` und `a` sind zwei Eigentümer."),
                    },
                    {
                        label: L("It panics: two `borrow_mut` calls", "Es panickt: zwei `borrow_mut`-Aufrufe"),
                        why: L(
                            "Each `borrow_mut()` guard is dropped at the end of its statement, so they never overlap.",
                            "Jeder `borrow_mut()`-Wächter wird am Ende seiner Anweisung freigegeben, sie überlappen sich nie.",
                        ),
                    },
                ],
                hint: L(
                    "`a` and `log` point at the same vector. Each `borrow_mut()` ends at the end of its line.",
                    "`a` und `log` zeigen auf denselben Vektor. Jedes `borrow_mut()` endet am Ende seiner Zeile.",
                ),
                explain: L(
                    "Both `Rc` handles share one `RefCell<Vec>`. The temporary guards from `borrow_mut()` die at the semicolon, so the borrows never overlap.",
                    "Beide `Rc`-Handles teilen sich ein `RefCell<Vec>`. Die temporären Wächter von `borrow_mut()` enden am Semikolon, die Borrows überlappen sich also nie.",
                ),
            },
            {
                id: "t2",
                kind: "choice",
                variant: "output",
                prompt: L("What happens when this program runs?", "Was passiert, wenn dieses Programm läuft?"),
                code: code(r`
use std::cell::RefCell;

fn main() {
    let c = RefCell::new(1);
    let first = c.borrow_mut();
    let second = c.borrow_mut();
    println!("{} {}", first, second);
}`),
                result: "panic",
                options: [
                    {
                        label: L("It prints `1 1`", "Es gibt `1 1` aus"),
                        why: L(
                            "Two live `&mut` would break the exclusive-writer rule, and `RefCell` enforces it.",
                            "Zwei lebende `&mut` würden die Regel des einzigen Schreibers brechen, und `RefCell` erzwingt sie.",
                        ),
                    },
                    {
                        label: L("It does not compile", "Es kompiliert nicht"),
                        why: L(
                            "The compiler cannot see `RefCell`'s runtime state; that is the point of the type.",
                            "Der Compiler sieht den Laufzeitzustand von `RefCell` nicht; das ist der Sinn des Typs.",
                        ),
                    },
                    { label: L("It panics: already borrowed", "Es panickt: bereits geborgt"), correct: true },
                    {
                        label: L("It waits forever (deadlock)", "Es wartet ewig (Deadlock)"),
                        why: L(
                            "`RefCell` never waits; it panics. `Mutex` is the type that blocks.",
                            "`RefCell` wartet nie, es panickt. `Mutex` ist der Typ, der blockiert.",
                        ),
                    },
                ],
                hint: L(
                    "`first` is still alive when `second` is requested. `RefCell` checks this while the program runs.",
                    "`first` lebt noch, wenn `second` angefordert wird. `RefCell` prüft das, während das Programm läuft.",
                ),
                explain: L(
                    "`first` is still alive when the second `borrow_mut()` asks, so `RefCell` panics (`already borrowed`). `try_borrow_mut()` returns an `Err` instead if you want to handle it.",
                    "`first` lebt noch, wenn das zweite `borrow_mut()` fragt, also panickt `RefCell` (`already borrowed`). `try_borrow_mut()` liefert stattdessen einen `Err`, wenn du es behandeln willst.",
                ),
            },
            {
                id: "t3",
                kind: "choice",
                variant: "concept",
                prompt: L("Which statement about `RefCell<T>` is true?", "Welche Aussage über `RefCell<T>` stimmt?"),
                options: [
                    {
                        label: L(
                            "It checks the borrow rules at run time and panics on a violation",
                            "Es prüft die Borrow-Regeln zur Laufzeit und panickt bei einem Verstoß",
                        ),
                        correct: true,
                    },
                    {
                        label: L("It switches the borrow rules off", "Es schaltet die Borrow-Regeln ab"),
                        why: L(
                            "The rules still apply; only the moment of checking changes.",
                            "Die Regeln gelten weiter; nur der Zeitpunkt der Prüfung ändert sich.",
                        ),
                    },
                    {
                        label: L("It can be shared between threads", "Es lässt sich zwischen Threads teilen"),
                        why: L(
                            "`RefCell` is not `Sync`; use `Mutex` or `RwLock`.",
                            "`RefCell` ist nicht `Sync`; nimm `Mutex` oder `RwLock`.",
                        ),
                    },
                    {
                        label: L(
                            "It is free: no cost compared to a plain reference",
                            "Es ist kostenlos: kein Aufwand gegenüber einer Referenz",
                        ),
                        why: L(
                            "It keeps a borrow counter that is checked on every access.",
                            "Es führt einen Borrow-Zähler, der bei jedem Zugriff geprüft wird.",
                        ),
                    },
                ],
                hint: L(
                    "`RefCell` keeps the borrow rules. It only moves the moment they are checked.",
                    "`RefCell` behält die Borrow-Regeln. Es verschiebt nur den Moment, in dem sie geprüft werden.",
                ),
                explain: L(
                    "Use it when the compiler cannot prove correctness that you can. It trades a compile-time error for a possible run-time panic, so keep borrows short.",
                    "Nimm es, wenn der Compiler eine Korrektheit nicht beweisen kann, die du beweisen kannst. Es tauscht einen Compilefehler gegen ein mögliches Panic zur Laufzeit, also halte Borrows kurz.",
                ),
            },
            {
                id: "t4",
                kind: "blank",
                prompt: L(
                    "Which type mutates a `Copy` value through a shared reference with `get` and `set`?",
                    "Welcher Typ ändert einen `Copy`-Wert über eine geteilte Referenz mit `get` und `set`?",
                ),
                code: code(r`
use std::cell::__1__;

fn main() {
    let c = Cell::new(5);
    c.set(c.get() + 1);
    println!("{}", c.get());
}`),
                blanks: [{ accept: ["Cell"], choices: ["Cell", "RefCell", "Rc", "Box"] }],
                wrong: {
                    RefCell: L(
                        "`RefCell` works with `borrow` and `borrow_mut`. The code uses `Cell::new`, `get` and `set`.",
                        "`RefCell` arbeitet mit `borrow` und `borrow_mut`. Der Code benutzt `Cell::new`, `get` und `set`.",
                    ),
                    Rc: L(
                        "`Rc` lives in `std::rc` and shares ownership. It does not allow changes.",
                        "`Rc` liegt in `std::rc` und teilt Eigentum. Änderungen erlaubt es nicht.",
                    ),
                    Box: L(
                        "`Box` lives in `std::boxed` and has one owner.",
                        "`Box` liegt in `std::boxed` und hat einen Eigentümer.",
                    ),
                },
                hint: L(
                    "The code calls `Cell::new`, `get` and `set`.",
                    "Der Code ruft `Cell::new`, `get` und `set` auf.",
                ),
                explain: L(
                    "`Cell<T>` copies values in and out, so no guard and no runtime panic are needed. `RefCell` hands out references instead.",
                    "`Cell<T>` kopiert Werte hinein und heraus, also braucht es weder Wächter noch Laufzeit-Panic. `RefCell` gibt stattdessen Referenzen heraus.",
                ),
            },
            {
                id: "t5",
                kind: "choice",
                variant: "concept",
                prompt: L(
                    "Two `Rc<RefCell<Node>>` values point at each other. What happens when both go out of scope?",
                    "Zwei `Rc<RefCell<Node>>`-Werte zeigen aufeinander. Was passiert, wenn beide den Gültigkeitsbereich verlassen?",
                ),
                options: [
                    {
                        label: L(
                            "Neither is freed: a memory leak (no crash)",
                            "Keiner wird freigegeben: ein Speicherleck (kein Absturz)",
                        ),
                        correct: true,
                    },
                    {
                        label: L("Both are freed", "Beide werden freigegeben"),
                        why: L(
                            "Each keeps the other's count at 1, so neither reaches 0.",
                            "Jeder hält den Zähler des anderen auf 1, keiner erreicht 0.",
                        ),
                    },
                    {
                        label: L("The program panics", "Das Programm panickt"),
                        why: L("Nothing checks for cycles at run time.", "Nichts prüft zur Laufzeit auf Zyklen."),
                    },
                    {
                        label: L("It does not compile", "Es kompiliert nicht"),
                        why: L(
                            "Leaks are memory-safe, so Rust allows them.",
                            "Lecks sind speichersicher, deshalb erlaubt Rust sie.",
                        ),
                    },
                ],
                hint: L(
                    "An `Rc` frees its value when the count reaches 0. What is each count when the two only point at each other?",
                    "Ein `Rc` gibt seinen Wert frei, wenn der Zähler 0 erreicht. Wie steht jeder Zähler, wenn die beiden nur noch aufeinander zeigen?",
                ),
                explain: L(
                    "Reference cycles keep the counts above zero forever. Break them with `Weak<T>` for the back-pointer (parent links, observers).",
                    "Referenzzyklen halten die Zähler für immer über null. Brich sie mit `Weak<T>` für den Rückzeiger (Eltern-Verweise, Beobachter).",
                ),
            },
        ],
    },
];
