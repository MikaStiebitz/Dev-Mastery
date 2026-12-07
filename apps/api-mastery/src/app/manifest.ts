import type { MetadataRoute } from "next";

import { BASE_PATH } from "~/env";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: "API Mastery",
        short_name: "API",
        description: "Learn HTTP and REST APIs on a practice server in your browser: methods, status codes, auth, paging, webhooks and GraphQL.",
        start_url: `${BASE_PATH}/`,
        scope: `${BASE_PATH}/`,
        display: "standalone",
        background_color: "#110B07",
        theme_color: "#110B07",
        icons: [
            { src: `${BASE_PATH}/icon-192.png`, sizes: "192x192", type: "image/png" },
            { src: `${BASE_PATH}/icon-512.png`, sizes: "512x512", type: "image/png" },
            { src: `${BASE_PATH}/icon-maskable-512.png`, sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
    };
}
