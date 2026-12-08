import type { MetadataRoute } from "next";

import { normaliseBasePath } from "../basePath.js";

export interface ManifestShortcut {
    name: string;
    description: string;
    /** A page of the app, relative to its base path with a trailing slash: "playground/". */
    path: string;
}

export interface ManifestOptions {
    /** "Rust Mastery – Learn Rust Through Play". */
    name: string;
    /** "Rust Mastery". */
    shortName: string;
    description: string;
    /**
     * The page background as hex: the splash screen and the title bar of the installed app are the same
     * colour as the first frame the app paints, so launching it never flashes. Keep it in step with
     * `viewport.themeColor` in the root layout.
     */
    background: string;
    shortcuts?: readonly ManifestShortcut[];
}

/**
 * The web app manifest, with every URL under the deployment's basePath (Next does not rewrite the
 * manifest's contents for one). Icons are `icon-192.png`, `icon-512.png` and `icon-maskable-512.png` in
 * the app's `public/` (`npm run icons` in @mastery/pwa draws them from `icon.svg`).
 */
export function buildWebManifest(basePath: string, options: ManifestOptions): MetadataRoute.Manifest {
    const base = normaliseBasePath(basePath);
    const url = (path = "") => `${base}/${path}`;
    const icon = { src: url("icon-192.png"), sizes: "192x192", type: "image/png" };

    return {
        // A stable identity, so a later change of start_url does not turn the installed app into a second one.
        id: url(),
        name: options.name,
        short_name: options.shortName,
        description: options.description,
        start_url: url(),
        scope: url(),
        display: "standalone",
        background_color: options.background,
        theme_color: options.background,
        lang: "en",
        dir: "ltr",
        categories: ["education", "developer"],
        icons: [
            { ...icon, purpose: "any" },
            { src: url("icon-512.png"), sizes: "512x512", type: "image/png", purpose: "any" },
            { src: url("icon-maskable-512.png"), sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
        shortcuts: (options.shortcuts ?? []).map(shortcut => ({
            name: shortcut.name,
            short_name: shortcut.name,
            description: shortcut.description,
            url: url(shortcut.path),
            icons: [icon],
        })),
    };
}
