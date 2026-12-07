/** Formatting shared by the commands: `printf`, `echo -e`, `ls -l` and friends. */

import type { Node } from "./vfs";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** `echo -e` escapes. `stop` is set by `\c`, which ends the output. */
export function unescapeEcho(text: string): { text: string; stop: boolean } {
    let out = "";
    for (let i = 0; i < text.length; i += 1) {
        const c = text[i]!;
        if (c !== "\\") {
            out += c;
            continue;
        }
        const next = text[i + 1];
        i += 1;
        switch (next) {
            case "n": out += "\n"; break;
            case "t": out += "\t"; break;
            case "r": out += "\r"; break;
            case "a": out += "\u0007"; break;
            case "e": out += "\u001b"; break;
            case "\\": out += "\\"; break;
            case "c": return { text: out, stop: true };
            case "0": {
                const octal = /^[0-7]{0,3}/.exec(text.slice(i + 1))![0];
                out += String.fromCharCode(parseInt(octal || "0", 8));
                i += octal.length;
                break;
            }
            default:
                out += `\\${next ?? ""}`;
        }
    }
    return { text: out, stop: false };
}

/** `printf format args...`: the format is reused until every argument is consumed. */
export function formatPrintf(format: string, args: string[], lenient = false): string {
    const unescaped = unescapeEcho(format).text;
    let out = "";
    let used = 0;
    const spec = /%([-+ 0#]*)(\d+)?(?:\.(\d+))?([sdifxXobcq%])/g;
    const needs = [...unescaped.matchAll(spec)].filter(match => match[4] !== "%").length;
    do {
        let last = 0;
        out += unescaped.replace(spec, (whole: string, flags: string, width: string, precision: string, type: string, offset: number) => {
            last = offset + whole.length;
            if (type === "%") return "%";
            const raw = args[used++] ?? "";
            let text: string;
            switch (type) {
                case "d":
                case "i": {
                    const value = raw === "" ? 0 : Number(raw);
                    if (Number.isNaN(value) && !lenient) throw new Error(`${raw}: invalid number`);
                    text = String(Math.trunc(Number.isNaN(value) ? parseFloat(raw) || 0 : value));
                    if (flags.includes("+") && value >= 0) text = `+${text}`;
                    break;
                }
                case "f": {
                    const value = raw === "" ? 0 : Number(raw);
                    if (Number.isNaN(value) && !lenient) throw new Error(`${raw}: invalid number`);
                    text = (Number.isNaN(value) ? parseFloat(raw) || 0 : value).toFixed(precision === undefined ? 6 : Number(precision));
                    break;
                }
                case "x": text = Math.trunc(Number(raw || 0)).toString(16); break;
                case "X": text = Math.trunc(Number(raw || 0)).toString(16).toUpperCase(); break;
                case "o": text = Math.trunc(Number(raw || 0)).toString(8); break;
                case "b": text = unescapeEcho(raw).text; break;
                case "c": text = raw.slice(0, 1); break;
                case "q": text = `'${raw}'`; break;
                default:
                    text = precision === undefined ? raw : raw.slice(0, Number(precision));
            }
            if (width) {
                const size = Number(width);
                if (flags.includes("-")) text = text.padEnd(size);
                else if (flags.includes("0") && "dixXof".includes(type)) {
                    const negative = text.startsWith("-") || text.startsWith("+");
                    const sign = negative ? text[0]! : "";
                    text = sign + text.slice(sign.length).padStart(size - sign.length, "0");
                } else text = text.padStart(size);
            }
            return text;
        });
        if (needs === 0) break;
    } while (used < args.length);
    return out;
}

/** `rwxr-xr--` for a mode, with setuid/sticky bits shown like `ls` does. */
export function modeString(mode: number): string {
    const triplet = (bits: number, special: boolean, letter: string) => {
        const r = bits & 4 ? "r" : "-";
        const w = bits & 2 ? "w" : "-";
        let x = bits & 1 ? "x" : "-";
        if (special) x = bits & 1 ? letter : letter.toUpperCase();
        return r + w + x;
    };
    return (
        triplet((mode >> 6) & 7, (mode & 0o4000) !== 0, "s") +
        triplet((mode >> 3) & 7, (mode & 0o2000) !== 0, "s") +
        triplet(mode & 7, (mode & 0o1000) !== 0, "t")
    );
}

export function typeChar(node: Node): string {
    return node.type === "dir" ? "d" : node.type === "link" ? "l" : "-";
}

/** `Dec  7 09:00`, in UTC so a listing never depends on the learner's time zone. */
export function formatTime(ms: number): string {
    const date = new Date(ms);
    const day = String(date.getUTCDate()).padStart(2, " ");
    const hours = String(date.getUTCHours()).padStart(2, "0");
    const minutes = String(date.getUTCMinutes()).padStart(2, "0");
    return `${MONTHS[date.getUTCMonth()]} ${day} ${hours}:${minutes}`;
}

/** `4.0K`, `1.2M`: sizes the way `-h` prints them. */
export function humanSize(bytes: number): string {
    if (bytes < 1024) return String(bytes);
    const units = ["K", "M", "G", "T"];
    let value = bytes / 1024;
    let unit = 0;
    while (value >= 1024 && unit < units.length - 1) {
        value /= 1024;
        unit += 1;
    }
    return `${value < 10 ? value.toFixed(1) : Math.round(value)}${units[unit]}`;
}

/** Parses an octal mode like "755", or null. */
export function parseOctal(text: string): number | null {
    return /^[0-7]{1,4}$/.test(text) ? parseInt(text, 8) : null;
}
