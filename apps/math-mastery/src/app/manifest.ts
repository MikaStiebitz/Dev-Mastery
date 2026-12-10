import { buildWebManifest } from "@mastery/pwa/webManifest";
import type { MetadataRoute } from "next";

export const dynamic = "force-static";

// NEXT_PUBLIC_BASE_PATH is set by next.config.js from the same rule as the router's basePath.
export default function manifest(): MetadataRoute.Manifest {
    return buildWebManifest(process.env.NEXT_PUBLIC_BASE_PATH ?? "", {
        name: "Math Mastery – Maths from Grade 5 to University",
        shortName: "Math Mastery",
        description:
            "Interactive maths: graphs, equations, calculus, linear algebra and statistics, with a calculator and a plotter.",
        // Keep in step with `viewport.themeColor` in the root layout.
        background: "#08160b",
    });
}
