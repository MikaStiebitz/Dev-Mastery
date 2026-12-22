/**
 * A zip file without compression, enough for a handful of small text files, so the bundle download
 * needs no dependency. Format: PKWARE APPNOTE, method 0 (stored), names flagged as UTF-8.
 */

const TABLE = Array.from({ length: 256 }, (_, index) => {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    return value >>> 0;
});

export function crc32(data: Uint8Array): number {
    let crc = 0xffffffff;
    for (const byte of data) crc = TABLE[(crc ^ byte) & 0xff]! ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
}

const UTF8_NAMES = 0x0800;
/** 1980-01-01, the earliest date the format can hold: the same bytes for the same files. */
const DATE = 0x0021;

/** `[size, value]` pairs, little-endian. */
function record(fields: [2 | 4, number][]): Uint8Array {
    const bytes = new Uint8Array(fields.reduce((sum, [size]) => sum + size, 0));
    const view = new DataView(bytes.buffer);
    let offset = 0;
    for (const [size, value] of fields) {
        if (size === 2) view.setUint16(offset, value, true);
        else view.setUint32(offset, value, true);
        offset += size;
    }
    return bytes;
}

function join(parts: readonly Uint8Array[]): Uint8Array<ArrayBuffer> {
    const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
    let offset = 0;
    for (const part of parts) {
        out.set(part, offset);
        offset += part.length;
    }
    return out;
}

export function buildZip(files: readonly { path: string; content: string }[]): Uint8Array<ArrayBuffer> {
    const encoder = new TextEncoder();
    const body: Uint8Array[] = [];
    const directory: Uint8Array[] = [];
    let offset = 0;
    for (const file of files) {
        const name = encoder.encode(file.path);
        const data = encoder.encode(file.content);
        // version, flags, method, time, date, crc, sizes, name length, extra length
        const shared: [2 | 4, number][] = [
            [2, 20],
            [2, UTF8_NAMES],
            [2, 0],
            [2, 0],
            [2, DATE],
            [4, crc32(data)],
            [4, data.length],
            [4, data.length],
            [2, name.length],
            [2, 0],
        ];
        const local = record([[4, 0x04034b50], ...shared]);
        body.push(local, name, data);
        directory.push(
            record([
                [4, 0x02014b50],
                [2, 20],
                ...shared,
                [2, 0], // comment length
                [2, 0], // disk
                [2, 0], // internal attributes
                [4, 0], // external attributes
                [4, offset],
            ]),
            name,
        );
        offset += local.length + name.length + data.length;
    }
    const size = directory.reduce((sum, part) => sum + part.length, 0);
    const end = record([
        [4, 0x06054b50],
        [2, 0],
        [2, 0],
        [2, files.length],
        [2, files.length],
        [4, size],
        [4, offset],
        [2, 0],
    ]);
    return join([...body, ...directory, end]);
}
