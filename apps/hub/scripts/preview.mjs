// A local stand-in for devmastery.org: serves the hub and the staged games the way Cloudflare does.
//
//   npm run build -w dev-mastery-hub
//   (build Git/SQL Mastery with their hub basePath and stage them, see apps/hub/DEPLOY.md)
//   node apps/hub/scripts/preview.mjs            -> http://localhost:4173
//
// /git/* and /sql/* come from each game's hub-dist/ (its own Worker route in production), everything
// else from apps/hub/out (the custom domain). Like Workers static assets with
// html_handling "auto-trailing-slash" and not_found_handling "404-page": /x redirects to /x/ when
// x/index.html exists, and a miss gets the nearest 404.html up the path, with status 404.
// A game that was not staged answers 404 from the hub, as an unrouted path would.

import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repo = fileURLToPath(new URL("../../../", import.meta.url));
const port = Number(process.env.PORT ?? 4173);

/** Route prefix -> folder uploaded for it. Longest prefix first, like route specificity. */
const ROOTS = [
    { prefix: "/git", dir: resolve(repo, "apps/git-mastery/hub-dist") },
    { prefix: "/sql", dir: resolve(repo, "apps/sql-mastery/hub-dist") },
    { prefix: "", dir: resolve(repo, "apps/hub/out") },
];

const TYPES = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json",
    ".webmanifest": "application/manifest+json",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".webp": "image/webp",
    ".ico": "image/x-icon",
    ".wasm": "application/wasm",
    ".txt": "text/plain; charset=utf-8",
    ".xml": "application/xml",
    ".woff2": "font/woff2",
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".mp3": "audio/mpeg",
};

const isFile = async path => (await stat(path).catch(() => null))?.isFile() ?? false;

async function nearest404(dir, path) {
    const parts = path.split("/").filter(Boolean);
    for (let depth = parts.length; depth >= 0; depth--) {
        const candidate = join(dir, ...parts.slice(0, depth), "404.html");
        if (await isFile(candidate)) return candidate;
    }
    return null;
}

createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    const path = decodeURIComponent(url.pathname);
    const root = ROOTS.find(r => r.prefix && (path === r.prefix || path.startsWith(`${r.prefix}/`))) ?? ROOTS.at(-1);
    const dir = (await stat(root.dir).catch(() => null))?.isDirectory() ? root.dir : ROOTS.at(-1).dir;
    const file = normalize(join(dir, path));
    if (!file.startsWith(dir)) {
        res.writeHead(400).end();
        return;
    }

    let target = null;
    if (path.endsWith("/") && (await isFile(join(file, "index.html")))) target = join(file, "index.html");
    else if (!path.endsWith("/") && (await isFile(file))) target = file;
    else if (!path.endsWith("/") && (await isFile(join(file, "index.html")))) {
        res.writeHead(307, { Location: `${path}/${url.search}` }).end();
        return;
    } else if (!path.endsWith("/") && (await isFile(`${file}.html`))) target = `${file}.html`;

    let status = 200;
    if (!target) {
        target = await nearest404(dir, path);
        status = 404;
        if (!target) {
            res.writeHead(404).end("Not found");
            return;
        }
    }
    const body = await readFile(target);
    res.writeHead(status, {
        "Content-Type": TYPES[extname(target)] ?? "application/octet-stream",
        "Cache-Control": "no-cache",
    });
    res.end(body);
}).listen(port, () => console.log(`Dev Mastery preview on http://localhost:${port}`));
