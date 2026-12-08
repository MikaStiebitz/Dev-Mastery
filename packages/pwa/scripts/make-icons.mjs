// Draws the PNG icons an installable app needs from its public/icon.svg:
//   icon-192.png, icon-512.png            the rounded icon as drawn
//   icon-maskable-512.png                 full-bleed, the artwork inside the 80% safe zone
//   apple-touch-icon.png                  180 px, full-bleed (iOS rounds the corners itself)
//
// Usage: node packages/pwa/scripts/make-icons.mjs apps/<app>-mastery <background hex>
// It needs Chrome (playwright-core drives it) and writes into the app's public/. Run it once when an
// app's icon changes and commit the PNGs.

import { readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { chromium } from "playwright-core";

const [appDir, background] = process.argv.slice(2);
if (!appDir || !/^#[0-9a-f]{6}$/i.test(background ?? "")) {
    console.error("Usage: node make-icons.mjs <app dir> <background, e.g. #161210>");
    process.exit(1);
}

const publicDir = resolve(appDir, "public");
const svg = await readFile(join(publicDir, "icon.svg"), "utf8");
const dataUrl = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

const browser = await chromium.launch({ channel: "chrome" });
try {
    /**
     * @param {string} file
     * @param {number} size
     * @param {{ inset?: number; solid?: boolean }} [options] inset: share of the size left empty on each side
     */
    async function draw(file, size, { inset = 0, solid = false } = {}) {
        const page = await browser.newPage({ viewport: { width: size, height: size } });
        const art = Math.round(size * (1 - inset * 2));
        await page.setContent(
            `<body style="margin:0;width:${size}px;height:${size}px;background:${solid ? background : "transparent"};display:grid;place-items:center">` +
                `<img src="${dataUrl}" width="${art}" height="${art}"></body>`,
        );
        await page.locator("img").evaluate(img => /** @type {HTMLImageElement} */ (img).decode());
        const png = await page.screenshot({ omitBackground: !solid, clip: { x: 0, y: 0, width: size, height: size } });
        await writeFile(join(publicDir, file), png);
        await page.close();
        console.log(`✓ ${file}`);
    }

    await draw("icon-192.png", 192);
    await draw("icon-512.png", 512);
    await draw("icon-maskable-512.png", 512, { inset: 0.1, solid: true });
    // Opaque: the icon's own background colour fills the corners the SVG rounds off.
    await draw("apple-touch-icon.png", 180, { solid: true });
} finally {
    await browser.close();
}
