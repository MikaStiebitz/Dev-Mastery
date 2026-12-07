/**
 * UI strings of the seasonal events: the banner, the double coins and the limited themes. en.ts and
 * de.ts spread them in, so `TranslationKey` covers them like any other key.
 *
 * Placeholders: {end} and {date} are dates already formatted for the language, {time} an amount of
 * time with its unit ("29 days"), {event} an event name from this file, {item} a theme name, {age}
 * a number of years, {coins} a number.
 */

const en = {
    "season.codd-week.name": "Codd Week",
    "season.codd-week.pitch":
        "{age} years ago this June, Edgar F. Codd described tables that relate to each other. Every coin you earn pays double until {end}.",
    "season.back-to-schema.name": "Back to Schema",
    "season.back-to-schema.pitch":
        "School is starting, a good time to start a schema of your own. Every coin you earn pays double until {end}.",
    "season.year-end-close.name": "Year-End Close",
    "season.year-end-close.pitch": "Books closed, transactions committed. Every coin you earn pays double until {end}.",

    "season.timeLeft": "{time} left",
    "season.doubleCoins": "Double coins",
    "season.doubleCoinsDetail":
        "Levels you finish for the first time during the event pay 2× coins. Your XP stays as it is.",
    "season.shopCta": "{theme} in the shop",
    "season.limited": "Limited",
    "season.onSaleUntil": "On sale until {date}",
    "season.keepsForever": "Buy it once and it is yours for good.",
    "season.returnsOn": "Back on {date}",
    "season.heading": "Seasonal themes",
    "season.note": "Each one is sold only during its event. Buy it once and it stays yours.",
    "season.marker": "{event}: coins count double",
    "season.rail": "{event} runs from {start} to {end}. {time} left.",
    "season.use": "Use",
    "season.inUse": "In use",
    "season.closed": "This theme is not on sale right now.",

    "shop.item.relation.name": "Relation",
    "shop.item.relation.text": "Graphite with a rose signature. Codd Week.",
    "shop.item.blueprint.name": "Blueprint",
    "shop.item.blueprint.text": "Blueprint blue with white lines, like a schema on a drafting table. Back to Schema.",
    "shop.item.ledger.name": "Ledger",
    "shop.item.ledger.text": "Bottle green with cream ink and brass, like a ledger. Year-End Close.",
} as const;

const de: Record<keyof typeof en, string> = {
    "season.codd-week.name": "Codd-Woche",
    "season.codd-week.pitch":
        "Im Juni vor {age} Jahren beschrieb Edgar F. Codd Tabellen, die sich aufeinander beziehen. Bis {end} zählt jede Münze doppelt.",
    "season.back-to-schema.name": "Zurück zum Schema",
    "season.back-to-schema.pitch":
        "Die Schule fängt an, ein guter Zeitpunkt für ein eigenes Schema. Bis {end} zählt jede Münze doppelt.",
    "season.year-end-close.name": "Jahresabschluss",
    "season.year-end-close.pitch": "Bücher zu, Transaktionen committed. Bis {end} zählt jede Münze doppelt.",

    "season.timeLeft": "noch {time}",
    "season.doubleCoins": "Doppelte Münzen",
    "season.doubleCoinsDetail":
        "Level, die du während des Events zum ersten Mal schaffst, zahlen 2× Münzen. Deine XP bleiben, wie sie sind.",
    "season.shopCta": "{theme} im Shop",
    "season.limited": "Limitiert",
    "season.onSaleUntil": "Im Angebot bis {date}",
    "season.keepsForever": "Einmal kaufen, für immer behalten.",
    "season.returnsOn": "Wieder ab {date}",
    "season.heading": "Saison-Looks",
    "season.note": "Jeder wird nur während seines Events verkauft. Einmal gekauft, bleibt er deiner.",
    "season.marker": "{event}: Münzen zählen doppelt",
    "season.rail": "{event} läuft vom {start} bis {end}. Noch {time}.",
    "season.use": "Benutzen",
    "season.inUse": "In Benutzung",
    "season.closed": "Dieser Look ist gerade nicht im Angebot.",

    "shop.item.relation.name": "Relation",
    "shop.item.relation.text": "Graphit mit rosa Signalfarbe. Codd-Woche.",
    "shop.item.blueprint.name": "Bauplan",
    "shop.item.blueprint.text":
        "Blaupausen-Blau mit weißen Linien, wie ein Schema auf dem Zeichentisch. Zurück zum Schema.",
    "shop.item.ledger.name": "Hauptbuch",
    "shop.item.ledger.text": "Flaschengrün mit cremefarbener Tinte und Messing, wie ein Hauptbuch. Jahresabschluss.",
};

export const seasonalStrings = { en, de };
