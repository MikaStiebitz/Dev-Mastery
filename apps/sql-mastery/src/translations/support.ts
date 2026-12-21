/**
 * Asking for support and thanking the people who give it: the ask on the home page and under a
 * solved level, the sponsor dialog, the supporter perks and the code field. `{count}` and `{name}`
 * are filled in by the components; backticks mark code. Keys start with `support.` so they never
 * clash with another feature's.
 */

const en = {
    "support.nav": "Support",
    "support.nav.supporter": "Supporter, thank you!",
    "support.footer": "Support the project",
    "support.dialog.close": "Close",

    // The sponsor dialog
    "support.title": "Keep SQL Mastery free",
    "support.lead": "No ads, no paywall. Sponsors pay the bills that keep it that way.",
    "support.hosting": "Keeps the domain and the servers online",
    "support.development": "Funds new levels and fixes",
    "support.openSource": "Keeps every line readable on GitHub",
    "support.github": "Sponsor on GitHub",
    "support.coffee": "Buy me a coffee",
    "support.note": "Entirely optional. Learning stays free either way.",

    // The firm ask: a dialog on the home page
    "support.nudge.title": "Enjoying SQL Mastery?",
    "support.nudge.body.early":
        "You have solved {count} levels, with no ads and no paywall. The domain and the servers still cost money, and one developer carries them. Sponsoring is what keeps SQL Mastery free.",
    "support.nudge.body.late":
        "{count} levels solved, impressive! To keep SQL Mastery free for everyone, the domain, the servers and new levels need backing. One coffee a month already helps.",
    "support.nudge.later": "Remind me later",
    "support.nudge.already": "I already support it",
    "support.nudge.note": "Keep learning either way: SQL Mastery stays completely free, with or without sponsoring.",

    // The small ask under a solved level
    "support.card.title": "SQL Mastery stays free only with sponsors",
    "support.card.body":
        "Domain, servers and new levels are paid for by sponsoring alone. One coffee a month is enough.",

    // What a supporter gets
    "support.perks.title": "Your thank-you",
    "support.perks.note": "Purely cosmetic: everyone learns the same, nothing is locked behind a sponsorship.",
    "support.perk.theme": "The Barista look, a coffee-brown colour scheme (switch it on in the shop)",
    "support.perk.command": "A secret console command: `.coffee`",
    "support.perk.badge": "A filled heart in the top bar, and the reminders stop",

    // The code field
    "support.redeem.toggle": "I have a supporter code",
    "support.redeem.label": "Supporter code",
    "support.redeem.submit": "Redeem",
    "support.redeem.checking": "Checking…",
    "support.redeem.hint": "You get the code in the thank-you message after you sponsor. It works in Git Mastery too.",
    "support.redeem.error.invalid": "That code is not right. Paste it whole, without spaces at the ends.",
    "support.redeem.error.unsupported":
        "This code is newer than this version of the app. Reload the page and try again.",
    "support.redeem.error.storage": "Your browser does not let this page save anything (private mode?).",

    // What a supporter sees in the dialog
    "support.thanks.title": "Thank you!",
    "support.thanks.title.named": "Thank you, {name}!",
    "support.thanks.lead": "You keep SQL Mastery free for everyone. This is yours:",
    "support.thanks.more": "Want to give more?",
    "support.thanks.forget": "Sign out as a supporter on this device",

    // The Barista look in the shop
    "support.barista.name": "Barista",
    "support.barista.text": "Espresso brown with a crema signature. A thank-you for supporters.",
    "support.barista.on": "On",
    "support.barista.off": "Off",

    // The secret console command
    "support.coffee.supporter": "A coffee for you. Thank you for keeping SQL Mastery free!",
    "support.coffee.guest":
        "The cup is empty. Supporters get a coffee here, and sponsoring is what keeps this place running: heart icon, top right.",
    "support.coffee.joke1": "SELECT coffee FROM desk WHERE cold = 0;  -- 0 rows",
    "support.coffee.joke2": "NULL is not zero, and decaf is not coffee.",
    "support.coffee.joke3": "A DELETE without WHERE is how you meet the real Monday.",
} as const;

