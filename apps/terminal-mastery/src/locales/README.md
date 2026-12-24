# Translating Terminal Mastery

The app teaches the Linux command line to people who may never have opened a terminal: levels, a playground, a cheat
sheet and exams in a simulated shell. The learner types real commands and the app checks the folders, files and
processes that result. Speak like a friendly colleague beside the screen: short, concrete, no exclamation marks.

## Markup

- Level texts, hints, quiz questions, options and feedback know two marks: `` `code` `` and `*emphasis*` with **one**
  star. There is no `**bold**`. A star that is a pattern (`*.log`) stays inside its backticks, or it starts an emphasis.
- The placement quiz knows only `` `code` ``. Titles, the cheat sheet, the certificate and the interface texts are shown
  plain. Keep the backticks that stand there in English (the check wants them), but add no new marks.
- `⟦0⟧` and `{count}` are values.

## Stays as it is

- File names, folders, file contents, example data and everything the shell prints: all of it is the same in every
  language, and the checks compare it. In the texts it stands in backticks and stays letter for letter.
- The error messages of Linux: "command not found", "Permission denied", "No such file or directory". A learner meets
  them in English on every real machine. Explain them in your language, but quote them in English.
- Command names and options, also where they stand without backticks: grep, chmod, -r. Words your developers keep in
  English (shell, prompt, pipe, script, root) stay too. The list is in `docs/translation-glossary/`.
- Where an English word explains a short name, keep that word and add the meaning: `pwd` comes from "print working
  directory", `-a` from "all", `mkdir` from "make directory".
- "print" means "show on the screen", never paper. Only `certificates.print` is about a printer.

## Shown inside the terminal

- `src/content/commandDocs.ts` feeds `man`, `--help`, the cheat sheet and the hints below the playground. The texts are
  short phrases after a command or an option, without a capital letter and without a full stop: "list directory
  contents". German uses the third person ("listet … auf"). Pick one form and keep it for all of them.
- The texts in `src/shell/` are notes of the practice shell ("this practice shell does not …"). They are printed as
  plain text, so keep them to one sentence or two and add no marks. `⟦0⟧` is a command, an option or a file name.
- Man page headings (NAME, SYNOPSIS) and the usage line are English in every language and not in the catalog.

## Texts that belong together

- “Reset the folder” in seven feedback texts is the button `level.reset`. Use the same words.
- The achievements name the courses ("Finish the Shell basics course."): use the course titles of
  `src/content/index.ts`. Choose one word each for level, exam and star and keep it.
- `quiz.*` belongs to the quiz levels, `exam.*` to the final exam. `exam.finish` is the button that ends an exam and
  `exam.finishConfirm` the question behind it: use the same verb.
- Options of one question, titles of levels in a course and of achievements must differ. A test checks.

## Room

- The level list on the home page and the buttons wrap, but keep the `level.*` buttons and `nav.*` near the German
  length. Lines in the terminal wrap at about 40 characters on a phone.

## Numbers and Persian

- Everything a learner types or reads in the terminal keeps 0 to 9: permissions (755), sizes, line numbers, process
  numbers, results. Persian prose around it counts with ۰ to ۹. Digits typed on a Persian or Hindi keyboard are
  accepted.
- Do not type direction marks: the tool and the terminal set them.

## What went wrong in German

- `man` and `--help` showed English although the German texts were there, so nobody had read them as a list. They were
  written one by one. Read yours once in a row on the cheat sheet page.
- After `apply`, run `npx vitest run src/content src/shell` in `apps/terminal-mastery`.
