import { buildWebManifest } from "@mastery/pwa/webManifest";
import type { MetadataRoute } from "next";

export const dynamic = "force-static";

// NEXT_PUBLIC_BASE_PATH is set by next.config.js from the same rule as the router's basePath.
export default function manifest(): MetadataRoute.Manifest {
    return buildWebManifest(process.env.NEXT_PUBLIC_BASE_PATH ?? "", {
        name: "Terminal Mastery – Learn the Linux Shell",
        shortName: "Terminal Mastery",
        description: "Learn the Bash terminal by doing, in a simulated shell in your browser.",
        // Keep in step with `viewport.themeColor` in the root layout.
        background: "#0a1410",
    });
}
