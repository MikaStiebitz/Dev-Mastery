// Serves dist/ on http://localhost:4790 for working on the voice locally: the same headers as in production,
// except that localhost may embed the page. Point an app at it with
// NEXT_PUBLIC_VOICE_URL=http://localhost:4790/voice/v1/

import { createReadStream } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const dist = join(dirname(fileURLToPath(import.meta.url)), "dist");
const port = Number(process.env.PORT ?? 4790);
const TYPES = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript",
    ".mjs": "text/javascript",
    ".json": "application/json",
    ".txt": "text/plain; charset=utf-8",
};

const headers = (await readFile(join(dist, "_headers"), "utf8"))
    .split("\n")
    .filter(line => /^\s+\S+:/.test(line))
    .map(line => {
        const [name, ...value] = line.trim().split(": ");
        return [
            name,
            value.join(": ").replace("frame-ancestors", "frame-ancestors http://localhost:* http://127.0.0.1:*"),
        ];
    });

createServer(async (request, response) => {
    const path = normalize(decodeURIComponent(new URL(request.url, "http://localhost").pathname));
    const file = join(dist, path.endsWith("/") ? `${path}index.html` : path);
    const info = file.startsWith(dist) ? await stat(file).catch(() => null) : null;
    for (const [name, value] of headers) response.setHeader(name, value);
    if (!info?.isFile()) {
        response.writeHead(404).end();
        return;
    }
    response.setHeader("Content-Type", TYPES[extname(file)] ?? "application/octet-stream");
    response.setHeader("Content-Length", info.size);
    createReadStream(file).pipe(response);
}).listen(port, () => console.log(`http://localhost:${port}/voice/v1/`));
