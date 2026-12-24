# Translating API Mastery

The app teaches how APIs talk, to people who can code a little and never sent a request by hand: HTTP and REST, then
logins, paging and reliability, then webhooks and GraphQL. The learner builds real requests against a simulated server
of a library ("Shelf") and the app checks what arrived. Speak like a friendly colleague: short, concrete, no jokes.

## Markup

- Lessons, goals, steps, hints, quiz questions, options and the notes in the docs know `` `code` `` and `**bold**`.
  Everything in backticks stays letter for letter. There is no `*italic*`.
- The cheat sheet and the placement quiz know only `` `code` ``. Titles, the stories above a task, the rest of the docs,
  the certificate and all interface texts are shown plain. Add no marks there.
- `⟦0⟧` and `{count}` are values. In the levels a value is a book title or a genre the learner has to type or to find
  in a response, so do not hang an ending on it.

## Stays as it is

- Methods, paths, header and field names, event names, logins, tokens and everything in JSON, also without backticks:
  GET /books, author_id, If-Match, loan.created, $genre, SCIFI. A test compares the technical words of every text.
- Status codes and their English names: 404 Not Found. The names are part of the protocol. Say what they mean beside it.
- The error messages of the server are English, like the JSON around them. Quote them in English.
- Words your developers keep in English: request, response, header, body, token, webhook, endpoint, cursor, retry. The
  list is in `docs/translation-glossary/`. Choose once and keep it in all texts.
- A goal that names a genre in words (mystery books) must let the learner find the code: `mystery` in REST,
  `MYSTERY` in GraphQL. Keep the English word beside yours if they look different.

## Texts that belong together

- Bold button and tab names in lessons and hints are labels of the interface: **Send** is `editor.send`, **Params** is
  `editor.tab.params`, **Headers** is `editor.tab.headers`. Use the same words. A test checks.
- "1 min" in the hint about the token that lives 120 seconds is a button of the clock, see `clock.minutes`.
- `editor.*` is the request on its way out, `response.*` what came back. `editor.tab.raw` and `response.tab.raw` are the
  message as plain text: use one word for both.
- `docs.in.*` says where a parameter goes (path, query, header, body, form). They stand small behind its name.
- Every step reads as a finished fact ("A GET /books was answered with 200"), because it is ticked when it is true.
  `task.lost` puts such a step in quotes.
- The achievements name the courses by their difficulty (Beginner, Advanced, Pro), the exams by their title in
  `src/content`. Pro is also the paid plan.
- The certificate is a column: `certificate.awardedTo`, the name, `certificate.completed`, `certificate.in` with the
  course. If your verb comes last, write lines that also work one by one ("Awarded to", name, "Completed course:").
- Options of one question, steps of one task and titles of levels must differ. A test checks.

## Room

- Tabs (`editor.tab.*`, `response.tab.*`), `clock.*` and `docs.in.*` should stay near the German length. Labels in the
  picture of client and server too (`diagram.*`). Everything else wraps.

## Numbers and Persian

- Numbers in goals, steps and hints are often what the learner types, so they stay 0 to 9 in every language. A test
  checks. Status codes stay 0 to 9 everywhere. Other prose in Persian counts with ۰ to ۹.
- Digits typed on a Persian or Hindi keyboard are accepted in the address, in headers and in JSON numbers.
- Do not type direction marks, the page sets them.

## What went wrong in German

- Lessons called the tabs "Params" and "Headers" while the German buttons say "Parameter" and "Header".
- After `apply`, run `npx vitest run src/test/content.test.ts` in `apps/api-mastery`.
