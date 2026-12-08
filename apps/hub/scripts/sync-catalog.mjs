/**
 * Rewrites src/lib/catalog.generated.ts from the Worker's catalogs.
 *
 *   npm run sync:catalog -w dev-mastery-hub
 */
import { writeFile } from "node:fs/promises";

import { buildCatalog, renderCatalog } from "../src/lib/catalog.build.ts";
import { loadSources } from "./catalog-sources.mjs";

const catalog = buildCatalog(await loadSources());
const target = new URL("../src/lib/catalog.generated.ts", import.meta.url);
await writeFile(target, renderCatalog(catalog));

const total = Object.values(catalog).reduce(
    (sum, app) => sum + app.courses.reduce((count, course) => count + course.levels.length, 0),
    0,
);
console.log(`catalog.generated.ts: ${Object.keys(catalog).length} apps, ${total} levels`);
