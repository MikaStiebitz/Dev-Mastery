import type { Metadata } from "next";

import { NewsPage } from "~/components/news/NewsPage";
import { PageTitle } from "~/contexts/LanguageContext";

export const metadata: Metadata = {
    title: "News: coding agents and MCP · Agentic Mastery",
    description:
        "Releases and announcements around Claude Code, Codex, Gemini CLI, Copilot and MCP, each with a short summary and the link to the source.",
};

export default function NewsRoute() {
    return (
        <>
            <PageTitle id="news.title" />
            <NewsPage />
        </>
    );
}
