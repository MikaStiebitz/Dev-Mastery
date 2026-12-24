# Notes for the translators of SQL Mastery

The app teaches SQL with SQLite, from the first `SELECT` to window functions. Most learners have never
written a query; many are pupils. They work on the data of a small video game shop, the Byte Shop.
Tone: friendly, short, everyday words, a little humour in the titles. The words of the field are in
`docs/translation-glossary/<language>.md`, section "SQL".

## What stays English

- SQL keywords, table and column names, and what SQLite prints ("no such column: nam").
- The data. Tables show `Munich`, `shipped` or `Retro Box` in every language, and an answer needs exactly
  that word. In backticks it must not change. Where a goal names a city without them (level "in"), say how
  the table spells it, as German does: "Hamburg oder München (in der Tabelle steht `Munich`)".
- Code that is the same in English and German. Where German changes a word in code, it is only a
  placeholder and you may translate it too: `COUNT(column)` is `COUNT(spalte)`. No spaces in such words.
- `console.null` and `learn.null` are NULL. In `notFound.body` keep the SQL, translate the two names.

## Words that must match

- `console.run` ("Run query") is quoted in `console.placeholder` and in the hints of the first level.
- `classroom.nav` ("Class") is quoted in `classroom.invite.text`.
- `pwa.ios.title` ("Add to Home Screen") is quoted in `pwa.ios.step2`. Use the words iOS shows.
- The finder example "WHERE = NULL finds nothing" is a search. It must find the entry `equals-null`, so
  use words that also stand in that entry's title or summary. A test checks it.
- The options of a question must stay different from each other. Some questions end in "…" and the option
  completes the sentence. If that does not work in your language, write a full question and full answers.

## Markup

- `` `code` `` is the only markup in lessons, goals, hints, errors and the cheat sheet. No bold, no lists.
- Titles, table headings and buttons have no backticks unless the English text has some.
- `{name}` is filled in. It may move, but not go missing. Course and level titles arrive unbent: if your
  language would bend them, put them in quotes or after a colon.
- `home.title`: the words between the asterisks get a sticker, up to 11 letters per word fit on a phone.
- `builder.limit`: the number field stands where `{count}` is. `builder.limitLabel` and
  `builder.offsetLabel` start with LIMIT and OFFSET.
- `xOne` is the text for exactly 1, `x` the one for every other number. A `{count}` text without a
  partner, such as `feedback.rowCount`, must read well with 1 too.

## Short words with a special place

- `toolbox.hole.*` and `cheat.hole.*` are slots in a line of SQL (`SELECT columns FROM table`). One short
  word, no capital unless your language asks for it.
- `cheat.note.*` are comments behind a line of SQL. `cheat.visual.step.*` has room for one short line.
- `tables.legend.*` are single words under a table: new, changed, deleted.
- `shop.standard`, `shop.item.dusk.name` and `shop.item.copper.name` are German in the English text too.
  They mean deep sea, dusk and copper: use your own words.
- Course titles stand on narrow tabs. "Fortgeschritten" was too long there in German.
- `cheat.search.none` names the languages of the search. It reads your language and English, so write that
  instead of "English or German".

## The certificate

`cert.img.completed`, the course title, `cert.img.scope` and `cert.img.exam` stand on four lines and read
as one sentence. Where the verb comes last, make every line work on its own. `cert.img.seal` runs around
a circle: keep its dots and spaces. `cert.img.badge1` and `badge2` are one short word each.

## Persian

- Code in backticks, tables and the console keep their direction by themselves. A line of the console that
  mixes both starts with a Persian word.
- Count with ۰ to ۹ in sentences. Values, prices in the data and code keep 0 to 9.
