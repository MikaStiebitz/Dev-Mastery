import { code, L, program, r } from "./build";
import type { Level } from "./types";

/** Pro, part two: shared state and channels, lifetimes in types, unsafe and macros, idioms. */
export const PRO_SECOND: readonly Level[] = [
    {
        id: "shared-state",
        title: L("Shared state and channels", "Geteilter Zustand und Kanäle"),
        summary: L("`Arc<Mutex<T>>` and `mpsc` message passing", "`Arc<Mutex<T>>` und Nachrichten über `mpsc`"),
        lesson: [
            {
                type: "text",
                text: L(
                    "Two ways to cooperate between threads. **Share memory** with `Arc<Mutex<T>>`: `Arc` makes every thread an owner of the data, `Mutex` allows one thread at a time to `lock()` it; the guard unlocks when it is dropped. **Pass messages**: `mpsc::channel()` returns a sender and a receiver; `send` **moves** the value into the channel, so the sender cannot touch it afterwards. Prefer messages when you can; they cannot deadlock on a lock.",
                    "Zwei Arten der Zusammenarbeit zwischen Threads. **Speicher teilen** mit `Arc<Mutex<T>>`: `Arc` macht jeden Thread zu einem Eigentümer der Daten, `Mutex` lässt immer nur einen Thread die Daten per `lock()` sperren; der Wächter entsperrt beim Freigeben. **Nachrichten senden**: `mpsc::channel()` liefert einen Sender und einen Empfänger; `send` **verschiebt** den Wert in den Kanal, der Sender kann ihn danach nicht mehr anfassen. Nimm Nachrichten, wenn du kannst; sie können nicht an einem Lock verklemmen.",
                ),
            },
            {
                type: "code",
                play: true,
                code: code(r`
use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let counter = Arc::new(Mutex::new(0));
    let mut handles = Vec::new();
    for _ in 0..4 {
        let counter = Arc::clone(&counter);
        handles.push(thread::spawn(move || {
            *counter.lock().unwrap() += 1;
        }));
    }
    for h in handles {
        h.join().unwrap();
    }
    println!("{}", *counter.lock().unwrap());
}`),
                output: "4",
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
use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();
    thread::spawn(move || {
        for i in 1..=3 {
            tx.send(i * 10).unwrap();
        }
    });
    let all: Vec<i32> = rx.iter().collect();
    println!("{:?}", all);
}`),
                options: [
                    { label: "[10, 20, 30]", correct: true },
                    { label: "[1, 2, 3]", why: L("The thread sends `i * 10`.", "Der Thread sendet `i * 10`.") },
                    {
                        label: "[30, 20, 10]",
                        why: L(
                            "A channel keeps the order of sending.",
                            "Ein Kanal behält die Reihenfolge des Sendens.",
                        ),
                    },
                    {
                        label: L("It never ends: `rx.iter()` waits forever", "Es endet nie: `rx.iter()` wartet ewig"),
                        why: L(
                            "The iterator ends when every sender is gone, and `tx` was moved into the thread, which drops it when it finishes.",
                            "Der Iterator endet, wenn jeder Sender weg ist, und `tx` wurde in den Thread verschoben, der es beim Ende freigibt.",
                        ),
                    },
                ],
                hint: L(
                    "`rx.iter()` ends when the sender is dropped, which happens when the thread finishes.",
                    "`rx.iter()` endet, wenn der Sender freigegeben wird, also wenn der Thread fertig ist.",
                ),
                explain: L(
                    "The thread sends 10, 20, 30 and ends, dropping `tx`. `rx.iter()` yields the messages in order and stops once all senders are gone.",
                    "Der Thread sendet 10, 20, 30 und endet, wobei er `tx` freigibt. `rx.iter()` liefert die Nachrichten der Reihe nach und hört auf, sobald alle Sender weg sind.",
                ),
            },
            {
                id: "t2",
                kind: "lines",
                prompt: L("Which line does the compiler reject?", "Welche Zeile lehnt der Compiler ab?"),
                code: code(r`
use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();
    let text = String::from("hi");
    thread::spawn(move || {
        tx.send(text).unwrap();
    });
    println!("{} {}", rx.recv().unwrap(), text);
}`),
                answer: [10],
                error: code(r`
error[E0382]: borrow of moved value: §text§
  --> src/main.rs:10:43
   |
 6 |     let text = String::from("hi");
   |         ---- move occurs because §text§ has type §String§, which does not implement the §Copy§ trait
 7 |     thread::spawn(move || {
   |                   ------- value moved into closure here
 8 |         tx.send(text).unwrap();
   |                 ---- variable moved due to use in closure
 9 |     });
10 |     println!("{} {}", rx.recv().unwrap(), text);
   |                                           ^^^^ value borrowed here after move`),
                wrong: {
                    7: L(
                        "The `move` closure is allowed. The error is using `text` after it.",
                        "Die `move`-Closure ist erlaubt. Der Fehler ist, `text` danach zu benutzen.",
                    ),
                    8: L(
                        "Sending `text` is fine: the closure owns it by then.",
                        "`text` zu senden ist in Ordnung: Es gehört dann schon der Closure.",
                    ),
                },
                hint: L("The closure is `move`. Where does `text` go?", "Die Closure ist `move`. Wohin geht `text`?"),
                explain: L(
                    "`send` moves the `String` into the channel, and the `move` closure had already taken `text` into the thread. After that, `main` no longer owns it. That is the design: nobody can use a message after sending it.",
                    "`send` verschiebt den `String` in den Kanal, und die `move`-Closure hatte `text` schon in den Thread genommen. Danach besitzt `main` ihn nicht mehr. Das ist Absicht: Niemand kann eine Nachricht nach dem Senden noch benutzen.",
                ),
            },
            {
                id: "t3",
                kind: "choice",
                variant: "output",
                mono: true,
                prompt: L("What does this program print?", "Was gibt dieses Programm aus?"),
                code: code(r`
use std::sync::Mutex;

fn main() {
    let m = Mutex::new(1);
    {
        let mut g = m.lock().unwrap();
        *g += 1;
    }
    println!("{:?}", m.lock().unwrap());
}`),
                options: [
                    {
                        label: "1",
                        why: L(
                            "The guard `g` changed the value through `*g += 1`.",
                            "Der Wächter `g` hat den Wert über `*g += 1` geändert.",
                        ),
                    },
                    { label: "2", correct: true },
                    {
                        label: "Mutex { data: 2, .. }",
                        why: L(
                            "`{:?}` of the guard shows the inner value; the guard dereferences to it.",
                            "`{:?}` auf dem Wächter zeigt den inneren Wert; der Wächter dereferenziert dorthin.",
                        ),
                    },
                    {
                        label: L("It hangs: the lock is never released", "Es hängt: Das Lock wird nie freigegeben"),
                        why: L(
                            "`g` is dropped at the closing brace, which unlocks the mutex.",
                            "`g` wird an der schließenden Klammer freigegeben, was den Mutex entsperrt.",
                        ),
                    },
                ],
                hint: L(
                    "The guard `g` unlocks the mutex at the end of the inner block.",
                    "Der Wächter `g` entsperrt den Mutex am Ende des inneren Blocks.",
                ),
                explain: L(
                    "The guard unlocks the mutex when it is dropped, here at the end of the inner block. Then `lock()` succeeds again, and the program prints the new value 2.",
                    "Der Wächter entsperrt den Mutex beim Freigeben, hier am Ende des inneren Blocks. Dann gelingt `lock()` wieder, und das Programm gibt den neuen Wert 2 aus.",
                ),
            },
            {
                id: "t4",
                kind: "blank",
                prompt: L(
                    "Which type makes each thread an owner of the value, in a thread-safe way?",
                    "Welcher Typ macht jeden Thread auf thread-sichere Weise zu einem Eigentümer des Werts?",
                ),
                code: code(r`
use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let shared = __1__::new(Mutex::new(0));
    let other = __2__::clone(&shared);
    let h = thread::spawn(move || {
        *other.lock().unwrap() += 5;
    });
    h.join().unwrap();
    println!("{}", shared.lock().unwrap());
}`),
                blanks: [
                    { accept: ["Arc"], choices: ["Rc", "Arc", "Box", "Cell"] },
                    { accept: ["Arc"], choices: ["Rc", "Arc", "Box", "Cell"] },
                ],
                wrong: {
                    Rc: L(
                        "`Rc` must not cross threads: its counter is not atomic.",
                        "`Rc` darf nicht über Threads hinweg: Sein Zähler ist nicht atomar.",
                    ),
                    Box: L(
                        "A `Box` has one owner and no `clone` that shares the value.",
                        "Eine `Box` hat einen Eigentümer und kein `clone`, das den Wert teilt.",
                    ),
                    Cell: L(
                        "`Cell` is for one thread and does not share ownership.",
                        "`Cell` ist für einen Thread und teilt kein Eigentum.",
                    ),
                },
                hint: L(
                    "`Rc` is not `Send`. Look at the `use` line for its thread-safe counterpart.",
                    "`Rc` ist nicht `Send`. In der `use`-Zeile steht das Gegenstück, das für Threads sicher ist.",
                ),
                explain: L(
                    "`Arc` is `Rc` with atomic counting and is `Send`. `Mutex` then gives safe mutable access. `Rc` would be rejected as soon as it crosses into the thread.",
                    "`Arc` ist `Rc` mit atomarem Zählen und ist `Send`. `Mutex` gibt dann sicheren veränderlichen Zugriff. `Rc` würde abgelehnt, sobald es in den Thread übergeht.",
                ),
            },
            {
                id: "t5",
                kind: "choice",
                variant: "concept",
                prompt: L(
                    "Why can a sender not use a value after `tx.send(value)`?",
                    "Warum kann ein Sender einen Wert nach `tx.send(wert)` nicht mehr benutzen?",
                ),
                options: [
                    {
                        label: L(
                            "`send` takes the value by move: ownership goes into the channel",
                            "`send` nimmt den Wert per Move: Das Eigentum geht in den Kanal",
                        ),
                        correct: true,
                    },
                    {
                        label: L(
                            "The channel copies it and deletes the original",
                            "Der Kanal kopiert ihn und löscht das Original",
                        ),
                        why: L(
                            "Nothing is copied; the same value travels.",
                            "Nichts wird kopiert; derselbe Wert wandert.",
                        ),
                    },
                    {
                        label: L(
                            "A lock stays on the variable until the receiver is done",
                            "Ein Lock bleibt auf der Variable, bis der Empfänger fertig ist",
                        ),
                        why: L(
                            "Channels use no lock on your variable; ownership transfer does the job.",
                            "Kanäle nutzen kein Lock auf deiner Variable; die Eigentumsübertragung erledigt das.",
                        ),
                    },
                    {
                        label: L(
                            "It is a convention checked by `clippy`",
                            "Es ist eine Konvention, die `clippy` prüft",
                        ),
                        why: L("The compiler enforces it, always.", "Der Compiler erzwingt es, immer."),
                    },
                ],
                hint: L(
                    "Look at the signature: `send(&self, t: T)`. The value is passed by value.",
                    "Sieh dir die Signatur an: `send(&self, t: T)`. Der Wert wird als Wert übergeben.",
                ),
                explain: L(
                    "Ownership transfer is what makes message passing safe: after sending, only the receiver can touch the data, so there is nothing to race on.",
                    "Die Eigentumsübertragung macht Nachrichtenversand sicher: Nach dem Senden kann nur der Empfänger die Daten anfassen, also gibt es nichts, worum ein Rennen stattfinden könnte.",
                ),
            },
        ],
    },
    {
        id: "struct-lifetimes",
        title: L("Lifetimes in types", "Lebensdauern in Typen"),
        summary: L(
            "Structs that borrow, `'static` and returning references",
            "Structs, die borgen, `'static` und das Zurückgeben von Referenzen",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "A struct that stores a reference needs a lifetime parameter: `struct Excerpt<'a> { part: &'a str }` means \"an `Excerpt` cannot outlive the text it points into\". The `impl` block repeats it: `impl<'a> Excerpt<'a>`. `'static` is the lifetime of data that is never freed, such as string literals; `T: 'static` as a **bound** only says that `T` holds no short-lived references, not that it lives forever. And a function can never return a reference to its own local variable (`E0515`): return the owned value instead.",
                    "Ein Struct, das eine Referenz speichert, braucht einen Lifetime-Parameter: `struct Excerpt<'a> { part: &'a str }` heißt „ein `Excerpt` kann den Text, auf den er zeigt, nicht überleben“. Der `impl`-Block wiederholt ihn: `impl<'a> Excerpt<'a>`. `'static` ist die Lebensdauer von Daten, die nie freigegeben werden, etwa String-Literale; `T: 'static` als **Bound** sagt nur, dass `T` keine kurzlebigen Referenzen enthält, nicht dass es ewig lebt. Und eine Funktion kann nie eine Referenz auf ihre eigene lokale Variable zurückgeben (`E0515`): gib den besessenen Wert zurück.",
                ),
            },
            {
                type: "code",
                play: true,
                code: code(r`
struct Excerpt<'a> {
    part: &'a str,
}

impl<'a> Excerpt<'a> {
    fn first_word(&self) -> &str {
        self.part.split(' ').next().unwrap_or("")
    }
}

fn main() {
    let novel = String::from("Call me Ishmael. Some years ago...");
    let e = Excerpt { part: &novel[..15] };
    println!("{}", e.first_word());
}`),
                output: "Call",
            },
        ],
        tasks: [
            {
                id: "t1",
                kind: "lines",
                prompt: L("Which line contains the problem?", "Welche Zeile enthält das Problem?"),
                code: code(r`
struct Excerpt {
    part: &str,
}

fn main() {
    let e = Excerpt { part: "hello" };
    println!("{}", e.part);
}`),
                answer: [2],
                error: code(r`
error[E0106]: missing lifetime specifier
 --> src/main.rs:2:11
  |
2 |     part: &str,
  |           ^ expected named lifetime parameter
  |
help: consider introducing a named lifetime parameter
  |
1 ~ struct Excerpt<'a> {
2 ~     part: &'a str,`),
                wrong: {
                    1: L(
                        "The fix adds `<'a>` here too, but the compiler points at the reference without a lifetime.",
                        "Auch diese Zeile bekommt bei der Korrektur ein `<'a>`, der Compiler zeigt aber auf die Referenz ohne Lebensdauer.",
                    ),
                    6: L(
                        "A string literal is a perfectly good `&str`.",
                        "Ein String-Literal ist ein einwandfreies `&str`.",
                    ),
                },
                hint: L(
                    "A struct that holds a reference must say how long that reference lives.",
                    "Ein Struct, das eine Referenz hält, muss sagen, wie lange diese Referenz lebt.",
                ),
                explain: L(
                    "A reference stored in a struct needs a name for its lifetime, so the compiler can check that no `Excerpt` outlives the text. Write `struct Excerpt<'a> { part: &'a str }`.",
                    "Eine in einem Struct gespeicherte Referenz braucht einen Namen für ihre Lebensdauer, damit der Compiler prüfen kann, dass kein `Excerpt` den Text überlebt. Schreibe `struct Excerpt<'a> { part: &'a str }`.",
                ),
            },
            {
                id: "t2",
                kind: "fix",
                prompt: L(
                    "Replace lines 1 to 4 so `make` returns something that stays valid.",
                    "Ersetze die Zeilen 1 bis 4, sodass `make` etwas zurückgibt, das gültig bleibt.",
                ),
                code: code(r`
fn make() -> &'static str {
    let s = String::from("temp");
    &s
}

fn main() {
    println!("{}", make());
}`),
                error: code(r`
error[E0515]: cannot return reference to local variable §s§
 --> src/main.rs:3:5
  |
3 |     &s
  |     ^^ returns a reference to data owned by the current function`),
                target: [1, 4],
                options: [
                    {
                        code: 'fn make() -> &String {\n    let s = String::from("temp");\n    &s\n}',
                        message: code(r`
error[E0106]: missing lifetime specifier
 --> src/main.rs:1:14
  |
1 | fn make() -> &String {
  |              ^ expected named lifetime parameter
  |
  = help: this function's return type contains a borrowed value, but there is no value for it to be borrowed from
help: consider using the §'static§ lifetime, but this is uncommon unless you're returning a borrowed value from a §const§ or a §static§
  |
1 | fn make() -> &'static String {
  |               +++++++`),
                    },
                    {
                        code: 'fn make() -> &\'static str {\n    let s = String::from("temp");\n    s.as_str()\n}',
                        message: code(r`
error[E0515]: cannot return value referencing local variable §s§
 --> src/main.rs:3:5
  |
3 |     s.as_str()
  |     -^^^^^^^^^
  |     |
  |     returns a value referencing data owned by the current function
  |     §s§ is borrowed here`),
                    },
                    { code: 'fn make() -> String {\n    let s = String::from("temp");\n    s\n}', ok: true },
                ],
                hint: L(
                    "`s` is dropped when `make` returns. A reference to it cannot leave the function. What can?",
                    "`s` wird freigegeben, wenn `make` zurückkehrt. Eine Referenz darauf kann die Funktion nicht verlassen. Was kann es?",
                ),
                explain: L(
                    "`s` is dropped when `make` returns, so no reference to it can leave the function. Return the `String` itself: ownership moves to the caller, which is exactly what a move is for.",
                    "`s` wird freigegeben, wenn `make` zurückkehrt, also kann keine Referenz darauf die Funktion verlassen. Gib den `String` selbst zurück: Das Eigentum wandert zum Aufrufer, wofür ein Move gedacht ist.",
                ),
            },
            {
                id: "t3",
                kind: "choice",
                variant: "concept",
                prompt: L("What does a bound `T: 'static` mean?", "Was bedeutet ein Bound `T: 'static`?"),
                options: [
                    {
                        label: L(
                            "`T` holds no references that could expire before the program ends",
                            "`T` enthält keine Referenzen, die vor dem Programmende ablaufen könnten",
                        ),
                        correct: true,
                    },
                    {
                        label: L(
                            "`T` is allocated once and never freed",
                            "`T` wird einmal angelegt und nie freigegeben",
                        ),
                        why: L(
                            "An owned `String` is `'static` and can still be dropped at any time.",
                            "Ein besessener `String` ist `'static` und kann trotzdem jederzeit freigegeben werden.",
                        ),
                    },
                    {
                        label: L("`T` is stored in static memory", "`T` liegt im statischen Speicher"),
                        why: L(
                            "The bound says nothing about where the value lives.",
                            "Der Bound sagt nichts darüber, wo der Wert liegt.",
                        ),
                    },
                    {
                        label: L("`T` must be a constant", "`T` muss eine Konstante sein"),
                        why: L(
                            "Constants are `const`; `'static` is about references.",
                            "Konstanten sind `const`; `'static` betrifft Referenzen.",
                        ),
                    },
                ],
                hint: L(
                    "`'static` is a bound on the references inside `T`. An owned `String` has none.",
                    "`'static` ist ein Bound für die Referenzen in `T`. Ein eigener `String` hat keine.",
                ),
                explain: L(
                    "`thread::spawn` requires `'static` closures: they may not borrow from the caller. An owned `String` qualifies, a `&String` borrowed from a local does not.",
                    "`thread::spawn` verlangt `'static`-Closures: Sie dürfen nicht vom Aufrufer borgen. Ein besessener `String` erfüllt das, ein von einer lokalen Variable geborgter `&String` nicht.",
                ),
            },
            {
                id: "t4",
                kind: "blank",
                prompt: L(
                    "Complete the `impl` block of a struct with a lifetime.",
                    "Vervollständige den `impl`-Block eines Structs mit Lifetime.",
                ),
                code: code(r`
struct Excerpt<'a> {
    part: &'a str,
}

impl __1__ Excerpt<'a> {
    fn part(&self) -> &str {
        self.part
    }
}

fn main() {
    let e = Excerpt { part: "hello" };
    println!("{}", e.part());
}`),
                blanks: [{ accept: ["<'a>"], choices: ["<'a>", "<a>", "<'static>", "'a"] }],
                wrong: {
                    "<a>": L(
                        "`<a>` would declare a type parameter. Lifetimes start with an apostrophe.",
                        "`<a>` würde einen Typ-Parameter deklarieren. Lebensdauern beginnen mit einem Apostroph.",
                    ),
                    "<'static>": L(
                        "`'static` is a fixed lifetime and cannot be declared as a parameter.",
                        "`'static` ist eine feste Lebensdauer und lässt sich nicht als Parameter deklarieren.",
                    ),
                    "'a": L(
                        "The parameters of an `impl` go in angle brackets.",
                        "Die Parameter eines `impl` stehen in spitzen Klammern.",
                    ),
                },
                hint: L(
                    "The `impl` uses `'a` in `Excerpt<'a>`. A lifetime has to be declared before it is used.",
                    "Das `impl` benutzt `'a` in `Excerpt<'a>`. Eine Lebensdauer muss deklariert werden, bevor man sie benutzt.",
                ),
                explain: L(
                    "The impl must declare the lifetime it uses: `impl<'a> Excerpt<'a>`. It is a parameter like a generic type, written once after `impl`.",
                    "Der `impl`-Block muss die verwendete Lifetime deklarieren: `impl<'a> Excerpt<'a>`. Sie ist ein Parameter wie ein generischer Typ und steht einmal hinter `impl`.",
                ),
            },
            {
                id: "t5",
                kind: "choice",
                variant: "compile",
                prompt: L(
                    "Does this compile without writing any lifetime?",
                    "Kompiliert das, ohne dass eine Lifetime geschrieben wird?",
                ),
                code: code(r`
struct Parser {
    text: String,
}

impl Parser {
    fn first(&self, _other: &str) -> &str {
        &self.text
    }
}`),
                result: "compiles",
                options: [
                    {
                        label: L(
                            "No: two input references, so `first` needs `'a`",
                            "Nein: zwei Eingabe-Referenzen, also braucht `first` ein `'a`",
                        ),
                        why: L(
                            "With `&self` among the inputs, the output takes the lifetime of `self`.",
                            "Mit `&self` unter den Eingaben nimmt die Ausgabe die Lebensdauer von `self`.",
                        ),
                    },
                    {
                        label: L(
                            "Yes: the output gets the lifetime of `&self`",
                            "Ja: Die Ausgabe bekommt die Lebensdauer von `&self`",
                        ),
                        correct: true,
                    },
                    {
                        label: L(
                            "No: methods may not return references",
                            "Nein: Methoden dürfen keine Referenzen zurückgeben",
                        ),
                        why: L("They may; getters do it all the time.", "Dürfen sie; Getter tun das ständig."),
                    },
                    {
                        label: L(
                            "Yes, but `_other` must then be `'static`",
                            "Ja, aber `_other` muss dann `'static` sein",
                        ),
                        why: L(
                            "`_other` has its own, unrelated lifetime.",
                            "`_other` hat eine eigene, unabhängige Lebensdauer.",
                        ),
                    },
                ],
                hint: L(
                    "When a method takes `&self`, the elision rules have a favourite.",
                    "Wenn eine Methode `&self` nimmt, haben die Elisionsregeln einen Favoriten.",
                ),
                explain: L(
                    "Elision rule 3: in a method with `&self` or `&mut self`, every elided output lifetime is the lifetime of `self`. That is why most getters need no annotations.",
                    "Elisionsregel 3: In einer Methode mit `&self` oder `&mut self` ist jede elidierte Ausgabe-Lifetime die von `self`. Darum brauchen die meisten Getter keine Annotationen.",
                ),
            },
        ],
    },
    {
        id: "unsafe-macros",
        title: L("Unsafe and macros", "Unsafe und Makros"),
        summary: L(
            "What `unsafe` unlocks, and `macro_rules!` basics",
            "Was `unsafe` freischaltet, und `macro_rules!`-Grundlagen",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "`unsafe` does not turn the checks off; it unlocks five extra abilities the compiler cannot verify: dereferencing a **raw pointer**, calling an `unsafe` function, accessing a mutable `static`, implementing an `unsafe` trait, and reading union fields. Everything else (types, ownership, borrowing of references) is still checked. The idea: keep `unsafe` blocks tiny, document the invariant, and wrap them in a **safe API** (that is how `Vec` and `Mutex` are built).",
                    "`unsafe` schaltet die Prüfungen nicht ab; es schaltet fünf zusätzliche Fähigkeiten frei, die der Compiler nicht überprüfen kann: einen **rohen Zeiger** dereferenzieren, eine `unsafe`-Funktion aufrufen, auf ein veränderliches `static` zugreifen, einen `unsafe`-Trait implementieren und Union-Felder lesen. Alles andere (Typen, Ownership, Borgen von Referenzen) wird weiter geprüft. Die Idee: `unsafe`-Blöcke winzig halten, die Invariante dokumentieren und sie in eine **sichere API** packen (so sind `Vec` und `Mutex` gebaut).",
                ),
            },
            {
                type: "text",
                text: L(
                    "**Declarative macros** (`macro_rules!`) match code patterns and expand to code at compile time, like `vec!` and `println!`. A fragment like `$x:expr` captures one whole expression, so the expansion keeps its grouping.",
                    "**Deklarative Makros** (`macro_rules!`) matchen Code-Muster und expandieren zur Compilezeit zu Code, wie `vec!` und `println!`. Ein Fragment wie `$x:expr` fängt einen ganzen Ausdruck ein, die Expansion behält also seine Gruppierung.",
                ),
            },
            {
                type: "code",
                play: true,
                code: program`
fn main() {
    let mut n = 1;
    let p = &mut n as *mut i32; // ${L("creating a raw pointer is safe", "einen rohen Zeiger zu erzeugen ist sicher")}
    unsafe {
        *p += 41; // ${L("dereferencing it is not: that needs unsafe", "ihn zu dereferenzieren nicht: das braucht unsafe")}
    }
    println!("{n}");
}`,
                output: "42",
            },
        ],
        tasks: [
            {
                id: "t1",
                kind: "choice",
                variant: "concept",
                prompt: L("What does an `unsafe` block still check?", "Was prüft ein `unsafe`-Block weiterhin?"),
                options: [
                    {
                        label: L(
                            "Types and the borrow rules for ordinary references",
                            "Typen und die Borrow-Regeln für gewöhnliche Referenzen",
                        ),
                        correct: true,
                    },
                    {
                        label: L("Nothing: it turns the compiler off", "Nichts: Es schaltet den Compiler ab"),
                        why: L(
                            "Only five specific abilities are added; checking goes on.",
                            "Es kommen nur fünf bestimmte Fähigkeiten hinzu; die Prüfung geht weiter.",
                        ),
                    },
                    {
                        label: L("Only that pointers are not null", "Nur, dass Zeiger nicht null sind"),
                        why: L(
                            "Raw pointers may be null; that is on you.",
                            "Rohe Zeiger dürfen null sein; das liegt bei dir.",
                        ),
                    },
                    {
                        label: L("Only that the code does not panic", "Nur, dass der Code nicht panickt"),
                        why: L(
                            "Panics are a run-time matter and unrelated to `unsafe`.",
                            "Panics sind eine Laufzeitsache und haben nichts mit `unsafe` zu tun.",
                        ),
                    },
                ],
                hint: L(
                    "`unsafe` unlocks a few extra operations. It turns nothing off.",
                    "`unsafe` schaltet ein paar zusätzliche Operationen frei. Es schaltet nichts ab.",
                ),
                explain: L(
                    '`unsafe` means "I, the programmer, promise this is sound" for exactly five operations. Using a moved value or a mismatched type is still an error inside it.',
                    "`unsafe` heißt „ich, der Programmierer, verspreche, dass das korrekt ist“ für genau fünf Operationen. Einen verschobenen Wert oder einen falschen Typ zu nutzen bleibt auch darin ein Fehler.",
                ),
            },
            {
                id: "t2",
                kind: "lines",
                prompt: L("Which line does the compiler reject?", "Welche Zeile lehnt der Compiler ab?"),
                code: code(r`
fn main() {
    let x = 5;
    let p = &x as *const i32;
    let y = *p;
    println!("{y}");
}`),
                answer: [4],
                error: code(r`
error[E0133]: dereference of raw pointer is unsafe and requires unsafe function or block
 --> src/main.rs:4:13
  |
4 |     let y = *p;
  |             ^^ dereference of raw pointer
  |
  = note: raw pointers may be null, dangling or unaligned; they can violate aliasing rules and cause data races: all of these are undefined behavior`),
                wrong: {
                    3: L(
                        "Casting a reference to a raw pointer is safe code.",
                        "Eine Referenz in einen rohen Zeiger umzuwandeln ist sicherer Code.",
                    ),
                },
                hint: L(
                    "Creating a raw pointer is safe. Something else you do with it is not.",
                    "Einen rohen Zeiger zu erzeugen ist sicher. Etwas anderes, das man damit tut, ist es nicht.",
                ),
                explain: L(
                    "Creating a raw pointer (line 3) is safe; reading through it is not, because the compiler cannot know whether it still points to valid memory. Put only the read into an `unsafe` block: `let y = unsafe { *p };`.",
                    "Einen rohen Zeiger zu erzeugen (Zeile 3) ist sicher; durch ihn zu lesen nicht, weil der Compiler nicht wissen kann, ob er noch auf gültigen Speicher zeigt. Setze nur das Lesen in einen `unsafe`-Block: `let y = unsafe { *p };`.",
                ),
            },
            {
                id: "t3",
                kind: "choice",
                variant: "output",
                mono: true,
                prompt: L("What does this program print?", "Was gibt dieses Programm aus?"),
                code: code(r`
macro_rules! square {
    ($x:expr) => {
        $x * $x
    };
}

fn main() {
    println!("{}", square!(3 + 1));
}`),
                options: [
                    { label: "16", correct: true },
                    {
                        label: "7",
                        why: L(
                            "That is what a C macro would give (`3 + 1 * 3 + 1`); Rust keeps `3 + 1` together.",
                            "Das gäbe ein C-Makro (`3 + 1 * 3 + 1`); Rust hält `3 + 1` zusammen.",
                        ),
                    },
                    {
                        label: "8",
                        why: L("The macro multiplies, it does not add.", "Das Makro multipliziert, es addiert nicht."),
                    },
                    {
                        label: L(
                            "It does not compile: macros cannot take expressions",
                            "Es kompiliert nicht: Makros können keine Ausdrücke annehmen",
                        ),
                        why: L("`expr` is exactly the fragment for that.", "`expr` ist genau das Fragment dafür."),
                    },
                ],
                hint: L(
                    "`$x:expr` takes the whole expression `3 + 1` as one unit. It is not pasted in as text.",
                    "`$x:expr` nimmt den ganzen Ausdruck `3 + 1` als Einheit. Er wird nicht als Text eingefügt.",
                ),
                explain: L(
                    "`$x:expr` captures `3 + 1` as one expression node, so the expansion is `(3 + 1) * (3 + 1)` = 16. A Rust macro works on syntax, not on text, so an argument can never fall apart the way it does in a C macro.",
                    "`$x:expr` fängt `3 + 1` als einen Ausdrucksknoten ein, die Expansion ist also `(3 + 1) * (3 + 1)` = 16. Ein Rust-Makro arbeitet auf Syntax, nicht auf Text; ein Argument kann also nie zerfallen wie in einem C-Makro.",
                ),
            },
            {
                id: "t4",
                kind: "blank",
                prompt: L(
                    "Which keyword unlocks dereferencing the raw pointer?",
                    "Welches Schlüsselwort schaltet das Dereferenzieren des rohen Zeigers frei?",
                ),
                code: code(r`
fn main() {
    let mut n = 1;
    let p = &mut n as *mut i32;
    __1__ {
        *p += 41;
    }
    println!("{n}");
}`),
                blanks: [{ accept: ["unsafe"], choices: ["unsafe", "mut", "raw", "extern"] }],
                wrong: {
                    mut: L(
                        "`mut` makes a binding changeable. It does not start a block.",
                        "`mut` macht eine Bindung veränderlich. Es leitet keinen Block ein.",
                    ),
                    raw: L("`raw` does not start a block.", "`raw` leitet keinen Block ein."),
                    extern: L(
                        "`extern` declares functions from other languages.",
                        "`extern` deklariert Funktionen aus anderen Sprachen.",
                    ),
                },
                hint: L(
                    "Dereferencing a raw pointer is one of the operations the compiler cannot check for you.",
                    "Einen rohen Zeiger zu dereferenzieren gehört zu den Operationen, die der Compiler nicht für dich prüfen kann.",
                ),
                explain: L(
                    "`unsafe { … }` marks the few lines whose soundness you vouch for. Here it is sound: `p` points to the live variable `n`.",
                    "`unsafe { … }` kennzeichnet die wenigen Zeilen, für deren Korrektheit du einstehst. Hier ist es korrekt: `p` zeigt auf die lebende Variable `n`.",
                ),
            },
            {
                id: "t5",
                kind: "choice",
                variant: "concept",
                prompt: L(
                    "Why is `unsafe` code usually wrapped in a safe function?",
                    "Warum wird `unsafe`-Code meist in eine sichere Funktion gepackt?",
                ),
                options: [
                    {
                        label: L(
                            "The invariant is checked and documented once; callers cannot misuse it",
                            "Die Invariante wird einmal geprüft und dokumentiert; Aufrufer können sie nicht missbrauchen",
                        ),
                        correct: true,
                    },
                    {
                        label: L("The compiler then optimises it better", "Der Compiler optimiert es dann besser"),
                        why: L(
                            "Safety wrappers are about correctness, not speed.",
                            "Sichere Hüllen betreffen Korrektheit, nicht Geschwindigkeit.",
                        ),
                    },
                    {
                        label: L("`unsafe` is not allowed in `main`", "`unsafe` ist in `main` nicht erlaubt"),
                        why: L("`unsafe` blocks are allowed anywhere.", "`unsafe`-Blöcke sind überall erlaubt."),
                    },
                    {
                        label: L("Safe functions run in a sandbox", "Sichere Funktionen laufen in einer Sandbox"),
                        why: L(
                            "There is no sandbox; safety is a compile-time property.",
                            "Es gibt keine Sandbox; Sicherheit ist eine Eigenschaft der Compilezeit.",
                        ),
                    },
                ],
                hint: L(
                    "Think about who has to uphold the rules: every caller, or one place?",
                    "Überlege, wer die Regeln einhalten muss: jeder Aufrufer oder eine einzige Stelle?",
                ),
                explain: L(
                    "A safe abstraction confines the danger: if the module upholds its invariant, no safe code outside can cause undefined behaviour. `Vec`, `Rc` and `Mutex` are built this way.",
                    "Eine sichere Abstraktion begrenzt die Gefahr: Hält das Modul seine Invariante, kann kein sicherer Code außerhalb undefiniertes Verhalten auslösen. `Vec`, `Rc` und `Mutex` sind so gebaut.",
                ),
            },
        ],
    },
    {
        id: "idioms",
        title: L("Idioms and tooling", "Idiome und Werkzeuge"),
        summary: L(
            "`Cow`, slices instead of `Vec`, iterator style and `clippy`",
            "`Cow`, Slices statt `Vec`, Iterator-Stil und `clippy`",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "Idiomatic Rust takes the most general borrow it can: a function that only reads a list takes `&[T]` (accepts a `Vec`, an array, a slice), and one that only reads text takes `&str`. Use iterator chains instead of index loops: they skip bounds checks and read as intent. `Cow<str>` (clone on write) avoids allocating when no change is needed. And let the tools help: `cargo fmt` formats, `cargo clippy` suggests idiomatic rewrites, `cargo doc --open` builds the docs.",
                    "Idiomatisches Rust nimmt den allgemeinsten Borrow, den es kann: Eine Funktion, die eine Liste nur liest, nimmt `&[T]` (akzeptiert `Vec`, Array und Slice), eine, die Text nur liest, `&str`. Nutze Iteratorketten statt Index-Schleifen: Sie sparen Grenzprüfungen und lesen sich als Absicht. `Cow<str>` (Clone on Write) vermeidet Allokationen, wenn nichts geändert werden muss. Und lass die Werkzeuge helfen: `cargo fmt` formatiert, `cargo clippy` schlägt idiomatische Umschreibungen vor, `cargo doc --open` baut die Doku.",
                ),
            },
            {
                type: "code",
                play: true,
                code: code(r`
fn total(numbers: &[i32]) -> i32 {
    numbers.iter().sum()
}

fn main() {
    let v = vec![1, 2, 3];
    let a = [4, 5];
    println!("{} {} {}", total(&v), total(&a), total(&v[1..]));
}`),
                output: "6 9 5",
            },
        ],
        tasks: [
            {
                id: "t1",
                kind: "choice",
                variant: "concept",
                mono: true,
                prompt: L(
                    "Which signature suits a function that only reads a list of numbers?",
                    "Welche Signatur passt zu einer Funktion, die eine Zahlenliste nur liest?",
                ),
                options: [
                    {
                        label: "fn total(v: Vec<i32>) -> i32",
                        why: L(
                            "This takes ownership: the caller loses its vector.",
                            "Das übernimmt das Eigentum: Der Aufrufer verliert seinen Vektor.",
                        ),
                    },
                    {
                        label: "fn total(v: &Vec<i32>) -> i32",
                        why: L(
                            "Works, but refuses arrays and slices for no reason.",
                            "Funktioniert, lehnt aber ohne Grund Arrays und Slices ab.",
                        ),
                    },
                    { label: "fn total(v: &[i32]) -> i32", correct: true },
                    {
                        label: "fn total(v: &mut Vec<i32>) -> i32",
                        why: L(
                            "A read-only function should not ask for write access.",
                            "Eine nur lesende Funktion sollte keinen Schreibzugriff verlangen.",
                        ),
                    },
                ],
                hint: L(
                    "Ask for the least you need: the function only reads, and a slice also accepts arrays.",
                    "Verlange nur, was du brauchst: Die Funktion liest nur, und ein Slice nimmt auch Arrays an.",
                ),
                explain: L(
                    "`&[i32]` accepts `&vec`, `&array` and `&v[1..]`, borrows read-only and keeps the caller's data. Clippy flags `&Vec<T>` parameters for this reason (`ptr_arg`).",
                    "`&[i32]` akzeptiert `&vec`, `&array` und `&v[1..]`, borgt nur lesend und lässt die Daten des Aufrufers in Ruhe. Clippy beanstandet deshalb `&Vec<T>`-Parameter (`ptr_arg`).",
                ),
            },
            {
                id: "t2",
                kind: "choice",
                variant: "output",
                mono: true,
                prompt: L("What does this program print?", "Was gibt dieses Programm aus?"),
                code: code(r`
use std::borrow::Cow;

fn clean(s: &str) -> Cow<'_, str> {
    if s.contains(' ') {
        Cow::Owned(s.replace(' ', "_"))
    } else {
        Cow::Borrowed(s)
    }
}

fn main() {
    let a = clean("a b");
    let b = clean("ab");
    println!("{} {}", a, b);
    println!("{} {}", matches!(a, Cow::Owned(_)), matches!(b, Cow::Borrowed(_)));
}`),
                options: [
                    { label: "a_b ab\ntrue true", correct: true },
                    {
                        label: "a_b ab\ntrue false",
                        why: L(
                            '`"ab"` has no space, so it is returned borrowed, without allocating.',
                            '`"ab"` hat kein Leerzeichen und wird geborgt zurückgegeben, ohne Allokation.',
                        ),
                    },
                    {
                        label: "a b ab\ntrue true",
                        why: L(
                            "The first call replaces the space by `_`.",
                            "Der erste Aufruf ersetzt das Leerzeichen durch `_`.",
                        ),
                    },
                    {
                        label: "a_b ab\nfalse false",
                        why: L(
                            "`a` had to be changed, so it is `Owned`.",
                            "`a` musste geändert werden, ist also `Owned`.",
                        ),
                    },
                ],
                hint: L(
                    "`Cow` only allocates when it has to change something. Which input contains a space?",
                    "`Cow` legt nur dann neuen Speicher an, wenn es etwas ändern muss. Welche Eingabe enthält ein Leerzeichen?",
                ),
                explain: L(
                    '`Cow` allocates only when it must: `"a b"` needs a new `String` (`Owned`), `"ab"` is passed through (`Borrowed`).',
                    '`Cow` allokiert nur, wenn nötig: `"a b"` braucht einen neuen `String` (`Owned`), `"ab"` wird durchgereicht (`Borrowed`).',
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
    let words = vec!["apple", "bob", "kiwi"];
    let lens: Vec<usize> = words.iter().map(|w| w.len()).collect();
    let longest = words.iter().max_by_key(|w| w.len());
    println!("{:?} {:?}", lens, longest);
}`),
                options: [
                    { label: '[5, 3, 4] Some("apple")', correct: true },
                    {
                        label: "[5, 3, 4] apple",
                        why: L(
                            "`max_by_key` returns an `Option`, and `{:?}` shows it.",
                            "`max_by_key` liefert ein `Option`, und `{:?}` zeigt es.",
                        ),
                    },
                    {
                        label: "[5, 3, 4] Some(5)",
                        why: L(
                            "It returns the element, not the key.",
                            "Es gibt das Element zurück, nicht den Schlüssel.",
                        ),
                    },
                    {
                        label: '["apple", "bob", "kiwi"] None',
                        why: L(
                            "`map` turned the words into their lengths.",
                            "`map` hat die Wörter in ihre Längen verwandelt.",
                        ),
                    },
                ],
                hint: L(
                    "`max_by_key` returns an `Option` with a reference to the element.",
                    "`max_by_key` liefert ein `Option` mit einer Referenz auf das Element.",
                ),
                explain: L(
                    "`map` turns each word into its length and `collect` gathers the lengths in a `Vec`; `max_by_key` finds the element with the greatest key, wrapped in `Some`.",
                    "`map` macht aus jedem Wort seine Länge, und `collect` sammelt die Längen in einem `Vec`; `max_by_key` findet das Element mit dem größten Schlüssel, in `Some` verpackt.",
                ),
            },
            {
                id: "t4",
                kind: "choice",
                variant: "concept",
                mono: true,
                prompt: L(
                    "Which loop is the idiomatic way to read every element?",
                    "Welche Schleife ist der idiomatische Weg, jedes Element zu lesen?",
                ),
                options: [
                    {
                        label: 'for i in 0..v.len() { println!("{}", v[i]); }',
                        why: L(
                            "It works, but every `v[i]` bounds-checks and the loop says nothing about intent.",
                            "Es funktioniert, aber jedes `v[i]` prüft Grenzen, und die Schleife sagt nichts über die Absicht.",
                        ),
                    },
                    { label: 'for x in &v { println!("{x}"); }', correct: true },
                    {
                        label: 'let mut i = 0; while i < v.len() { println!("{}", v[i]); i += 1; }',
                        why: L("The same index loop in more words.", "Dieselbe Index-Schleife in mehr Worten."),
                    },
                    {
                        label: 'for x in v { println!("{x}"); }',
                        why: L(
                            "This consumes the vector; you lose it afterwards.",
                            "Das verbraucht den Vektor; danach ist er weg.",
                        ),
                    },
                ],
                hint: L(
                    "Reading should not move the vector, and an index is one more thing to get wrong.",
                    "Lesen soll den Vektor nicht verschieben, und ein Index ist eine Fehlerquelle mehr.",
                ),
                explain: L(
                    "`for x in &v` borrows each element without index arithmetic: no off-by-one errors and no bounds checks to optimise away.",
                    "`for x in &v` borgt jedes Element ohne Index-Rechnung: keine Off-by-one-Fehler und keine Grenzprüfungen, die wegoptimiert werden müssten.",
                ),
            },
            {
                id: "t5",
                kind: "blank",
                prompt: L(
                    "Which cargo command runs Rust's linter that suggests idiomatic code?",
                    "Welcher cargo-Befehl startet Rusts Linter, der idiomatischen Code vorschlägt?",
                ),
                code: "$ cargo __1__",
                blanks: [{ accept: ["clippy"], choices: ["fmt", "clippy", "doc", "lint"] }],
                wrong: {
                    fmt: L(
                        "`cargo fmt` formats the code. It suggests nothing.",
                        "`cargo fmt` formatiert den Code. Vorschläge macht es nicht.",
                    ),
                    doc: L("`cargo doc` builds the documentation.", "`cargo doc` baut die Dokumentation."),
                    lint: L("There is no `cargo lint`.", "`cargo lint` gibt es nicht."),
                },
                hint: L(
                    "`cargo fmt` only formats the code. The linter is a separate tool.",
                    "`cargo fmt` formatiert den Code nur. Der Linter ist ein eigenes Werkzeug.",
                ),
                explain: L(
                    "`cargo clippy` runs hundreds of lints (needless clones, `&Vec` parameters, manual loops …). `cargo fmt` only formats, `cargo doc` builds documentation, and `cargo lint` does not exist.",
                    "`cargo clippy` führt hunderte Lints aus (überflüssige Clones, `&Vec`-Parameter, manuelle Schleifen …). `cargo fmt` formatiert nur, `cargo doc` baut Doku, und `cargo lint` gibt es nicht.",
                ),
            },
        ],
    },
];
