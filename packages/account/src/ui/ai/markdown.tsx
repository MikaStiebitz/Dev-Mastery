import { Fragment, type ReactNode } from "react";

/* ---------- A small, safe Markdown: code, bold, lists, paragraphs. No HTML is ever injected. ---------- */

const SAFE_PATH = /^\/(?!\/)[\w\-./?=&%#]*$/;

/**
 * The path a tutor link may open, or null. Only links into this site: the tutor is told to use the level
 * links it was given, and anything else stays plain text, so an answer never sends a learner somewhere
 * unknown. The model sometimes writes those links out in full (`https://devmastery.org/python/levels/…`),
 * so a full address on this site or on devmastery.org is cut back to its path. Exported for tests.
 */
export function tutorLinkPath(href: string, origin?: string): string | null {
    if (SAFE_PATH.test(href)) return href;
    let url: URL;
    try {
        url = new URL(href);
    } catch {
        return null;
    }
    const host = url.hostname.replace(/^www\./, "");
    const here = origin ? new URL(origin).hostname.replace(/^www\./, "") : null;
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (host !== "devmastery.org" && host !== here) return null;
    const path = `${url.pathname}${url.search}${url.hash}`;
    return SAFE_PATH.test(path) ? path : null;
}

function inline(text: string, key: string): ReactNode[] {
    const out: ReactNode[] = [];
    const pattern = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]\n]+\]\([^)\s]+\))/g;
    let last = 0;
    let match: RegExpExecArray | null;
    let i = 0;
    while ((match = pattern.exec(text))) {
        if (match.index > last) out.push(text.slice(last, match.index));
        const token = match[0];
        if (token.startsWith("[")) {
            const split = token.indexOf("](");
            const label = token.slice(1, split);
            const href = tutorLinkPath(
                token.slice(split + 2, -1),
                typeof window === "undefined" ? undefined : window.location.origin,
            );
            out.push(
                href ? (
                    <a
                        key={`${key}-${i}`}
                        href={href}
                        className="text-gm-cyan decoration-gm-cyan/50 font-semibold underline underline-offset-2 hover:decoration-2">
                        {label}
                    </a>
                ) : (
                    label
                ),
            );
        } else if (token.startsWith("`")) {
            out.push(
                <code
                    key={`${key}-${i}`}
                    dir="ltr"
                    className="bg-gm-void text-gm-cyan rounded px-1 py-0.5 font-mono text-[0.85em]">
                    {token.slice(1, -1)}
                </code>,
            );
        } else {
            out.push(
                <strong key={`${key}-${i}`} className="text-gm-ink font-semibold">
                    {/* The model likes to bold its links: `**[Variables](/python/levels/variables/)**`. */}
                    {inline(token.slice(2, -2), `${key}-${i}`)}
                </strong>,
            );
        }
        last = match.index + token.length;
        i += 1;
    }
    if (last < text.length) out.push(text.slice(last));
    return out;
}

export function AiMarkdown({ text }: { text: string }) {
    const blocks: ReactNode[] = [];
    const parts = text.split(/```[a-zA-Z0-9-]*\n?/);
    parts.forEach((part, index) => {
        if (index % 2 === 1) {
            blocks.push(
                <pre
                    key={`c${index}`}
                    dir="ltr"
                    className="gm-inset gm-scroll overflow-x-auto px-3 py-2 font-mono text-xs leading-relaxed">
                    {part.replace(/\n$/, "")}
                </pre>,
            );
            return;
        }
        const lines = part.split("\n");
        let list: { ordered: boolean; items: string[] } | null = null;
        let paragraph: string[] = [];
        const flushParagraph = () => {
            if (paragraph.length) {
                const key = `p${index}-${blocks.length}`;
                blocks.push(
                    <p key={key}>
                        {paragraph.map((line, n) => (
                            <Fragment key={n}>
                                {n > 0 && <br />}
                                {inline(line, `${key}-${n}`)}
                            </Fragment>
                        ))}
                    </p>,
                );
                paragraph = [];
            }
        };
        const flushList = () => {
            if (list) {
                const key = `l${index}-${blocks.length}`;
                const items = list.items.map((item, n) => <li key={n}>{inline(item, `${key}-${n}`)}</li>);
                blocks.push(
                    list.ordered ? (
                        <ol key={key} className="list-decimal space-y-1 ps-5">
                            {items}
                        </ol>
                    ) : (
                        <ul key={key} className="list-disc space-y-1 ps-5">
                            {items}
                        </ul>
                    ),
                );
                list = null;
            }
        };
        for (const raw of lines) {
            const line = raw.trimEnd();
            const bullet = /^\s*[-*•]\s+(.*)$/.exec(line);
            const numbered = /^\s*\d+[.)]\s+(.*)$/.exec(line);
            if (bullet || numbered) {
                flushParagraph();
                const ordered = Boolean(numbered);
                if (!list || list.ordered !== ordered) {
                    flushList();
                    list = { ordered, items: [] };
                }
                list.items.push((bullet ?? numbered)![1]!.replace(/^#+\s*/, ""));
            } else if (line.trim() === "") {
                flushParagraph();
                flushList();
            } else {
                flushList();
                paragraph.push(line.replace(/^#+\s*/, ""));
            }
        }
        flushParagraph();
        flushList();
    });
    // Everything rendered here was written by the model, and says so to machines too (Art. 50(2) EU AI Act).
    return (
        <div className="space-y-2" data-ai-generated="true">
            {blocks}
        </div>
    );
}

/** One line of an answer: code and bold, without paragraphs, so it fits into a button. */
export function AiInline({ text }: { text: string }) {
    return <>{inline(text, "i")}</>;
}
