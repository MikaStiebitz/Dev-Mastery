import { L, m, type Localized } from "@mastery/i18n/text";

import type { BuilderExercise } from "~/content/types";

/**
 * The builder exercises assemble a real file from the learner's choices and check it with a real
 * validator, in the browser: `JSON.parse` for an MCP config, a small frontmatter reader for a
 * SKILL.md. The rules are the portable core that every client agrees on; a product-specific detail
 * belongs in the lesson text, with the product named.
 */

export interface Issue {
    id: string;
    message: Localized;
}

export interface Validation {
    ok: boolean;
    issues: readonly Issue[];
}

/** Picks per slot id → option id. */
export type Picks = Readonly<Record<string, string | undefined>>;

/** The file as it would be saved. A slot without a pick shows as `⟨slot⟩` so the preview stays readable. */
export function assemble(exercise: Pick<BuilderExercise, "template" | "slots">, picks: Picks): string {
    return exercise.template.replace(/\{\{([a-z0-9-]+)\}\}/g, (_match, slotId: string) => {
        const slot = exercise.slots.find(entry => entry.id === slotId);
        const option = slot?.options.find(entry => entry.id === picks[slotId]);
        return option ? option.text : `⟨${slotId}⟩`;
    });
}

export function allPicked(exercise: Pick<BuilderExercise, "slots">, picks: Picks): boolean {
    return exercise.slots.every(slot => slot.options.some(option => option.id === picks[slot.id]));
}

const issue = (id: string, message: Localized): Issue => ({ id, message });

/* ── MCP server config ── */

/** Strings that look like a real credential, whatever key they sit under. */
const SECRET_SHAPES: readonly RegExp[] = [
    /\bsk-[A-Za-z0-9_-]{16,}/,
    /\bghp_[A-Za-z0-9]{20,}/,
    /\bgithub_pat_[A-Za-z0-9_]{20,}/,
    /\bxox[abprs]-[A-Za-z0-9-]{10,}/,
    /\bAKIA[0-9A-Z]{12,}/,
    /\bBearer\s+(?!\$\{)[A-Za-z0-9._~+/=-]{16,}/,
];

/** `${NAME}`, `${env:NAME}` or `${NAME:-default}`: a reference the client fills in, not a value. */
const ENV_REFERENCE = /\$\{(?:env:)?[A-Za-z_][A-Za-z0-9_]*(?::-[^}]*)?\}/;

/** A credential-looking query parameter that is not an environment reference. */
const URL_SECRET_QUERY =
    /[?&](?:access_token|token|api[_-]?key|key|secret|password|auth|authorization)=(?!\$\{)[^&#]+/i;

const BROAD_PATHS = new Set(["/", "~", "~/", "$HOME", "${HOME}", "C:\\", "C:/"]);

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stringsIn(value: unknown, out: string[] = []): string[] {
    if (typeof value === "string") out.push(value);
    else if (Array.isArray(value)) value.forEach(item => stringsIn(item, out));
    else if (isRecord(value)) Object.values(value).forEach(item => stringsIn(item, out));
    return out;
}

/** A header or variable whose name says it carries a credential. */
const CREDENTIAL_NAME =
    /token|secret|passw|pwd|api[_-]?key|apikey|(?:^|[_-])key$|auth|credential|cookie|session|bearer|private|signature|(?:^|[_-])pat$/i;

/**
 * Why `JSON.parse` refused the text, for the three slips people make when they write JSON by hand:
 * a comment, a trailing comma, single quotes. Each names the line. Anything else gets the general hint.
 */
export function jsonProblem(text: string): Issue {
    let inString = false;
    let line = 1;
    for (let index = 0; index < text.length; index += 1) {
        const char = text[index]!;
        if (char === "\n") line += 1;
        if (inString) {
            if (char === "\\") index += 1;
            else if (char === '"') inString = false;
            continue;
        }
        if (char === '"') {
            inString = true;
        } else if (char === "/" && (text[index + 1] === "/" || text[index + 1] === "*")) {
            return issue(
                "json-syntax",
                L(
                    m`Line ${line} has a comment. JSON has no comments: remove it.`,
                    m`Zeile ${line} enthält einen Kommentar. JSON kennt keine Kommentare: Entferne ihn.`,
                ),
            );
        } else if (char === "," && /^\s*[}\]]/.test(text.slice(index + 1))) {
            return issue(
                "json-syntax",
                L(
                    m`Line ${line} ends a list or object with a comma. JSON allows no comma after the last entry.`,
                    m`Zeile ${line} beendet eine Liste oder ein Objekt mit einem Komma. JSON erlaubt kein Komma nach dem letzten Eintrag.`,
                ),
            );
        } else if (char === "'") {
            return issue(
                "json-syntax",
                L(
                    m`Line ${line} uses single quotes. JSON strings and keys need double quotes.`,
                    m`Zeile ${line} nutzt einfache Anführungszeichen. Strings und Schlüssel brauchen in JSON doppelte.`,
                ),
            );
        }
    }
    return issue(
        "json-syntax",
        L(
            "This is not valid JSON (check commas, quotes and brackets).",
            "Das ist kein gültiges JSON (prüfe Kommas, Anführungszeichen und Klammern).",
        ),
    );
}

