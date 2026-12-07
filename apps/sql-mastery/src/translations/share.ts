/**
 * Share cards: the share dialog, the words drawn on the card image and the captions that go with
 * it. en.ts and de.ts spread them in. Texts of a card kind added later (exam certificate,
 * minigames) go in that feature's own translation file, see lib/share/kinds/types.ts.
 */

const en = {
    // Entry points
    "share.button.level": "Share this level",
    "share.button.progress": "Share progress",

    // Dialog
    "share.dialog.title.level": "Show off this level",
    "share.dialog.title.progress": "Share your progress",
    "share.dialog.description.level": "The link opens this very level, so your friends can try it themselves.",
    "share.dialog.description.default": "The link opens SQL Mastery: learn SQL by writing it, free in the browser.",
    "share.format.label": "Format",
    "share.format.landscape": "Wide",
    "share.format.square": "Square",
    "share.format.story": "Story",
    "share.format.hint.landscape": "X, LinkedIn",
    "share.format.hint.square": "Feeds",
    "share.format.hint.story": "Stories",
    "share.preview.alt": "Share card: {text}",
    "share.preview.loading": "Drawing your card…",
    "share.preview.error": "The card could not be drawn.",
    "share.preview.retry": "Try again",
    "share.caption.label": "Caption",
    "share.action.native": "Share…",
    "share.action.download": "Download image",
    "share.action.copyImage": "Copy image",
    "share.action.copyLink": "Copy link",
    "share.action.copyText": "Copy text",
    "share.action.platform": "Share on {platform}",
    "share.platforms.label": "Post on",
    "share.tip":
        "Websites can only hand a link to social networks. Copy or download the image and attach it to your post.",
    "share.status.imageCopied": "Image copied. Paste it into your post.",
    "share.status.linkCopied": "Link copied.",
    "share.status.textCopied": "Caption and link copied.",
    "share.status.downloaded": "Image saved.",
    "share.status.copyFailed": "Copying is blocked here. Download the image instead.",
    "share.status.shareFailed": "Sharing did not work here. Download or copy the image instead.",
    "share.status.cardUpdated": "The card was updated. Check the preview and try again.",
    "share.status.platformCopied": "Image copied. Paste it into your {platform} post.",
    "share.status.platformDownload": "Image saved. Attach it to your {platform} post.",

    // Words on the card image
    "share.card.levelKicker": "Level {code} · {course}",
    "share.card.stars1": "Solved",
    "share.card.stars2": "Clean run",
    "share.card.stars3": "Perfect run",
    "share.card.levelCleared": "Level cleared",
    "share.card.stageCleared": "Chapter cleared",
    "share.card.challenge": "Can you write it?",
    "share.card.rows": "{total} rows",
    "share.card.rowsMore": "{shown} of {total} rows",
    "share.card.progressKicker": "My SQL journey · {course}",
    "share.card.levels": "Levels",
    "share.card.stars": "Stars",
    "share.card.xp": "XP",
    "share.card.here": "HERE",
    "share.card.tagline": "Learn SQL by writing it",
    "share.card.footer": "Real SQLite, free in your browser",

    // Captions
    "share.text.level": "I solved “{level}” ({course}) on SQL Mastery {stars} Can you write the query?",
    "share.text.levelPerfect": "Perfect run on “{level}” ({course}) {stars} Not a single error. Your turn:",
    "share.text.progress":
        "{levels} SQL levels done, rank {rank}, {stars} ★ collected. I’m learning SQL by writing it on SQL Mastery:",
} as const;

const de = {
    "share.button.level": "Dieses Level teilen",
    "share.button.progress": "Fortschritt teilen",

    "share.dialog.title.level": "Gib mit diesem Level an",
    "share.dialog.title.progress": "Teile deinen Fortschritt",
    "share.dialog.description.level":
        "Der Link öffnet genau dieses Level, damit deine Freunde es selbst ausprobieren können.",
    "share.dialog.description.default":
        "Der Link öffnet SQL Mastery: SQL lernen, indem du es schreibst, kostenlos im Browser.",
    "share.format.label": "Format",
    "share.format.landscape": "Breit",
    "share.format.square": "Quadrat",
    "share.format.story": "Story",
    "share.format.hint.landscape": "X, LinkedIn",
    "share.format.hint.square": "Feeds",
    "share.format.hint.story": "Stories",
    "share.preview.alt": "Bild zum Teilen: {text}",
    "share.preview.loading": "Dein Bild entsteht…",
    "share.preview.error": "Das Bild konnte nicht erstellt werden.",
    "share.preview.retry": "Nochmal versuchen",
    "share.caption.label": "Beitragstext",
    "share.action.native": "Teilen…",
    "share.action.download": "Bild herunterladen",
    "share.action.copyImage": "Bild kopieren",
    "share.action.copyLink": "Link kopieren",
    "share.action.copyText": "Text kopieren",
    "share.action.platform": "Auf {platform} teilen",
    "share.platforms.label": "Posten auf",
    "share.tip":
        "Websites können sozialen Netzwerken nur einen Link übergeben. Kopier das Bild oder lade es herunter und häng es an deinen Post an.",
    "share.status.imageCopied": "Bild kopiert. Füg es in deinen Post ein.",
    "share.status.linkCopied": "Link kopiert.",
    "share.status.textCopied": "Text und Link kopiert.",
    "share.status.downloaded": "Bild gespeichert.",
    "share.status.copyFailed": "Kopieren ist hier blockiert. Lade das Bild stattdessen herunter.",
    "share.status.shareFailed": "Teilen hat hier nicht geklappt. Lade das Bild stattdessen herunter oder kopier es.",
    "share.status.cardUpdated": "Das Bild wurde aktualisiert. Prüf die Vorschau und versuch es nochmal.",
    "share.status.platformCopied": "Bild kopiert. Füg es auf {platform} in deinen Post ein.",
    "share.status.platformDownload": "Bild gespeichert. Häng es auf {platform} an deinen Post an.",

    "share.card.levelKicker": "Level {code} · {course}",
    "share.card.stars1": "Gelöst",
    "share.card.stars2": "Sauber gelöst",
    "share.card.stars3": "Makellos",
    "share.card.levelCleared": "Level geschafft",
    "share.card.stageCleared": "Kapitel geschafft",
    "share.card.challenge": "Schreibst du das auch?",
    "share.card.rows": "{total} Zeilen",
    "share.card.rowsMore": "{shown} von {total} Zeilen",
    "share.card.progressKicker": "Meine SQL-Reise · {course}",
    "share.card.levels": "Level",
    "share.card.stars": "Sterne",
    "share.card.xp": "XP",
    "share.card.here": "HIER",
    "share.card.tagline": "Lern SQL, indem du es schreibst",
    "share.card.footer": "Echtes SQLite, kostenlos im Browser",

    "share.text.level": "Ich hab „{level}“ ({course}) auf SQL Mastery gelöst {stars} Schreibst du die Abfrage auch?",
    "share.text.levelPerfect":
        "Ich hab „{level}“ ({course}) makellos gelöst {stars} Kein einziger Fehler. Du bist dran:",
    "share.text.progress":
        "{levels} SQL-Level geschafft, Rang {rank}, {stars} ★ gesammelt. Ich lerne SQL gerade auf SQL Mastery, indem ich es schreibe:",
} as const;

export const shareStrings = { en, de };
