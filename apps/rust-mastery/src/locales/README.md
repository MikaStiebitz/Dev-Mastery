# Translating Rust Mastery

The app teaches Rust to people who can already program a little: a beginner course, an everyday course
and a systems course. No compiler runs in the browser. The learner reasons about given programs:
predicts the output, finds the line the compiler rejects, picks the fix, orders lines, fills gaps. A
wrong answer gets a short reason and often the compiler's own message. Every course ends with an exam
of 12 tasks and a certificate.

## Words that must match

- The course titles (`Rust basics`, `Everyday Rust`, `Systems Rust`) are repeated in the achievements
  ("Finish the Rust basics course."). Use the same title there, in quotes if a sentence needs it.
- `exam.review.yours` and `task.hint` are followed by a colon and the text they announce.
- `exam.passedBefore` stands at the end of a line after a dot: "Best: 9 of 12 · 2 attempts · passed".
- `code.line`, `task.lines.fine`, `task.fix.target` and `exam.review.lines` all count the lines of the
  program shown: one word for "line". `task.blank.label` and `task.blank.gaps` share the word for "gap".
- An `.one` text is used for exactly 1, `.other` for everything else.

## What stays English

- Everything the compiler prints, with its error codes (`error[E0382]: borrow of moved value`), the page
  title of a missing page (`notFound.body`, a message in rustc's form) and what a program prints.
- All code, also inside a sentence: `let`, `&mut`, `Vec<T>`, `Some(value)`. German wrote `Some(wert)` in
  a few places; keep the English form.
- The names of the ideas as the glossary has them (docs/translation-glossary, section Rust): borrow
  checker, trait, crate, slice, closure. A lesson explains such a word the first time it uses it.

## How the texts are marked up

- `` `code` `` and `**bold**` in lessons, prompts, hints, reasons and explanations. Nothing else.
- Options of a task ("It does not compile: `a` was moved") show their backticks as they are. Keep them.
- `home.title` is the headline: `**…**` marks the words in the accent colour. Mark the words that say
  "borrow checker", with an ending or a verb next to them if the sentence needs it.
- Short texts in lower case without a full stop ("moved: t owns it now") are comments behind `//` in a
  program: one line, no backticks beyond the English ones.
- The cheat sheet marks code with backticks too. The page takes them away.
- Titles and the placement questions are plain characters. Their code is a value: "What does ⟦0⟧
  return?" becomes "What does v.get(10) return?".

## Persian

Code in backticks, `⟦0⟧` values and comments keep their order by themselves, and `npm run i18n -- apply`
marks calculations. Never type direction marks. Count with ۰ to ۹ in a sentence ("۳ خطا"); line numbers,
values of a program and everything in code keep 0 to 9.

## Easy to get wrong

- The reasons depend on the exact program. "It moves `s`" and "it borrows `s`" are opposites here, and so
  are "drop" (free a value) and "delete": translate them with the glossary's words every time.
- "Release build" and "debug build" are names of cargo's two modes, not adjectives.
- "Which line does the compiler reject?" has exactly one answer: keep the singular.
- The certificate prints `certificate.awarded`, the learner's name, `certificate.for` and the course on
  four lines. Where the verb comes last, let each line read well on its own ("has completed the course").
