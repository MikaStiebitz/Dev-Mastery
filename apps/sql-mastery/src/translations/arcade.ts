/**
 * UI strings of the arcade. Puzzle texts live with the puzzles (src/lib/arcade). en.ts and de.ts
 * spread these in, so `TranslationKey` covers them like any other key.
 */

const en = {
    "arcade.nav": "Arcade",
    "arcade.title": "Arcade",
    "arcade.lead":
        "Four quick games about the things that trip people up in SQL: clause order, small bugs, NULL and joins. Each game pays coins once.",
    "arcade.earned": "Arcade coins: {earned} of {max}",
    "arcade.deviceNote": "Scores are saved on this device.",

    "arcade.difficulty.easy": "Easy",
    "arcade.difficulty.medium": "Medium",
    "arcade.difficulty.hard": "Hard",
    "arcade.rules": "{rounds} rounds · {seconds} s each",
    "arcade.best": "Best: {score}",
    "arcade.noBest": "Not played yet",
    "arcade.reward": "+{coins} coins",
    "arcade.paid": "Coins collected",
    "arcade.play": "Play",
    "arcade.back": "Back to the arcade",

    "arcade.start": "Start",
    "arcade.scoring":
        "A solved round pays 100 points plus 5 for every second left. Every wrong try costs 25. A miss or a timeout pays nothing.",
    "arcade.round": "Round {round}/{total}",
    "arcade.time": "{seconds} s",
    "arcade.timeLabel": "Time left",
    "arcade.points": "{points} pts",
    "arcade.correct": "Right! +{points} points",
    "arcade.wrong": "Not quite.",
    "arcade.timeout": "Time is up.",
    "arcade.next": "Next round",
    "arcade.finish": "See result",

    "arcade.result.title": "Game over",
    "arcade.result.score": "Your score",
    "arcade.result.newBest": "New best",
    "arcade.result.best": "Best: {score}",
    "arcade.result.coins": "+{coins} coins",
    "arcade.result.again": "Play again",

    "arcade.game.clause-order.name": "Clause Puzzle",
    "arcade.game.clause-order.description":
        "The clauses of a query are mixed up. Tap them back in order: first as you write them, then as the database runs them.",
    "arcade.game.clause-order.intro":
        "Tap the clauses in the right order. The first three rounds ask for the written order, the last three for the order the database runs them in.",
    "arcade.clause.written": "Written order",
    "arcade.clause.writtenHint": "How you type the query.",
    "arcade.clause.logical": "Run order",
    "arcade.clause.logicalHint": "How the database works through it, step by step.",
    "arcade.clause.slots": "Your order",
    "arcade.clause.pool": "Clauses",
    "arcade.clause.wrongTap": "Not next. {left} tries left.",
    "arcade.clause.wrongTapOne": "Not next. 1 try left.",
    "arcade.clause.why.written":
        "Written order is fixed by the grammar: SELECT, FROM, JOIN, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT.",
    "arcade.clause.why.logical":
        "The database first gets the rows (FROM, JOIN), filters them (WHERE), groups (GROUP BY, HAVING), only then picks the columns (SELECT), and sorts and cuts last. That is why ORDER BY can use an alias from SELECT, but in most databases WHERE cannot (SQLite allows it).",

    "arcade.game.bug-hunt.name": "Bug Hunt",
    "arcade.game.bug-hunt.description":
        "Each query has exactly one wrong word. Some make SQLite stop, the sneaky ones return the wrong rows. Tap the culprit.",
    "arcade.game.bug-hunt.intro":
        "Read what the query should do, then tap the one word that is wrong. Two wrong taps are allowed per round, the third ends it.",
    "arcade.bug.task": "Should",
    "arcade.bug.query": "Query",
    "arcade.bug.tap": "Tap the wrong word.",
    "arcade.bug.wrongTap": "This word is right. {left} tries left.",
    "arcade.bug.wrongTapOne": "This word is right. 1 try left.",
    "arcade.bug.kind.error": "SQLite stops with an error",
    "arcade.bug.kind.logic": "Runs, but returns the wrong rows",
    "arcade.bug.fix": "Correct: {fix}",
    "arcade.bug.word": "Word {index}: {word}",

    "arcade.game.result-guess.name": "Guess the Result",
    "arcade.game.result-guess.description":
        "A tiny table, a query, three answers. Know what NULL does to COUNT, AVG and comparisons? Prove it.",
    "arcade.game.result-guess.intro":
        "Read the table and the query, then pick what SQLite returns. One guess per round. NULL means no value at all; it is not a text.",
    "arcade.guess.question": "What does SQLite return?",
    "arcade.guess.noTable": "No table: this query only uses values.",

    "arcade.game.join-detective.name": "Join Detective",
    "arcade.game.join-detective.description":
        "Two tables and the rows a join returned. Was it INNER, LEFT, RIGHT or FULL? And how many rows does a join give?",
    "arcade.game.join-detective.intro":
        "Some rounds show the rows and ask which join made them. Others show the join and ask how many rows come out. One guess per round.",
    "arcade.join.whichKind": "Which join returned these rows?",
    "arcade.join.howMany": "How many rows does this query return?",
    "arcade.join.rows": "Result",
    "arcade.join.rowCount": "{count} rows",
    "arcade.join.why.INNER": "JOIN (INNER) keeps only the pairs that match. Rows without a partner disappear.",
    "arcade.join.why.LEFT": "LEFT JOIN keeps every row of the left table and fills NULL where nothing matches.",
    "arcade.join.why.RIGHT": "RIGHT JOIN keeps every row of the right table and fills NULL where nothing matches.",
    "arcade.join.why.FULL": "FULL JOIN keeps every row of both tables, with NULL on whichever side has no partner.",
    "arcade.join.whyNull": "A NULL key never matches anything, not even another NULL.",

    "share.button.arcade": "Share score",
    "share.dialog.title.arcade": "Share your score",
    "share.text.arcade": "I scored {score} points in {game} on SQL Mastery. Can you beat it?",
    "share.card.arcadeKicker": "SQL Arcade",
    "share.card.arcadeNewBest": "New best!",
    "share.card.arcadePoints": "Points",
    "share.card.arcadeBestLabel": "Best",
    "share.card.arcadeChallenge": "Can you beat it?",
    "share.card.arcadeScore": "SCORE",
    "share.card.arcadeBest": "Best {score}",
};

