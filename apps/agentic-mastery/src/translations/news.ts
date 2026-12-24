/** The news page (/news/) and its teaser on the home page. The items themselves come from the Worker. */

export const newsEn = {
    "nav.news": "News",
    "news.kicker": "News",
    "news.title": "What's new around coding agents",
    "news.lead":
        "Releases and announcements from first-party sources, checked through the day. The two sentences are written by an AI model and can be wrong: the link is what counts.",
    "news.rss": "RSS",
    "news.week": "Worth knowing this week",
    "news.all": "Everything, newest first",
    "news.auto": "Summarised automatically.",
    "news.course": "Related course:",
    "news.empty": "No news yet. Check back tomorrow.",
    "news.offline": "The news feed cannot be reached right now.",
    "news.loading": "Loading the news …",
    "news.sources": "Sources: {sources}. Each title and link belongs to its publisher.",
    "news.external": "(opens in a new tab)",
    "news.reading": "Read it yourself",
    "home.news.title": "Just happened",
    "home.news.button": "All news",
} as const;

export const newsDe: Record<keyof typeof newsEn, string> = {
    "nav.news": "News",
    "news.kicker": "News",
    "news.title": "Was sich bei Coding-Agenten tut",
    "news.lead":
        "Releases und Ankündigungen aus Quellen der Anbieter selbst, über den Tag verteilt geprüft. Die zwei Sätze schreibt ein KI-Modell und kann sich irren: Es zählt der Link.",
    "news.rss": "RSS",
    "news.week": "Diese Woche wichtig",
    "news.all": "Alles, Neuestes zuerst",
    "news.auto": "Automatisch zusammengefasst.",
    "news.course": "Passender Kurs:",
    "news.empty": "Noch keine Neuigkeiten. Schau morgen wieder rein.",
    "news.offline": "Der News-Feed ist gerade nicht erreichbar.",
    "news.loading": "Neuigkeiten werden geladen …",
    "news.sources": "Quellen: {sources}. Titel und Link gehören dem jeweiligen Anbieter.",
    "news.external": "(öffnet in neuem Tab)",
    "news.reading": "Selbst nachlesen",
    "home.news.title": "Gerade passiert",
    "home.news.button": "Alle News",
};
