// Writes out/sw.js after `next build` (see the "build" script in package.json): the worker that
// makes Robotics Mastery start and work without a connection. The worker and its build are shared
// by the Mastery apps without a service worker of their own (packages/pwa).

import { fileURLToPath } from "node:url";

import { buildServiceWorker } from "@mastery/pwa/build";
import { resolveBuildId } from "@mastery/pwa/buildId";

await buildServiceWorker({
    appRoot: fileURLToPath(new URL("..", import.meta.url)),
    appId: "robotics",
    appName: "Robotics Mastery",
    basePathVariable: "ROBOTICS_MASTERY_BASE_PATH",
    buildId: resolveBuildId(process.env),
}).catch(error => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
});
