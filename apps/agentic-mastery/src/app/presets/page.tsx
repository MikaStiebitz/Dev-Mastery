import type { Metadata } from "next";

import { PresetsPage } from "~/components/presets/PresetsPage";
import { PageTitle } from "~/contexts/LanguageContext";

export const metadata: Metadata = {
    title: "Presets for coding agents: CLAUDE.md, AGENTS.md, skills, hooks, MCP · Agentic Mastery",
    description:
        "Ready-made project rules, skills, subagents, hooks, permissions and MCP configs for Claude Code, Codex, Cursor and GitHub Copilot, each with the reason it looks that way.",
};

export default function PresetsRoute() {
    return (
        <>
            <PageTitle id="presets.title" />
            <PresetsPage />
        </>
    );
}
