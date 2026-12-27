import { code, L, r } from "./build";
import type { Level } from "./types";

/** Pro, part one: smart pointers, interior mutability, trait objects and threads. */
export const PRO_FIRST: readonly Level[] = [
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
    {
        id: "trait-objects",
        title: L("Trait objects", "Trait-Objekte"),
        summary: L(
            "`dyn Trait`, `Box<dyn Trait>` and dynamic dispatch",
            "`dyn Trait`, `Box<dyn Trait>` und dynamischer Dispatch",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "Generics pick one concrete type per use. When values of **different types** must live together (a `Vec` of shapes) or a function must return one of several types, you need a **trait object**: `Box<dyn Shape>`. The call goes through a table of function pointers (a *vtable*), decided at run time: a small cost for flexibility. A `dyn Trait` has no known size, so it always sits behind a pointer: `&dyn Trait`, `Box<dyn Trait>`. A trait may also give a method a body, a **default** that a type keeps or overrides.",
                    "Generics wählen pro Verwendung einen konkreten Typ. Müssen Werte **verschiedener Typen** zusammenleben (ein `Vec` von Formen) oder eine Funktion einen von mehreren Typen zurückgeben, brauchst du ein **Trait-Objekt**: `Box<dyn Shape>`. Der Aufruf geht über eine Tabelle von Funktionszeigern (eine *vtable*) und wird zur Laufzeit entschieden: ein kleiner Preis für Flexibilität. Ein `dyn Trait` hat keine bekannte Größe und steht deshalb immer hinter einem Zeiger: `&dyn Trait`, `Box<dyn Trait>`. Ein Trait darf einer Methode auch einen Rumpf geben, einen **Standard**, den ein Typ behält oder überschreibt.",
                ),
            },
            {
                type: "code",
                play: true,
                code: code(r`
trait Shape {
    fn area(&self) -> f64;
}

struct Square(f64);
struct Circle(f64);

impl Shape for Square {
    fn area(&self) -> f64 {
        self.0 * self.0
    }
}

impl Shape for Circle {
    fn area(&self) -> f64 {
        3.0 * self.0 * self.0
    }
}

fn main() {
    let shapes: Vec<Box<dyn Shape>> = vec![Box::new(Square(2.0)), Box::new(Circle(1.0))];
    let total: f64 = shapes.iter().map(|s| s.area()).sum();
    println!("{total}");
}`),
                output: "7",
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
trait Greet {
    fn name(&self) -> String;
    fn hello(&self) -> String {
        format!("Hello, {}!", self.name())
    }
}

struct En;
struct Fr;

impl Greet for En {
    fn name(&self) -> String {
        "Ann".into()
    }
}

impl Greet for Fr {
    fn name(&self) -> String {
        "Léa".into()
    }
    fn hello(&self) -> String {
        format!("Bonjour, {}!", self.name())
    }
}

fn main() {
    let all: Vec<Box<dyn Greet>> = vec![Box::new(En), Box::new(Fr)];
    for g in &all {
        println!("{}", g.hello());
    }
}`),
                options: [
                    {
                        label: "Hello, Ann!\nHello, Léa!",
                        why: L("`Fr` overrides `hello`.", "`Fr` überschreibt `hello`."),
                    },
                    { label: "Hello, Ann!\nBonjour, Léa!", correct: true },
                    {
                        label: "Bonjour, Ann!\nBonjour, Léa!",
                        why: L("`En` keeps the default method.", "`En` behält die Standardmethode."),
                    },
                    {
                        label: L(
                            "It does not compile: `hello` is defined twice",
                            "Es kompiliert nicht: `hello` ist doppelt definiert",
                        ),
                        why: L(
                            "A default method may be overridden per type.",
                            "Eine Standardmethode darf pro Typ überschrieben werden.",
                        ),
                    },
                ],
                hint: L(
                    "`En` uses the default `hello`. `Fr` brings its own.",
                    "`En` benutzt das vorgegebene `hello`. `Fr` bringt ein eigenes mit.",
                ),
                explain: L(
                    "`En` uses the trait's default `hello`; `Fr` overrides it. Which one runs is decided per element at run time through the vtable.",
                    "`En` nutzt das Standard-`hello` des Traits; `Fr` überschreibt es. Welches läuft, wird pro Element zur Laufzeit über die vtable entschieden.",
                ),
            },
            {
                id: "t2",
                kind: "fix",
                prompt: L(
                    "Replace lines 20 to 22 so `pick` can return either shape.",
                    "Ersetze die Zeilen 20 bis 22, sodass `pick` jede der beiden Formen zurückgeben kann.",
                ),
                code: code(r`
trait Shape {
    fn area(&self) -> f64;
}

struct Square(f64);
struct Circle(f64);

impl Shape for Square {
    fn area(&self) -> f64 {
        self.0 * self.0
    }
}

impl Shape for Circle {
    fn area(&self) -> f64 {
        3.0 * self.0 * self.0
    }
}

fn pick(square: bool) -> impl Shape {
    if square { Square(2.0) } else { Circle(1.0) }
}

fn main() {
    println!("{}", pick(true).area());
}`),
                error: code(r`
error[E0308]: §if§ and §else§ have incompatible types
  --> src/main.rs:21:38
   |
21 |     if square { Square(2.0) } else { Circle(1.0) }
   |                 -----------          ^^^^^^^^^^^ expected §Square§, found §Circle§
   |                 |
   |                 expected because of this`),
                target: [20, 22],
                options: [
                    {
                        code: "fn pick(square: bool) -> dyn Shape {\n    if square { Square(2.0) } else { Circle(1.0) }\n}",
                        message: code(r`
error[E0746]: return type cannot be a trait object without pointer indirection
  --> src/main.rs:20:26
   |
20 | fn pick(square: bool) -> dyn Shape {
   |                          ^^^^^^^^^ doesn't have a size known at compile-time`),
                    },
                    {
                        code: "fn pick(square: bool) -> Box<dyn Shape> {\n    if square { Box::new(Square(2.0)) } else { Box::new(Circle(1.0)) }\n}",
                        ok: true,
                    },
                    {
                        code: "fn pick(square: bool) -> impl Shape {\n    if square { Square(2.0) } else { Square(1.0) }\n}",
                        why: L(
                            "It compiles, but it can no longer return a `Circle` at all: the point of the task is lost.",
                            "Es kompiliert, kann aber gar keinen `Circle` mehr zurückgeben: Der Sinn der Aufgabe ist verloren.",
                        ),
                    },
                ],
                hint: L(
                    "`impl Shape` stands for exactly one concrete type. Two different types need a pointer to a trait object.",
                    "`impl Shape` steht für genau einen konkreten Typ. Zwei verschiedene Typen brauchen einen Zeiger auf ein Trait-Objekt.",
                ),
                explain: L(
                    '`impl Trait` in a return type means "one concrete type that I do not name", still a single type. Different types need a `Box<dyn Shape>`.',
                    "`impl Trait` im Rückgabetyp heißt „ein konkreter Typ, den ich nicht nenne“, also weiterhin ein einziger Typ. Verschiedene Typen brauchen eine `Box<dyn Shape>`.",
                ),
            },
            {
                id: "t3",
                kind: "choice",
                variant: "concept",
                prompt: L(
                    "How does `Vec<Box<dyn Shape>>` differ from a generic `fn total<T: Shape>(items: &[T])`?",
                    "Wie unterscheidet sich `Vec<Box<dyn Shape>>` von einer generischen `fn total<T: Shape>(items: &[T])`?",
                ),
                options: [
                    {
                        label: L(
                            "The `Vec` may mix types and dispatches at run time; the generic version fixes one type and is resolved at compile time",
                            "Der `Vec` darf Typen mischen und dispatcht zur Laufzeit; die generische Version legt einen Typ fest und wird zur Compilezeit aufgelöst",
                        ),
                        correct: true,
                    },
                    {
                        label: L("There is no difference", "Es gibt keinen Unterschied"),
                        why: L(
                            "The `Vec` of trait objects is the only one that can hold a `Square` and a `Circle` together.",
                            "Nur der `Vec` mit Trait-Objekten kann ein `Square` und einen `Circle` zusammen halten.",
                        ),
                    },
                    {
                        label: L(
                            "`dyn` is faster because it avoids copies",
                            "`dyn` ist schneller, weil es Kopien vermeidet",
                        ),
                        why: L(
                            "`dyn` costs an extra indirection and blocks inlining.",
                            "`dyn` kostet eine zusätzliche Indirektion und verhindert Inlining.",
                        ),
                    },
                    {
                        label: L(
                            "The generic version needs heap allocation",
                            "Die generische Version braucht Heap-Allokation",
                        ),
                        why: L("Generics need no allocation at all.", "Generics brauchen gar keine Allokation."),
                    },
                ],
                hint: L(
                    "Think about when the concrete type is known: while compiling, or only while running?",
                    "Überlege, wann der konkrete Typ feststeht: beim Kompilieren oder erst beim Ausführen?",
                ),
                explain: L(
                    "Generics: fastest, one type at a time. Trait objects: one pointer plus a vtable, mixed types in one collection. Start generic; reach for `dyn` when you need the mix.",
                    "Generics: am schnellsten, ein Typ auf einmal. Trait-Objekte: ein Zeiger plus vtable, gemischte Typen in einer Sammlung. Fang generisch an; nimm `dyn`, wenn du die Mischung brauchst.",
                ),
            },
            {
                id: "t4",
                kind: "blank",
                prompt: L(
                    "Which keyword marks a trait object type?",
                    "Welches Schlüsselwort kennzeichnet einen Trait-Objekt-Typ?",
                ),
                code: code(r`
trait Shape {
    fn area(&self) -> f64;
}

struct Sq(f64);

impl Shape for Sq {
    fn area(&self) -> f64 {
        self.0 * self.0
    }
}

fn main() {
    let v: Vec<Box<__1__ Shape>> = vec![Box::new(Sq(3.0))];
    println!("{}", v[0].area());
}`),
                blanks: [{ accept: ["dyn"], choices: ["dyn", "impl", "ref", "where"] }],
                wrong: {
                    impl: L(
                        "`impl Shape` only works in function signatures, where it stands for one concrete type.",
                        "`impl Shape` geht nur in Funktionssignaturen und steht dort für einen konkreten Typ.",
                    ),
                    ref: L("`ref` belongs to patterns.", "`ref` gehört zu Mustern."),
                    where: L(
                        "`where` introduces bounds after a signature.",
                        "`where` leitet Bounds nach einer Signatur ein.",
                    ),
                },
                hint: L(
                    "The keyword is short for dynamic dispatch.",
                    "Das Schlüsselwort steht für dynamischen Dispatch.",
                ),
                explain: L(
                    "`dyn Shape` is the trait object type. `impl Shape` stands for one concrete type, so it is not allowed inside `Box<…>` here.",
                    "`dyn Shape` ist der Trait-Objekt-Typ. `impl Shape` steht für einen konkreten Typ und ist hier innerhalb von `Box<…>` nicht erlaubt.",
                ),
            },
            {
                id: "t5",
                kind: "choice",
                variant: "output",
                mono: true,
                prompt: L("What does this program print?", "Was gibt dieses Programm aus?"),
                code: code(r`
trait Shape {
    fn area(&self) -> f64;
}

struct Square(f64);
struct Circle(f64);

impl Shape for Square {
    fn area(&self) -> f64 {
        self.0 * self.0
    }
}

impl Shape for Circle {
    fn area(&self) -> f64 {
        3.0 * self.0 * self.0
    }
}

fn main() {
    let shapes: Vec<Box<dyn Shape>> = vec![Box::new(Square(2.0)), Box::new(Circle(1.0))];
    let total: f64 = shapes.iter().map(|s| s.area()).sum();
    println!("{total}");
}`),
                options: [
                    { label: "7", correct: true },
                    {
                        label: "7.0",
                        why: L(
                            "Display prints a whole `f64` without `.0`.",
                            "`Display` gibt einen ganzen `f64` ohne `.0` aus.",
                        ),
                    },
                    { label: "4", why: L("The circle contributes 3 as well.", "Auch der Kreis trägt 3 bei.") },
                    { label: "11", why: L("`Square(2)` is 4, not 2 × 2 × 2.", "`Square(2)` ist 4, nicht 2 × 2 × 2.") },
                ],
                hint: L(
                    "Each element answers `area()` with its own formula. Then the results are added.",
                    "Jedes Element beantwortet `area()` mit seiner eigenen Formel. Danach werden die Ergebnisse addiert.",
                ),
                explain: L(
                    "4 (square) + 3 (circle of radius 1) = 7; the `f64` prints as `7`.",
                    "4 (Quadrat) + 3 (Kreis mit Radius 1) = 7; der `f64` wird als `7` ausgegeben.",
                ),
            },
        ],
    },
    {
        id: "threads",
        title: L("Threads", "Threads"),
        summary: L(
            "`spawn`, `join`, `move` and why `Rc` stays home",
            "`spawn`, `join`, `move` und warum `Rc` zu Hause bleibt",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "`thread::spawn` runs a closure on a new OS thread and returns a `JoinHandle`; `join()` waits and gives the closure's result. The thread may outlive the function that started it, so its closure must **own** what it uses: that is `move`. Two marker traits let the compiler check thread safety: `Send` (a value may be moved to another thread) and `Sync` (`&T` may be shared between threads). `Rc` is neither, and `RefCell` is `Send` but not `Sync`, so the compiler refuses to send an `Rc` or to share a `RefCell`: data races become compile errors. To share ownership across threads there is `Arc<T>`, the thread-safe twin of `Rc`.",
                    "`thread::spawn` führt eine Closure in einem neuen OS-Thread aus und liefert ein `JoinHandle`; `join()` wartet und gibt das Ergebnis der Closure. Der Thread kann die startende Funktion überleben, deshalb muss seine Closure **besitzen**, was sie nutzt: Das ist `move`. Zwei Marker-Traits lassen den Compiler die Thread-Sicherheit prüfen: `Send` (ein Wert darf in einen anderen Thread wandern) und `Sync` (`&T` darf zwischen Threads geteilt werden). `Rc` ist beides nicht, und `RefCell` ist `Send`, aber nicht `Sync`; deshalb weigert sich der Compiler, einen `Rc` zu senden oder ein `RefCell` zu teilen: Data Races werden zu Compilefehlern. Um Eigentum über Threads zu teilen, gibt es `Arc<T>`, den thread-sicheren Zwilling von `Rc`.",
                ),
            },
            {
                type: "code",
                play: true,
                code: code(r`
use std::thread;

fn main() {
    let numbers = vec![1, 2, 3];
    let handle = thread::spawn(move || numbers.iter().sum::<i32>());
    println!("{}", handle.join().unwrap());
}`),
                output: "6",
            },
        ],
        tasks: [
            {
                id: "t1",
                kind: "lines",
                prompt: L(
                    "Which line holds the closure the compiler complains about?",
                    "Welche Zeile enthält die Closure, über die sich der Compiler beschwert?",
                ),
                code: code(r`
use std::thread;

fn main() {
    let v = vec![1, 2, 3];
    let handle = thread::spawn(|| {
        println!("{:?}", v);
    });
    handle.join().unwrap();
}`),
                answer: [5],
                error: code(r`
error[E0373]: closure may outlive the current function, but it borrows §v§, which is owned by the current function
 --> src/main.rs:5:32
  |
5 |     let handle = thread::spawn(|| {
  |                                ^^ may outlive borrowed value §v§
6 |         println!("{:?}", v);
  |                          - §v§ is borrowed here
  |
note: function requires argument type to outlive §'static§
 --> src/main.rs:5:18
  |
5 |       let handle = thread::spawn(|| {
  |  __________________^
6 | |         println!("{:?}", v);
7 | |     });
  | |______^
help: to force the closure to take ownership of §v§ (and any other referenced variables), use the §move§ keyword
  |
5 |     let handle = thread::spawn(move || {
  |                                ++++`),
                wrong: {
                    4: L("Creating the vector is fine.", "Den Vektor anzulegen ist in Ordnung."),
                    6: L(
                        "Line 6 is where `v` is used, but the compiler complains about the closure that only borrows it.",
                        "In Zeile 6 wird `v` benutzt, aber der Compiler beanstandet die Closure, die es nur borgt.",
                    ),
                },
                hint: L(
                    "The new thread may outlive the local variables of `main`. How does the closure get hold of `v`?",
                    "Der neue Thread kann die lokalen Variablen von `main` überleben. Wie kommt die Closure an `v`?",
                ),
                explain: L(
                    "The new thread could still be running after `main` dropped `v`. Without `move` the closure only borrows `v`, so the compiler refuses. Add `move`.",
                    "Der neue Thread könnte noch laufen, nachdem `main` `v` freigegeben hat. Ohne `move` borgt die Closure `v` nur, also lehnt der Compiler ab. Ergänze `move`.",
                ),
            },
            {
                id: "t2",
                kind: "choice",
                variant: "output",
                mono: true,
                prompt: L("What does this program print?", "Was gibt dieses Programm aus?"),
                code: code(r`
use std::thread;

fn main() {
    let handle = thread::spawn(|| {
        let mut sum = 0;
        for i in 1..=4 {
            sum += i;
        }
        sum
    });
    let result = handle.join().unwrap();
    println!("{result}");
}`),
                options: [
                    { label: "10", correct: true },
                    {
                        label: "()",
                        why: L(
                            "The closure's last expression `sum` is the thread's return value.",
                            "Der letzte Ausdruck der Closure `sum` ist der Rückgabewert des Threads.",
                        ),
                    },
                    {
                        label: "6",
                        why: L("`1..=4` includes the 4: 1 + 2 + 3 + 4.", "`1..=4` schließt die 4 ein: 1 + 2 + 3 + 4."),
                    },
                    {
                        label: L("Nothing: the thread never finishes", "Nichts: Der Thread endet nie"),
                        why: L(
                            "`join()` waits for the thread, which ends after the loop.",
                            "`join()` wartet auf den Thread, der nach der Schleife endet.",
                        ),
                    },
                ],
                hint: L(
                    "`join` waits for the thread and returns what its closure returned.",
                    "`join` wartet auf den Thread und gibt zurück, was seine Closure zurückgegeben hat.",
                ),
                explain: L(
                    "The thread computes 1 + 2 + 3 + 4 = 10 and returns it; `join()` gives it back as `Ok(10)`, `unwrap()` takes it out.",
                    "Der Thread rechnet 1 + 2 + 3 + 4 = 10 und gibt es zurück; `join()` liefert es als `Ok(10)`, `unwrap()` holt es heraus.",
                ),
            },
            {
                id: "t3",
                kind: "fix",
                prompt: L(
                    "Replace line 5 so the value can be sent to the thread.",
                    "Ersetze Zeile 5, damit der Wert an den Thread gesendet werden kann.",
                ),
                code: code(r`
use std::rc::Rc;
use std::thread;

fn main() {
    let data = Rc::new(5);
    let h = thread::spawn(move || {
        println!("{data}");
    });
    h.join().unwrap();
}`),
                error: code(r`
error[E0277]: §Rc<i32>§ cannot be sent between threads safely
 --> src/main.rs:6:27
  |
6 |       let h = thread::spawn(move || {
  |               ------------- ^------
  |               |             |
  |  _____________|_____________within this §{closure@src/main.rs:6:27: 6:34}§
  | |             |
  | |             required by a bound introduced by this call
7 | |         println!("{data}");
8 | |     });
  | |_____^ §Rc<i32>§ cannot be sent between threads safely
  |
  = help: within §{closure@src/main.rs:6:27: 6:34}§, the trait §Send§ is not implemented for §Rc<i32>§`),
                target: [5, 5],
                options: [
                    {
                        code: "    let data = std::rc::Rc::new(5);",
                        message: code(r`
error[E0277]: §Rc<i32>§ cannot be sent between threads safely
 --> src/main.rs:6:27
  |
6 |       let h = thread::spawn(move || {
  |               ------------- ^------
  |               |             |
  |  _____________|_____________within this §{closure@src/main.rs:6:27: 6:34}§
  | |             |
  | |             required by a bound introduced by this call
7 | |         println!("{data}");
8 | |     });
  | |_____^ §Rc<i32>§ cannot be sent between threads safely
  |
  = help: within §{closure@src/main.rs:6:27: 6:34}§, the trait §Send§ is not implemented for §Rc<i32>§`),
                    },
                    {
                        code: "    let data = std::sync::Arc::new(std::rc::Rc::new(5));",
                        message: code(r`
error[E0277]: §Rc<i32>§ cannot be shared between threads safely
 --> src/main.rs:6:27
  |
6 |       let h = thread::spawn(move || {
  |  _____________-------------_^
  | |             |
  | |             required by a bound introduced by this call
7 | |         println!("{data}");
8 | |     });
  | |_____^ §Rc<i32>§ cannot be shared between threads safely
  |
  = help: the trait §Sync§ is not implemented for §Rc<i32>§
  = note: required for §Arc<Rc<i32>>§ to implement §Send§`),
                    },
                    { code: "    let data = std::sync::Arc::new(5);", ok: true },
                ],
                hint: L(
                    "`Rc` counts without any protection, so it must stay on one thread. It has a thread-safe sibling.",
                    "`Rc` zählt ohne jeden Schutz und muss deshalb auf einem Thread bleiben. Es gibt eine Variante, die für Threads sicher ist.",
                ),
                explain: L(
                    "`Rc` counts with plain (non-atomic) arithmetic, so two threads could corrupt the count; it is therefore not `Send`. `Arc` counts atomically and is the thread-safe twin. Wrapping an `Rc` inside an `Arc` does not help: an `Arc<T>` may only cross threads when `T` itself is `Send` and `Sync`.",
                    "`Rc` zählt mit gewöhnlicher (nicht atomarer) Arithmetik, zwei Threads könnten den Zähler verderben; deshalb ist es nicht `Send`. `Arc` zählt atomar und ist der thread-sichere Zwilling. Einen `Rc` in einen `Arc` zu packen hilft nicht: Ein `Arc<T>` darf nur dann in einen anderen Thread, wenn `T` selbst `Send` und `Sync` ist.",
                ),
            },
            {
                id: "t4",
                kind: "blank",
                prompt: L(
                    "Which method waits for a thread to finish and returns its result?",
                    "Welche Methode wartet auf das Ende eines Threads und liefert sein Ergebnis?",
                ),
                code: code(r`
use std::thread;

fn main() {
    let handle = thread::spawn(|| 40 + 2);
    let answer = handle.__1__().unwrap();
    println!("{answer}");
}`),
                blanks: [{ accept: ["join"], choices: ["join", "wait", "await", "finish"] }],
                wrong: {
                    wait: L("A `JoinHandle` has no method `wait`.", "Ein `JoinHandle` hat keine Methode `wait`."),
                    await: L(
                        "`.await` belongs to async code and futures, not to threads.",
                        "`.await` gehört zu asynchronem Code und Futures, nicht zu Threads.",
                    ),
                    finish: L("A `JoinHandle` has no method `finish`.", "Ein `JoinHandle` hat keine Methode `finish`."),
                },
                hint: L(
                    "The variable is called `handle`. Its type is `JoinHandle`.",
                    "Die Variable heißt `handle`. Ihr Typ ist `JoinHandle`.",
                ),
                explain: L(
                    "`JoinHandle::join` blocks until the thread ends and returns `Result<T, …>`: `Err` if the thread panicked. `await` is for async code, not for threads.",
                    "`JoinHandle::join` blockiert bis zum Ende des Threads und liefert `Result<T, …>`: `Err`, wenn der Thread panickte. `await` gehört zu async-Code, nicht zu Threads.",
                ),
            },
            {
                id: "t5",
                kind: "choice",
                variant: "concept",
                prompt: L("What does the marker trait `Send` promise?", "Was verspricht der Marker-Trait `Send`?"),
                options: [
                    {
                        label: L(
                            "A value of this type may be moved to another thread",
                            "Ein Wert dieses Typs darf in einen anderen Thread verschoben werden",
                        ),
                        correct: true,
                    },
                    {
                        label: L(
                            "Shared references to it may be used from several threads",
                            "Geteilte Referenzen darauf dürfen aus mehreren Threads genutzt werden",
                        ),
                        why: L("That is `Sync`.", "Das ist `Sync`."),
                    },
                    {
                        label: L("The type can be sent over the network", "Der Typ lässt sich übers Netzwerk senden"),
                        why: L(
                            "`Send` has nothing to do with serialisation.",
                            "`Send` hat nichts mit Serialisierung zu tun.",
                        ),
                    },
                    {
                        label: L("The type implements `Clone`", "Der Typ implementiert `Clone`"),
                        why: L("Unrelated trait.", "Ein anderer Trait."),
                    },
                ],
                hint: L(
                    "`Send` is about moving a value to another thread. `Sync` is about sharing references.",
                    "Bei `Send` geht es darum, einen Wert in einen anderen Thread zu verschieben. Bei `Sync` geht es um geteilte Referenzen.",
                ),
                explain: L(
                    "Both `Send` and `Sync` are implemented automatically when all fields have them. `thread::spawn` demands `Send` of its closure, which is how `Rc` gets rejected.",
                    "`Send` und `Sync` werden automatisch implementiert, wenn alle Felder sie haben. `thread::spawn` verlangt `Send` von seiner Closure, so wird `Rc` abgelehnt.",
                ),
            },
        ],
    },
];
