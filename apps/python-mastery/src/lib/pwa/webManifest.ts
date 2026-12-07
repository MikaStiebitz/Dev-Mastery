import type { MetadataRoute } from "next";

import { normaliseBasePath } from "~/config/basePath.js";

/**
 * `gm-void`, the page background, as hex: the splash screen and the title bar of the installed app
 * are the same colour as the first frame the app paints, so launching it never flashes. Keep in step
 * with `viewport.themeColor` in the root layout.
 */
export const APP_BACKGROUND = "#021115";

/**
 * The web app manifest, with every URL under the deployment's basePath (Next does not rewrite the
 * manifest's contents for one). All shortcuts are static pages, so they open offline too.
 */
export function buildWebManifest(basePath: string): MetadataRoute.Manifest {
    const base = normaliseBasePath(basePath);
    const url = (path = "") => `${base}/${path}`;
    const icon = { src: url("icon-192.png"), sizes: "192x192", type: "image/png" };

    return {
        // A stable identity, so a later change of start_url does not turn the installed app into a second one.
        id: url(),
        name: "Python Mastery – Learn Python Through Play",
        short_name: "Python Mastery",
        description:
            "Learn Python from the basics to pro with real Python running in your browser: short levels, instant feedback. Works offline once Python has loaded.",
        start_url: url(),
        scope: url(),
        display: "standalone",
        background_color: APP_BACKGROUND,
        theme_color: APP_BACKGROUND,
        lang: "en",
        dir: "ltr",
        categories: ["education", "developer"],
        icons: [
            { ...icon, purpose: "any" },
            { src: url("icon-512.png"), sizes: "512x512", type: "image/png", purpose: "any" },
            { src: url("icon-maskable-512.png"), sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
        shortcuts: [
            {
                name: "Course",
                short_name: "Course",
                description: "Pick up the Python course where you left off",
                url: url("learn/"),
                icons: [icon],
            },
            {
                name: "Playground",
                short_name: "Playground",
                description: "A free Python sandbox with input and output",
                url: url("playground/"),
                icons: [icon],
            },
        ],
    };
}
