import type { Files } from "~/content/types";
import { SCENE } from "~/content/types";

import { sceneXhtml } from "./sandbox";

/**
 * Battles: rebuild a picture with CSS, scored by pixels.
 *
 * A scene is rendered by drawing the HTML into an SVG `<foreignObject>`, which the browser rasterises
 * like any image. The target and the learner's scene go through the same path, so the comparison is
 * between two renders of the same engine on this machine: fonts and anti-aliasing can not make a
 * correct answer look wrong.
 */

export function sceneDataUrl(files: Files): string {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SCENE.width}" height="${SCENE.height}"><foreignObject x="0" y="0" width="${SCENE.width}" height="${SCENE.height}">${sceneXhtml(files)}</foreignObject></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** The pixels of a scene, or null when the browser refuses to read them (a tainted canvas). */
export async function rasterise(files: Files): Promise<ImageData | null> {
    const image = new Image();
    image.src = sceneDataUrl(files);
    try {
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = SCENE.width;
        canvas.height = SCENE.height;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) return null;
        context.fillStyle = "#fff";
        context.fillRect(0, 0, SCENE.width, SCENE.height);
        context.drawImage(image, 0, 0);
        return context.getImageData(0, 0, SCENE.width, SCENE.height);
    } catch {
        return null;
    }
}

const TOLERANCE = 12;

function close(a: Uint8ClampedArray, b: Uint8ClampedArray, i: number): boolean {
    return (
        Math.abs((a[i] ?? 0) - (b[i] ?? 0)) <= TOLERANCE &&
        Math.abs((a[i + 1] ?? 0) - (b[i + 1] ?? 0)) <= TOLERANCE &&
        Math.abs((a[i + 2] ?? 0) - (b[i + 2] ?? 0)) <= TOLERANCE
    );
}

/** The most common colour of a picture: its background. */
function dominant(data: Uint8ClampedArray): [number, number, number] {
    const counts = new Map<number, number>();
    for (let i = 0; i < data.length; i += 4) {
        // Quantised to 4 bits per channel so a gradient's noise does not split the vote.
        const key = ((data[i] ?? 0) >> 4) * 256 + ((data[i + 1] ?? 0) >> 4) * 16 + ((data[i + 2] ?? 0) >> 4);
        counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    let best = 0;
    let bestCount = -1;
    for (const [key, count] of counts) {
        if (count > bestCount) {
            best = key;
            bestCount = count;
        }
    }
    // The winning bucket is 16 values wide per channel; the background is the exact colour that fills it.
    const exact = new Map<number, number>();
    for (let i = 0; i < data.length; i += 4) {
        const r = data[i] ?? 0;
        const g = data[i + 1] ?? 0;
        const b = data[i + 2] ?? 0;
        if ((r >> 4) * 256 + (g >> 4) * 16 + (b >> 4) !== best) continue;
        const key = (r << 16) | (g << 8) | b;
        exact.set(key, (exact.get(key) ?? 0) + 1);
    }
    let top = 0;
    let topCount = -1;
    for (const [key, count] of exact) {
        if (count > topCount) {
            top = key;
            topCount = count;
        }
    }
    return [(top >> 16) & 255, (top >> 8) & 255, top & 255];
}

/**
 * How much of the picture is right, in percent. Only pixels that are not background in at least one of
 * the two pictures count, so a blank page can not score 90 % on a picture that is mostly empty; and a
 * picture with the wrong background does not match, because then all of it is "foreground".
 */
export function matchPercent(target: ImageData, attempt: ImageData): number {
    const t = target.data;
    const a = attempt.data;
    const [br, bg, bb] = dominant(t);
    const isBackground = (data: Uint8ClampedArray, i: number) =>
        Math.abs((data[i] ?? 0) - br) <= TOLERANCE &&
        Math.abs((data[i + 1] ?? 0) - bg) <= TOLERANCE &&
        Math.abs((data[i + 2] ?? 0) - bb) <= TOLERANCE;
    let union = 0;
    let same = 0;
    for (let i = 0; i < t.length; i += 4) {
        const inTarget = !isBackground(t, i);
        const inAttempt = !isBackground(a, i);
        if (!inTarget && !inAttempt) continue;
        union += 1;
        if (close(t, a, i)) same += 1;
    }
    if (union === 0) return 100;
    return Math.round((same / union) * 1000) / 10;
}

export function starsForMatch(percent: number, limits: { one: number; two: number; three: number }): 0 | 1 | 2 | 3 {
    if (percent >= limits.three) return 3;
    if (percent >= limits.two) return 2;
    if (percent >= limits.one) return 1;
    return 0;
}

/** The size of a solution, in characters, the way a CSS-golf score counts it. */
export function sizeOf(files: Files): number {
    return files.html.trim().length + files.css.trim().length;
}

/**
 * Stars for a battle: the match decides (`BATTLE_STARS`), and the top star also asks for a solution that
 * fits the par size, so a pixel-perfect copy of a long answer earns two.
 */
export function battleStars(
    percent: number,
    size: number,
    par: number,
    limits: { one: number; two: number; three: number },
): 0 | 1 | 2 | 3 {
    const stars = starsForMatch(percent, limits);
    return stars === 3 && size > par ? 2 : stars;
}

/** A picture of where two scenes disagree: the target dimmed, mismatching pixels in red. */
export function differenceDataUrl(target: ImageData, attempt: ImageData): string {
    const canvas = document.createElement("canvas");
    canvas.width = target.width;
    canvas.height = target.height;
    const context = canvas.getContext("2d");
    if (!context) return "";
    const out = context.createImageData(target.width, target.height);
    for (let i = 0; i < target.data.length; i += 4) {
        const same = close(target.data, attempt.data, i);
        out.data[i] = same ? (target.data[i] ?? 0) * 0.35 + 24 : 255;
        out.data[i + 1] = same ? (target.data[i + 1] ?? 0) * 0.35 + 24 : 70;
        out.data[i + 2] = same ? (target.data[i + 2] ?? 0) * 0.35 + 24 : 90;
        out.data[i + 3] = 255;
    }
    context.putImageData(out, 0, 0);
    return canvas.toDataURL("image/png");
}
