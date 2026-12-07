import type { MetadataRoute } from "next";

export const dynamic = "force-static";

// NEXT_PUBLIC_BASE_PATH is set by next.config.js from the same rule as the router's basePath.
export default function manifest(): MetadataRoute.Manifest {
    const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
    return {
        name: "Rust Mastery",
        short_name: "Rust Mastery",
        description: "Learn Rust: ownership, borrowing and the compiler as your sparring partner.",
        start_url: `${base}/`,
        scope: `${base}/`,
        display: "standalone",
        background_color: "#161210",
        theme_color: "#161210",
        icons: [{ src: `${base}/icon.svg`, sizes: "any", type: "image/svg+xml", purpose: "any" }],
    };
}
