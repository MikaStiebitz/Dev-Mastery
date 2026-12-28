import { m, same } from "@mastery/i18n/text";

import { L } from "./build";
import type { Level } from "./types";

/**
 * The paid Pro levels. Their lessons and tasks are not in this repository: each app download holds
 * only id, title and summary, and an account with Pro loads the rest (docs/pro-content.md).
 */
const stub = (id: string, title: Level["title"], summary: Level["summary"]): Level => ({
    id,
    title,
    summary,
    lesson: [],
    tasks: [],
});

export const PRO_PAID: readonly Level[] = [
    stub(
        "trait-objects",
        L("Trait objects", "Trait-Objekte"),
        L(
            "`dyn Trait`, `Box<dyn Trait>` and dynamic dispatch",
            "`dyn Trait`, `Box<dyn Trait>` und dynamischer Dispatch",
        ),
    ),
    stub(
        "threads",
        L("Threads", "Threads"),
        L("`spawn`, `join`, `move` and why `Rc` stays home", "`spawn`, `join`, `move` und warum `Rc` zu Hause bleibt"),
    ),
    stub(
        "shared-state",
        L("Shared state and channels", "Geteilter Zustand und Kanäle"),
        L("`Arc<Mutex<T>>` and `mpsc` message passing", "`Arc<Mutex<T>>` und Nachrichten über `mpsc`"),
    ),
    stub(
        "struct-lifetimes",
        L("Lifetimes in types", "Lebensdauern in Typen"),
        L(
            "Structs that borrow, `'static` and returning references",
            "Structs, die borgen, `'static` und das Zurückgeben von Referenzen",
        ),
    ),
    stub(
        "unsafe-macros",
        L("Unsafe and macros", "Unsafe und Makros"),
        L(
            "What `unsafe` unlocks, and `macro_rules!` basics",
            "Was `unsafe` freischaltet, und `macro_rules!`-Grundlagen",
        ),
    ),
    stub(
        "idioms",
        L("Idioms and tooling", "Idiome und Werkzeuge"),
        L(
            "`Cow`, slices instead of `Vec`, iterator style and `clippy`",
            "`Cow`, Slices statt `Vec`, Iterator-Stil und `clippy`",
        ),
    ),
    stub(
        "custom-iterators",
        L("Your own iterators", "Eigene Iteratoren"),
        L(
            "`impl Iterator`, `type Item` and the methods you get for free",
            "`impl Iterator`, `type Item` und die Methoden, die du gratis bekommst",
        ),
    ),
    stub(
        "async-await",
        L(m`${same("async")} and ${same("await")}`, m`${same("async")} und ${same("await")}`),
        L("Futures are lazy, `.await` and a first `block_on`", "Futures sind faul, `.await` und ein erstes `block_on`"),
    ),
    stub(
        "futures-executors",
        L("Futures and executors", "Futures und Executors"),
        L(
            "`Future::poll`, `Waker`, `Pin` and running two futures with `join`",
            "`Future::poll`, `Waker`, `Pin` und zwei Futures mit `join` ausführen",
        ),
    ),
];
