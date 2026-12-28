/**
 * What `tar` and `gzip` write. A file of the simulated filesystem holds text, so an archive is its
 * magic bytes followed by the packed data in unreadable characters (`cat` shows junk, as it would on a
 * real machine). The sizes `ls -l` and `wc -c` report are about those the real programs would write.
 */

export interface ArchiveEntry {
    /** As `tar -t` lists it: relative, a folder with a trailing "/". */
    path: string;
    type: "file" | "dir" | "link";
    mode: number;
    owner: string;
    group: string;
    mtime: number;
    content?: string;
    target?: string;
}

export interface Gzipped {
    /** The file name gzip keeps in its header; empty for data from a pipe. */
    name: string;
    mtime: number;
    data: string;
}

const TAR_MAGIC = "ustar\u0000";
const GZIP_MAGIC = "\u001f\u008b\u0008";

/** Its own inverse. */
function scramble(text: string): string {
    let out = "";
    for (let index = 0; index < text.length; index += 1) out += String.fromCharCode(text.charCodeAt(index) ^ 0x100);
    return out;
}

function unpack<T>(content: string, magic: string): T | null {
    if (!content.startsWith(magic)) return null;
    try {
        return JSON.parse(scramble(content.slice(magic.length))) as T;
    } catch {
        return null;
    }
}

export function packTar(entries: readonly ArchiveEntry[]): string {
    return TAR_MAGIC + scramble(JSON.stringify(entries));
}

export function unpackTar(content: string): ArchiveEntry[] | null {
    const entries = unpack<ArchiveEntry[]>(content, TAR_MAGIC);
    return Array.isArray(entries) ? entries : null;
}

export function gzipData(data: string, name = "", mtime = 0): string {
    return GZIP_MAGIC + scramble(JSON.stringify([name, mtime, data]));
}

export function gunzipData(content: string): Gzipped | null {
    const packed = unpack<[string, number, string]>(content, GZIP_MAGIC);
    return Array.isArray(packed) ? { name: packed[0], mtime: packed[1], data: packed[2] } : null;
}

const utf8 = (text: string) => new TextEncoder().encode(text).length;

/** A tar file: a 512-byte header per entry, contents in 512-byte blocks, padded to 10 KiB records. */
function tarSize(entries: readonly ArchiveEntry[]): number {
    const used = entries.reduce((sum, entry) => sum + 512 + Math.ceil(utf8(entry.content ?? "") / 512) * 512, 1024);
    return Math.ceil(used / 10240) * 10240;
}

/** Roughly what deflate makes of a text: repeats cost a few bytes, the rest a little less than one each. */
function deflated(text: string): number {
    const seen = new Map<string, number>();
    let cost = 2;
    let index = 0;
    while (index < text.length) {
        const key = text.slice(index, index + 3);
        const from = seen.get(key);
        seen.set(key, index);
        let length = 0;
        if (from !== undefined && key.length === 3 && index - from <= 32768) {
            while (length < 258 && index + length < text.length && text[from + length] === text[index + length])
                length += 1;
        }
        if (length >= 3) {
            cost += 2.5;
            index += length;
        } else {
            cost += 0.75;
            index += 1;
        }
    }
    return Math.ceil(cost);
}

/** The size in bytes of what this data would be on a real disk before compression. */
export function rawSize(data: string): number {
    const entries = unpackTar(data);
    return entries ? tarSize(entries) : utf8(data);
}

/** The bytes gzip writes around the compressed data. */
export const gzipOverhead = (name: string) => 18 + (name === "" ? 0 : utf8(name) + 1);

/** The size a file with this content has: `ls -l`, `du`, `stat` and `wc -c`. */
export function byteSize(content: string): number {
    const packed = gunzipData(content);
    if (!packed) return rawSize(content);
    const entries = unpackTar(packed.data);
    const body = entries
        ? entries.reduce((sum, entry) => sum + 40 + deflated(entry.content ?? ""), 40)
        : deflated(packed.data);
    return gzipOverhead(packed.name) + body;
}

/** A `.tar.gz` as a level finds it at its start: the files, and the folders above them. */
export function tarball(files: Readonly<Record<string, string>>, mtime: number): string {
    const entries = new Map<string, ArchiveEntry>();
    const meta = { owner: "user", group: "user", mtime };
    for (const [path, content] of Object.entries(files)) {
        const parts = path.split("/");
        for (let depth = 1; depth < parts.length; depth += 1) {
            const dir = `${parts.slice(0, depth).join("/")}/`;
            entries.set(dir, { path: dir, type: "dir", mode: 0o755, ...meta });
        }
        entries.set(path, { path, type: "file", mode: 0o644, content, ...meta });
    }
    return gzipData(packTar([...entries.values()]));
}