export function validateMcpJson(source: string): Validation {
    const issues: Issue[] = [];
    // An editor may save a byte order mark in front; `JSON.parse` would call the whole file broken.
    const text = source.replace(/^\uFEFF/, "");
    let root: unknown;
    try {
        root = JSON.parse(text);
    } catch {
        return { ok: false, issues: [jsonProblem(text)] };
    }
    const servers = isRecord(root) ? root.mcpServers : undefined;
    if (!isRecord(servers) || Object.keys(servers).length === 0) {
        return {
            ok: false,
            issues: [
                issue(
                    "servers-key",
                    L(
                        "The file needs a top-level `mcpServers` object with at least one server.",
                        "Die Datei braucht auf oberster Ebene ein `mcpServers`-Objekt mit mindestens einem Server.",
                    ),
                ),
            ],
        };
    }

    for (const [name, raw] of Object.entries(servers)) {
        if (!isRecord(raw)) {
            issues.push(
                issue(
                    "server-shape",
                    L(m`Server "${name}" must be an object.`, m`Server „${name}“ muss ein Objekt sein.`),
                ),
            );
            continue;
        }
        const hasCommand = typeof raw.command === "string" && raw.command.trim().length > 0;
        const hasUrl = typeof raw.url === "string" && raw.url.trim().length > 0;
        if (hasCommand === hasUrl) {
            issues.push(
                issue(
                    "transport",
                    L(
                        m`Server "${name}" needs exactly one of \`command\` (a local stdio server) or \`url\` (a remote server).`,
                        m`Server „${name}“ braucht genau eins von \`command\` (lokaler stdio-Server) oder \`url\` (Remote-Server).`,
                    ),
                ),
            );
        }
        if (hasCommand) {
            const command = raw.command as string;
            if (/\s/.test(command.trim())) {
                issues.push(
                    issue(
                        "command-args",
                        L(
                            m`\`command\` in "${name}" is only the program; the arguments go into the \`args\` array.`,
                            m`\`command\` in „${name}“ ist nur das Programm; die Argumente gehören in das \`args\`-Array.`,
                        ),
                    ),
                );
            }
            if (
                raw.args !== undefined &&
                !(Array.isArray(raw.args) && raw.args.every(arg => typeof arg === "string"))
            ) {
                issues.push(
                    issue(
                        "args-shape",
                        L(
                            m`\`args\` in "${name}" must be an array of strings.`,
                            m`\`args\` in „${name}“ muss ein Array aus Strings sein.`,
                        ),
                    ),
                );
            }
            if (Array.isArray(raw.args) && raw.args.some(arg => typeof arg === "string" && BROAD_PATHS.has(arg))) {
                issues.push(
                    issue(
                        "broad-path",
                        L(
                            m`Server "${name}" gets your whole disk or home folder. Give it only the project folder (least privilege).`,
                            m`Server „${name}“ bekommt deine ganze Platte oder dein Home-Verzeichnis. Gib ihm nur den Projektordner (geringste Rechte).`,
                        ),
                    ),
                );
            }
        }
        if (hasUrl) {
            const url = raw.url as string;
            const local = /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(\/|$)/i.test(url);
            if (!/^https:\/\//i.test(url) && !local) {
                issues.push(
                    issue(
                        "url-https",
                        L(
                            m`The remote URL of "${name}" must use https (plain http only for localhost).`,
                            m`Die Remote-URL von „${name}“ muss https nutzen (http nur für localhost).`,
                        ),
                    ),
                );
            }
            if (URL_SECRET_QUERY.test(url)) {
                issues.push(
                    issue(
                        "url-secret",
                        L(
                            m`The URL of "${name}" carries a credential in its query string. The MCP authorization spec forbids access tokens in the URI query; use the \`Authorization\` header with an environment reference.`,
                            m`Die URL von „${name}“ enthält Zugangsdaten in der Query. Die MCP-Autorisierungsspezifikation verbietet Access-Tokens in der URI-Query; nutze den \`Authorization\`-Header mit einer Umgebungsreferenz.`,
                        ),
                    ),
                );
            }
        }
        if (typeof raw.type === "string" && raw.type.toLowerCase() === "sse") {
            issues.push(
                issue(
                    "transport-sse",
                    L(
                        m`Server "${name}" uses the HTTP+SSE transport (revision 2024-11-05), which the MCP spec now lists as Deprecated. Use Streamable HTTP (\`"type": "http"\` in most clients).`,
                        m`Server „${name}“ nutzt den HTTP+SSE-Transport (Revision 2024-11-05), den die MCP-Spezifikation inzwischen als Deprecated führt. Nutze Streamable HTTP (in den meisten Clients \`"type": "http"\`).`,
                    ),
                ),
            );
        }
        for (const section of ["env", "headers"] as const) {
            const values = raw[section];
            if (values === undefined) continue;
            if (!isRecord(values)) {
                issues.push(
                    issue(
                        "section-shape",
                        L(
                            m`\`${section}\` in "${name}" must be an object.`,
                            m`\`${section}\` in „${name}“ muss ein Objekt sein.`,
                        ),
                    ),
                );
                continue;
            }
            for (const [key, value] of Object.entries(values)) {
                if (typeof value !== "string") {
                    issues.push(
                        issue(
                            "section-shape",
                            L(
                                m`\`${key}\` in \`${section}\` of "${name}" must be a string.`,
                                m`\`${key}\` in \`${section}\` von „${name}“ muss ein String sein.`,
                            ),
                        ),
                    );
                    continue;
                }
                // `"LOG_LEVEL": "debug"` is configuration, not a secret: only credentials must be references.
                const credential = CREDENTIAL_NAME.test(key) || SECRET_SHAPES.some(shape => shape.test(value));
                if (credential && value !== "" && !ENV_REFERENCE.test(value)) {
                    issues.push(
                        issue(
                            "secret-literal",
                            L(
                                m`\`${key}\` holds a literal value. Keep secrets out of the file: reference an environment variable such as \`\${NAME}\`.`,
                                m`\`${key}\` enthält einen Klartext-Wert. Halte Geheimnisse aus der Datei heraus: verweise auf eine Umgebungsvariable wie \`\${NAME}\`.`,
                            ),
                        ),
                    );
                }
            }
        }
    }
    if (
        stringsIn(root).some(value => SECRET_SHAPES.some(shape => shape.test(value))) &&
        !issues.some(entry => entry.id === "secret-literal")
    ) {
        issues.push(
            issue(
                "secret-literal",
                L(
                    "A value looks like a real token or key. Never put credentials in a config file that can be committed.",
                    "Ein Wert sieht wie ein echtes Token oder ein Schlüssel aus. Lege nie Zugangsdaten in eine Konfigurationsdatei, die eingecheckt werden kann.",
                ),
            ),
        );
    }
    return { ok: issues.length === 0, issues };
}

