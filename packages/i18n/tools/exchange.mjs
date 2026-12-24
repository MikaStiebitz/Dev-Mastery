// @ts-check
/**
 * The work file a translator gets and gives back: plain text, so backslashes and quotes stay as they
 * are. One block per text, started by a line `@@ <name>`; the answer file repeats the names and holds
 * only the translation.
 */

/** @typedef {{ name: string, en: string, de: string, role?: string, context?: string, values?: string[] }} WorkEntry */

/** @param {readonly WorkEntry[]} entries @param {string} [note] */
export function formatWork(entries, note) {
    const blocks = entries.map(entry =>
        [
            `@@ ${entry.name}`,
            ...(entry.role ? [`# ${entry.role}`] : []),
            ...(entry.context ? [`# meaning: ${entry.context}`] : []),
            ...(entry.values
                ? [
                      `# values: ${entry.values.map((value, index) => `⟦${index}⟧ = ${value.replace(/\s+/g, " ").slice(0, 120)}`).join(" | ")}`,
                  ]
                : []),
            `EN: ${entry.en}`,
            `DE: ${entry.de}`,
        ].join("\n"),
    );
    return `${note ? `${note}\n\n` : ""}${blocks.join("\n\n")}\n`;
}

/** Reads an answer file. @param {string} content @returns {Map<string, string>} */
export function parseAnswers(content) {
    /** @type {Map<string, string>} */
    const answers = new Map();
    /** @type {string | null} */
    let name = null;
    /** @type {string[]} */
    let lines = [];
    const close = () => {
        if (name !== null) {
            if (answers.has(name)) throw new Error(`${name} is answered twice`);
            answers.set(name, lines.join("\n").replace(/^\n+|\s+$/g, ""));
        }
        lines = [];
    };
    for (const line of content.replace(/\r\n/g, "\n").split("\n")) {
        const start = /^@@ (\S.*?)\s*$/.exec(line);
        if (start) {
            close();
            name = start[1] ?? null;
        } else lines.push(line);
    }
    close();
    return answers;
}
