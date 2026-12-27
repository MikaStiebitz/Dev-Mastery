/** Shell, home, course map, account button. Level, exercise, exam and certificate texts are in their own files. */

export const coreEn = {
    "meta.title": "Agentic Mastery - Prompting, Agents, MCP and Skills",
    "meta.description":
        "Learn to work with AI agents: prompting basics, agentic coding, MCP servers, skills and orchestration. Interactive exercises, free in your browser.",

    "nav.main": "Main navigation",
    "nav.courses": "Courses",
    "nav.achievements": "Achievements",
    "nav.cheatsheet": "Cheat sheet",
    "cheatsheet.title": "Agentic cheat sheet",
    "cheatsheet.intro": "Prompting, agents, MCP, skills and orchestration, vendor-neutral. The short version of the courses, to check while you work.",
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

    "footer.tagline": "Learn to work with AI agents: prompt well, steer them safely, wire them up.",
    "footer.privacy":
        "Everything runs in your browser. Your answers and progress stay on your device unless you sign in.",
    "footer.nav": "Footer navigation",
    "footer.source": "Source code",

    "home.kicker": "Prompting · Agents · MCP · Skills",
    "home.title": "Work with AI agents.",
    "home.titleAccent": "Stay in control.",
    "home.subtitle":
        "Five courses from your first good prompt to reviewing the code an agent wrote. Interactive exercises, no AI calls, no sign-up.",
    "home.session.title": "agent session",
    "home.session.you": "you",
    "home.session.task": "Fix the failing login test. Don't touch the API.",
    "home.session.agent": "agent",
    "home.session.plan": "Plan: 1. read the test 2. fix the helper 3. run the suite",
    "home.session.approved": "approved",
    "home.session.needsYou": "needs you",
    "home.session.decide": "You decide what runs.",
    "home.start": "Start learning",
    "home.continue": "Continue",
    "home.upNext": "Up next: {level}",
    "home.stat.levels": "Levels",
    "home.stat.stars": "Stars",
    "home.stat.courses": "Courses done",
    "home.pathTitle": "Five courses, one habit: check what the agent does.",
    "home.pathIntro":
        "Start where you are. A course opens when you finish the one before it, or when the placement question sends you ahead.",
    "home.practice.title": "Practice, not just reading",
    "home.practice.rewrite.title": "Rewrite a weak prompt",
    "home.practice.rewrite.text":
        "A rubric checks your prompt for goal, context, format and limits. Offline, always the same verdict.",
    "home.practice.builder.title": "Build real config files",
    "home.practice.builder.text":
        "Assemble an MCP server config or a SKILL.md and watch a validator accept or reject it.",
    "home.practice.spot.title": "Spot the risk",
    "home.practice.spot.text":
        "Read an agent transcript and click the step that deletes, leaks or obeys the wrong instruction.",
    "home.practice.drills.title": "Order and match drills",
    "home.practice.drills.text":
        "Put a workflow in order, match concepts to examples, then take quizzes and a final exam.",
    "home.cta.title": "The agent does the typing. You keep the judgment.",
    "home.cta.button": "Start with the basics",

    "course.progress": "{done} of {total} levels",
    "course.stars": "{stars} of {max} stars",
    "course.start": "Start course",
    "course.continue": "Continue",
    "course.review": "Review",
    "course.locked": "Opens after “{course}”",
    "course.open": "Open anyway",
    "course.exam": "Final exam",
    "course.examLocked": "Finish every level to unlock the exam",
    "course.examPassed": "Passed with {percent}%",
    "course.certificate": "Certificate",
    "course.status.next": "Next",

    "kind.lesson": "Lesson",
    "kind.quiz": "Quiz",
    "kind.rewrite": "Rewrite",
    "kind.builder": "Builder",
    "kind.spot": "Spot the risk",
    "kind.diff": "Code review",
    "kind.order": "Order",
    "kind.match": "Match",

    "stars.label": "{count} of 3 stars",

    "notFound.title": "Page not found",
    "notFound.body": "The agent followed a link that does not exist. Check the address, or go back.",
    "notFound.home": "Back home",
} as const;

