// Builds the natural voice of the AI tutor into dist/, ready for `wrangler deploy`.
//
//   node voice/build.mjs            download (once, into .cache/), check, cut into parts, write dist/
//
// Nothing of the model is in Git: it is 145 MB. Both downloads are pinned by hash, so a build is the same
// files every time or it fails. No npm packages are needed; `tar` with bzip2 is (Linux and macOS have it).
//
// Workers static assets take files up to 25 MiB, so bigger files are cut into parts, and manifest.json says
// how they go together. Parts are named after their content, which is also what the page checks and keeps.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream, existsSync } from "node:fs";
import { cp, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const cache = join(here, ".cache");
const out = join(here, "dist", "voice", "v1");

const PART_BYTES = 20 * 1024 * 1024;

const DOWNLOADS = {
    model: {
        url: "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2",
        algorithm: "sha256",
        encoding: "hex",
        hash: "82fa96f91c4ef8abaae3a14a3f4153facf88bed821d1f7331cec2700f432c427",
        folder: "sherpa-onnx-supertonic-3-tts-int8-2026-05-11",
    },
    runtime: {
        url: "https://registry.npmjs.org/onnxruntime-web/-/onnxruntime-web-1.31.1.tgz",
        algorithm: "sha512",
        encoding: "base64",
        hash: "5GeH+bWQ+HxM10z7erGlsWqryrwMbSvm/1tkIsKTT48g0fI19VXVVC435t4t7VsPdSQeS7NmuZPXrQ73k82URw==",
        folder: "package",
    },
};

/** What the page downloads and keeps, by the name the engine asks for. */
const KEPT = {
    duration: ["model", "duration_predictor.int8.onnx"],
    encoder: ["model", "text_encoder.int8.onnx"],
    estimator: ["model", "vector_estimator.int8.onnx"],
    vocoder: ["model", "vocoder.int8.onnx"],
    characters: ["model", "unicode_indexer.bin"],
    voices: ["model", "voice.bin"],
    wasm: ["runtime", "dist/ort-wasm-simd-threaded.wasm"],
};

async function hashOf(file, algorithm, encoding) {
    const hash = createHash(algorithm);
    await pipeline(createReadStream(file), hash);
    return hash.digest(encoding);
}

/** The unpacked folder of a pinned download. */
async function fetchPinned(name) {
    const { url, algorithm, encoding, hash, folder } = DOWNLOADS[name];
    const archive = join(cache, url.split("/").at(-1));
    if (!existsSync(archive)) {
        console.log(`Downloading ${url}`);
        const response = await fetch(url);
        if (!response.ok) throw new Error(`${url} answered ${response.status}`);
        await pipeline(Readable.fromWeb(response.body), createWriteStream(`${archive}.part`));
        await rename(`${archive}.part`, archive);
    }
    const actual = await hashOf(archive, algorithm, encoding);
    if (actual !== hash) {
        await rm(archive);
        throw new Error(`${url} is not the pinned file (${algorithm} ${actual}). Nothing was built.`);
    }
    const target = join(cache, name);
    await rm(target, { recursive: true, force: true });
    await mkdir(target, { recursive: true });
    execFileSync("tar", ["-xf", archive, "-C", target]);
    return join(target, folder);
}

async function main() {
    await mkdir(cache, { recursive: true });
    const folders = { model: await fetchPinned("model"), runtime: await fetchPinned("runtime") };

    await rm(join(here, "dist"), { recursive: true, force: true });
    await mkdir(join(out, "parts"), { recursive: true });

    const files = {};
    let bytes = 0;
    for (const [name, [source, path]] of Object.entries(KEPT)) {
        const content = await readFile(join(folders[source], path));
        const parts = [];
        for (let at = 0; at < content.length; at += PART_BYTES) {
            const part = content.subarray(at, at + PART_BYTES);
            const sha256 = createHash("sha256").update(part).digest("hex");
            await writeFile(join(out, "parts", `${sha256.slice(0, 20)}.bin`), part);
            parts.push({ path: `parts/${sha256.slice(0, 20)}.bin`, bytes: part.length, sha256 });
        }
        files[name] = { bytes: content.length, parts };
        bytes += content.length;
    }
    await writeFile(join(out, "manifest.json"), `${JSON.stringify({ bytes, files }, null, 4)}\n`);

    await cp(join(here, "src"), out, { recursive: true });
    await cp(join(here, "licenses"), join(out, "licenses"), { recursive: true });
    for (const file of ["ort.wasm.min.js", "ort-wasm-simd-threaded.mjs"]) {
        await cp(join(folders.runtime, "dist", file), join(out, "runtime", file));
    }
    await rename(join(out, "_headers"), join(here, "dist", "_headers"));
    console.log(`dist/ is ready: ${(bytes / 1e6).toFixed(0)} MB in ${Object.keys(files).length} files.`);
}

await main();
