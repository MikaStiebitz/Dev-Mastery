import type { MetadataRoute } from "next";

import { normaliseBasePath } from "~/config/basePath.js";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
    const base = normaliseBasePath(process.env.NEXT_PUBLIC_BASE_PATH ?? "");
    const url = (path = "") => `${base}/${path}`;
    return {
        id: url(),
        name: "Terminal Mastery – Learn the Linux Shell",
        short_name: "Terminal Mastery",
        description: "Learn the Bash terminal by doing, in a simulated shell in your browser.",
        start_url: url(),
        scope: url(),
        display: "standalone",
        background_color: "#0a1410",
        theme_color: "#0a1410",
        lang: "en",
        categories: ["education", "developer"],
        icons: [{ src: url("icon.svg"), sizes: "any", type: "image/svg+xml", purpose: "any" }],
    };
}