const de: Record<keyof typeof en, string> = {
    "arcade.nav": "Arcade",
    "arcade.title": "Arcade",
    "arcade.lead":
        "Vier schnelle Spiele zu dem, worüber man in SQL stolpert: Reihenfolge der Klauseln, kleine Fehler, NULL und JOINs. Jedes Spiel zahlt einmal Münzen.",
    "arcade.earned": "Arcade-Münzen: {earned} von {max}",
    "arcade.deviceNote": "Punktestände werden auf diesem Gerät gespeichert.",

    "arcade.difficulty.easy": "Leicht",
    "arcade.difficulty.medium": "Mittel",
    "arcade.difficulty.hard": "Schwer",
    "arcade.rules": "{rounds} Runden · je {seconds} s",
    "arcade.best": "Bestwert: {score}",
    "arcade.noBest": "Noch nicht gespielt",
    "arcade.reward": "+{coins} Münzen",
    "arcade.paid": "Münzen kassiert",
    "arcade.play": "Spielen",
    "arcade.back": "Zurück zur Arcade",

    "arcade.start": "Los geht's",
    "arcade.scoring":
        "Eine gelöste Runde bringt 100 Punkte plus 5 für jede übrige Sekunde. Jeder Fehlversuch kostet 25. Falsch oder Zeit abgelaufen bringt nichts.",
    "arcade.round": "Runde {round}/{total}",
    "arcade.time": "{seconds} s",
    "arcade.timeLabel": "Restzeit",
    "arcade.points": "{points} Pkt.",
    "arcade.correct": "Richtig! +{points} Punkte",
    "arcade.wrong": "Leider nicht.",
    "arcade.timeout": "Die Zeit ist um.",
    "arcade.next": "Nächste Runde",
    "arcade.finish": "Zum Ergebnis",

    "arcade.result.title": "Spiel vorbei",
    "arcade.result.score": "Deine Punkte",
    "arcade.result.newBest": "Neuer Bestwert",
    "arcade.result.best": "Bestwert: {score}",
    "arcade.result.coins": "+{coins} Münzen",
    "arcade.result.again": "Nochmal spielen",

    "arcade.game.clause-order.name": "Klausel-Puzzle",
    "arcade.game.clause-order.description":
        "Die Klauseln einer Abfrage sind durcheinander. Tippe sie in die richtige Reihenfolge: erst so, wie man sie schreibt, dann so, wie die Datenbank sie ausführt.",
    "arcade.game.clause-order.intro":
        "Tippe die Klauseln in der richtigen Reihenfolge an. Die ersten drei Runden fragen nach der Schreibreihenfolge, die letzten drei nach der Reihenfolge, in der die Datenbank sie ausführt.",
    "arcade.clause.written": "Schreibreihenfolge",
    "arcade.clause.writtenHint": "So tippst du die Abfrage.",
    "arcade.clause.logical": "Ausführungsreihenfolge",
    "arcade.clause.logicalHint": "So arbeitet die Datenbank sie Schritt für Schritt ab.",
    "arcade.clause.slots": "Deine Reihenfolge",
    "arcade.clause.pool": "Klauseln",
    "arcade.clause.wrongTap": "Die kommt noch nicht. Noch {left} Versuche.",
    "arcade.clause.wrongTapOne": "Die kommt noch nicht. Noch 1 Versuch.",
    "arcade.clause.why.written":
        "Die Schreibreihenfolge legt die Grammatik fest: SELECT, FROM, JOIN, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT.",
    "arcade.clause.why.logical":
        "Die Datenbank holt zuerst die Zeilen (FROM, JOIN), filtert sie (WHERE), gruppiert (GROUP BY, HAVING), wählt erst dann die Spalten (SELECT) und sortiert und kürzt zuletzt. Deshalb kennt ORDER BY einen Alias aus SELECT, WHERE in den meisten Datenbanken aber nicht (SQLite erlaubt ihn).",

    "arcade.game.bug-hunt.name": "Fehlerjagd",
    "arcade.game.bug-hunt.description":
        "Jede Abfrage hat genau ein falsches Wort. Manche lassen SQLite abbrechen, die fiesen liefern still die falschen Zeilen. Tippe den Übeltäter an.",
    "arcade.game.bug-hunt.intro":
        "Lies, was die Abfrage tun soll, und tippe das eine falsche Wort an. Zwei Fehlversuche pro Runde sind erlaubt, der dritte beendet sie.",
    "arcade.bug.task": "Soll",
    "arcade.bug.query": "Abfrage",
    "arcade.bug.tap": "Tippe das falsche Wort an.",
    "arcade.bug.wrongTap": "Dieses Wort stimmt. Noch {left} Versuche.",
    "arcade.bug.wrongTapOne": "Dieses Wort stimmt. Noch 1 Versuch.",
    "arcade.bug.kind.error": "SQLite bricht mit einem Fehler ab",
    "arcade.bug.kind.logic": "Läuft, liefert aber die falschen Zeilen",
    "arcade.bug.fix": "Richtig: {fix}",
    "arcade.bug.word": "Wort {index}: {word}",

    "arcade.game.result-guess.name": "Was kommt raus?",
    "arcade.game.result-guess.description":
        "Eine Mini-Tabelle, eine Abfrage, drei Antworten. Weißt du, was NULL mit COUNT, AVG und Vergleichen macht? Zeig es.",
    "arcade.game.result-guess.intro":
        "Lies Tabelle und Abfrage und wähle, was SQLite zurückgibt. Ein Versuch pro Runde. NULL heißt: gar kein Wert, und es ist kein Text.",
    "arcade.guess.question": "Was gibt SQLite zurück?",
    "arcade.guess.noTable": "Keine Tabelle: Diese Abfrage rechnet nur mit Werten.",

    "arcade.game.join-detective.name": "JOIN-Detektiv",
    "arcade.game.join-detective.description":
        "Zwei Tabellen und die Zeilen, die ein JOIN geliefert hat. War es INNER, LEFT, RIGHT oder FULL? Und wie viele Zeilen kommen heraus?",
    "arcade.game.join-detective.intro":
        "Manche Runden zeigen die Zeilen und fragen, welcher JOIN sie geliefert hat. Andere zeigen den JOIN und fragen, wie viele Zeilen herauskommen. Ein Versuch pro Runde.",
    "arcade.join.whichKind": "Welcher JOIN hat diese Zeilen geliefert?",
    "arcade.join.howMany": "Wie viele Zeilen liefert diese Abfrage?",
    "arcade.join.rows": "Ergebnis",
    "arcade.join.rowCount": "{count} Zeilen",
    "arcade.join.why.INNER": "JOIN (INNER) behält nur die Paare, die zusammenpassen. Zeilen ohne Partner verschwinden.",
    "arcade.join.why.LEFT": "LEFT JOIN behält jede Zeile der linken Tabelle und füllt NULL auf, wo nichts passt.",
    "arcade.join.why.RIGHT": "RIGHT JOIN behält jede Zeile der rechten Tabelle und füllt NULL auf, wo nichts passt.",
    "arcade.join.why.FULL": "FULL JOIN behält jede Zeile beider Tabellen, mit NULL auf der Seite ohne Partner.",
    "arcade.join.whyNull": "Ein NULL-Schlüssel passt zu nichts, nicht einmal zu einem anderen NULL.",

    "share.button.arcade": "Ergebnis teilen",
    "share.dialog.title.arcade": "Teile deinen Punktestand",
    "share.text.arcade": "Ich habe {score} Punkte in „{game}“ bei SQL Mastery geholt. Schaffst du mehr?",
    "share.card.arcadeKicker": "SQL-Arcade",
    "share.card.arcadeNewBest": "Neuer Bestwert!",
    "share.card.arcadePoints": "Punkte",
    "share.card.arcadeBestLabel": "Bestwert",
    "share.card.arcadeChallenge": "Schaffst du mehr?",
    "share.card.arcadeScore": "PUNKTE",
    "share.card.arcadeBest": "Bestwert {score}",
};

export const arcadeStrings = { en, de };