/* ── SKILL.md ── */

export interface Frontmatter {
    fields: Record<string, string>;
    body: string;
}

/**
 * Reads the `---` fenced frontmatter: `key: value` lines, quoted values, `>` and `|` block scalars,
 * values continued on indented lines (a YAML list under `allowed-tools`), `#` comments. Returns null
 * when the file does not start with a fence or the fence is never closed.
 */
export function parseFrontmatter(text: string): Frontmatter | null {
    const normalized = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
    const open = /^---[ \t]*\n/.exec(normalized);
    if (!open) return null;
    const rest = normalized.slice(open[0].length);
    const close = /(?:^|\n)---[ \t]*(?:\n|$)/.exec(rest);
    if (!close) return null;
    const fields: Record<string, string> = {};
    let key: string | null = null;
    let block = false;
    for (const line of rest.slice(0, close.index).split("\n")) {
        const match = /^([A-Za-z][A-Za-z0-9_-]*):(?:\s+(.*))?$/.exec(line);
        if (match) {
            key = match[1]!;
            let value = (match[2] ?? "").trim();
            block = /^[>|][+-]?$/.test(value);
            if (block) value = "";
            else if (/^(".*"|'.*')$/.test(value)) value = value.slice(1, -1);
            else value = value.replace(/(?:^|\s+)#.*$/, "");
            fields[key] = value;
        } else if (key && /^\s+\S/.test(line) && (block || !/^\s+#/.test(line))) {
            // An indented line belongs to the key above it: a block scalar, a list, a wrapped value.
            fields[key] = `${fields[key]} ${line.trim()}`.trim();
        }
    }
    return { fields, body: rest.slice(close.index + close[0].length).replace(/^\n/, "") };
}

/** The file path a skill has to live at: the folder is the skill's `name`. */
export function skillPath(text: string, fallback: string): string {
    const name = parseFrontmatter(text)?.fields.name;
    return name && !name.includes("⟨") ? `${name}/SKILL.md` : fallback;
}

export function validateSkillMd(text: string): Validation {
    const parsed = parseFrontmatter(text);
    if (!parsed) {
        return {
            ok: false,
            issues: [
                issue(
                    "frontmatter",
                    L(
                        "A SKILL.md starts with YAML frontmatter between two `---` lines.",
                        "Eine SKILL.md beginnt mit YAML-Frontmatter zwischen zwei `---`-Zeilen.",
                    ),
                ),
            ],
        };
    }
    const issues: Issue[] = [];
    const { name, description } = parsed.fields;
    if (!name) {
        issues.push(issue("name-missing", L("`name` is required.", "`name` ist Pflicht.")));
    } else {
        if (name.length > 64 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) {
            issues.push(
                issue(
                    "name-format",
                    L(
                        "`name` is lowercase letters, digits and single hyphens (none leading, trailing or doubled), at most 64 characters, and equals the folder name.",
                        "`name` besteht aus Kleinbuchstaben, Ziffern und einzelnen Bindestrichen (keiner am Anfang, am Ende oder doppelt), höchstens 64 Zeichen, und entspricht dem Ordnernamen.",
                    ),
                ),
            );
        }
        if (/anthropic|claude/.test(name)) {
            issues.push(
                issue(
                    "name-reserved",
                    L(
                        "Claude's skill rules reserve `anthropic` and `claude` in names. Pick a name that says what the skill does.",
                        "Claudes Skill-Regeln reservieren `anthropic` und `claude` in Namen. Wähle einen Namen, der sagt, was der Skill tut.",
                    ),
                ),
            );
        }
    }
    if (!description) {
        issues.push(
            issue(
                "description-missing",
                L(
                    "`description` is required: it is the only part the agent sees before deciding to load the skill.",
                    "`description` ist Pflicht: Sie ist das Einzige, was der Agent sieht, bevor er entscheidet, den Skill zu laden.",
                ),
            ),
        );
    } else {
        if (description.length > 1024) {
            issues.push(
                issue(
                    "description-long",
                    L("`description` is at most 1024 characters.", "`description` hat höchstens 1024 Zeichen."),
                ),
            );
        }
        if (/<[a-z/][^>]*>/i.test(description)) {
            issues.push(
                issue(
                    "description-tags",
                    L(
                        "`description` must not contain XML or HTML tags.",
                        "`description` darf keine XML- oder HTML-Tags enthalten.",
                    ),
                ),
            );
        }
        if (/^\s*(?:i|you|we|my|ich|du|wir|mein\w*)\b/i.test(description)) {
            issues.push(
                issue(
                    "description-person",
                    L(
                        'Write the description in the third person ("Drafts commit messages ..."), not "I can ..." or "You can ...": it is injected into the agent\'s system prompt (Anthropic\'s authoring guide).',
                        "Schreibe die Beschreibung in der dritten Person („Drafts commit messages ...“), nicht „I can ...“ oder „You can ...“: Sie wird in den System-Prompt des Agenten eingefügt (Anthropics Autoren-Leitfaden).",
                    ),
                ),
            );
        }
        if (
            !/\buse[ds]?\b[^.]{0,30}\b(?:when|whenever|for|if)\b|\b(?:when|whenever|if) (?:the |a |an )?(?:user|someone|you|asked|\w+ing)\b|\btriggers?\b|\b(?:wenn|sobald|falls|verwende\w*|nutze\w*)\b/i.test(
                description,
            )
        ) {
            issues.push(
                issue(
                    "description-when",
                    L(
                        'Say not only what the skill does but when to use it ("Use when …"), so the agent can pick it at the right moment.',
                        "Sag nicht nur, was der Skill tut, sondern wann er genutzt wird („Use when …“ / „Nutze, wenn …“), damit der Agent ihn im richtigen Moment wählt.",
                    ),
                ),
            );
        }
    }
    if ((parsed.fields.compatibility ?? "").length > 500) {
        issues.push(
            issue(
                "compatibility-long",
                L("`compatibility` is at most 500 characters.", "`compatibility` hat höchstens 500 Zeichen."),
            ),
        );
    }
    // Space-separated, comma-separated or a YAML list: a bare `Bash` (or `Bash(*)`) anywhere is the whole shell.
    if (/(?:^|[\s,\[])Bash(?:\(\*\))?(?=[\s,\]]|$)/.test(parsed.fields["allowed-tools"] ?? "")) {
        issues.push(
            issue(
                "tools-broad",
                L(
                    "`allowed-tools` pre-approves unrestricted shell access. List only the commands the skill needs, such as `Bash(git diff *)`.",
                    "`allowed-tools` gibt uneingeschränkten Shell-Zugriff vorab frei. Liste nur die Befehle, die der Skill braucht, etwa `Bash(git diff *)`.",
                ),
            ),
        );
    }
    if (parsed.body.trim().length < 20) {
        issues.push(
            issue(
                "body-empty",
                L(
                    "The body needs the actual instructions after the frontmatter.",
                    "Nach dem Frontmatter braucht der Skill die eigentlichen Anweisungen.",
                ),
            ),
        );
    }
    return { ok: issues.length === 0, issues };
}

export function validateBuilder(exercise: Pick<BuilderExercise, "format">, text: string): Validation {
    return exercise.format === "mcp-json" ? validateMcpJson(text) : validateSkillMd(text);
}

/** The assembled file's verdict for the current picks. */
export function checkBuilder(
    exercise: BuilderExercise,
    picks: Picks,
): Validation & { complete: boolean; text: string } {
    const complete = allPicked(exercise, picks);
    const text = assemble(exercise, picks);
    if (!complete) return { ok: false, issues: [], complete, text };
    const validation = validateBuilder(exercise, text);
    return { ...validation, complete, text };
}
