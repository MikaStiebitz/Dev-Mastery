import type { CheatEntry } from "../types";

/** Dates and times. SQLite stores them as text (`2026-03-02`) and has functions to work with them. */
export const DATES: CheatEntry[] = [
    {
        id: "date-now",
        category: "dates",
        name: "DATE('now')",
        title: { en: "Today and now", de: "Heute und jetzt" },
        summary: {
            en: "The current date, time or both, in UTC.",
            de: "Das aktuelle Datum, die Uhrzeit oder beides, in UTC.",
        },
        syntax: "DATE('now')\nTIME('now')\nDATETIME('now')\nCURRENT_DATE  CURRENT_TIMESTAMP",
        explain: {
            en: "SQLite has no date type: dates are text like `2026-03-02` or `2026-03-02 09:30:00`. In that form they sort and compare correctly as text. `'now'` is UTC; `DATETIME('now', 'localtime')` gives your local time.",
            de: "SQLite hat keinen Datumstyp: Daten sind Text wie `2026-03-02` oder `2026-03-02 09:30:00`. In dieser Form lassen sie sich als Text richtig sortieren und vergleichen. `'now'` ist UTC; `DATETIME('now', 'localtime')` liefert deine Ortszeit.",
        },
        tip: {
            en: 'In SQL Mastery the clock is stopped at Monday 2 March 2026, 09:30 UTC, so "the last 30 days" always means the same rows.',
            de: "In SQL Mastery steht die Uhr auf Montag, 2. März 2026, 09:30 UTC. So meint „die letzten 30 Tage“ immer dieselben Zeilen.",
        },
        example:
            "SELECT DATE('now') AS today,\n       TIME('now') AS time,\n       DATETIME('now') AS now,\n       CURRENT_TIMESTAMP AS also_now;",
        related: ["date-modifiers", "date-compare"],
        terms: ["heute", "jetzt", "today", "now", "getdate", "sysdate", "current_date", "datum", "uhrzeit"],
    },
    {
        id: "date-modifiers",
        category: "dates",
        name: "DATE(…, '+7 days')",
        title: { en: "Calculate with dates", de: "Mit Daten rechnen" },
        summary: {
            en: "Modifiers move a date: `'+7 days'`, `'-1 month'`, `'start of month'`.",
            de: "Modifikatoren verschieben ein Datum: `'+7 days'`, `'-1 month'`, `'start of month'`.",
        },
        syntax: "DATE({date}, '+{n} days')\nDATE({date}, 'start of month', '+1 month', '-1 day')\nDATE({date}, 'weekday 1')",
        explain: {
            en: "Several modifiers apply from left to right. `'start of month', '+1 month', '-1 day'` is the last day of the month. `'weekday 1'` moves forward to the next Monday, or stays put if the date is one already (0 is Sunday). Units: `days`, `months`, `years`, `hours`, `minutes`, `seconds`.",
            de: "Mehrere Modifikatoren wirken von links nach rechts. `'start of month', '+1 month', '-1 day'` ist der Monatsletzte. `'weekday 1'` springt vor zum nächsten Montag oder bleibt stehen, wenn das Datum schon einer ist (0 ist Sonntag). Einheiten: `days`, `months`, `years`, `hours`, `minutes`, `seconds`.",
        },
        example:
            "SELECT id, ordered_at,\n       DATE(ordered_at, '+14 days') AS pay_by,\n       DATE(ordered_at, 'start of month') AS month_start,\n       DATE(ordered_at, 'start of month', '+1 month', '-1 day') AS month_end\nFROM orders\nLIMIT 5;",
        related: ["date-now", "strftime", "julianday"],
        terms: ["addieren", "add", "dateadd", "interval", "plus tage", "monatsende", "end of month", "nächster montag"],
    },
    {
        id: "strftime",
        category: "dates",
        name: "STRFTIME()",
        title: { en: "Parts of a date", de: "Teile eines Datums" },
        summary: {
            en: "Takes year, month, weekday and more out of a date: `%Y`, `%m`, `%d`, `%w`.",
            de: "Holt Jahr, Monat, Wochentag und mehr aus einem Datum: `%Y`, `%m`, `%d`, `%w`.",
        },
        syntax: "STRFTIME('%Y-%m', {date})\nSTRFTIME('%w', {date})",
        explain: {
            en: "`%Y` year, `%m` month, `%d` day, `%H:%M` time, `%w` weekday (0 = Sunday), `%W` week of the year, `%j` day of the year. The result is text, so wrap it in `CAST(… AS INTEGER)` to calculate. `GROUP BY STRFTIME('%Y-%m', …)` gives one row per month.",
            de: "`%Y` Jahr, `%m` Monat, `%d` Tag, `%H:%M` Uhrzeit, `%w` Wochentag (0 = Sonntag), `%W` Kalenderwoche, `%j` Tag im Jahr. Das Ergebnis ist Text, zum Rechnen also in `CAST(… AS INTEGER)` packen. `GROUP BY STRFTIME('%Y-%m', …)` liefert eine Zeile pro Monat.",
        },
        example:
            "SELECT STRFTIME('%Y-%m', ordered_at) AS month,\n       COUNT(*) AS orders\nFROM orders\nGROUP BY month\nORDER BY month;",
        related: ["pivot", "date-modifiers", "substr"],
        terms: [
            "jahr",
            "monat",
            "tag",
            "wochentag",
            "year",
            "month",
            "extract",
            "datepart",
            "date_format",
            "kalenderwoche",
        ],
    },
    {
        id: "julianday",
        category: "dates",
        name: "JULIANDAY()",
        title: { en: "Days between two dates", de: "Tage zwischen zwei Daten" },
        summary: {
            en: "Subtract two `JULIANDAY` values to get the days in between.",
            de: "Zieh zwei `JULIANDAY`-Werte voneinander ab, und du hast die Tage dazwischen.",
        },
        syntax: "JULIANDAY({date2}) - JULIANDAY({date})",
        explain: {
            en: "`JULIANDAY` turns a date into a day number, so differences are plain subtraction. The result is a decimal (times count as fractions of a day); wrap it in `CAST(… AS INTEGER)` for whole days.",
            de: "`JULIANDAY` macht aus einem Datum eine Tageszahl, Differenzen sind dann einfaches Abziehen. Das Ergebnis ist eine Kommazahl (Uhrzeiten zählen als Bruchteil eines Tages); `CAST(… AS INTEGER)` macht ganze Tage daraus.",
        },
        example:
            "SELECT name, joined,\n       CAST(JULIANDAY('now') - JULIANDAY(joined) AS INTEGER) AS days_as_customer\nFROM customers\nORDER BY days_as_customer DESC;",
        related: ["lag-lead", "unixepoch"],
        terms: ["datediff", "differenz", "tage zwischen", "days between", "dauer", "alter", "age"],
    },
    {
        id: "unixepoch",
        category: "dates",
        name: "UNIXEPOCH()",
        title: { en: "Seconds since 1970", de: "Sekunden seit 1970" },
        summary: {
            en: "Converts between dates and Unix timestamps.",
            de: "Rechnet zwischen Datum und Unix-Zeitstempel um.",
        },
        syntax: "UNIXEPOCH({date})\nDATETIME({seconds}, 'unixepoch')",
        explain: {
            en: "Many apps store times as seconds since 1 January 1970. `UNIXEPOCH` turns a date into such a number, `DATETIME(…, 'unixepoch')` turns it back into readable text.",
            de: "Viele Apps speichern Zeiten als Sekunden seit dem 1. Januar 1970. `UNIXEPOCH` macht aus einem Datum so eine Zahl, `DATETIME(…, 'unixepoch')` daraus wieder lesbaren Text.",
        },
        example:
            "SELECT ordered_at,\n       UNIXEPOCH(ordered_at) AS seconds,\n       DATETIME(UNIXEPOCH(ordered_at) + 3600, 'unixepoch') AS one_hour_later\nFROM orders\nLIMIT 3;",
        related: ["julianday", "date-now"],
        terms: ["timestamp", "zeitstempel", "epoch", "unix", "sekunden", "from_unixtime"],
    },
    {
        id: "date-compare",
        category: "dates",
        name: "WHERE date >= DATE('now', …)",
        title: { en: "Filter by time span", de: "Nach Zeitraum filtern" },
        summary: {
            en: "Compare dates as text: the last 30 days, one month, one year.",
            de: "Daten als Text vergleichen: die letzten 30 Tage, ein Monat, ein Jahr.",
        },
        syntax: "WHERE {date} >= DATE('now', '-30 days')\nWHERE {date} >= '{from}' AND {date} < '{to}'",
        explain: {
            en: "Because `YYYY-MM-DD` sorts like the calendar, `>=` and `<` work directly on the text. For a whole month take the first of the month and `<` the first of the next month; that also works with times.",
            de: "Weil `YYYY-MM-DD` wie der Kalender sortiert, funktionieren `>=` und `<` direkt auf dem Text. Für einen ganzen Monat nimm den Ersten des Monats und `<` den Ersten des nächsten; das klappt auch mit Uhrzeiten.",
        },
        tip: {
            en: "`DATE('now', '-1 month')` and `'-30 days'` are not the same: one month back from 2 March is 2 February, 30 days back is 31 January.",
            de: "`DATE('now', '-1 month')` und `'-30 days'` sind nicht gleich: Ein Monat zurück vom 2. März ist der 2. Februar, 30 Tage zurück der 31. Januar.",
        },
        example:
            "SELECT id, ordered_at, status\nFROM orders\nWHERE ordered_at >= DATE('now', '-30 days')\nORDER BY ordered_at;",
        related: ["between", "date-modifiers", "comparison"],
        terms: ["zeitraum", "letzte 30 tage", "last 30 days", "zeitspanne", "date range", "monat filtern"],
    },
];
