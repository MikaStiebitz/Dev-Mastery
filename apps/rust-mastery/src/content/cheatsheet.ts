import { L, m, same } from "@mastery/i18n/text";
import type { CheatGroup } from "@mastery/app/cheatsheet";


/** The Rust cheat sheet: syntax and the ideas the compiler checks, to look up while coding. */
export const CHEAT_GROUPS: readonly CheatGroup[] = [
    {
        id: "basics",
        title: L("Basics", "Grundlagen"),
        entries: [
            {
                id: "let-mut",
                name: "let / mut",
                summary: L("Variables are immutable unless you say `mut`. Shadowing makes a new variable with the same name.", "Variablen sind unveränderlich, außer du schreibst `mut`. Shadowing legt eine neue Variable mit demselben Namen an."),
                syntax: "let x = 5;\nlet mut y = 0;\ny += 1;",
                parts: [
                    ["const MAX: u32 = 10;", L("A compile-time constant, always typed", "Eine Konstante zur Compile-Zeit, immer mit Typ")],
                    ["let x = x + 1;", L("Shadowing: a new `x` hides the old one", "Shadowing: ein neues `x` verdeckt das alte")],
                ],
                examples: [["let n: u8 = 255;\nlet m = n.checked_add(1); // None", L("Overflow at run time: `+` panics (debug) or wraps (release)", "Überlauf zur Laufzeit: `+` panickt (Debug) oder läuft über (Release)")]],
            },
            {
                id: "types",
                name: L("Primitive types", "Grundtypen"),
                summary: L("Integer types have a size and are signed or unsigned. The compiler never converts them silently.", "Ganzzahltypen haben eine Größe und sind mit oder ohne Vorzeichen. Der Compiler wandelt sie nie still um."),
                parts: [
                    ["i32 u8 usize", L("Signed, unsigned, index-sized", "Mit Vorzeichen, ohne, indexgroß")],
                    ["f64", L("Float, the default", "Kommazahl, der Standard")],
                    ["bool char", L("`true/false`, one Unicode character", "`true/false`, ein Unicode-Zeichen")],
                    ["(i32, f64) / [i32; 3]", L("A tuple, a fixed-size array", "Ein Tupel, ein Array fester Größe")],
                ],
                examples: [
                    ["let a = 7_i32 as f64;", L("Convert on purpose with `as`", "Mit `as` bewusst umwandeln")],
                    ["let n: u32 = \"42\".parse().unwrap();", L("Parse text into a number", "Text in eine Zahl umwandeln")],
                ],
            },
            {
                id: "functions",
                name: "fn",
                summary: L("Types are required on parameters and the return. The last expression, without a semicolon, is the result.", "Typen sind bei Parametern und Rückgabe Pflicht. Der letzte Ausdruck ohne Semikolon ist das Ergebnis."),
                syntax: "fn add(a: i32, b: i32) -> i32 {\n    a + b\n}",
                examples: [["let double = |x: i32| x * 2;", L("A closure: a small anonymous function", "Eine Closure: eine kleine anonyme Funktion")]],
            },
            {
                id: "control-flow",
                name: "if / loop / while / for / match",
                summary: L("Most of them are expressions that give back a value.", "Die meisten sind Ausdrücke, die einen Wert liefern."),
                parts: [
                    ["loop { break value; }", L("Loop until `break`, and `break` can return a value", "Schleife bis `break`, und `break` kann einen Wert liefern")],
                    ["for i in 0..n", L("Range: 0 up to `n - 1`", "Bereich: 0 bis `n - 1`")],
                    ["for i in 0..=n", L("Inclusive range", "Bereich einschließlich Ende")],
                ],
                examples: [
                    ["let sign = if x < 0 { -1 } else { 1 };", L("`if` as an expression", "`if` als Ausdruck")],
                    ["for (i, x) in xs.iter().enumerate() { }", L("Index and item", "Index und Element")],
                ],
            },
            {
                id: "strings",
                name: "String / &str",
                summary: L("`String` owns its text and can grow. `&str` borrows a piece of text.", "`String` besitzt seinen Text und kann wachsen. `&str` leiht sich ein Stück Text."),
                parts: [
                    ["String::from(\"hi\") / \"hi\".to_string()", L("Make an owned `String`", "Einen eigenen `String` erzeugen")],
                    ["&s[0..2]", L("A slice, by byte range", "Ein Ausschnitt, nach Byte-Bereich")],
                    ["s.chars()", L("Iterate characters, not bytes", "Zeichen durchlaufen, nicht Bytes")],
                    ["format!(\"{a} {b:?}\")", L("Build a `String` from values", "Einen `String` aus Werten bauen")],
                ],
                examples: [["fn greet(name: &str) -> String {\n    format!(\"Hi {name}\")\n}", L("Take `&str`, return `String`: the usual shape", "`&str` annehmen, `String` zurückgeben: die übliche Form")]],
            },
        ],
    },
    {
        id: "ownership",
        title: L("Ownership", "Ownership"),
        entries: [
            {
                id: "ownership-rules",
                name: L("Ownership", "Ownership"),
                summary: L("Each value has one owner. When the owner goes out of scope, the value is dropped.", "Jeder Wert hat einen Besitzer. Verlässt der Besitzer den Gültigkeitsbereich, wird der Wert freigegeben."),
                parts: [
                    ["let b = a;", L("Move: `a` can no longer be used (for types without `Copy`)", "Verschieben: `a` ist nicht mehr nutzbar (bei Typen ohne `Copy`)")],
                    ["let b = a.clone();", L("A real copy; both stay valid", "Eine echte Kopie; beide bleiben gültig")],
                    ["Copy", L("Small plain types (numbers, `bool`, `char`) copy instead of move", "Kleine einfache Typen (Zahlen, `bool`, `char`) werden kopiert statt verschoben")],
                ],
                examples: [["let s = String::from(\"a\");\ntake(s);", L("Passing by value moves it: `s` is gone afterwards", "Übergabe als Wert verschiebt: `s` ist danach weg")]],
            },
            {
                id: "borrowing",
                name: "& / &mut",
                summary: L("Borrow instead of move. Many readers, or exactly one writer, never both at once.", "Leihen statt verschieben. Viele Leser oder genau ein Schreiber, nie beides zugleich."),
                parts: [
                    ["&T", L("Shared reference: read only", "Geteilte Referenz: nur lesen")],
                    ["&mut T", L("Exclusive reference: read and write", "Exklusive Referenz: lesen und schreiben")],
                    ["*r", L("Dereference: the value behind `r`", "Dereferenzieren: der Wert hinter `r`")],
                ],
                examples: [["fn push_one(v: &mut Vec<i32>) {\n    v.push(1);\n}", L("The caller keeps ownership", "Der Aufrufer behält den Besitz")]],
            },
            {
                id: "lifetimes",
                name: "'a",
                summary: L("A lifetime says how long a reference is valid. Usually the compiler infers it.", "Eine Lifetime sagt, wie lange eine Referenz gültig ist. Meist leitet der Compiler sie ab."),
                syntax: "fn longest<'a>(a: &'a str, b: &'a str) -> &'a str",
                parts: [
                    ["'static", L("Valid for the whole program (string literals)", "Gültig für das ganze Programm (Stringliterale)")],
                    ["struct S<'a> { r: &'a str }", L("A struct holding a reference needs one", "Ein Struct mit Referenz braucht eine")],
                ],
                examples: [["fn first(s: &str) -> &str { &s[..1] }", L("Elision: one input, so the output borrows from it", "Elision: eine Eingabe, also leiht sich die Ausgabe von ihr")]],
            },
            {
                id: "smart-pointers",
                name: "Box / Rc / Arc",
                summary: L("Owning pointers for data on the heap or shared by many owners.", "Besitzende Zeiger für Daten auf dem Heap oder mit vielen Besitzern."),
                parts: [
                    ["Box<T>", L("One owner, on the heap (recursive types, trait objects)", "Ein Besitzer, auf dem Heap (rekursive Typen, Trait-Objekte)")],
                    ["Rc<T>", L("Shared ownership, single thread", "Geteilter Besitz, ein Thread")],
                    ["Arc<T>", L("Shared ownership across threads", "Geteilter Besitz über Threads hinweg")],
                    ["Rc::clone(&a)", L("Count one more owner, no deep copy", "Einen Besitzer mehr zählen, keine tiefe Kopie")],
                ],
                examples: [["enum List { Cons(i32, Box<List>), Nil }", L("A recursive type needs a `Box`", "Ein rekursiver Typ braucht eine `Box`")]],
            },
            {
                id: "interior-mutability",
                name: "Cell / RefCell / Mutex",
                summary: L("Change data behind a shared reference. The rules are checked at run time instead.", "Daten hinter einer geteilten Referenz ändern. Die Regeln werden stattdessen zur Laufzeit geprüft."),
                parts: [
                    ["Cell<T>", L("Get and set small `Copy` values", "Kleine `Copy`-Werte holen und setzen")],
                    ["RefCell<T>", L("`borrow()` / `borrow_mut()`; panics on a violation", "`borrow()` / `borrow_mut()`; Panic bei Verstoß")],
                    ["Mutex<T>", L("The thread-safe version: `lock()` gives access", "Die threadsichere Version: `lock()` gibt Zugriff")],
                ],
                examples: [["let shared = Rc::new(RefCell::new(vec![]));\nshared.borrow_mut().push(1);", L("Shared and changeable in one thread", "Geteilt und veränderbar in einem Thread")]],
            },
        ],
    },
    {
        id: "types-traits",
        title: L("Types and traits", "Typen und Traits"),
        entries: [
            {
                id: "struct-enum",
                name: "struct / enum / impl",
                summary: L("Group data in a `struct`. An `enum` is a value that is exactly one of several variants.", "Daten in einem `struct` bündeln. Ein `enum` ist genau eine von mehreren Varianten."),
                syntax: "struct Point { x: f64, y: f64 }\nimpl Point {\n    fn new(x: f64, y: f64) -> Self { Self { x, y } }\n    fn len(&self) -> f64 { (self.x * self.x + self.y * self.y).sqrt() }\n}\n\nenum Shape { Circle(f64), Rect { w: f64, h: f64 } }",
                examples: [["#[derive(Debug, Clone, PartialEq)]", L("Get printing, copying and `==` for free", "Ausgabe, Kopieren und `==` gratis erhalten")]],
            },
            {
                id: "match",
                name: "match / if let",
                summary: L("Take a value apart. The compiler makes sure you covered every case.", "Einen Wert zerlegen. Der Compiler stellt sicher, dass jeder Fall abgedeckt ist."),
                syntax: "match shape {\n    Shape::Circle(r) => 3.14 * r * r,\n    Shape::Rect { w, h } => w * h,\n}",
                parts: [
                    ["_ =>", L("The catch-all arm", "Der Auffangzweig")],
                    ["n if n < 0 =>", L("A guard: an extra condition", "Ein Guard: eine Zusatzbedingung")],
                    ["1..=5 =>", L("A range pattern", "Ein Bereichsmuster")],
                ],
                examples: [["if let Some(x) = maybe { use_it(x); }", L("When you care about one case only", "Wenn dich nur ein Fall interessiert")]],
            },
            {
                id: "option",
                name: "Option<T>",
                summary: L("A value or nothing. There is no `null`.", "Ein Wert oder nichts. Es gibt kein `null`."),
                parts: [
                    ["Some(x) / None", L("The two variants", "Die zwei Varianten")],
                    ["unwrap_or(d)", L("The value, or a default", "Der Wert, oder ein Standardwert")],
                    ["map(f)", L("Change what is inside, keep `None` as `None`", "Den Inhalt ändern, `None` bleibt `None`")],
                    ["ok_or(e)", L("Turn into a `Result`", "In ein `Result` umwandeln")],
                    ["?", L("In a function returning `Option`: return `None` early", "In einer Funktion mit `Option`-Rückgabe: früh `None` zurückgeben")],
                ],
                examples: [["xs.first().map(|x| x * 2).unwrap_or(0)", L("Chain, then fall back", "Verketten, dann Rückfallwert")]],
            },
            {
                id: "result",
                name: L(m`${same("Result<T, E>")} and ${same("?")}`, m`${same("Result<T, E>")} und ${same("?")}`),
                summary: L("A success or an error you must handle. `?` passes the error up to the caller.", "Ein Erfolg oder ein Fehler, den du behandeln musst. `?` reicht den Fehler an den Aufrufer weiter."),
                syntax: "fn read_n(s: &str) -> Result<i32, std::num::ParseIntError> {\n    let n: i32 = s.trim().parse()?;\n    Ok(n * 2)\n}",
                parts: [
                    ["unwrap() / expect(\"msg\")", L("Panic on `Err`: for tests and prototypes", "Panic bei `Err`: für Tests und Prototypen")],
                    ["map_err(f)", L("Change the error type", "Den Fehlertyp ändern")],
                    ["Box<dyn Error>", L("Any error, handy in `main`", "Jeder Fehler, praktisch in `main`")],
                ],
                examples: [["fn main() -> Result<(), Box<dyn std::error::Error>> { ... }", L("Let `main` use `?`", "`main` darf `?` benutzen")]],
            },
            {
                id: "traits",
                name: "trait / impl Trait",
                summary: L("Shared behavior. Generic code asks for it with a bound.", "Gemeinsames Verhalten. Generischer Code verlangt es mit einer Schranke."),
                syntax: "trait Area { fn area(&self) -> f64; }\nimpl Area for Shape { fn area(&self) -> f64 { 0.0 } }\n\nfn show<T: Area>(t: &T) { println!(\"{}\", t.area()); }",
                parts: [
                    ["impl Trait", L("Shorthand for a bound in an argument or return", "Kurzform einer Schranke bei Argument oder Rückgabe")],
                    ["dyn Trait", L("A trait object: chosen at run time, behind a pointer", "Ein Trait-Objekt: zur Laufzeit gewählt, hinter einem Zeiger")],
                    ["where T: A + B", L("A longer way to write bounds", "Eine längere Schreibweise für Schranken")],
                ],
                examples: [["Vec<Box<dyn Area>>", L("A list of different types that share a trait", "Eine Liste verschiedener Typen mit gemeinsamem Trait")]],
            },
            {
                id: "std-traits",
                name: "Debug Clone Default From",
                summary: L("Traits from the standard library you will meet everywhere.", "Traits aus der Standardbibliothek, denen du überall begegnest."),
                parts: [
                    ["Debug / Display", L("`{:?}` for developers / `{}` for users", "`{:?}` für Entwickler / `{}` für Nutzer")],
                    ["Default", L("A sensible default value: `T::default()`", "Ein sinnvoller Standardwert: `T::default()`")],
                    ["From / Into", L("Convert between types: `let s: String = \"a\".into();`", "Zwischen Typen umwandeln: `let s: String = \"a\".into();`")],
                    ["Ord / PartialOrd", L("Make sorting and `<` work", "Sortieren und `<` ermöglichen")],
                ],
                examples: [["impl From<io::Error> for MyError { ... }", L("Lets `?` convert errors for you", "Lässt `?` Fehler für dich umwandeln")]],
            },
        ],
    },
    {
        id: "collections",
        title: L("Collections and iterators", "Sammlungen und Iteratoren"),
        entries: [
            {
                id: "vec",
                name: "Vec<T>",
                summary: L("A growable list on the heap.", "Eine wachsende Liste auf dem Heap."),
                parts: [
                    ["vec![1, 2, 3]", L("Make one", "Eine erzeugen")],
                    ["push(x) / pop()", L("Add at the end / take from the end", "Hinten anfügen / hinten entnehmen")],
                    ["v.get(i)", L("`Option`: no panic when out of range", "`Option`: kein Panic außerhalb des Bereichs")],
                    ["&v[1..3]", L("A slice of part of it", "Ein Ausschnitt davon")],
                ],
                examples: [["v.sort_by(|a, b| b.cmp(a));", L("Sort descending", "Absteigend sortieren")]],
            },
            {
                id: "hashmap",
                name: "HashMap<K, V>",
                summary: L("Keys to values.", "Schlüssel zu Werten."),
                parts: [
                    ["insert(k, v)", L("Add or replace", "Hinzufügen oder ersetzen")],
                    ["get(&k)", same("Option<&V>")],
                    ["entry(k).or_insert(0)", L("A `&mut V`, creating it if missing", "Ein `&mut V`, bei Bedarf neu angelegt")],
                ],
                examples: [["*counts.entry(word).or_insert(0) += 1;", L("Count things", "Dinge zählen")]],
            },
            {
                id: "iterators",
                name: "iter / map / filter / collect",
                summary: L("Iterator chains are lazy: nothing runs until something consumes them.", "Iterator-Ketten sind faul: nichts läuft, bis etwas sie verbraucht."),
                parts: [
                    ["iter() / iter_mut() / into_iter()", L("Borrow / borrow mutably / consume", "Leihen / veränderbar leihen / verbrauchen")],
                    ["map filter take skip zip", L("Adapters: they return another iterator", "Adapter: sie liefern wieder einen Iterator")],
                    ["collect sum count fold any all", L("Consumers: they produce the result", "Verbraucher: sie liefern das Ergebnis")],
                ],
                examples: [
                    ["let sq: Vec<i32> = (1..=5).map(|n| n * n).collect();", same("[1, 4, 9, 16, 25]")],
                    ["let total: i32 = v.iter().filter(|&&n| n > 0).sum();", L("Sum of the positive numbers", "Summe der positiven Zahlen")],
                ],
            },
        ],
    },
    {
        id: "concurrency",
        title: L("Concurrency and tooling", "Nebenläufigkeit und Werkzeuge"),
        entries: [
            {
                id: "threads",
                name: "thread::spawn / channels",
                summary: L("Threads run in parallel. Move data in, or send it over a channel.", "Threads laufen parallel. Daten hineinverschieben oder über einen Kanal senden."),
                syntax: "let (tx, rx) = std::sync::mpsc::channel();\nstd::thread::spawn(move || tx.send(42).unwrap());\nprintln!(\"{}\", rx.recv().unwrap());",
                parts: [
                    ["move ||", L("The closure takes ownership of what it uses", "Die Closure übernimmt den Besitz dessen, was sie nutzt")],
                    ["handle.join()", L("Wait for the thread to finish", "Auf das Ende des Threads warten")],
                    ["Arc<Mutex<T>>", L("Shared, changeable data across threads", "Geteilte, veränderbare Daten über Threads")],
                    ["Send / Sync", L("Marker traits the compiler checks for you", "Marker-Traits, die der Compiler für dich prüft")],
                ],
                examples: [["let c = Arc::new(Mutex::new(0));\n*c.lock().unwrap() += 1;", L("A counter shared by threads", "Ein von Threads geteilter Zähler")]],
            },
            {
                id: "cargo",
                name: "cargo",
                summary: L("Build, run, test and manage dependencies.", "Bauen, ausführen, testen und Abhängigkeiten verwalten."),
                parts: [
                    ["cargo new app", L("A new project", "Ein neues Projekt")],
                    ["cargo run / build --release", L("Run / optimized build", "Ausführen / optimierter Build")],
                    ["cargo test", L("Run tests", "Tests ausführen")],
                    ["cargo add serde", L("Add a dependency", "Eine Abhängigkeit hinzufügen")],
                    ["cargo clippy / fmt", L("Lints and formatting", "Lints und Formatierung")],
                ],
                examples: [["#[test]\nfn adds() { assert_eq!(add(1, 2), 3); }", L("A unit test, run by `cargo test`", "Ein Unit-Test, von `cargo test` ausgeführt")]],
            },
            {
                id: "modules",
                name: "mod / use / pub",
                summary: L("Organize code. Everything is private until you mark it `pub`.", "Code ordnen. Alles ist privat, bis du es als `pub` markierst."),
                parts: [
                    ["mod util;", L("Load `src/util.rs`", "`src/util.rs` laden")],
                    ["use std::collections::HashMap;", L("Bring a name into scope", "Einen Namen in den Gültigkeitsbereich holen")],
                    ["pub(crate)", L("Visible inside this crate only", "Nur in dieser Crate sichtbar")],
                ],
                examples: [["use crate::util::helper;", L("A path from the crate root", "Ein Pfad von der Wurzel der Crate")]],
            },
            {
                id: "macros",
                name: "println! / dbg! / panic!",
                summary: L("Macros end in `!`. These three you will use daily.", "Makros enden auf `!`. Diese drei brauchst du täglich."),
                parts: [
                    ["println!(\"{x} {y:?}\")", L("Print; `{:?}` uses `Debug`", "Ausgeben; `{:?}` nutzt `Debug`")],
                    ["dbg!(expr)", L("Print the expression and its value, and return it", "Ausdruck und Wert ausgeben und den Wert zurückgeben")],
                    ["panic!(\"no config\")", L("Stop with an error message", "Mit einer Fehlermeldung abbrechen")],
                    ["assert!(cond) assert_eq!(a, b)", L("Panic when false / different", "Panic, wenn falsch / ungleich")],
                    ["todo!() unreachable!()", L("Placeholders that panic", "Platzhalter, die Panic auslösen")],
                ],
                examples: [["println!(\"{:>8.2}\", 3.14159);", L("Width 8, two decimals", "Breite 8, zwei Nachkommastellen")]],
            },
        ],
    },
];
