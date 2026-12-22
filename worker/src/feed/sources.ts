/**
 * Where the feed reads from. Only official interfaces: a publisher's own RSS feed, or GitHub's
 * releases API (github.com's Atom pages are closed to robots). Nothing is scraped; a source without a
 * feed is left out. All of them are first-party, so a relevant item goes live without review.
 */
export type FeedSource = { id: string; name: string } & (
    | { kind: "rss"; url: string }
    | { kind: "github"; repo: string }
);

export const FEED_SOURCES: readonly FeedSource[] = [
    { id: "claude-code", name: "Claude Code", kind: "github", repo: "anthropics/claude-code" },
    { id: "codex", name: "Codex", kind: "github", repo: "openai/codex" },
    { id: "gemini-cli", name: "Gemini CLI", kind: "github", repo: "google-gemini/gemini-cli" },
    { id: "mcp-spec", name: "MCP specification", kind: "github", repo: "modelcontextprotocol/modelcontextprotocol" },
    { id: "playwright-mcp", name: "Playwright MCP", kind: "github", repo: "microsoft/playwright-mcp" },
    { id: "github-mcp", name: "GitHub MCP server", kind: "github", repo: "github/github-mcp-server" },
    { id: "mcp-blog", name: "MCP blog", kind: "rss", url: "https://blog.modelcontextprotocol.io/index.xml" },
    { id: "github-changelog", name: "GitHub Changelog", kind: "rss", url: "https://github.blog/changelog/feed/" },
    { id: "openai", name: "OpenAI News", kind: "rss", url: "https://openai.com/news/rss.xml" },
    {
        id: "cloudflare",
        name: "Cloudflare Changelog",
        kind: "rss",
        url: "https://developers.cloudflare.com/changelog/rss/developer-platform.xml",
    },
];
