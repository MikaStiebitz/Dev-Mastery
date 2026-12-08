import type { MetadataRoute } from "next";

import { SITE_DESCRIPTION, SITE_NAME } from "~/lib/seo";

export const dynamic = "force-static";

/**
 * Name, colours and icons for the hub as a bookmark or Home Screen entry. It stays a plain website
 * (`display: "browser"`): the games under it have their own installable manifests.
 */
export default function manifest(): MetadataRoute.Manifest {
    return {
        id: "/",
        name: SITE_NAME,
        short_name: SITE_NAME,
        description: SITE_DESCRIPTION,
        start_url: "/",
        scope: "/",
        display: "browser",
        // gm-void, as in the root layout's themeColor.
        background_color: "#0d0911",
        theme_color: "#0d0911",
        lang: "en",
        categories: ["education", "developer"],
        icons: [
            { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
            { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
            { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
    };
}
