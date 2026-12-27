/** Turning an answer into what is said: Markdown away, then sentence by sentence as it arrives. */

/** An answer as it should sound: no Markdown marks, inline code read as words, code blocks left out. */
export function speakableText(markdown: string): string {
    return markdown
        .replace(/```[\s\S]*?(```|$)/g, " ")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/`([^`]+)`/g, "$1")
        .replace(/^\s*([-•*]|\d+[.)])\s+/gm, "")
        .replace(/\*\*([^*]+)\*\*/g, "$1")
        .replace(/_/g, " ")
        .replace(/[*#>`]/g, "")
        .replace(/\s+/g, " ")
        .trim();
}

/**
 * A text in pieces of at most about `max` characters, cut at sentence ends where possible. Chrome stops a
 * single long utterance after about 15 seconds without ever saying it ended, which used to leave the voice
 * chat waiting forever, and the natural voice starts sooner on a short piece.
 */
export function speechChunks(text: string, max = 180): string[] {
    const sentences = text.match(/[^.!?…]+[.!?…]*\s*|[.!?…]+\s*/g) ?? [];
    const out: string[] = [];
    let current = "";
    const push = (piece: string) => {
        const trimmed = piece.trim();
        if (trimmed) out.push(trimmed);
    };
    for (const sentence of sentences) {
        if (current && current.length + sentence.length > max) {
            push(current);
            current = "";
        }
        if (sentence.length <= max) {
            current += sentence;
            continue;
        }
        // One very long sentence: cut it between words.
        let rest = sentence;
        while (rest.length > max) {
            const cut = rest.lastIndexOf(" ", max);
            const at = cut > max / 2 ? cut : max;
            push(rest.slice(0, at));
            rest = rest.slice(at);
        }
        current = rest;
    }
    push(current);
    return out;
}

/** A full stop after one of these does not end a sentence: "z. B.", "e.g.", "3.", "bzw." */
const NO_END = /(^|[\s(])(\p{L}|\p{L}\.\s?\p{L}|\d+|bzw|ca|vgl|usw|etc|nr|vs|approx|incl|inkl|evtl|ggf)\.$/iu;

/** A first piece shorter than this sounds chopped off. */
const EAGER_FROM = 24;

/**
 * Cuts a text into sentences while it is still being written, so the first one can be said while the model
 * writes the third. Code blocks are left out.
 */
export class SentenceCutter {
    private buffer = "";
    private inCode = false;
    private first = true;

    /** `eager`: the first piece may end at a comma, so that the voice starts sooner. */
    constructor(
        private readonly max = 180,
        private readonly eager = false,
    ) {}

    push(text: string): string[] {
        this.buffer += text;
        return this.take(false);
    }

    /** The answer is complete: whatever is left. */
    finish(): string[] {
        return this.take(true);
    }

    private take(all: boolean): string[] {
        const out: string[] = [];
        const say = (raw: string) => {
            const pieces = speechChunks(speakableText(raw), this.max);
            if (pieces.length) this.first = false;
            out.push(...pieces);
        };
        for (;;) {
            const fence = this.buffer.indexOf("```");
            if (this.inCode) {
                if (fence < 0) {
                    this.buffer = all ? "" : this.buffer.slice(-2);
                    return out;
                }
                this.buffer = this.buffer.slice(fence + 3);
                this.inCode = false;
                continue;
            }
            const end = this.sentenceEnd(fence < 0 ? this.buffer : this.buffer.slice(0, fence));
            if (end > 0) {
                say(this.buffer.slice(0, end));
                this.buffer = this.buffer.slice(end);
            } else if (fence >= 0) {
                say(this.buffer.slice(0, fence));
                this.buffer = this.buffer.slice(fence + 3);
                this.inCode = true;
            } else {
                if (all) {
                    say(this.buffer);
                    this.buffer = "";
                }
                return out;
            }
        }
    }

    private sentenceEnd(text: string): number {
        const pattern = /[.!?…।؟]+["'”“»)*`]*\s|\n/g;
        let match: RegExpExecArray | null;
        while ((match = pattern.exec(text))) {
            const end = match.index + match[0].length;
            if (match[0] === "\n" || match[0].endsWith("\n")) return end;
            if (match[0].startsWith(".") && NO_END.test(text.slice(0, match.index + 1).trimStart())) continue;
            return end;
        }
        if (this.eager && this.first) {
            const clause = /[,;:،]\s|\s[–—]\s/g;
            while ((match = clause.exec(text))) if (match.index >= EAGER_FROM) return match.index + match[0].length;
        }
        return 0;
    }
}
