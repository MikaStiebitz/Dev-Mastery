# Translating Python Mastery

The app teaches Python 3 to people who may never have programmed: 20 short beginner levels, then an
advanced and a pro course. A level has a lesson, a task, a hint and messages; the learner writes real
Python, which runs in the browser. Every course ends with an exam and a certificate. Beginner texts
are the simplest ones: short sentences, everyday words, one idea at a time.

## Words that are buttons and labels

A text that names a button or a field uses its label, letter for letter:

- `editor.run` (Run) is named in `console.empty`, `editor.runGiven` and the playground's first comment.
- `editor.check` (Check) is named in `editor.runGiven`.
- `editor.stdin` (Input for `input()`) is quoted in `console.eofHint`.
- `pwa.ios.title` (Add to Home Screen) is quoted in `pwa.ios.step2`. Use the words iOS shows.

A test compares these, so do not bend the label: write "press «Run»" rather than a form with an ending.
`{icon}` in `pwa.ios.step1` is Safari's share sign and stands next to the word Share.

## What stays English

- All Python: keywords, function and variable names, `True`, `None`, exception names, and everything in
  backticks. What Python itself prints (`NameError: name 'x' is not defined`) is never a text.
- Every value a task prints or reads, such as `Fizz`, `Liftoff!` or `Average:`. The tests compare them
  and are the same in all languages. They stand in backticks or in a code block.
- Terms people use in English where you live: string, f-string, decorator, dataclass, closure, set, slice.
  Explain one the first time a lesson uses it, and use the same word afterwards (docs/translation-glossary).

## How the texts are marked up

- `` `code` ``, `**bold**`, lists with `- `, blank lines between paragraphs, and ` ```python ` blocks.
- In a code block, translate only the comments and the words inside strings. Keep names, `{fields}`,
  numbers, spaces and line breaks. If the lesson quotes a string from the block, use the same words.
- Texts that begin in lower case or stand alone like "squares of the even numbers" are comments in the
  editor's first program. They become one line after a `#`, so no line breaks. Backticks mark the code
  in them and are not shown. "Your name?" and "Hello, `{name}`!" stand inside a Python string.
- Hints and messages about missing parts ("Use a `while` loop.") know backticks and bold, no blocks.
- Interface strings show their code without the backticks: "Input for `input()`" reads "Input for input()".
- Titles, the placement questions and their answers are shown as plain characters: no backticks there.
  Their code is a value: `Inheritance and ⟦0⟧` becomes "Inheritance and super()".

## Persian

- Code in backticks, code blocks and `⟦0⟧` values keeps its order by itself, and `npm run i18n -- apply`
  marks calculations. Never type direction marks yourself.
- Inside a sentence count with ۰ to ۹; values, line numbers and code keep 0 to 9.
- In code, the comma is `,` also when the comment around it uses `،`.

## Sentences that share a line or a card

- The certificate prints four lines: `cert.awarded`, the learner's name, `cert.body`, the course. Where
  the verb comes last, let `cert.body` read well on its own ("has completed this course:").
- `console.line` stands in brackets after an error; `console.traceIn` gets `{name}` with its `()`.
- `course.levelLocked` is read out after a level's title, `tests.passed` and `tests.failed` stand at the
  end of a test's row: lower case words, no sentences.
- `exam.navPoints` sits on a small button: abbreviate "points".

## Easy to get wrong

- "Pass" is the exam, "check" is the button that runs the tests, "run" only tries the program.
- `/` always gives a float: say "decimal number" the way a school book in your language does, and keep
  the decimal point in code and in values (`2.5`).
- A string in a block and the output in the comment next to it belong together: translate both or neither.