const de: Record<keyof typeof en, string> = {
    "support.nav": "Unterstützen",
    "support.nav.supporter": "Unterstützer, danke!",
    "support.footer": "Das Projekt unterstützen",
    "support.dialog.close": "Schließen",

    "support.title": "SQL Mastery kostenlos halten",
    "support.lead": "Keine Werbung, keine Bezahlschranke. Sponsoren zahlen die Rechnungen, die das möglich machen.",
    "support.hosting": "Hält Domain und Server online",
    "support.development": "Bezahlt neue Level und Fehlerkorrekturen",
    "support.openSource": "Hält jede Zeile auf GitHub einsehbar",
    "support.github": "Auf GitHub unterstützen",
    "support.coffee": "Spendier mir einen Kaffee",
    "support.note": "Ganz freiwillig. Lernen bleibt in jedem Fall kostenlos.",

    "support.nudge.title": "Gefällt dir SQL Mastery?",
    "support.nudge.body.early":
        "Du hast schon {count} Level gelöst, ohne Werbung und ohne Bezahlschranke. Domain und Server kosten trotzdem Geld, und ein einzelner Entwickler trägt sie. Mit einer Unterstützung bleibt SQL Mastery kostenlos.",
    "support.nudge.body.late":
        "{count} Level gelöst, stark! Damit SQL Mastery für alle kostenlos bleibt, brauchen Domain, Server und neue Level Rückendeckung. Ein Kaffee im Monat hilft schon.",
    "support.nudge.later": "Später erinnern",
    "support.nudge.already": "Ich unterstütze schon",
    "support.nudge.note": "Lern ruhig weiter: SQL Mastery bleibt komplett kostenlos, mit oder ohne Unterstützung.",

    "support.card.title": "SQL Mastery bleibt nur mit Sponsoren kostenlos",
    "support.card.body": "Domain, Server und neue Level bezahlt allein die Unterstützung. Ein Kaffee im Monat reicht.",

    "support.perks.title": "Dein Dankeschön",
    "support.perks.note": "Rein kosmetisch: Alle lernen dasselbe, nichts ist hinter einer Unterstützung versperrt.",
    "support.perk.theme": "Der Barista-Look, ein kaffeebraunes Farbschema (im Shop einschalten)",
    "support.perk.command": "Ein geheimer Konsolenbefehl: `.coffee`",
    "support.perk.badge": "Ein gefülltes Herz in der Leiste, und die Erinnerungen hören auf",

    "support.redeem.toggle": "Ich habe einen Unterstützer-Code",
    "support.redeem.label": "Unterstützer-Code",
    "support.redeem.submit": "Einlösen",
    "support.redeem.checking": "Prüfe …",
    "support.redeem.hint":
        "Den Code bekommst du in der Dankesnachricht nach der Unterstützung. Er gilt auch in Git Mastery.",
    "support.redeem.error.invalid": "Der Code stimmt nicht. Füge ihn vollständig ein, ohne Leerzeichen am Rand.",
    "support.redeem.error.unsupported":
        "Dieser Code ist neuer als diese Version der App. Lade die Seite neu und versuch es noch einmal.",
    "support.redeem.error.storage": "Dein Browser erlaubt dieser Seite nicht zu speichern (privater Modus?).",

    "support.thanks.title": "Danke!",
    "support.thanks.title.named": "Danke, {name}!",
    "support.thanks.lead": "Du hältst SQL Mastery für alle kostenlos. Das hier gehört dir:",
    "support.thanks.more": "Du willst mehr geben?",
    "support.thanks.forget": "Auf diesem Gerät als Unterstützer abmelden",

    "support.barista.name": "Barista",
    "support.barista.text": "Espressobraun mit Crema als Signaturfarbe. Ein Dankeschön für Unterstützer.",
    "support.barista.on": "An",
    "support.barista.off": "Aus",

    "support.coffee.supporter": "Ein Kaffee für dich. Danke, dass du SQL Mastery kostenlos hältst!",
    "support.coffee.guest":
        "Die Tasse ist leer. Unterstützer bekommen hier einen Kaffee, und die Unterstützung hält diesen Laden am Laufen: Herz-Symbol, oben rechts.",
    "support.coffee.joke1": "SELECT kaffee FROM schreibtisch WHERE kalt = 0;  -- 0 Zeilen",
    "support.coffee.joke2": "NULL ist nicht null, und Entkoffeiniert ist kein Kaffee.",
    "support.coffee.joke3": "Ein DELETE ohne WHERE ist, wie man den echten Montag kennenlernt.",
};

export const supportStrings = { en, de };
