import type { Guide } from "@mastery/app/guide";

export const cargoTutorialGuide: Guide = {
    slug: "cargo-tutorial",
    title: "Cargo tutorial: create, build, run and test a Rust project",
    description:
        "A Cargo tutorial for beginners: create a Rust project with cargo new, then use cargo run, build, check and test, add a dependency and read Cargo.toml.",
    levelId: "hello-cargo",
    intro: [
        "**Cargo is Rust's build tool and package manager.** You use it to create a project (`cargo new`), compile and start it (`cargo run`), run its tests (`cargo test`) and download libraries (`cargo add`). Almost nobody calls the compiler `rustc` by hand.",
        "This tutorial creates a small project and walks through the commands you will type every day, with the output you should see. It needs only a Rust installation (get it from rustup.rs); the commands are the same on Windows, macOS and Linux.",
    ],
    sections: [
        {
            id: "new-project",
            heading: "Create a project with cargo new",
            blocks: [
                {
                    kind: "p",
                    text: "`cargo new hello` creates a folder called `hello` with everything a program needs, and starts a git repository in it (unless you are already inside one).",
                },
                {
                    kind: "code",
                    lang: "bash",
                    code: `cargo new hello
cd hello`,
                },
                {
                    kind: "p",
                    text: "The folder contains three things: `Cargo.toml` (the project's settings), `src/main.rs` (your code) and a `.gitignore` that already excludes the `target` folder where compiled files go.",
                },
                {
                    kind: "code",
                    lang: "rust",
                    caption: "src/main.rs, as cargo new writes it",
                    code: `fn main() {
    println!("Hello, world!");
}`,
                },
                {
                    kind: "p",
                    text: "`fn main` is where every Rust program starts. `println!` prints a line; the `!` marks it as a **macro**, not a normal function. Use `cargo new --lib name` instead if you want a library without a `main` function.",
                },
            ],
        },
        {
            id: "run-build-check",
            heading: "cargo run, cargo build and cargo check",
            blocks: [
                {
                    kind: "p",
                    text: "`cargo run` compiles the project and starts the program in one step. The first run compiles, so it takes a moment; the next one only says that nothing changed.",
                },
                {
                    kind: "code",
                    lang: "text",
                    code: `$ cargo run
   Compiling hello v0.1.0 (/home/you/hello)
    Finished \`dev\` profile [unoptimized + debuginfo] target(s) in 5.07s
     Running \`target/debug/hello\`
Hello, world!`,
                },
                {
                    kind: "p",
                    text: "There are three commands that compile, and you will use all of them:",
                },
                {
                    kind: "list",
                    items: [
                        "`cargo run` builds and then starts the program. Your default while you write code.",
                        "`cargo build` only builds. The result is `target/debug/hello`, a normal executable you can start yourself.",
                        "`cargo check` only checks that the code compiles and skips producing the executable. It is much faster on larger projects, so it is the quickest way to see compiler errors while you edit.",
                    ],
                },
                {
                    kind: "tip",
                    text: "Read compiler errors from the top. The first message is usually the real problem; the ones below often follow from it. Rust's messages name the file and line and often suggest the fix.",
                },
            ],
        },
        {
            id: "release",
            heading: "Debug and release builds",
            blocks: [
                {
                    kind: "p",
                    text: "By default Cargo builds in **debug** mode: it compiles fast and keeps debugging information, but the program runs slower. When you want the fast version, add `--release`. It takes longer to compile and writes to a different folder.",
                },
                {
                    kind: "code",
                    lang: "bash",
                    code: `cargo build --release     # produces target/release/hello
cargo run --release       # builds the optimized version and starts it`,
                },
                {
                    kind: "p",
                    text: "Measure speed only with `--release`. A debug build can be many times slower, and that has nothing to do with how good your code is.",
                },
            ],
        },
        {
            id: "cargo-toml",
            heading: "Cargo.toml and Cargo.lock",
            blocks: [
                {
                    kind: "p",
                    text: "`Cargo.toml` describes the project. It is plain text in the TOML format and has a section for the package and one for its dependencies.",
                },
                {
                    kind: "code",
                    lang: "text",
                    caption: "Cargo.toml",
                    code: `[package]
name = "hello"
version = "0.1.0"
edition = "2024"

[dependencies]`,
                },
                {
                    kind: "list",
                    items: [
                        "`name` and `version` identify the package. The name is also the name of the executable.",
                        "`edition` picks the version of the language rules (2015, 2018, 2021 or 2024). New projects get the newest edition of your toolchain; old code keeps compiling with the edition it was written for.",
                        "`[dependencies]` lists the libraries (called **crates**) your project uses.",
                    ],
                },
                {
                    kind: "p",
                    text: "The first build also creates `Cargo.lock`, which records the exact version of every crate that was used. Commit it for programs, so everybody builds with the same versions. You never edit it by hand.",
                },
            ],
        },
        {
            id: "dependencies",
            heading: "Add a dependency with cargo add",
            blocks: [
                {
                    kind: "p",
                    text: "Libraries come from crates.io. `cargo add rand` looks up the newest version of the `rand` crate and writes a line for it in the `[dependencies]` section.",
                },
                {
                    kind: "code",
                    lang: "bash",
                    code: `cargo add rand`,
                },
                {
                    kind: "code",
                    lang: "text",
                    caption: "Cargo.toml afterwards (the number is whatever is newest when you run it)",
                    code: `[dependencies]
rand = "0.10.5"`,
                },
                {
                    kind: "p",
                    text: 'The next `cargo build`, `cargo check` or `cargo run` downloads the crate and everything it needs, compiles them once and caches the result, so later builds only recompile your own code. The version `0.10.5` means "any compatible version from 0.10.5 up"; `Cargo.lock` pins the one that was really used. To update, run `cargo update`.',
                },
            ],
        },
        {
            id: "test",
            heading: "Run tests with cargo test",
            blocks: [
                {
                    kind: "p",
                    text: "A test is a function with the `#[test]` attribute. Put tests in a `tests` module marked `#[cfg(test)]`, so the compiler only includes them when you run `cargo test`.",
                },
                {
                    kind: "code",
                    lang: "rust",
                    code: `fn add(a: i32, b: i32) -> i32 {
    a + b
}

fn main() {
    println!("2 + 3 = {}", add(2, 3));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds() {
        assert_eq!(add(2, 3), 5);
    }
}`,
                },
                {
                    kind: "code",
                    lang: "text",
                    code: `$ cargo test
running 1 test
test tests::adds ... ok

test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out`,
                },
                {
                    kind: "p",
                    text: "`assert_eq!` compares two values and fails the test with both values printed if they differ. A test that panics fails; one that returns normally passes.",
                },
            ],
        },
        {
            id: "daily-commands",
            heading: "The commands you will use every day",
            blocks: [
                {
                    kind: "list",
                    items: [
                        "`cargo new name` creates a project, `cargo init` turns an existing folder into one.",
                        "`cargo run`, `cargo build` and `cargo check` compile; add `--release` for the optimized build.",
                        "`cargo test` runs the tests. `cargo test adds` runs only tests whose name contains `adds`.",
                        "`cargo add crate` adds a dependency, `cargo remove crate` removes it.",
                        "`cargo fmt` formats your code and `cargo clippy` lints it for common mistakes. Both normally come with rustup.",
                        "`cargo doc --open` builds the documentation of your project and its dependencies and opens it in the browser.",
                        "`cargo clean` deletes the `target` folder if you want to start from scratch or free disk space.",
                    ],
                },
            ],
        },
    ],
    faq: [
        {
            q: "What is the difference between cargo run and cargo build?",
            a: "`cargo build` compiles the project and stops. `cargo run` compiles it if needed and then starts the program. Use `cargo run` while developing and `cargo build --release` when you want the optimized executable to ship.",
        },
        {
            q: "What is cargo check for?",
            a: "It checks that the code compiles without producing an executable, which makes it faster than a build. Run it (or let your editor run it) to see compiler errors quickly.",
        },
        {
            q: "Where does Cargo put the compiled program?",
            a: "In the `target` folder of the project: `target/debug/name` for normal builds and `target/release/name` for `--release`. The folder is listed in `.gitignore` and is safe to delete with `cargo clean`.",
        },
        {
            q: "What is a crate?",
            a: "A crate is a Rust package of code: either a program (it has a `main` function) or a library other code can use. Dependencies are crates, and crates.io is where they are published.",
        },
        {
            q: "Do I have to learn Cargo before Rust?",
            a: "You learn them together. Every Rust tutorial assumes Cargo, because it handles compiling, dependencies, tests and formatting, so the few commands above are the first thing to practise.",
        },
    ],
    related: [],
    updated: "2026-12-27",
};
