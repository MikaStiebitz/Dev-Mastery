import { buildWebManifest } from "@mastery/pwa/webManifest";
import type { MetadataRoute } from "next";

export const dynamic = "force-static";

// NEXT_PUBLIC_BASE_PATH is set by next.config.js from the same rule as the router's basePath.
export default function manifest(): MetadataRoute.Manifest {
    return buildWebManifest(process.env.NEXT_PUBLIC_BASE_PATH ?? "", {
        name: "Frontend Mastery – Learn HTML, CSS and Tailwind",
        shortName: "Frontend Mastery",
        description: "HTML, CSS and Tailwind by doing: live previews, CSS battles and a component gallery.",
        // Keep in step with `viewport.themeColor` in the root layout.
        background: "#130d08",
    });
}
