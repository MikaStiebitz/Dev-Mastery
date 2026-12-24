# Translations

The hub and every Mastery app speak the languages of Git Mastery: English, German, Spanish, Persian, Hindi,
Brazilian Portuguese and Turkish (`packages/i18n/src/languages.ts`).

English and German are written by the author, next to the content or in `src/translations`. The other
five come from **catalogs**: `apps/<app>/src/locales/<language>.json` (the hub: `apps/hub/src/locales`),
downloaded when a visitor first needs that language. Git Mastery itself keeps all seven in
`src/translations` (its placement quiz in `src/config/placementQuizTexts.ts`); the strings of the shared
packages (account dialog, menus, offline notices) have their own catalogs in `packages/i18n/src/locales`.

## Writing a text

```ts
import { L, m, same } from "@mastery/i18n/text";

L("Press Run", "Drücke Ausführen"); // a text
L("Right", "Rechts", "direction"); // the third argument says which meaning
L(m`Add ${a} to both sides`, m`Addiere ${a} auf beiden Seiten`); // a text with values
same("git log --oneline"); // code: the same in every language
```

`localize(text, language)` (or `pick(text)` in a component) reads it. English fills any hole.

Rules that keep a text translatable:

- **Whole sentences.** Never glue a sentence together from pieces, and never let `n === 1 ? "" : "s"`
  or `positive ? "up" : "down"` build a word inside it: other languages order and bend words
  differently. Write both sentences, or pass the changing part as a text of its own
  (`` m`The line goes ${direction}` `` with `direction` made by `L`).
- **Values through `m`.** A template literal without the tag would need one translation per value.
- **Code in backticks, formulas in `$…$`.** The checks compare them with the English text, so nobody
  can translate a command, an expected output or a formula by accident. Where German has other words
  inside the backticks (`grep WORT DATEI`), the other languages may have their own as well.
- **No language in the logic.** No `language === "de"`, no `text.en` in a component. Numbers a learner
  types go through `latinDigits` (a Persian keyboard writes ۱۲), decimals through `usesDecimalComma`.
- **Search** compares `searchKey(searchText(text, language))`: the language and English, without accents.

Interface strings stay in `src/translations/en.ts` and `de.ts`; the catalogs hold them under the same key.

## The tool

```sh
npm run i18n -- status math          # what is missing, outdated or broken
npm run i18n -- sync math            # after a change: record the English texts, drop dead translations
npm run i18n -- todo math es es.txt  # the missing Spanish texts as a work file
npm run i18n -- check math es out.txt
npm run i18n -- apply math es out.txt
npm run i18n -- show math es slope   # translations next to their English text
```

`shared` in place of an app name stands for the shared packages. A changed English text loses its
translations on purpose: a translation of the old words is not a translation of the new ones. The app's
`src/test/translations.test.ts` fails until the languages are complete again. `todo`, `check` and `apply`
stop while an interface string has changed since the last `sync`, which would drop the new translations too.

A work file has one block per text. The answer file repeats the `@@` line and holds only the translation,
as plain text (no escaping, so `\frac` stays `\frac`):

```
@@ 1bxbhegfcxe
# src/content/lines.ts:120 round > explain
# values: ⟦0⟧ = a | ⟦1⟧ = b
EN: The slope is ⟦0⟧, so the line rises by ⟦0⟧ for each step.
DE: Die Steigung ist ⟦0⟧, also steigt die Gerade pro Schritt um ⟦0⟧.
```

```
@@ 1bxbhegfcxe
La pendiente es ⟦0⟧, así que la recta sube ⟦0⟧ en cada paso.
```

`src/locales/README.md` in an app holds what a translator of that app has to know: which words are
buttons or commands, and which texts a task checks.

## Voice

The learner is addressed the way Git Mastery does it: tú in Spanish, você in Portuguese, sen in
Turkish, شما in Persian, आप in Hindi. Established English terms of a field stay English where people in
that field use them; the word lists are in `docs/translation-glossary/`.

Numbers: Persian sentences count with Persian digits (۳ مرحله); everything technical (code, commands,
addresses, formulas, versions, values a task asks for) keeps 0-9 in every language.

## Right to left

`<html dir>` is `rtl` for Persian in the apps (Git Mastery's own shell stays left to right).

- Use logical utilities: `ms-/me-/ps-/pe-/start-/end-/text-start/text-end/border-s/rounded-e`, never
  `left`/`right` ones, except inside something that is `dir="ltr"`.
- Terminals, editors, diagrams, number lines and planes are `dir="ltr"`. `packages/ui/src/styles/tokens.css`
  already keeps `pre`, `code`, KaTeX, `svg` and the text in code type left to right. A row that is code itself (the
  words of a query, a matrix) needs `dir="ltr"`.
- The catalogs hold plain text. `localize` and `t` put invisible marks around formulas, values and code when they
  show a Persian text (`packages/i18n/src/bidi.ts`). What is compared, copied, stored or sent goes through
  `withoutMarks`; code or a value beside a text that does not come from them goes through `isolate`.
- The marks depend on the values. `t("key")` leaves a text with an open `{value}` without them, so pass the values
  to `t`, or the language to the function that fills them in later (`fillTemplate(text, values, language)`).
- An arrow that means "next" or "back" gets `rtl:rotate-180`; an arrow inside a diagram does not.
- A field for the learner's own prose gets `dir="auto"`, with a placeholder only once something is typed
  (`dir={text ? "auto" : undefined}`): empty, "auto" is left to right. It goes by the first letter, so it is
  wrong for a text of the lesson: a Persian sentence may begin with a Latin word.

## Offline

The service worker saves every page on the first visit but not the catalogs of languages nobody asked for
(`mastery-catalog:<language>`, the first entry of each file, marks them for the build; keep it). The catalog
in use is saved as soon as the worker runs, and an update brings the new catalogs of the languages the device
has used. A language that was never opened needs a connection the first time; when it cannot be loaded, the
page stays in its language and the language menu says so (`useLanguageLoad`). Import a catalog only in
`src/locales/index.ts` and only with `import()`: anything else puts it into every visitor's download, and the
build warns about it. Details: `packages/pwa/README.md`.
