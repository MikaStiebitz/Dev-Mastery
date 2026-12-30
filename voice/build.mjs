// Builds the natural voice of the AI tutor into dist/, ready for `wrangler deploy`.
//
//   node voice/build.mjs            download (once, into .cache/), check, cut into parts, write dist/
//
// Model files are excluded from Git. All downloads are pinned by hash, so a build is the same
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
    kokoro: {
        url: "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-int8-multi-lang-v1_1.tar.bz2",
        algorithm: "sha256",
        encoding: "hex",
        hash: "6ea79a9e7384721688b715d0fd4075a057559ca98e82b17760ead993918c777c",
        folder: "kokoro-int8-multi-lang-v1_1",
    },
    parakeet: {
        url: "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8.tar.bz2",
        algorithm: "sha256",
        encoding: "hex",
        hash: "45894326b0394a80b928be7f80dad937e94275acd0ebbd8de356c95f4d539f9d",
        folder: "sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8",
    },
    sherpa: {
        url: "https://registry.npmjs.org/sherpa-onnx/-/sherpa-onnx-2.0.4.tgz",
        algorithm: "sha512",
        encoding: "base64",
        hash: "BapG+dmsmJRL8x6xVCneXZa1IL70GaYTNOZApSdrqnubA35y2ysb92vzcvxbKqtHfaoVKq5WgBr+EEBWqSNakQ==",
        folder: "package",
    },
    path: {
        url: "https://registry.npmjs.org/path-browserify/-/path-browserify-1.0.1.tgz",
        algorithm: "sha256",
        encoding: "hex",
        hash: "74ad6965c6f8cb61d17b1798d48095c3238eca5707b517640a12150f17b8f93d",
        folder: "package",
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

async function manifest(filename, folders, entries) {
    const files = {};
    let bytes = 0;
    for (const [name, [source, path]] of Object.entries(entries)) {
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
    await writeFile(join(out, filename), `${JSON.stringify({ bytes, files }, null, 4)}\n`);

    console.log(filename, Math.round(bytes / 1e6), "MB");
}

// The pinned Emscripten distribution includes both MEMFS and a Node-only filesystem override.
// Keep MEMFS in the web worker, which can read only the model buffers we supply.
async function browserRuntime(folder, paths) {
    const source = await readFile(join(folder, "sherpa-onnx-wasm-nodejs.js"), "utf8");
    const start = source.indexOf('if(!ENVIRONMENT_IS_NODE){throw new Error("NODERAWFS');
    const end = source.indexOf('{if(Module["noExitRuntime"])', start);
    if (start < 0 || end <= start) throw new Error("Unexpected sherpa-onnx runtime");
    const posix = await readFile(join(paths, "index.js"), "utf8");
    const shim =
        "(function(){const module = {}; const process = {cwd: () => '/'};\n" + posix + "\nreturn module.exports;})()";
    const script = (source.slice(0, start) + source.slice(end)).replace('require("path")', () => shim);
    await writeFile(join(out, "runtime", "sherpa.js"), script);
    await cp(join(paths, "LICENSE"), join(out, "licenses", "PATH-LICENSE.txt"));
    for (const file of ["sherpa-onnx-tts.js", "sherpa-onnx-asr.js"]) {
        await cp(join(folder, file), join(out, "runtime", file));
    }
}

async function main() {
    await mkdir(cache, { recursive: true });
    const folders = {};
    for (const name of Object.keys(DOWNLOADS)) folders[name] = await fetchPinned(name);

    await rm(join(here, "dist"), { recursive: true, force: true });
    await mkdir(join(out, "parts"), { recursive: true });
    await manifest("manifest.json", folders, KEPT);
    for (const [model, names] of Object.entries({
        kokoro: ["model.int8.onnx", "voices.bin", "tokens.txt", "lexicon-us-en.txt", "lexicon-zh.txt", "number-zh.fst"],
        parakeet: ["encoder.int8.onnx", "encoder.int8.weights", "decoder.int8.onnx", "joiner.int8.onnx", "tokens.txt"],
    })) {
        await manifest(model + ".json", folders, {
            wasm: ["sherpa", "sherpa-onnx-wasm-nodejs.wasm"],
            ...Object.fromEntries(names.map(name => [name, [model, name]])),
        });
    }

    await cp(join(here, "src"), out, { recursive: true });
    await cp(join(here, "licenses"), join(out, "licenses"), { recursive: true });
    for (const file of ["ort.wasm.min.js", "ort-wasm-simd-threaded.mjs"]) {
        await cp(join(folders.runtime, "dist", file), join(out, "runtime", file));
    }
    await browserRuntime(folders.sherpa, folders.path);
    await cp(join(folders.kokoro, "LICENSE"), join(out, "licenses", "Apache-2.0.txt"));
    await rename(join(out, "_headers"), join(here, "dist", "_headers"));
}
await main();
