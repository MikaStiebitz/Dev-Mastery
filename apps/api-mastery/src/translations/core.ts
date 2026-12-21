/** Shell, home, course map, account button. Level, workbench, exam and certificate texts are in their own files. */

export const coreEn = {
    "meta.title": "API Mastery - Learn HTTP and REST APIs",
    "meta.description":
        "Learn how APIs work: methods, status codes, headers, JSON, authentication, paging, webhooks and GraphQL. Send real-looking requests to a practice server in your browser, free.",

    "nav.main": "Main navigation",
    "nav.home": "Home",
    "nav.courses": "Courses",
    "nav.playground": "Playground",
    "nav.achievements": "Achievements",
    "nav.cheatsheet": "Cheat sheet",
    "cheatsheet.title": "API cheat sheet",
    "cheatsheet.intro": "HTTP and REST on one page: methods, status codes, headers, design, security and caching. Look it up while you build or read an API.",
    "nav.language": "Language",
    "nav.xp": "{xp} XP",
    "nav.starOnGithub": "Star us on GitHub",
    "nav.skip": "Skip to content",

    "account.nav.signIn": "Sign in",
    "account.nav.signInHint": "Sign in to save your progress to an account",
    "account.nav.account": "Account: {username}",
    "account.nav.saved": "Saved",
    "account.nav.status.idle": "Not signed in",
    "account.nav.status.synced": "Progress saved to your account",
    "account.nav.status.syncing": "Saving to your account",
    "account.nav.status.offline": "Offline, your progress will be saved later",
    "account.nav.status.paused": "Saving is paused",

    "footer.tagline": "Learn how APIs talk: read requests and responses, then write your own.",
    "footer.privacy":
        "Everything runs in your browser, including the practice server. No request leaves your device (the AI tutor in Pro is the one exception, and only when you ask it), and your progress stays here unless you sign in.",
    "footer.nav": "Footer navigation",
    "footer.source": "Source code",
    "footer.imprint": "Imprint",
    "footer.update": "A new version is available.",
    "footer.reload": "Reload",

    "home.kicker": "HTTP · REST · Auth · Webhooks · GraphQL",
    "home.title": "Talk to any API.",
    "home.titleAccent": "Read every answer.",
    "home.subtitle":
        "Three courses from your first GET to webhooks and GraphQL. You send real-looking requests to a practice server that lives in your browser. No sign-up, no network.",
    "home.demoNote": "Nothing leaves your browser.",
    "home.start": "Send your first request",
    "home.continue": "Continue",
    "home.upNext": "Up next: {level}",
    "home.stat.levels": "Levels",
    "home.stat.stars": "Stars",
    "home.stat.courses": "Courses done",
    "home.pathTitle": "Three courses, one habit: read the whole response.",
    "home.pathIntro":
        "Start where you are. A course opens when you finish the one before it, or when the placement question sends you ahead.",
    "home.practice.title": "Practice on a real-looking server",
    "home.practice.sim.title": "A server in your browser",
    "home.practice.sim.text":
        "A small book-lending API with logins, tokens, rate limits and webhooks. It behaves the same way every time, offline.",
    "home.practice.see.title": "See both sides",
    "home.practice.see.text":
        "Every request and response is shown as a picture and as the raw text that goes over the wire.",
    "home.practice.check.title": "Checked against the data",
    "home.practice.check.text":
        "A task counts when the server really changed, not when you typed the right words. A second, hidden dataset catches copied answers.",
    "home.practice.advanced.title": "Beyond the basics",
    "home.practice.advanced.text":
        "Tokens and refresh, ETags, idempotency keys, retries, CORS, webhooks and GraphQL, then a final exam per course.",
    "home.cta.title": "Every app you use is talking to an API. Now you can listen in.",
    "home.cta.button": "Start with the basics",

    "course.progress": "{done} of {total} levels",
    "course.stars": "{stars} of {max} stars",
    "course.start": "Start course",
    "course.continue": "Continue",
    "course.review": "Review",
    "course.locked": "Opens after the previous course",
    "course.open": "Open anyway",
    "course.exam": "Final exam",
    "course.examLocked": "Finish every level to unlock the exam",
    "course.examPassed": "Passed with {percent}%",
    "course.certificate": "Certificate",
    "course.levelCount": "{count} levels",
    "course.status.done": "Done",
    "course.status.next": "Next",
    "course.status.locked": "Locked",

    "kind.challenge": "Task",
    "kind.quiz": "Quiz",

    "stars.label": "{count} of 3 stars",

    "notFound.title": "Page not found",
    "notFound.body": "This request got a 404, and so did you. Check the address, or go back.",
    "notFound.home": "Back home",
} as const;

