// Writes out/version.json after `next build`: the build id the open pages compare themselves with.
// The file is served with `Cache-Control: no-cache` (public/_headers), so a check always sees the
// deploy that is live now. See src/lib/updateCheck.ts.

import { writeFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { resolveBuildId } from "../src/config/buildId.js";

const outDir = fileURLToPath(new URL("../out", import.meta.url));

const outStat = await stat(outDir).catch(() => null);
if (!outStat?.isDirectory()) {
    console.error(`No static export found at ${outDir}. Run \`next build\` first.`);
    process.exit(1);
}

const buildId = resolveBuildId(process.env);
await writeFile(join(outDir, "version.json"), `${JSON.stringify({ buildId })}\n`);
console.log(`✓ out/version.json written (build ${buildId.slice(0, 12)}).`);
