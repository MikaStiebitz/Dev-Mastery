# Notes for the translators of the hub

The hub is devmastery.org itself: the page where people pick a game, their progress, certificates and
the Pro page. Tone: friendly and short, a little arcade ("Game over", "Hall of Fame"). How the files work
is in `docs/translations.md`, the words of each language in `docs/translation-glossary/<language>.md`.

- Product names stay: Dev Mastery, Git Mastery, Dev Mastery Pro, GitHub Sponsors, LinkedIn, Stripe, Link.
- `*.facts` are short facts with " · " between them (Persian: "، ", because the dot looks like its zero). They
  sit on one line on a phone, so keep them short.
- `*.pitch` is one or two sentences under the picture of a game, about 110 characters.
- `progress.of` follows the big number of solved levels ("120 of 640"). In Hindi and Turkish the number
  before it is the solved one too, so the text has to work after it.
- `games.play`, `games.continue`, `progress.startApp` and `progress.continueApp` get the name of an app.
  If your language would bend it, build the sentence so that the name stays as it is.
- `support.hosting`, `support.development` and `support.openSource` start with bold words between `**`.
- `pro.help`, `pro.faq.refund.a` and `pro.legal` get links where `{email}`, `{terms}` and `{privacy}` stand.
  Set the punctuation as if the link were a word.
- `pro.app.*` name the Pro course of an app. Use the title that course has in the app.
- `pro.ai.demo.answer` is read aloud by the recording `public/pro/tutor-voice-<language>.mp3`. If you change
  the text, the recording has to be made again (`voice/README.md`).
- The natural voice does not speak Persian. `pro.ai.demo.voice` and `pro.practice.voice.body` say so in Persian,
  and the sample there is the English one.
- The legal pages exist in German and English only. `legal.languages` says that in every other language.
