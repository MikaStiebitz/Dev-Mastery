/**
 * Pieces of code in the tutor's chat. A learner shows the few lines a question is about, not a project: the
 * tutor explains code, it does not write it for them. The Worker enforces the size (`LIMITS.code`) and what
 * an answer may hold; `aiPractice.test.ts` compares the numbers.
 */

export const SNIPPET_LINES = 80;
export const SNIPPET_CHARS = 4000;

export interface TextPart {
    type: "text" | "code";
    text: string;
    /** What stands behind the opening ```, for code. */
    language: string;
}

/** A block opens at the end of a line of text too: models write "What does this print? ```python". */
const OPENS = /^(.*?)```([\w+#.-]*)([^`]*)$/;

/** A message in text and code, in order. A block that is still being written counts as code already. */
export function splitCode(message: string): TextPart[] {
    const parts: TextPart[] = [];
    let lines: string[] = [];
    let open: string | null = null;
    const flush = () => {
        const text = lines.join("\n");
        if (open !== null || text.trim())
            parts.push({ type: open === null ? "text" : "code", text, language: open ?? "" });
        lines = [];
    };
    for (const line of message.split("\n")) {
        if (open !== null) {
            const code = line.trimEnd();
            if (!code.endsWith("```")) {
                lines.push(line);
                continue;
            }
            if (code.trim() !== "```") lines.push(code.slice(0, -3));
            flush();
            open = null;
            continue;
        }
        const opening = OPENS.exec(line);
        if (!opening || (opening[1]!.trim() && opening[3]!.trim())) {
            lines.push(line);
            continue;
        }
        if (opening[1]!.trim()) lines.push(opening[1]!);
        flush();
        open = opening[2]!.toLowerCase();
    }
    flush();
    return parts;
}

/** The question with its piece of code, as one message. */
export function withSnippet(question: string, code: string): string {
    // A fence inside the code would end the block early.
    const safe = code.replace(/\s+$/, "").replaceAll("```", "'''");
    return `${question.trim()}\n\n\`\`\`${detectCode(safe)}\n${safe}\n\`\`\``.trim();
}

export const hasSnippet = (message: string): boolean => splitCode(message).some(({ type }) => type === "code");

export function snippetSize(code: string): { lines: number; tooLong: boolean } {
    const trimmed = code.replace(/\s+$/, "");
    const lines = trimmed ? trimmed.split("\n").length : 0;
    return { lines, tooLong: lines > SNIPPET_LINES || trimmed.length > SNIPPET_CHARS };
}

/** What gives a language away, the surest first. Each pattern looks at the whole piece. */
const SIGNS: readonly (readonly [language: string, pattern: RegExp])[] = [
    [
        "text",
        /^Traceback \(most recent call last\)|^\s+at .+\(.+:\d+:\d+\)$|^(?:Uncaught )?\w*(?:Error|Exception): |^error(?:\[E\d+\])?: |^fatal: /m,
    ],
    [
        "html",
        /^\s*<(?:!doctype|html|head|body|div|p|span|a|ul|section|main|button|form|img|input|h[1-6]|svg)\b[^>]*>/im,
    ],
    ["json", /^\s*[{[]\s*(?:"[^"\n]*"\s*:|\{|\[|$)[\s\S]*[}\]]\s*$/],
    [
        "sql",
        /^\s*(?:select\b[\s\S]+\bfrom\b|insert\s+into\b|update\s+\w+\s+set\b|delete\s+from\b|create\s+(?:table|view|index)\b|alter\s+table\b|with\s+\w+\s+as\s*\()/im,
    ],
    ["rust", /\bfn\s+\w+\s*(?:<[^>]*>)?\(|\blet\s+mut\b|\bimpl\b.*\{|\bprintln!\(/],
    ["go", /^package\s+\w+$|\bfunc\s+(?:\([^)]*\)\s*)?\w+\(|:=\s/m],
    [
        "python",
        /^\s*(?:def\s+\w+\(.*\).*:|class\s+\w+.*:|from\s+[\w.]+\s+import\b|import\s+\w+(?:\s+as\s+\w+)?$|elif\b.*:|for\s+.+\s+in\s+.+:|if\s+.+:$|while\s+.+:$)|\bprint\(/m,
    ],
    ["php", /<\?php|\$\w+\s*=.*;$/m],
    ["java", /\bpublic\s+(?:static\s+)?(?:class|void|int|String)\b|\bSystem\.out\./],
    ["cpp", /^\s*#include\s*[<"]|\bstd::/m],
    [
        "typescript",
        /^\s*(?:interface|type)\s+\w+.*[={]|\b(?:const|let|function)\b.*:\s*(?:string|number|boolean|void)\b/m,
    ],
    [
        "javascript",
        /\b(?:const|let|var)\s+[\w{[]|\bfunction\b.*\(|=>|\bconsole\.\w+\(|^\s*import\s.+\sfrom\s+["']|\bdocument\./m,
    ],
    ["css", /^\s*(?:[.#@:*]?[\w-][\w\s.#:>,()[\]="*-]*)\{\s*(?:$|[\w-]+\s*:)/m],
    [
        "bash",
        /^\s*(?:\$\s+|sudo\s|git\s+[a-z]|npm\s|npx\s|cd\s|ls\b|mkdir\s|chmod\s|docker\s|curl\s|echo\s|grep\s|#!\/)/m,
    ],
    ["yaml", /^(?:\s*-\s+)?[\w-]+:(?:\s.*)?\n\s+(?:-\s+)?[\w-]+:/m],
];

/** The language a piece of code is probably written in; "text" for an error message or when nothing tells. */
export function detectCode(code: string): string {
    return SIGNS.find(([, pattern]) => pattern.test(code))?.[0] ?? "text";
}

/** Is a pasted text code or an error message, rather than something written for people? */
export function looksLikeCode(text: string): boolean {
    const lines = text.trim().split("\n");
    if (lines.length < 2) return false;
    if (SIGNS.some(([, pattern]) => pattern.test(text))) return true;
    const codeLike = lines.filter(line => /[;{}]\s*$|^\s{2,}\S|^\s*[)\]}]|=>|==|\w\(.*\)/.test(line)).length;
    return codeLike >= lines.length / 2;
}

const ALIASES: Readonly<Record<string, string>> = {
    js: "javascript",
    jsx: "javascript",
    mjs: "javascript",
    ts: "typescript",
    tsx: "typescript",
    py: "python",
    rs: "rust",
    sh: "bash",
    shell: "bash",
    zsh: "bash",
    console: "bash",
    git: "bash",
    yml: "yaml",
    "c++": "cpp",
    c: "cpp",
    h: "cpp",
    cs: "csharp",
    "c#": "csharp",
    golang: "go",
    xml: "html",
    svg: "html",
    scss: "css",
    postgresql: "sql",
    sqlite: "sql",
    mysql: "sql",
    plaintext: "text",
    txt: "text",
    "": "text",
};

export const codeLanguage = (name: string): string => ALIASES[name.toLowerCase()] ?? name.toLowerCase();

const LABELS: Readonly<Record<string, string>> = {
    javascript: "JavaScript",
    typescript: "TypeScript",
    python: "Python",
    rust: "Rust",
    go: "Go",
    java: "Java",
    cpp: "C / C++",
    csharp: "C#",
    php: "PHP",
    html: "HTML",
    css: "CSS",
    sql: "SQL",
    bash: "Terminal",
    json: "JSON",
    yaml: "YAML",
};

/** How the language is called above a block, or null for plain text and anything unknown. */
export const codeLabel = (name: string): string | null => LABELS[codeLanguage(name)] ?? null;
