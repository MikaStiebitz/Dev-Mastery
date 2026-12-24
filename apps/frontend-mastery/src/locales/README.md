# Translating Frontend Mastery

The app teaches CSS and Tailwind to beginners and to developers who want to get better: lessons, CSS battles
(rebuild a picture), a playground, a component gallery, a rules page, a cheat sheet and exams. The learner writes
real CSS and the app measures the rendered page. Speak like a friendly colleague: short, concrete, no jokes on top.

## Markup

- Lesson texts, tasks, hints, goals, tips and failure messages know two marks: `` `code` `` and `**bold**`. Everything
  in backticks stays letter for letter. There is no `*italic*`: a few English texts have single stars, leave them out.
- Do not add a mark inside another one (``**`code`**`` shows the backticks). Where English does it, copy it.
- Titles, the cheat sheet, the placement quiz, the certificate and all interface texts are shown plain. Add no marks
  there, and keep the backticks where the English text has them.
- `⟦0⟧` and `{count}` are values. In `src/lib/failure.ts` they are selectors, CSS properties and sizes, so do not
  hang an ending on them. `⟦0⟧` at the start of such a sentence is an element of the page, like `` `.card` ``.

## Stays as it is

- Everything the learner sees in the editor and in the preview is code and English in every language: starter code,
  its comments, the words on the page. The checks compare sizes and positions, and a longer word would move them.
  So a text about a word in the preview keeps the English word: every Choose button, Pro below Basic, "Error", Cancel.
- Names of libraries, sites and files, CSS properties, values, selectors and classes, also where they stand without
  backticks: flex, grid, margin, padding, `border-box`, rem, md, hover. Use the terms your developers say.
- German translates placeholder words in some code, like `clamp(MIN, BEVORZUGT, MAX)`. You may do the same there:
  nothing reads them.

## Words in code samples

Short texts without a capital letter in `css-basics.ts`, `css-layout.ts` and `css-modern.ts` ("the smaller one wins",
"type: every <p>") are the comments beside the code of a lesson. Keep them short, on one line, and never write `*/`.

## Texts that belong together

- `ws.device.phone`, `.tablet` and `.desktop` are the buttons that two lessons call the "phone/tablet/desktop switch".
- "Finish CSS basics.", "Finish Layout and responsive." and "Finish Modern CSS." (achievements) name courses: use the
  titles from `src/content/index.ts`. The battle and exam texts say "battle" and "exam" like `nav.battles`, `exam.title`.
- `battle.par` is the size to beat, in characters, as in golf. `battle.yours` is the learner's picture beside
  `battle.target`. `battle.match` is how much of the two pictures agrees, in percent.
- `tier.*` are the levels of a course. Pro is also the paid plan.
- The certificate is four lines: `cert.awarded`, the name, `cert.body`, the course title. German ends `cert.body` with
  a colon, because the title follows the verb. Do the same if your verb comes last.
- Three quiz questions end in "…" and the options finish the sentence. If your grammar does not allow that, make it a
  question ("What does `position: absolute` refer to?", without the backticks) and let the options answer it.
- Options of one question, titles of levels in a course, of components and of achievements must differ. A test checks.

## Room

- Buttons and small labels should stay near the German length: `ws.device.*`, `battle.match`, `battle.size`,
  `battle.stars`, `tools.pass`, `tools.fail`, `nav.*` (without the hints). Everything else wraps.
- `home.title` is the name of the app. `tools.contrast.sample` is a sample sentence: any natural line of that length.

## Numbers and Persian

- Numbers inside code keep the point. In a sentence Spanish, Portuguese and Turkish write a comma: 4,5:1.
- "Left" and "right" in lessons are the real sides of the page. The preview does not mirror, so never swap them.
- Persian: count with ۰ to ۹, technical values keep 0 to 9. Do not type direction marks, the tool sets them.
