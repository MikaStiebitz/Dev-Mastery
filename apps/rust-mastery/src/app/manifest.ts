import { buildWebManifest } from "@mastery/pwa/webManifest";
import type { MetadataRoute } from "next";

export const dynamic = "force-static";

// NEXT_PUBLIC_BASE_PATH is set by next.config.js from the same rule as the router's basePath.
export default function manifest(): MetadataRoute.Manifest {
    return buildWebManifest(process.env.NEXT_PUBLIC_BASE_PATH ?? "", {
        name: "Rust Mastery – Learn Rust Through Play",
        shortName: "Rust Mastery",
        description: "Learn Rust: ownership, borrowing and the compiler as your sparring partner.",
        // Keep in step with `viewport.themeColor` in the root layout.
        background: "#161210",
    });
}
