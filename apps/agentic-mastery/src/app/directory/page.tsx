import type { Metadata } from "next";

import { DirectoryPage } from "~/components/directory/DirectoryPage";
import { PageTitle } from "~/contexts/LanguageContext";

export const metadata: Metadata = {
    title: "Directory: coding agents, MCP servers, skills and plugins · Agentic Mastery",
    description:
        "Popular coding agents, MCP servers, Agent Skills and Claude Code plugins: what each one is for, with links to the official sources. Updated December 2026.",
};

export default function DirectoryRoute() {
    return (
        <>
            <PageTitle id="directory.title" />
            <DirectoryPage />
        </>
    );
}