export const coreDe: Record<keyof typeof coreEn, string> = {
    "meta.title": "API Mastery - HTTP und REST-APIs lernen",
    "meta.description":
        "Lerne, wie APIs funktionieren: Methoden, Statuscodes, Header, JSON, Authentifizierung, Paging, Webhooks und GraphQL. Sende Requests an einen Übungsserver im Browser, kostenlos.",

    "nav.main": "Hauptnavigation",
    "nav.home": "Start",
    "nav.courses": "Kurse",
    "nav.playground": "Spielwiese",
    "nav.achievements": "Erfolge",
    "nav.cheatsheet": "Spickzettel",
    "cheatsheet.title": "API-Spickzettel",
    "cheatsheet.intro": "HTTP und REST auf einer Seite: Methoden, Statuscodes, Header, Entwurf, Sicherheit und Caching. Zum Nachschlagen beim Bauen oder Lesen einer API.",
    "nav.language": "Sprache",
    "nav.xp": "{xp} XP",
    "nav.starOnGithub": "Gib uns einen Stern auf GitHub",
    "nav.skip": "Zum Inhalt springen",

    "account.nav.signIn": "Anmelden",
    "account.nav.signInHint": "Melde dich an, um deinen Fortschritt in einem Konto zu speichern",
    "account.nav.account": "Konto: {username}",
    "account.nav.saved": "Gespeichert",
    "account.nav.status.idle": "Nicht angemeldet",
    "account.nav.status.synced": "Fortschritt im Konto gespeichert",
    "account.nav.status.syncing": "Wird im Konto gespeichert",
    "account.nav.status.offline": "Offline, dein Fortschritt wird später gespeichert",
    "account.nav.status.paused": "Speichern pausiert",

    "footer.tagline": "Lerne, wie APIs miteinander reden: Requests und Antworten lesen, dann selbst schreiben.",
    "footer.privacy":
        "Alles läuft in deinem Browser, auch der Übungsserver. Kein Request verlässt dein Gerät (Ausnahme ist der KI-Tutor in Pro, und nur, wenn du ihn fragst), und dein Fortschritt bleibt hier, solange du dich nicht anmeldest.",
    "footer.nav": "Navigation im Fußbereich",
    "footer.source": "Quellcode",
    "footer.imprint": "Impressum",
    "footer.update": "Es gibt eine neue Version.",
    "footer.reload": "Neu laden",

    "home.kicker": "HTTP · REST · Auth · Webhooks · GraphQL",
    "home.title": "Sprich mit jeder API.",
    "home.titleAccent": "Lies jede Antwort.",
    "home.subtitle":
        "Drei Kurse vom ersten GET bis zu Webhooks und GraphQL. Du schickst Requests an einen Übungsserver, der in deinem Browser läuft. Keine Anmeldung, kein Netzwerk.",
    "home.demoNote": "Nichts verlässt deinen Browser.",
    "home.start": "Ersten Request senden",
    "home.continue": "Weitermachen",
    "home.upNext": "Als Nächstes: {level}",
    "home.stat.levels": "Level",
    "home.stat.stars": "Sterne",
    "home.stat.courses": "Kurse geschafft",
    "home.pathTitle": "Drei Kurse, eine Gewohnheit: lies die ganze Antwort.",
    "home.pathIntro":
        "Starte dort, wo du stehst. Ein Kurs öffnet sich, wenn du den vorherigen abgeschlossen hast oder die Einstiegsfrage dich weiterschickt.",
    "home.practice.title": "Üben an einem echt wirkenden Server",
    "home.practice.sim.title": "Ein Server in deinem Browser",
    "home.practice.sim.text":
        "Eine kleine Bibliotheks-API mit Logins, Tokens, Rate Limits und Webhooks. Sie verhält sich jedes Mal gleich, auch offline.",
    "home.practice.see.title": "Beide Seiten sehen",
    "home.practice.see.text":
        "Jeder Request und jede Antwort erscheint als Bild und als der Rohtext, der über die Leitung geht.",
    "home.practice.check.title": "Gegen die Daten geprüft",
    "home.practice.check.text":
        "Eine Aufgabe zählt, wenn sich der Server wirklich verändert hat, nicht wenn du die richtigen Worte tippst. Ein zweiter, versteckter Datensatz entlarvt abgeschriebene Antworten.",
    "home.practice.advanced.title": "Mehr als die Grundlagen",
    "home.practice.advanced.text":
        "Tokens und Refresh, ETags, Idempotency-Keys, Retries, CORS, Webhooks und GraphQL, dazu eine Abschlussprüfung pro Kurs.",
    "home.cta.title": "Jede App, die du nutzt, spricht mit einer API. Jetzt kannst du mithören.",
    "home.cta.button": "Mit den Grundlagen starten",

    "course.progress": "{done} von {total} Leveln",
    "course.stars": "{stars} von {max} Sternen",
    "course.start": "Kurs starten",
    "course.continue": "Weitermachen",
    "course.review": "Wiederholen",
    "course.locked": "Öffnet sich nach dem vorherigen Kurs",
    "course.open": "Trotzdem öffnen",
    "course.exam": "Abschlussprüfung",
    "course.examLocked": "Schließe alle Level ab, um die Prüfung freizuschalten",
    "course.examPassed": "Bestanden mit {percent} %",
    "course.certificate": "Zertifikat",
    "course.levelCount": "{count} Level",
    "course.status.done": "Fertig",
    "course.status.next": "Als Nächstes",
    "course.status.locked": "Gesperrt",

    "kind.challenge": "Aufgabe",
    "kind.quiz": "Quiz",

    "stars.label": "{count} von 3 Sternen",

    "notFound.title": "Seite nicht gefunden",
    "notFound.body": "Dieser Request bekam ein 404, und du auch. Prüfe die Adresse oder geh zurück.",
    "notFound.home": "Zurück zum Start",
};
