import type { MetadataRoute } from "next";

import { BASE_PATH } from "~/env";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: "Agentic Mastery",
        short_name: "Agentic",
        description:
            "Prompting, agentic coding, MCP servers, skills and orchestration. Free, interactive, in your browser.",
        start_url: `${BASE_PATH}/`,
        scope: `${BASE_PATH}/`,
        display: "standalone",
        background_color: "#000F10",
        theme_color: "#000F10",
        icons: [
            { src: `${BASE_PATH}/icon-192.png`, sizes: "192x192", type: "image/png" },
            { src: `${BASE_PATH}/icon-512.png`, sizes: "512x512", type: "image/png" },
            { src: `${BASE_PATH}/icon-maskable-512.png`, sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
    };
}
