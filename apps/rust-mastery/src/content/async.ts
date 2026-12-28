import { m, same } from "@mastery/i18n/text";

import { code, L, program, r } from "./build";
import type { Level } from "./types";

/**
 * Systems Rust, part four: async/await and what runs a future. Only the standard library, so every
 * program compiles on its own: the executor is the few lines of `block_on`.
 */
export const PRO_ASYNC: readonly Level[] = [
    {
        id: "async-await",
        title: L(m`${same("async")} and ${same("await")}`, m`${same("async")} und ${same("await")}`),
        summary: L(
            "Futures are lazy, `.await` and a first `block_on`",
            "Futures sind faul, `.await` und ein erstes `block_on`",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "`async fn` does not run its body when you call it. It returns a **future**: a value that describes work still to be done. Inside another `async` function or block, `.await` runs that future and gives you its result; while it has to wait, other work can use the thread. `.await` is not allowed in an ordinary function such as `main`.",
                    "Ein `async fn` führt beim Aufruf seinen Rumpf nicht aus. Es liefert eine **Future**: einen Wert, der Arbeit beschreibt, die noch zu tun ist. In einer anderen `async`-Funktion oder einem `async`-Block führt `.await` diese Future aus und gibt dir ihr Ergebnis; während sie warten muss, kann andere Arbeit den Thread nutzen. In einer gewöhnlichen Funktion wie `main` ist `.await` nicht erlaubt.",
                ),
            },
            {
                type: "text",
                text: L(
                    'So something outside has to drive the first future: an **executor**. The standard library has none. Real programs use a runtime crate such as `tokio` for this. The smallest possible one fits in a few lines: `block_on` asks the future again and again ("are you ready?") until it has a value. You take it apart in the next level; for now it is the door from `main` into `async` code.',
                    "Also muss etwas von außen die erste Future antreiben: ein **Executor**. Die Standardbibliothek hat keinen. Echte Programme nehmen dafür eine Laufzeit-Crate wie `tokio`. Der kleinstmögliche passt in wenige Zeilen: `block_on` fragt die Future immer wieder („bist du fertig?“), bis sie einen Wert hat. Im nächsten Level zerlegst du ihn; vorerst ist er die Tür von `main` in den `async`-Code.",
                ),
            },
            {
                type: "code",
                play: true,
                code: program`
use std::pin::pin;
use std::task::{Context, Poll, Waker};

fn block_on<F: Future>(future: F) -> F::Output {
    let mut future = pin!(future);
    let mut cx = Context::from_waker(Waker::noop());
    loop {
        if let Poll::Ready(value) = future.as_mut().poll(&mut cx) {
            return value;
        }
    }
}

async fn double(n: u32) -> u32 {
    n * 2
}

async fn run() -> u32 {
    let a = double(2).await;
    let b = double(a); // ${L("only a future, nothing has run", "nur eine Future, nichts ist gelaufen")}
    b.await + 1
}

fn main() {
    println!("{}", block_on(run()));

    let block = async { double(10).await }; // ${L("an async block is a future too", "auch ein async-Block ist eine Future")}
    println!("{}", block_on(block));
}`,
                output: "9\n20",
            },
            {
                type: "note",
                tone: "warn",
                text: L(
                    "Awaiting one future after the other runs them **one after the other**. `async` alone does not make work run at the same time; that takes a combinator such as `join`, which you build in the next level.",
                    "Eine Future nach der anderen abzuwarten führt sie **nacheinander** aus. `async` allein lässt nichts gleichzeitig laufen; dafür braucht es einen Kombinator wie `join`, den du im nächsten Level baust.",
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
use std::pin::pin;
use std::task::{Context, Poll, Waker};

fn block_on<F: Future>(future: F) -> F::Output {
    let mut future = pin!(future);
    let mut cx = Context::from_waker(Waker::noop());
    loop {
        if let Poll::Ready(value) = future.as_mut().poll(&mut cx) {
            return value;
        }
    }
}

async fn greet() {
    println!("hello");
}

fn main() {
    let greeting = greet();
    println!("start");
    block_on(greeting);
}`),
                options: [
                    {
                        label: "hello\nstart",
                        why: L(
                            "Calling `greet()` runs nothing yet; it only creates the future.",
                            "`greet()` aufzurufen führt noch nichts aus; es erzeugt nur die Future.",
                        ),
                    },
                    { label: "start\nhello", correct: true },
                    {
                        label: "start",
                        why: L(
                            "`block_on` does run the future, so its body prints.",
                            "`block_on` führt die Future aus, also gibt ihr Rumpf etwas aus.",
                        ),
                    },
                    {
                        label: "hello\nstart\nhello",
                        why: L(
                            "The body runs once, when the future is driven, not at the call.",
                            "Der Rumpf läuft einmal, wenn die Future angetrieben wird, nicht beim Aufruf.",
                        ),
                    },
                ],
                hint: L(
                    "When does the body of an `async fn` start to run?",
                    "Wann beginnt der Rumpf eines `async fn` zu laufen?",
                ),
                explain: L(
                    "Futures are **lazy**. `greet()` only builds one, so `start` comes first; `block_on` then drives the future, and only now `hello` is printed.",
                    "Futures sind **faul**. `greet()` baut nur eine, also kommt `start` zuerst; erst `block_on` treibt die Future an, und dann wird `hello` ausgegeben.",
                ),
            },
            {
                id: "t2",
                kind: "lines",
                prompt: L("Which line does the compiler reject?", "Welche Zeile lehnt der Compiler ab?"),
                code: code(r`
async fn number() -> i32 {
    7
}

fn main() {
    let n = number().await;
    println!("{n}");
}`),
                answer: [6],
                error: code(r`
error[E0728]: §await§ is only allowed inside §async§ functions and blocks
 --> src/main.rs:6:22
  |
5 | fn main() {
  | --------- this is not §async§
6 |     let n = number().await;
  |                      ^^^^^ only allowed inside §async§ functions and blocks`),
                wrong: {
                    1: L("Declaring an `async fn` is fine anywhere.", "Ein `async fn` darf man überall deklarieren."),
                    7: L(
                        "Printing `n` is fine. Look at how `n` is made.",
                        "`n` auszugeben ist in Ordnung. Sieh dir an, wie `n` entsteht.",
                    ),
                },
                hint: L(
                    "In what kind of function may `.await` appear?",
                    "In welcher Art von Funktion darf `.await` stehen?",
                ),
                explain: L(
                    "`.await` only works inside `async`. `main` is an ordinary function, so it hands the future to an executor such as `block_on` instead.",
                    "`.await` geht nur innerhalb von `async`. `main` ist eine gewöhnliche Funktion, sie übergibt die Future stattdessen einem Executor wie `block_on`.",
                ),
            },
            {
                id: "t3",
                kind: "fix",
                prompt: L(
                    "Replace line 19 so `total` waits for the number.",
                    "Ersetze Zeile 19, sodass `total` auf die Zahl wartet.",
                ),
                code: code(r`
use std::pin::pin;
use std::task::{Context, Poll, Waker};

fn block_on<F: Future>(future: F) -> F::Output {
    let mut future = pin!(future);
    let mut cx = Context::from_waker(Waker::noop());
    loop {
        if let Poll::Ready(value) = future.as_mut().poll(&mut cx) {
            return value;
        }
    }
}

async fn number() -> i32 {
    7
}

async fn total() -> i32 {
    let a = number();
    a + 1
}

fn main() {
    println!("{}", block_on(total()));
}`),
                error: code(r`
error[E0369]: cannot add §{integer}§ to §impl Future<Output = i32>§
  --> src/main.rs:20:7
   |
20 |     a + 1
   |     - ^ - {integer}
   |     |
   |     impl Future<Output = i32>`),
                target: [19, 19],
                options: [
                    {
                        code: "    let a: i32 = number();",
                        message: code(r`
error[E0308]: mismatched types
  --> src/main.rs:19:18
   |
19 |     let a: i32 = number();
   |            ---   ^^^^^^^^ expected §i32§, found future
   |            |
   |            expected due to this`),
                    },
                    { code: "    let a = number().await;", ok: true },
                    {
                        code: "    let a = number.await;",
                        message: code(r`
error[E0277]: §fn() -> impl Future<Output = i32> {number}§ is not a future
  --> src/main.rs:19:20
   |
19 |     let a = number.await;
   |                    ^^^^^ §fn() -> impl Future<Output = i32> {number}§ is not a future`),
                    },
                ],
                hint: L(
                    "`number()` gives a future, not an `i32`. What gets the value out of it inside `async` code?",
                    "`number()` liefert eine Future, kein `i32`. Was holt in `async`-Code den Wert heraus?",
                ),
                explain: L(
                    "`number().await` runs the future and yields its `i32`. `number.await` forgets the call: the function itself is not a future.",
                    "`number().await` führt die Future aus und liefert ihr `i32`. `number.await` vergisst den Aufruf: Die Funktion selbst ist keine Future.",
                ),
            },
            {
                id: "t4",
                kind: "blank",
                prompt: L(
                    "Make `double` return a future and get its value.",
                    "Lass `double` eine Future liefern und hole ihren Wert.",
                ),
                code: code(r`
use std::pin::pin;
use std::task::{Context, Poll, Waker};

fn block_on<F: Future>(future: F) -> F::Output {
    let mut future = pin!(future);
    let mut cx = Context::from_waker(Waker::noop());
    loop {
        if let Poll::Ready(value) = future.as_mut().poll(&mut cx) {
            return value;
        }
    }
}

__1__ fn double(n: i32) -> i32 {
    n * 2
}

async fn run() -> i32 {
    double(21).__2__
}

fn main() {
    println!("{}", block_on(run()));
}`),
                blanks: [
                    { accept: ["async"], choices: ["async", "await", "move", "unsafe"] },
                    { accept: ["await"], choices: ["await", "async", "join()", "unwrap()"] },
                ],
                wrong: {
                    move: L(
                        "`move` belongs to closures and blocks, not to `fn`.",
                        "`move` gehört zu Closures und Blöcken, nicht zu `fn`.",
                    ),
                    "join()": L(
                        "`join()` is what a thread handle has. A future is awaited.",
                        "`join()` hat ein Thread-Handle. Auf eine Future wartet man mit `await`.",
                    ),
                    "unwrap()": L(
                        "A future is not an `Option` or a `Result`; it has no `unwrap`.",
                        "Eine Future ist weder `Option` noch `Result`; sie hat kein `unwrap`.",
                    ),
                    unsafe: L("`unsafe` has nothing to do with futures.", "`unsafe` hat mit Futures nichts zu tun."),
                },
                hint: L(
                    "One keyword stands before `fn`, the other after the dot.",
                    "Ein Schlüsselwort steht vor `fn`, das andere hinter dem Punkt.",
                ),
                explain: L(
                    "`async fn` turns the call into a future, and `.await` inside `run` takes the `i32` out of it.",
                    "`async fn` macht aus dem Aufruf eine Future, und `.await` in `run` holt das `i32` heraus.",
                ),
            },
            {
                id: "t5",
                kind: "choice",
                variant: "output",
                mono: true,
                prompt: L("What does this program print?", "Was gibt dieses Programm aus?"),
                code: code(r`
use std::pin::pin;
use std::task::{Context, Poll, Waker};

fn block_on<F: Future>(future: F) -> F::Output {
    let mut future = pin!(future);
    let mut cx = Context::from_waker(Waker::noop());
    loop {
        if let Poll::Ready(value) = future.as_mut().poll(&mut cx) {
            return value;
        }
    }
}

async fn step(n: u32) -> u32 {
    println!("step {n}");
    n
}

async fn run() -> u32 {
    let a = step(1);
    let b = step(2);
    b.await * 10 + a.await
}

fn main() {
    println!("result {}", block_on(run()));
}`),
                options: [
                    {
                        label: "step 1\nstep 2\nresult 21",
                        why: L(
                            "Creating `a` runs nothing. The order of the `.await`s decides, and `b` is awaited first.",
                            "`a` zu erzeugen führt nichts aus. Die Reihenfolge der `.await` entscheidet, und auf `b` wird zuerst gewartet.",
                        ),
                    },
                    { label: "step 2\nstep 1\nresult 21", correct: true },
                    {
                        label: "step 2\nstep 1\nresult 12",
                        why: L("`b` is 2, so `b * 10 + a` is 21.", "`b` ist 2, also ist `b * 10 + a` gleich 21."),
                    },
                    {
                        label: "result 21",
                        why: L(
                            "Both futures are awaited, so both bodies run and print.",
                            "Auf beide Futures wird gewartet, also laufen beide Rümpfe und geben etwas aus.",
                        ),
                    },
                ],
                hint: L(
                    "Calling `step` runs nothing. Which future is awaited first?",
                    "`step` aufzurufen führt nichts aus. Auf welche Future wird zuerst gewartet?",
                ),
                explain: L(
                    "Each future runs when it is awaited, not when it is created. `b.await` comes first in the expression, then `a.await`: 2 × 10 + 1 = 21.",
                    "Jede Future läuft, wenn auf sie gewartet wird, nicht wenn sie erzeugt wird. `b.await` steht im Ausdruck zuerst, dann `a.await`: 2 × 10 + 1 = 21.",
                ),
            },
        ],
    },
    {
        id: "futures-executors",
        title: L("Futures and executors", "Futures und Executors"),
        summary: L(
            "`Future::poll`, `Waker`, `Pin` and running two futures with `join`",
            "`Future::poll`, `Waker`, `Pin` und zwei Futures mit `join` ausführen",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "Every future implements the trait `Future`: an associated type `Output` and one method, `poll`. It answers `Poll::Ready(value)` when the work is done, or `Poll::Pending` when it is not. A future that returns `Pending` must first see to it that it is asked again: the `Context` carries a **waker**, and calling `cx.waker().wake_by_ref()` (at once, or later when the data arrives) tells the executor to poll again.",
                    "Jede Future implementiert den Trait `Future`: einen assoziierten Typ `Output` und eine Methode, `poll`. Sie antwortet `Poll::Ready(wert)`, wenn die Arbeit fertig ist, oder `Poll::Pending`, wenn nicht. Eine Future, die `Pending` liefert, muss vorher dafür sorgen, dass sie wieder gefragt wird: Der `Context` trägt einen **Waker**, und `cx.waker().wake_by_ref()` (sofort, oder später, wenn die Daten da sind) sagt dem Executor, dass er erneut pollen soll.",
                ),
            },
            {
                type: "text",
                text: L(
                    "`poll` takes `self: Pin<&mut Self>`. A future built from `async` code may hold references into itself, so it must not move in memory once it has been polled. `Pin` is that promise. `pin!(future)` pins one where it is; for a simple type without such references, `Pin::new(&mut x)` is enough. An executor is then a loop around `poll`: that is all `block_on` does. (Ours asks again at once; a real one sleeps until the waker is called.)",
                    "`poll` nimmt `self: Pin<&mut Self>`. Eine Future aus `async`-Code kann Referenzen in sich selbst halten, darf also nach dem ersten `poll` nicht mehr im Speicher verschoben werden. `Pin` ist dieses Versprechen. `pin!(future)` pinnt eine Future an Ort und Stelle; für einen einfachen Typ ohne solche Referenzen reicht `Pin::new(&mut x)`. Ein Executor ist dann eine Schleife um `poll`: Mehr macht `block_on` nicht. (Unserer fragt sofort wieder; ein echter schläft, bis der Waker gerufen wird.)",
                ),
            },
            {
                type: "code",
                play: true,
                code: program`
use std::future::poll_fn;
use std::pin::pin;
use std::task::{Context, Poll, Waker};

fn block_on<F: Future>(future: F) -> F::Output {
    let mut future = pin!(future);
    let mut cx = Context::from_waker(Waker::noop());
    loop {
        if let Poll::Ready(value) = future.as_mut().poll(&mut cx) {
            return value;
        }
    }
}

// ${L("gives the turn away once", "gibt einmal die Runde ab")}
async fn yield_now() {
    let mut first = true;
    poll_fn(|cx| {
        // ${L("take hands out the value of first and leaves false behind", "take gibt den Wert von first heraus und hinterlässt false")}
        if std::mem::take(&mut first) {
            cx.waker().wake_by_ref(); // ${L("ask me again", "frag mich noch einmal")}
            Poll::Pending
        } else {
            Poll::Ready(())
        }
    })
    .await
}

// ${L("polls both in turn until both are done", "pollt beide abwechselnd, bis beide fertig sind")}
async fn join(a: impl Future<Output = ()>, b: impl Future<Output = ()>) {
    let mut a = pin!(a);
    let mut b = pin!(b);
    let (mut a_done, mut b_done) = (false, false);
    poll_fn(|cx| {
        a_done = a_done || a.as_mut().poll(cx).is_ready();
        b_done = b_done || b.as_mut().poll(cx).is_ready();
        if a_done && b_done { Poll::Ready(()) } else { Poll::Pending }
    })
    .await
}

async fn task(name: &str) {
    println!("{name} start");
    yield_now().await;
    println!("{name} end");
}

fn main() {
    block_on(join(task("A"), task("B")));
}`,
                output: "A start\nB start\nA end\nB end",
                caption: L(
                    "`poll_fn` makes a future out of a closure that is its `poll`. Both tasks run on one thread and take turns at each `Pending`. Runtime crates bring a ready-made `join`.",
                    "`poll_fn` macht aus einer Closure eine Future; die Closure ist ihr `poll`. Beide Aufgaben laufen auf einem Thread und wechseln sich bei jedem `Pending` ab. Laufzeit-Crates bringen ein fertiges `join` mit.",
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
use std::pin::{pin, Pin};
use std::task::{Context, Poll, Waker};

fn block_on<F: Future>(future: F) -> F::Output {
    let mut future = pin!(future);
    let mut cx = Context::from_waker(Waker::noop());
    loop {
        if let Poll::Ready(value) = future.as_mut().poll(&mut cx) {
            return value;
        }
    }
}

struct Delay(u32);

impl Future for Delay {
    type Output = &'static str;

    fn poll(mut self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<Self::Output> {
        if self.0 == 0 {
            return Poll::Ready("done");
        }
        println!("waiting {}", self.0);
        self.0 -= 1;
        cx.waker().wake_by_ref();
        Poll::Pending
    }
}

fn main() {
    println!("{}", block_on(Delay(2)));
}`),
                options: [
                    {
                        label: "done",
                        why: L(
                            "The first two calls of `poll` print before they return `Pending`.",
                            "Die ersten beiden Aufrufe von `poll` geben etwas aus, bevor sie `Pending` liefern.",
                        ),
                    },
                    { label: "waiting 2\nwaiting 1\ndone", correct: true },
                    {
                        label: "waiting 2\ndone",
                        why: L(
                            "`block_on` keeps polling until `Ready`, and the counter starts at 2.",
                            "`block_on` pollt weiter bis `Ready`, und der Zähler beginnt bei 2.",
                        ),
                    },
                    {
                        label: "waiting 2\nwaiting 1\nwaiting 0\ndone",
                        why: L(
                            "At 0 `poll` returns `Ready` before it prints.",
                            "Bei 0 liefert `poll` `Ready`, bevor es etwas ausgibt.",
                        ),
                    },
                ],
                hint: L(
                    "Count how often `poll` is called and what `self.0` holds each time.",
                    "Zähle, wie oft `poll` aufgerufen wird und was `self.0` jeweils enthält.",
                ),
                explain: L(
                    'The first poll prints `waiting 2`, the second `waiting 1`, both return `Pending`. The third finds 0 and returns `Ready("done")`, which `main` prints.',
                    'Der erste `poll` gibt `waiting 2` aus, der zweite `waiting 1`, beide liefern `Pending`. Der dritte findet 0 und liefert `Ready("done")`, was `main` ausgibt.',
                ),
            },
            {
                id: "t2",
                kind: "choice",
                variant: "concept",
                prompt: L(
                    "What must a future do before it returns `Poll::Pending`?",
                    "Was muss eine Future tun, bevor sie `Poll::Pending` liefert?",
                ),
                options: [
                    {
                        label: L("Arrange for the waker to be called", "Dafür sorgen, dass der Waker gerufen wird"),
                        correct: true,
                    },
                    {
                        label: L("Call `.await` on itself", "`.await` auf sich selbst aufrufen"),
                        why: L(
                            "`poll` is not an `async` function, and a future cannot await itself.",
                            "`poll` ist keine `async`-Funktion, und eine Future kann nicht auf sich selbst warten.",
                        ),
                    },
                    {
                        label: L(
                            "Block the thread until the data is there",
                            "Den Thread blockieren, bis die Daten da sind",
                        ),
                        why: L(
                            "Blocking is what async code must avoid: no other future could run on that thread.",
                            "Genau das Blockieren soll async Code vermeiden: Keine andere Future könnte auf dem Thread laufen.",
                        ),
                    },
                    {
                        label: L("Nothing: the executor always asks again", "Nichts: Der Executor fragt immer wieder"),
                        why: L(
                            "Only the toy `block_on` does that. A real executor sleeps until it is woken.",
                            "Das tut nur das Spielzeug `block_on`. Ein echter Executor schläft, bis er geweckt wird.",
                        ),
                    },
                ],
                hint: L(
                    "Think of an executor that sleeps. How does it learn that it is worth asking again?",
                    "Denk an einen Executor, der schläft. Wie erfährt er, dass sich erneutes Fragen lohnt?",
                ),
                explain: L(
                    '`Pending` means "not yet, I will let you know". Without a later `wake`, a real executor never polls the future again and the program hangs.',
                    "`Pending` heißt „noch nicht, ich melde mich“. Ohne späteres `wake` pollt ein echter Executor die Future nie wieder, und das Programm hängt.",
                ),
            },
            {
                id: "t3",
                kind: "fix",
                prompt: L(
                    "Replace line 17 so the future is polled once.",
                    "Ersetze Zeile 17, sodass die Future einmal gepollt wird.",
                ),
                code: code(r`
use std::pin::Pin;
use std::task::{Context, Poll, Waker};

struct Answer;

impl Future for Answer {
    type Output = u32;

    fn poll(self: Pin<&mut Self>, _cx: &mut Context<'_>) -> Poll<u32> {
        Poll::Ready(42)
    }
}

fn main() {
    let mut cx = Context::from_waker(Waker::noop());
    let mut answer = Answer;
    let result = answer.poll(&mut cx);
    println!("{:?}", result);
}`),
                error: code(r`
error[E0599]: no method named §poll§ found for struct §Answer§ in the current scope
  --> src/main.rs:17:25
   |
 4 | struct Answer;
   | ------------- method §poll§ not found for this struct
...
17 |     let result = answer.poll(&mut cx);
   |                         ^^^^ method not found in §Answer§`),
                target: [17, 17],
                options: [
                    {
                        code: "    let result = (&mut answer).poll(&mut cx);",
                        message: code(r`
error[E0599]: no method named §poll§ found for mutable reference §&mut Answer§ in the current scope
  --> src/main.rs:17:32
   |
17 |     let result = (&mut answer).poll(&mut cx);
   |                                ^^^^ method not found in §&mut Answer§`),
                    },
                    { code: "    let result = Pin::new(&mut answer).poll(&mut cx);", ok: true },
                    {
                        code: "    let result = answer.await;",
                        message: code(r`
error[E0728]: §await§ is only allowed inside §async§ functions and blocks
  --> src/main.rs:17:25
   |
14 | fn main() {
   | --------- this is not §async§
...
17 |     let result = answer.await;
   |                         ^^^^^ only allowed inside §async§ functions and blocks`),
                    },
                    {
                        code: "    let result = Pin::new(&answer).poll(&mut cx);",
                        message: code(r`
error[E0599]: no method named §poll§ found for struct §Pin<&Answer>§ in the current scope
  --> src/main.rs:17:36
   |
17 |     let result = Pin::new(&answer).poll(&mut cx);
   |                                    ^^^^ method not found in §Pin<&Answer>§`),
                    },
                ],
                hint: L(
                    "Look at the type of `self` in the signature of `poll`. What must you build first?",
                    "Sieh dir den Typ von `self` in der Signatur von `poll` an. Was musst du zuerst bauen?",
                ),
                explain: L(
                    "`poll` is defined on `Pin<&mut Self>`, so it can only be called on a pinned future. `Answer` holds no references into itself, so `Pin::new(&mut answer)` is allowed.",
                    "`poll` ist für `Pin<&mut Self>` definiert, lässt sich also nur auf einer gepinnten Future aufrufen. `Answer` hält keine Referenzen in sich selbst, deshalb ist `Pin::new(&mut answer)` erlaubt.",
                ),
            },
            {
                id: "t4",
                kind: "blank",
                prompt: L(
                    "Complete `poll`: not ready at first, ready the second time.",
                    "Vervollständige `poll`: beim ersten Mal nicht fertig, beim zweiten Mal fertig.",
                ),
                code: code(r`
use std::pin::{pin, Pin};
use std::task::{Context, Poll, Waker};

fn block_on<F: Future>(future: F) -> F::Output {
    let mut future = pin!(future);
    let mut cx = Context::from_waker(Waker::noop());
    loop {
        if let Poll::Ready(value) = future.as_mut().poll(&mut cx) {
            return value;
        }
    }
}

struct Twice {
    asked: bool,
}

impl Future for Twice {
    type Output = u32;

    fn poll(mut self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<u32> {
        if self.asked {
            Poll::__1__(7)
        } else {
            self.asked = true;
            cx.waker().__2__();
            Poll::__3__
        }
    }
}

fn main() {
    println!("{}", block_on(Twice { asked: false }));
}`),
                blanks: [
                    { accept: ["Ready"], choices: ["Ready", "Pending", "Some", "Ok"] },
                    { accept: ["wake_by_ref"], choices: ["wake_by_ref", "poll", "join", "sleep"] },
                    { accept: ["Pending"], choices: ["Ready", "Pending", "None", "Err"] },
                ],
                wrong: {
                    Some: L(
                        "`Some` belongs to `Option`, not to `Poll`.",
                        "`Some` gehört zu `Option`, nicht zu `Poll`.",
                    ),
                    Ok: L("`Ok` belongs to `Result`, not to `Poll`.", "`Ok` gehört zu `Result`, nicht zu `Poll`."),
                    None: L(
                        "`None` belongs to `Option`, not to `Poll`.",
                        "`None` gehört zu `Option`, nicht zu `Poll`.",
                    ),
                    Err: L("`Err` belongs to `Result`, not to `Poll`.", "`Err` gehört zu `Result`, nicht zu `Poll`."),
                    join: L("A `Waker` has no `join`; it only wakes.", "Ein `Waker` hat kein `join`; er weckt nur."),
                    sleep: L(
                        "Sleeping would block the thread; the future has to ask to be woken.",
                        "Schlafen würde den Thread blockieren; die Future muss darum bitten, geweckt zu werden.",
                    ),
                },
                hint: L(
                    "`Poll` has two variants. Before the unfinished one, the future asks to be polled again.",
                    "`Poll` hat zwei Varianten. Vor der unfertigen bittet die Future darum, wieder gepollt zu werden.",
                ),
                explain: L(
                    '`Poll::Ready(7)` delivers the value. The first time, `wake_by_ref` asks for another poll and `Poll::Pending` says "not yet".',
                    "`Poll::Ready(7)` liefert den Wert. Beim ersten Mal bittet `wake_by_ref` um einen weiteren `poll`, und `Poll::Pending` sagt „noch nicht“.",
                ),
            },
            {
                id: "t5",
                kind: "choice",
                variant: "output",
                mono: true,
                prompt: L("What does this program print?", "Was gibt dieses Programm aus?"),
                code: code(r`
use std::future::poll_fn;
use std::pin::pin;
use std::task::{Context, Poll, Waker};

fn block_on<F: Future>(future: F) -> F::Output {
    let mut future = pin!(future);
    let mut cx = Context::from_waker(Waker::noop());
    loop {
        if let Poll::Ready(value) = future.as_mut().poll(&mut cx) {
            return value;
        }
    }
}

async fn yield_now() {
    let mut first = true;
    poll_fn(|cx| {
        if std::mem::take(&mut first) {
            cx.waker().wake_by_ref();
            Poll::Pending
        } else {
            Poll::Ready(())
        }
    })
    .await
}

async fn count(name: &str) {
    println!("{name}1");
    yield_now().await;
    println!("{name}2");
}

fn main() {
    block_on(async {
        count("a").await;
        count("b").await;
    });
}`),
                options: [
                    {
                        label: "a1\nb1\na2\nb2",
                        why: L(
                            "That is what `join` would do. Here the second call only starts when the first `.await` is over.",
                            "Das täte `join`. Hier beginnt der zweite Aufruf erst, wenn das erste `.await` vorbei ist.",
                        ),
                    },
                    { label: "a1\na2\nb1\nb2", correct: true },
                    {
                        label: "a1\nb1",
                        why: L(
                            "`Pending` only pauses: `block_on` polls again until each future is done.",
                            "`Pending` macht nur Pause: `block_on` pollt wieder, bis jede Future fertig ist.",
                        ),
                    },
                    {
                        label: "a2\na1\nb2\nb1",
                        why: L(
                            "Inside one future the lines run top to bottom.",
                            "Innerhalb einer Future laufen die Zeilen von oben nach unten.",
                        ),
                    },
                ],
                hint: L(
                    "There is no `join` here. What does the first `.await` wait for?",
                    "Hier steht kein `join`. Worauf wartet das erste `.await`?",
                ),
                explain: L(
                    '`.await`s in a row run in order. `count("a")` pauses once, but nothing else is being polled meanwhile, so it finishes before `count("b")` starts.',
                    '`.await` hintereinander laufen der Reihe nach. `count("a")` pausiert einmal, aber nichts anderes wird inzwischen gepollt, also ist es fertig, bevor `count("b")` beginnt.',
                ),
            },
        ],
    },
];