export const coreDe: Record<keyof typeof coreEn, string> = {
    "meta.title": "Agentic Mastery - Prompting, Agenten, MCP und Skills",
    "meta.description":
        "Lerne, mit KI-Agenten zu arbeiten: Prompting-Grundlagen, Agentic Coding, MCP-Server, Skills und Orchestrierung. Interaktive Übungen, kostenlos im Browser.",

    "nav.main": "Hauptnavigation",
    "nav.courses": "Kurse",
    "nav.achievements": "Erfolge",
    "nav.cheatsheet": "Spickzettel",
    "cheatsheet.title": "Agentic-Spickzettel",
    "cheatsheet.intro": "Prompting, Agenten, MCP, Skills und Orchestrierung, herstellerneutral. Die Kurzfassung der Kurse zum Nachschlagen bei der Arbeit.",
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

    "footer.tagline": "Lerne, mit KI-Agenten zu arbeiten: gut prompten, sicher steuern, sinnvoll anbinden.",
    "footer.privacy":
        "Alles läuft in deinem Browser. Antworten und Fortschritt bleiben auf deinem Gerät, solange du dich nicht anmeldest.",
    "footer.nav": "Navigation im Fußbereich",
    "footer.source": "Quellcode",

    "home.kicker": "Prompting · Agenten · MCP · Skills",
    "home.title": "Arbeite mit KI-Agenten.",
    "home.titleAccent": "Behalte die Kontrolle.",
    "home.subtitle":
        "Fünf Kurse vom ersten guten Prompt bis zum Review des Codes, den ein Agent geschrieben hat. Interaktive Übungen, keine KI-Aufrufe, keine Anmeldung.",
    "home.session.title": "Agenten-Sitzung",
    "home.session.you": "du",
    "home.session.task": "Repariere den fehlschlagenden Login-Test. Lass die API in Ruhe.",
    "home.session.agent": "Agent",
    "home.session.plan": "Plan: 1. Test lesen 2. Hilfsfunktion reparieren 3. alle Tests ausführen",
    "home.session.approved": "genehmigt",
    "home.session.needsYou": "braucht dich",
    "home.session.decide": "Du entscheidest, was läuft.",
    "home.start": "Jetzt lernen",
    "home.continue": "Weitermachen",
    "home.upNext": "Als Nächstes: {level}",
    "home.stat.levels": "Level",
    "home.stat.stars": "Sterne",
    "home.stat.courses": "Kurse geschafft",
    "home.pathTitle": "Fünf Kurse, eine Gewohnheit: prüfe, was der Agent tut.",
    "home.pathIntro":
        "Starte dort, wo du stehst. Ein Kurs öffnet sich, wenn du den vorherigen abgeschlossen hast oder die Einstiegsfrage dich weiterschickt.",
    "home.practice.title": "Üben statt nur lesen",
    "home.practice.rewrite.title": "Schwache Prompts umschreiben",
    "home.practice.rewrite.text":
        "Ein Raster prüft deinen Prompt auf Ziel, Kontext, Format und Grenzen. Offline, immer dasselbe Urteil.",
    "home.practice.builder.title": "Echte Konfigurationen bauen",
    "home.practice.builder.text":
        "Setze eine MCP-Server-Konfiguration oder eine SKILL.md zusammen und sieh, wie ein Validator sie annimmt oder ablehnt.",
    "home.practice.spot.title": "Das Risiko erkennen",
    "home.practice.spot.text":
        "Lies das Protokoll eines Agenten und klicke den Schritt an, der löscht, Geheimnisse preisgibt oder der falschen Anweisung folgt.",
    "home.practice.drills.title": "Sortieren und Zuordnen",
    "home.practice.drills.text":
        "Bringe einen Ablauf in die richtige Reihenfolge, ordne Begriffe Beispielen zu, dann Quiz und Abschlussprüfung.",
    "home.cta.title": "Der Agent tippt. Du behältst das Urteil.",
    "home.cta.button": "Mit den Grundlagen starten",

    "course.progress": "{done} von {total} Leveln",
    "course.stars": "{stars} von {max} Sternen",
    "course.start": "Kurs starten",
    "course.continue": "Weitermachen",
    "course.review": "Wiederholen",
    "course.locked": "Öffnet sich nach „{course}“",
    "course.open": "Trotzdem öffnen",
    "course.exam": "Abschlussprüfung",
    "course.examLocked": "Schließe alle Level ab, um die Prüfung freizuschalten",
    "course.examPassed": "Bestanden mit {percent} %",
    "course.certificate": "Zertifikat",
    "course.status.next": "Als Nächstes",

    "kind.lesson": "Lektion",
    "kind.quiz": "Quiz",
    "kind.rewrite": "Umschreiben",
    "kind.builder": "Baukasten",
    "kind.spot": "Risiko finden",
    "kind.diff": "Code-Review",
    "kind.order": "Sortieren",
    "kind.match": "Zuordnen",

    "stars.label": "{count} von 3 Sternen",

    "notFound.title": "Seite nicht gefunden",
    "notFound.body": "Der Agent ist einem Link gefolgt, den es nicht gibt. Prüfe die Adresse oder geh zurück.",
    "notFound.home": "Zurück zum Start",
};
