import type { TranslationKey } from "./en";
import { certificatesDe } from "./certificates";
import { overviewDe } from "./overview";

/** The hub's German strings. Same keys as en.ts. */
export const de: Readonly<Record<TranslationKey, string>> = {
    ...overviewDe,
    ...certificatesDe,
    "meta.title": "Dev Mastery: Lerne Git, SQL und mehr, indem du spielst",
    "meta.description":
        "Browserspiele für echte Entwickler-Werkzeuge: echte Git-Befehle tippen, echtes SQL gegen SQLite schreiben. Kostenlos, ohne Installation, ohne Konto.",

    "nav.label": "Hauptmenü",
    "nav.skip": "Zum Inhalt springen",
    "nav.games": "Spiele",
    "nav.source": "Quellcode",
    "nav.language": "Sprache",
    "nav.home": "Dev Mastery Startseite",
    "nav.progress": "Fortschritt",
    "nav.signIn": "Anmelden",
    "nav.account": "Dein Konto: {name}",
    "nav.apps": "Apps",
    "nav.appsMenu": "Alle Mastery-Apps",
    "nav.appsTitle": "Such dir eine App aus",
    "nav.appsSoon": "Bald",
    "nav.appsPlayed": "Gelöste Level: {count}",
    "nav.appsNew": "Noch nicht gestartet",
    "nav.github": "Quellcode auf GitHub",

    "support.nav": "Unterstützen",
    "support.nav.tip": "Dev Mastery unterstützen",
    "support.nav.supporter": "Du unterstützt Dev Mastery. Danke!",
    "support.title": "Unterstütze Dev Mastery",
    "support.lead":
        "Fast alles hier ist kostenlos und ohne Werbung. Eine Person baut die Apps und zahlt Domains und Server. Wenn sie dir geholfen haben, hält ein Kaffee sie am Laufen.",
    "support.hosting": "**Hosting:** Domains, Server und das Konto-Backend aller Apps",
    "support.development": "**Neue Apps und Level:** Zeit, um die nächste zu bauen",
    "support.openSource": "**Quelloffen:** der ganze Code bleibt auf GitHub einsehbar",
    "support.github": "GitHub Sponsors",
    "support.coffee": "Einen Kaffee spendieren",
    "support.note":
        "Ganz freiwillig. Alle Git- und SQL-Level und die Einsteiger- und Fortgeschrittenen-Kurse bleiben so oder so kostenlos.",
    "support.dialog.close": "Schließen",
    "support.redeem.toggle": "Ich unterstütze schon: Code eingeben",
    "support.redeem.label": "Dein Unterstützer-Code",
    "support.redeem.submit": "Einlösen",
    "support.redeem.checking": "Wird geprüft…",
    "support.redeem.hint": "Der Code aus deiner Dankes-Mail. Er gilt in jeder Mastery-App.",
    "support.redeem.error.invalid": "Der Code sieht nicht richtig aus. Kopier ihn noch einmal aus der Mail.",
    "support.redeem.error.unsupported":
        "Dieser Browser kann den Code nicht prüfen. Versuch es mit einem aktuellen Chrome, Firefox oder Safari.",
    "support.redeem.error.storage":
        "Der Code stimmt, aber dieser Browser lässt uns ihn nicht speichern (privater Modus?).",
    "support.thanks.title": "Danke für deine Unterstützung!",
    "support.thanks.title.named": "Danke, {name}!",
    "support.thanks.lead": "Du hältst Dev Mastery am Laufen. Dein Code gilt in jeder Mastery-App.",
    "support.thanks.more": "Magst du noch einmal geben?",
    "support.thanks.forget": "Meinen Code auf diesem Gerät vergessen",
    "support.nudge.title": "Gefällt dir Dev Mastery?",
    "support.nudge.body.early":
        "Du hast schon {count} Level gelöst. Wenn dir die Apps helfen, hält ein kleiner Kaffee sie am Laufen.",
    "support.nudge.body.late":
        "{count} gelöste Level: Dir gefällt es hier offensichtlich. Ein kleiner Kaffee hält die Apps am Laufen.",
    "support.nudge.later": "Vielleicht später",
    "support.nudge.already": "Ich unterstütze schon",
    "support.nudge.note": "Diese Frage kommt selten wieder, und nie, während du spielst.",

    "hero.lede":
        "Echte Befehle, echte Datenbanken, direkt im Browser. Keine Installation, kein Konto. Such dir ein Spiel aus und tipp in Sekunden deinen ersten Befehl.",
    "hero.pick": "Spiel aussuchen",
    "hero.continue": "{game} weiterspielen",
    "hero.allGames": "Alle Spiele",

    "games.title": "Wähle dein Spiel",
    "games.intro": "Jedes Spiel läuft für sich, direkt hier auf devmastery.org. Dein Konto gilt in allen.",
    "games.play": "{game} spielen",
    "games.continue": "{game} weiterspielen",
    "games.ownDomain": "Auch unter {domain}",
    "games.levels.one": "1 Level geschafft",
    "games.levels.other": "{count} Level geschafft",
    "games.coins.one": "1 Münze",
    "games.coins.other": "{count} Münzen",
    "games.stars.one": "1 Stern",
    "games.stars.other": "{count} Sterne",
    "games.fresh": "Noch nicht gestartet",

    "git.pitch":
        "Tippe echte Git-Befehle in ein Terminal und sieh zu, wie der Commit-Graph reagiert. Branchen, mergen, rebasen und retten, ohne etwas kaputt zu machen.",
    "git.facts": "Terminal · Commit-Graph · 7 Sprachen · Prüfung + Zertifikat",
    "sql.pitch":
        "Echtes SQLite läuft in deinem Browser. Schreib Abfragen, ändere Tabellen und sieh jede Zeile, sobald du auf Ausführen drückst.",
    "sql.facts": "SQLite im Browser · Abfrage-Editor · Prüfung + Zertifikat",
    "frontend.pitch":
        "Lerne CSS und Tailwind v4, indem du es schreibst. Die Aufgaben werden gegen die Seite geprüft, die der Browser wirklich rendert, dazu CSS-Battles nach Pixel-Treffern, eine Komponenten-Galerie und eine Abschlussprüfung.",
    "frontend.facts": "Live-Vorschau · CSS und Tailwind v4 · CSS-Battles · Prüfung + Zertifikat",
    "terminal.pitch":
        "Lerne die Linux-Shell in einem Terminal, das in deinem Browser läuft. Navigiere durch Ordner, verkette Befehle mit Pipes, suche mit grep und find, setze Rechte, verwalte Prozesse und schreibe Skripte. Jedes Level prüft, was deine Befehle bewirkt haben, nicht was du getippt hast.",
    "terminal.facts": "Simuliertes Bash im Browser · Dateien, Pipes, Rechte, Skripte · 3 Kurse · Prüfung + Zertifikat",
    "rust.pitch":
        "Denke wie der Compiler. Sage vorher, was ein Programm ausgibt, finde die Zeile, die der Borrow Checker ablehnt, und wähle die Korrektur; jede falsche Antwort zeigt die echte rustc-Meldung. Ohne Download, funktioniert offline.",
    "rust.facts": "Ownership- und Borrowing-Rätsel · rustc-Meldungen · 3 Kurse · Prüfung + Zertifikat",
    "math.pitch":
        "Von Brüchen bis zu Eigenwerten. Ziehe Punkte und Graphen in echten Koordinatensystemen, jede Aufgabe kommt mit neuen Zahlen und wird nachgerechnet, und ab der Mittelstufe ist der Taschenrechner dabei.",
    "math.facts": "Klasse 5 bis Studium · interaktive Graphen · Taschenrechner · 10 Kurse · Prüfungen + Zertifikate",
    "python.pitch":
        "Echtes Python läuft in deinem Browser. Schreibe Programme vom ersten print bis zu Klassen und Generatoren, jede Lösung wird durch Ausführen geprüft.",
    "python.facts": "Python im Browser · Code-Editor · 3 Kurse · Prüfung + Zertifikat",
    "agentic.pitch":
        "Lerne, gut zu prompten und mit Coding-Agenten zu arbeiten, ohne die Kontrolle zu verlieren: erst planen, kleine Schritte, den Diff prüfen, MCP-Server, Skills und Orchestrierung. Schreibe Prompts um, baue echte Konfigurationsdateien und finde den riskanten Schritt.",
    "agentic.facts":
        "Prompting bis Orchestrierung · Rubrik- und Builder-Übungen · 4 Kurse · Tool-Verzeichnis · Prüfung + Zertifikat",
    "robotics.pitch":
        "Die Theorie hinter Robotern zum Anfassen: Widerstände für echte Schaltungen wählen, eine H-Brücke schalten, Koordinatensysteme drehen, einen Roboterarm steuern und seine inverse Kinematik lösen, einen Radroboter programmieren und einen PID-Regler an einer Live-Simulation einstellen. Mit eingebautem Taschenrechner für die Mathe.",
    "robotics.facts":
        "Elektronik bis inverse Kinematik und PID · Live-Simulationen · Taschenrechner · 3 Kurse · Prüfung + Zertifikat",
    "network.pitch":
        "Baue Netzwerke im Browser: Tippe Befehle in simulierte Router und Switches, schließe PCs an, richte VLANs, Trunks, OSPF, DHCP, ACLs und NAT ein und sieh, wie sich die Topologie ändert. Jedes Lab wird am laufenden Netz geprüft, und Subnetting-Drills üben die Rechnerei, bis sie sitzt.",
    "network.facts":
        "Simulierte Router- und Switch-Konsolen · Live-Topologie · Subnetting-Drills · 3 Kurse · Prüfung + Zertifikat",
    "api.pitch":
        "Schicke echt wirkende HTTP-Requests an einen Übungsserver, der in deinem Browser läuft. Lies Statuscodes, Header und JSON, melde dich mit Tokens an, blättere durch Listen, gehe mit Retries und Webhooks um und frage mit GraphQL genau die Daten ab, die du brauchst. Aufgaben werden gegen die Daten des Servers geprüft, ein versteckter zweiter Datensatz entlarvt abgeschriebene Antworten.",
    "api.facts": "Übungsserver im Browser · Request und Antwort nebeneinander · 3 Kurse · Prüfung + Zertifikat",

    "next.title": "Bald im Automaten",
    "next.intro":
        "Die nächsten Apps sind unterwegs. Sie kommen genau hierher, auf devmastery.org, mit demselben Konto.",
    "next.idea": "Kommt",

    "progress.title": "Dein Fortschritt",
    "progress.intro":
        "Alle Apps auf einen Blick: wie weit du bist, je Schwierigkeit, und was du zuletzt gespielt hast. Ohne Konto siehst du, was dieser Browser gespeichert hat; angemeldet kommt dein Konto dazu, auf jedem Gerät.",
    "progress.none": "Noch nichts gespielt. Such dir eine App aus und tipp deinen ersten Befehl.",
    "progress.fromDevice": "auf diesem Gerät",
    "progress.fromAccount": "in deinem Konto",
    "account.title": "Dein Konto",
    "account.intro":
        "Freiwillig, und eins für alle Mastery-Apps. Melde dich hier einmal an, dann bist du in jeder App auf dieser Seite angemeldet.",
    "account.sharedNote": "Du hast schon ein Konto aus einer der Apps? Melde dich hier einfach damit an.",
    "account.signedInAs": "Angemeldet als {name}",
    "account.adoptNote": "Jede App auf devmastery.org nutzt diese Anmeldung automatisch.",
    "account.gitNote":
        "Hat dieses Gerät Fortschritt in Git Mastery, der noch nicht in deinem Konto ist, fragt Git Mastery einmal, wie beides zusammenkommt.",
    "account.refresh": "Aktualisieren",
    "account.loading": "Dein Fortschritt wird geladen…",
    "account.offline": "Der Server ist nicht erreichbar. Du siehst den Fortschritt auf diesem Gerät.",
    "account.signOutHint": "Meldet dich auf dieser Seite in allen Apps ab.",
    "account.disabled": "Konten gibt es in diesem Build nicht. Dein Fortschritt bleibt in deinem Browser.",
    "account.close": "Schließen",

    "rules.title": "Hausordnung",
    "rules.intro":
        "Eine Spielhalle, ein Konto. Spiel ohne Anmeldung, oder melde dich hier einmal an und nimm deinen Fortschritt auf jedes Gerät mit.",
    "rules.file": "hausordnung.txt",
    "rules.1": "Werbefrei, und fast alles ist kostenlos. Pro ist ein freiwilliger Einmalkauf.",
    "rules.2": "Kein Konto nötig. Dein Fortschritt bleibt in deinem Browser.",
    "rules.3": "Ein freiwilliges Konto für alle Spiele, über Geräte hinweg synchron.",
    "rules.4": "Quelloffen: der ganze Code ist auf GitHub einsehbar.",
    "rules.repo": "Code ansehen",

    "footer.tagline": "Lerne Entwickler-Werkzeuge, indem du sie spielst.",
    "footer.nav": "Fußzeile",
    "footer.imprint": "Impressum",
    "legal.imprint.meta": "Impressum",
    "legal.privacy.meta": "Datenschutzerklärung",
    "legal.terms.meta": "Pro-Bedingungen",
    "footer.privacy": "Datenschutz",
    "footer.proTerms": "Pro-Bedingungen",
    "footer.source": "Quellcode",

    "update.title": "Neue Version verfügbar",
    "update.body": "Lade neu, um sie zu bekommen. Dein Fortschritt bleibt.",
    "update.reload": "Neu laden",
    "update.dismiss": "Später",

    "notFound.meta": "Seite nicht gefunden",
    "notFound.title": "Game over",
    "notFound.body": "Diese Seite gibt es nicht. Vielleicht ist es ein Spiel, das noch nicht im Automaten steckt.",
    "notFound.home": "Zurück in die Spielhalle",
    "nav.pro": "Pro",
    "nav.pro.tip": "Dev Mastery Pro",
    "nav.pro.owned": "Du hast Dev Mastery Pro. Danke dir!",

    "pro.page.meta": "Dev Mastery Pro",
    "pro.back": "Zurück, wo du warst",
    "pro.kicker": "Ein Kauf, jede App",
    "pro.title": "Dev Mastery Pro",
    "pro.lead":
        "Jedes Level in Git und SQL Mastery und die ersten Kurse jeder App bleiben kostenlos. Pro gibt dir einen KI-Tutor für die Momente, in denen du festhängst, öffnet die schwersten Kurse und bringt Skins in jede App. Einmal zahlen, kein Abo.",
    "pro.highlight.ai.title": "KI-Tutor",
    "pro.highlight.ai.body": "Tipps, Übungsrunden und Gespräche, in jeder App",
    "pro.highlight.courses.title": "10 Pro-Kurse",
    "pro.highlight.courses.body": "Der schwerste Kurs jeder App mit Prüfung, in Git dazu GitHub und Actions",
    "pro.highlight.skins.title": "5 Skins",
    "pro.highlight.skins.body": "Färben jede App um",
    "pro.highlight.badge.title": "Supporter-Abzeichen",
    "pro.highlight.badge.body": "Zeigt im Hub, dass du Dev Mastery unterstützt",
    "pro.buy.title": "Pro holen",
    "pro.ai.kicker": "Neu mit Pro",
    "pro.ai.title": "Ein Tutor, wenn du festhängst",
    "pro.ai.lead":
        "Der Tutor weiß, in welchem Level du bist und was du gerade probiert hast. Er gibt dir den nächsten kleinen Schritt, nie die fertige Lösung. Lösen tust du es also immer noch selbst.",
    "pro.ai.point.hint": "Ein Tipp passend zu deinem letzten Versuch",
    "pro.ai.point.explain": "Die Aufgabe noch mal anders erklärt",
    "pro.ai.point.plan": "Ein Übungsplan aus deinem Fortschritt, mit Links zu den passenden Leveln",
    "pro.ai.point.chat": "Chat auf jeder Seite, auch in Git und SQL Mastery. Du kannst tippen oder diktieren",
    "pro.ai.point.language": "Antworten in der Sprache, in der du fragst",
    "pro.ai.point.limit": "30 Fragen am Tag",
    "pro.ai.demo.label": "So sieht das aus (Beispiel)",
    "pro.ai.demo.listen": "So klingt das",
    "pro.ai.demo.pause": "Anhalten",
    "pro.ai.demo.voice": "Das ist die natürliche KI-Stimme, die mit Pro auf deinem Computer läuft.",
    "pro.ai.demo.you": "Du",
    "pro.ai.demo.tutor": "Tutor",
    "pro.ai.demo.question": "Ich hab git commit gemacht, aber da steht: nothing added to commit.",
    "pro.ai.demo.answer":
        "Git committet nur, was in der Staging-Area liegt. Schau mal mit git status, welche Dateien rot sind. Mit welchem Befehl kommen sie dorthin?",
    "pro.practice.title": "Mit dem Tutor üben",
    "pro.practice.lead": "Alles hier ist in Pro enthalten und funktioniert in jeder App.",
    "pro.practice.round.title": "Übungsrunden",
    "pro.practice.round.body":
        "Fünf Fragen zu deinem Level oder zu dem, was dir schwergefallen ist. Was falsch war, kommt nach einem, drei und sieben Tagen wieder.",
    "pro.practice.interview.title": "Vorstellungsgespräch",
    "pro.practice.interview.body":
        "Fünf Fragen, wie sie im echten Gespräch kommen. Danach sagt dir der Tutor, was gut war und was du noch üben solltest.",
    "pro.practice.teach.title": "Du erklärst, der Tutor prüft",
    "pro.practice.teach.body": "Erklär ein Thema in deinen eigenen Worten. Der Tutor fragt nach, wo etwas fehlt.",
    "pro.practice.code.title": "Dein eigener Code",
    "pro.practice.code.body":
        "Füg Code oder eine Fehlermeldung aus deinem Projekt ein. Der Tutor erklärt dir, woran es liegt.",
    "pro.practice.talk.title": "Sprechen",
    "pro.practice.talk.body":
        "Frag laut, hör dir die Antwort an, frag weiter. Der Tutor hört nach jeder Antwort wieder zu, auch im Vorstellungsgespräch.",
    "pro.practice.voice.title": "Natürliche Stimme",
    "pro.practice.voice.body":
        "Eine KI-Stimme in 31 Sprachen, die auf deinem Computer läuft. Einmal 160 MB laden, danach bleibt sie im Browser.",
    "pro.courses.title": "Pro-Kurse in zehn Apps",
    "pro.courses.note": "Die ersten Level jedes Pro-Kurses bleiben frei, du kannst sie also erst ausprobieren.",
    "pro.app.git": "GitHub und Actions ab Lektion 4",
    "pro.app.terminal": "Prozesse und Skripte ab Level 4, mit Prüfung",
    "pro.app.python": "Python Pro ab Level 4, mit Prüfung",
    "pro.app.rust": "Systems-Rust ab Level 3, mit Prüfung",
    "pro.app.agentic": "MCP, Skills und Orchestrierung ab Level 4, mit Prüfung",
    "pro.app.frontend": "Modernes CSS ab Level 4 mit Prüfung, dazu die CSS-Battles 7 bis 12",
    "pro.app.api": "Webhooks, GraphQL und der Browser ab Level 4, mit Prüfung",
    "pro.app.math": "Mathe im Studium ab Level 3, mit Prüfung",
    "pro.app.robotics": "Regelung, Dynamik und Planung ab Level 4, mit Prüfung",
    "pro.app.network": "Dienste und Sicherheit ab Level 4, mit Prüfung",
    "pro.skins.title": "Skins für jede App",
    "pro.skins.lead": "Probier sie gleich hier aus. Mit Pro bleibt dein Skin, in jeder App.",
    "pro.free.title": "Bleibt kostenlos",
    "pro.free.git": "Git Mastery und SQL Mastery, jedes Level",
    "pro.free.courses": "Die Einsteiger- und Fortgeschrittenen-Kurse in jeder App, mit Prüfungen und Zertifikaten",
    "pro.free.account": "Dein Konto, der Fortschritts-Sync und die Bestenlisten",
    "pro.plus.title": "Mit Pro dazu",
    "pro.plus.ai": "Der KI-Tutor in jeder App, mit Übungsrunden, Vorstellungsgespräch und Sprechen",
    "pro.plus.courses": "Der Pro-Kurs jeder App, mit Prüfung und Zertifikat",
    "pro.plus.certificates": "Für jedes Zertifikat eine öffentliche Seite, zum Teilen oder für LinkedIn",
    "pro.plus.presets": "Agenten-Presets: die ganze Bibliothek und der Bündel-Generator in Agentic Mastery",
    "pro.plus.skins": "Fünf Skins und das Supporter-Abzeichen",
    "pro.plus.perks": "Die Supporter-Extras in Git und SQL Mastery: der Barista-Look, der Kaffee-Befehl und der Rest",
    "pro.faq.title": "Kurz gefragt",
    "pro.faq.once.q": "Ist das ein Abo?",
    "pro.faq.once.a": "Nein. Du zahlst einmal und behältst Pro, auf jedem Gerät, auf dem du angemeldet bist.",
    "pro.faq.refund.q": "Und wenn es nichts für mich ist?",
    "pro.faq.refund.a":
        "Schreib innerhalb von 14 Tagen an {email}, dann bekommst du den vollen Preis zurück, ohne Begründung.",
    "pro.faq.try.q": "Kann ich den Tutor vorher testen?",
    "pro.faq.try.a": "Ja. Mit einem kostenlosen Konto beantwortet er dir zwei Fragen.",
    "pro.faq.voice.q": "Läuft die natürliche Stimme auch auf dem Handy?",
    "pro.faq.voice.a":
        "Nein, sie braucht einen Computer mit etwas Leistung. Auf dem Handy liest die beste Stimme vor, die dein Gerät hat. Alles andere geht dort genauso.",
    "pro.faq.pay.q": "Wie bezahle ich?",
    "pro.faq.pay.a": "Der Kauf läuft über Link, den Bezahldienst von Stripe. Deine Kartendaten sehen wir nie.",
    "pro.faq.free.q": "Bleibt Git Mastery kostenlos?",
    "pro.faq.free.a":
        "Ja. Alle Git- und SQL-Level bleiben frei. Pro sind dort nur der Zusatzkurs GitHub und Actions ab Lektion 4, der Tutor und die Skins.",
    "pro.cta.title": "Bereit?",
    "pro.cta.body":
        "Mit Pro bekommst du den Tutor und die schwersten Kurse, und du hilfst, dass hier neue Apps und Level entstehen.",
    "pro.cta.button": "Pro holen",
    "pro.help": "Fragen zu einem Kauf? Schreib an {email}.",
    "pro.legal": "Für den Kauf gelten die {terms}. Wie wir mit Daten umgehen: {privacy}.",
};
