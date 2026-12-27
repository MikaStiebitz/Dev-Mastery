import { isRightToLeft } from "@mastery/i18n/languages";
import { outOf } from "@mastery/i18n/numbers";

import { canvasToBlob } from "./canvas";
import type { SharePalette } from "./palette";
import { fitLine, fitText, needsTallLines, truncateToWidth } from "./textLayout";

/**
 * The share-card poster, drawn onto a canvas. Browser only.
 *
 * Every Mastery app shares this engine: three formats (landscape link preview, square post,
 * full-screen story), the same layout, the same arcade vocabulary (dot-matrix surface, marquee
 * headline, keycaps that carry the reward, a lime ticker, a terminal panel with the card's art).
 * What an app brings is a `PosterTheme` (its colours and its name) and, per card, a `PosterHero`
 * (the words, and which art goes in the panel). Every shadow is a hard offset with zero blur, as
 * everywhere else in the design system.
 *
 * Text is never baked in English: callers pass translated strings, and a right-to-left language
 * lays the whole card out right to left.
 */

type Translate = (key: string) => string;

export type Ctx = CanvasRenderingContext2D;

/** What makes a card this app's own: its colours and its name. */
export interface PosterTheme {
    colors: SharePalette;
    /** Wordmark next to the logo keycap, e.g. "GitMastery". */
    brandName: string;
    /** Shown in the ticker, e.g. "gitmastery.me". */
    host: string;
    /** Draws the logo into a `size` box at x, y in `color`. */
    drawMark: (ctx: Ctx, x: number, y: number, size: number, color: string) => void;
    /** The keycap the logo sits on. Default: the palette's `lime`. */
    markKeycap?: { face: string; edge: string };
}

export type ShareFormatId = "landscape" | "square" | "story";

export const POSTER_SIZE: Record<ShareFormatId, { width: number; height: number }> = {
    landscape: { width: 1200, height: 630 },
    square: { width: 1080, height: 1080 },
    story: { width: 1080, height: 1920 },
};

export interface Fonts {
    display: string;
    sans: string;
    mono: string;
}

export interface Box {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface PosterStat {
    value: string;
    label: string;
    tone: string;
}

export interface RailStation {
    name: string;
    done: number;
    total: number;
}

export type PosterArt = { path: string } & (
    | {
          kind: "rail";
          stations: RailStation[];
          /** Index of the station the player is on, or -1. */
          current: number;
          /** Pill next to the current station, e.g. "HEAD". Omitted: none. */
          currentLabel?: string;
      }
    | { kind: "score"; scoreLabel: string; score: string; best: string | null }
    /** The app draws the panel body itself, with the primitives exported from here. */
    | { kind: "custom"; draw: (frame: Frame, body: Box) => void }
);

export interface PosterHero {
    kicker: string;
    title: string;
    subtitle?: string;
    stars?: { count: number; label: string };
    stats?: PosterStat[];
    keycap?: { text: string; face: string; edge: string };
    ticker: string;
    art: PosterArt;
}

export interface RenderPosterOptions {
    t: Translate;
    language: string;
}

const FALLBACK_SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", Tahoma, Arial, sans-serif';
const FALLBACK_MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace';

/**
 * The app's own faces, resolved from the CSS variables next/font sets on <html>. next/font gives
 * each face a hashed family name, so asking for "Bungee" by name would silently get a fallback.
 */
function resolveFonts(): Fonts {
    const style = getComputedStyle(document.documentElement);
    const read = (name: string) => style.getPropertyValue(name).trim();
    const bungee = read("--font-bungee");
    const geist = read("--font-geist-sans");
    const mono = read("--font-geist-mono");
    const sans = geist ? `${geist}, ${FALLBACK_SANS}` : FALLBACK_SANS;
    return {
        display: bungee ? `${bungee}, ${sans}` : `"Arial Black", ${sans}`,
        sans,
        mono: mono ? `${mono}, ${FALLBACK_MONO}` : FALLBACK_MONO,
    };
}

/**
 * The font of a headline or a big number. The display face has no Persian or Hindi letters, so these
 * take the text face as heavy as the display face looks (the same rule as in tokens.css).
 */
export function displayFont(fonts: Fonts, text: string, size: number): string {
    return needsTallLines(text) ? `800 ${size}px ${fonts.sans}` : `400 ${size}px ${fonts.display}`;
}

/** Capitals with a mark above or below, which a tight line pushes into its neighbours. */
const ACCENTED = /[\u00c0-\u017f]/;

/** Names in a Turkish headline: they keep their English capitals. */
const NAMES = /(\b(?:Git|GitHub|LinkedIn|SQLite|Tailwind|TypeScript|JavaScript|Mastery)\b)/;

/**
 * The display face draws a small i as a capital I, which is another letter in Turkish: "TEMELLERİ".
 * The texts drawn in it are written in capitals first (the same rule as in tokens.css).
 */
export function displayCapitals(hero: PosterHero, language: string): PosterHero {
    if (language !== "tr") return hero;
    const capitals = (text: string) =>
        text
            .split(NAMES)
            .map((part, index) => (index % 2 ? part : part.toLocaleUpperCase("tr")))
            .join("");
    const { title, stats, keycap, ticker, art } = hero;
    return {
        ...hero,
        title: capitals(title),
        stats: stats?.map(stat => ({ ...stat, value: capitals(stat.value) })),
        keycap: keycap && { ...keycap, text: capitals(keycap.text) },
        ticker: capitals(ticker),
        art: art.kind === "score" ? { ...art, score: capitals(art.score) } : art,
    };
}

/** Everything a card says, so the font files for all its letters are there before it is drawn. */
function heroText({ kicker, title, subtitle, stars, stats, keycap, ticker, art }: PosterHero): string {
    return [
        kicker,
        title,
        subtitle,
        stars?.label,
        ...(stats ?? []).flatMap(stat => [stat.value, stat.label]),
        keycap?.text,
        ticker,
        ...(art.kind === "rail" ? [...art.stations.map(station => station.name), art.currentLabel] : []),
        ...(art.kind === "score" ? [art.scoreLabel, art.score, art.best] : []),
    ]
        .filter(Boolean)
        .join(" ");
}

async function loadFonts(fonts: Fonts, sample: string): Promise<void> {
    if (typeof document === "undefined" || !("fonts" in document)) return;
    const wanted = [
        `400 64px ${fonts.display}`,
        `600 32px ${fonts.sans}`,
        `700 32px ${fonts.sans}`,
        `400 32px ${fonts.mono}`,
        `600 32px ${fonts.mono}`,
    ];
    // A face that fails to load falls back to the next family in its stack; that is fine.
    await Promise.allSettled(wanted.map(font => document.fonts.load(font, sample)));
}

/* ─── Layout specs ─────────────────────────────────────────────────────────────────────────── */

/* ─── Layout specs ─────────────────────────────────────────────────────────────────────────── */

interface Spec {
    width: number;
    height: number;
    pad: number;
    /** Header: keycap size and wordmark size. */
    mark: number;
    word: number;
    headerTop: number;
    kicker: number;
    title: { max: number; min: number; lines: number };
    sub: number;
    star: number;
    label: number;
    keycap: number;
    statValue: number;
    statLabel: number;
    gap: number;
    ticker: { center: number; height: number; angle: number; size: number };
    dot: { spacing: number; radius: number };
    term: { radius: number; bar: number; border: number; sticker: number; path: number; tilt: number };
    /** Where the hero text and the art go. Filled in per format. */
    layout: "side" | "split" | "stack";
}

const SPECS: Record<ShareFormatId, Spec> = {
    landscape: {
        ...POSTER_SIZE.landscape,
        pad: 60,
        mark: 52,
        word: 28,
        headerTop: 50,
        kicker: 22,
        title: { max: 62, min: 36, lines: 3 },
        sub: 26,
        star: 40,
        label: 22,
        keycap: 22,
        statValue: 40,
        statLabel: 18,
        gap: 22,
        ticker: { center: 590, height: 62, angle: -2, size: 24 },
        dot: { spacing: 28, radius: 2.2 },
        term: { radius: 26, bar: 46, border: 3, sticker: 14, path: 17, tilt: 1.6 },
        layout: "side",
    },
    square: {
        ...POSTER_SIZE.square,
        pad: 72,
        mark: 64,
        word: 34,
        headerTop: 68,
        kicker: 28,
        title: { max: 84, min: 46, lines: 3 },
        sub: 32,
        star: 54,
        label: 26,
        keycap: 26,
        statValue: 52,
        statLabel: 22,
        gap: 28,
        ticker: { center: 1010, height: 78, angle: -2.5, size: 30 },
        dot: { spacing: 32, radius: 2.6 },
        term: { radius: 30, bar: 54, border: 3, sticker: 16, path: 20, tilt: 1.5 },
        layout: "split",
    },
    story: {
        ...POSTER_SIZE.story,
        pad: 90,
        mark: 92,
        word: 50,
        headerTop: 130,
        kicker: 38,
        title: { max: 118, min: 60, lines: 4 },
        sub: 44,
        star: 78,
        label: 36,
        keycap: 36,
        statValue: 72,
        statLabel: 30,
        gap: 40,
        ticker: { center: 1706, height: 104, angle: -3, size: 42 },
        dot: { spacing: 40, radius: 3.2 },
        term: { radius: 36, bar: 66, border: 4, sticker: 20, path: 26, tilt: -1.5 },
        layout: "stack",
    },
};

/* ─── Drawing primitives ───────────────────────────────────────────────────────────────────── */

export function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
    const radius = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
}

/** A pressable keycap: a face sitting on a solid edge, exactly like `btn-arcade`. */
export function keycap(
    ctx: Ctx,
    x: number,
    y: number,
    w: number,
    h: number,
    face: string,
    edge: string,
    lift: number,
    radius: number,
) {
    roundRect(ctx, x, y + lift, w, h, radius);
    ctx.fillStyle = edge;
    ctx.fill();
    roundRect(ctx, x, y, w, h, radius);
    ctx.fillStyle = face;
    ctx.fill();
    ctx.lineWidth = Math.max(2, h / 26);
    ctx.strokeStyle = edge;
    ctx.stroke();
}

/** The stage map's dot matrix. */
function dots(ctx: Ctx, w: number, h: number, spacing: number, radius: number, color: string) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.6;
    for (let y = spacing / 2; y < h + spacing; y += spacing) {
        for (let x = spacing / 2; x < w + spacing; x += spacing) {
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    ctx.restore();
}

function starPath(ctx: Ctx, cx: number, cy: number, outer: number) {
    const inner = outer * 0.48;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
        const radius = i % 2 === 0 ? outer : inner;
        const angle = -Math.PI / 2 + (i * Math.PI) / 5;
        const px = cx + radius * Math.cos(angle);
        const py = cy + radius * Math.sin(angle);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.closePath();
}

/** A star keycap: gold on its gold edge when earned, a hollow grape socket when not. */
function star(ctx: Ctx, C: SharePalette, cx: number, cy: number, size: number, earned: boolean) {
    const outer = size / 2;
    const lift = Math.max(3, size / 12);
    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(2, size / 18);
    if (earned) {
        starPath(ctx, cx, cy + lift, outer);
        ctx.fillStyle = C.goldEdge;
        ctx.fill();
        ctx.strokeStyle = C.goldEdge;
        ctx.stroke();
        starPath(ctx, cx, cy, outer);
        ctx.fillStyle = C.gold;
        ctx.fill();
        ctx.stroke();
    } else {
        starPath(ctx, cx, cy, outer);
        ctx.fillStyle = C.grapeEdge;
        ctx.fill();
        ctx.strokeStyle = C.grapeHi;
        ctx.stroke();
    }
    ctx.restore();
}

function check(ctx: Ctx, cx: number, cy: number, size: number, color: string) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = size * 0.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.38, cy + size * 0.02);
    ctx.lineTo(cx - size * 0.1, cy + size * 0.3);
    ctx.lineTo(cx + size * 0.4, cy - size * 0.28);
    ctx.stroke();
    ctx.restore();
}

function padlock(ctx: Ctx, cx: number, cy: number, size: number, color: string) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = size * 0.14;
    ctx.beginPath();
    ctx.arc(cx, cy - size * 0.08, size * 0.24, Math.PI, 0);
    ctx.stroke();
    roundRect(ctx, cx - size * 0.36, cy - size * 0.08, size * 0.72, size * 0.52, size * 0.1);
    ctx.fill();
    ctx.restore();
}

/** Measures a string in a font, keeping the context's own font untouched. */
export function measurer(ctx: Ctx, font: string) {
    return (text: string) => {
        ctx.save();
        ctx.font = font;
        const width = ctx.measureText(text).width;
        ctx.restore();
        return width;
    };
}

/* ─── Card ─────────────────────────────────────────────────────────────────────────────────── */

export interface Frame {
    ctx: Ctx;
    colors: SharePalette;
    theme: PosterTheme;
    spec: Spec;
    fonts: Fonts;
    language: string;
    rtl: boolean;
}

/** Draws text from a column's start edge: left in LTR, right in RTL. */
export function textAt(frame: Frame, text: string, start: number, baseline: number, font: string, color: string) {
    const { ctx, rtl } = frame;
    ctx.save();
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.direction = rtl ? "rtl" : "ltr";
    ctx.textAlign = rtl ? "right" : "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(text, start, baseline);
    ctx.restore();
}

function drawBackground(frame: Frame) {
    const C = frame.colors;
    const { ctx, spec } = frame;
    ctx.fillStyle = C.grape;
    ctx.fillRect(0, 0, spec.width, spec.height);
    dots(ctx, spec.width, spec.height, spec.dot.spacing, spec.dot.radius, C.grapeEdge);
}

function drawHeader(frame: Frame) {
    const C = frame.colors;
    const { ctx, spec, fonts, rtl } = frame;
    const lift = Math.round(spec.mark / 11);
    const capX = rtl ? spec.width - spec.pad - spec.mark : spec.pad;
    const cap = frame.theme.markKeycap ?? { face: C.lime, edge: C.limeEdge };
    keycap(ctx, capX, spec.headerTop, spec.mark, spec.mark, cap.face, cap.edge, lift, spec.mark * 0.26);
    frame.theme.drawMark(ctx, capX + spec.mark * 0.2, spec.headerTop + spec.mark * 0.2, spec.mark * 0.6, C.void);

    ctx.save();
    ctx.font = `400 ${spec.word}px ${fonts.display}`;
    ctx.fillStyle = C.ink;
    ctx.textBaseline = "middle";
    ctx.direction = "ltr";
    ctx.textAlign = rtl ? "right" : "left";
    const wordX = rtl ? capX - spec.mark * 0.34 : capX + spec.mark * 1.34;
    ctx.fillText(frame.theme.brandName, wordX, spec.headerTop + spec.mark / 2 + spec.word * 0.06);
    ctx.restore();
}

interface Column {
    /** Left edge of the column. */
    x: number;
    width: number;
    top: number;
}

/** Start edge of a column for the reading direction. */
const startOf = (frame: Frame, column: Column) => (frame.rtl ? column.x + column.width : column.x);

/** Kicker, headline and subtitle. Returns the y below them. */
function drawHead(frame: Frame, hero: PosterHero, column: Column, draw: boolean): number {
    const C = frame.colors;
    const { ctx, spec, fonts } = frame;
    const start = startOf(frame, column);
    let y = column.top;

    const kickerFont = (size: number) => `600 ${size}px ${fonts.mono}`;
    const kicker = fitLine(hero.kicker, column.width, spec.kicker, size => measurer(ctx, kickerFont(size)));
    y += spec.kicker;
    if (draw) textAt(frame, kicker.text, start, y, kickerFont(kicker.size), C.inkSoft);
    y += spec.gap * 0.7;

    const titleFont = (size: number) => displayFont(fonts, hero.title, size);
    const fitted = fitText(hero.title, column.width, spec.title.lines, spec.title.max, spec.title.min, size =>
        measurer(ctx, titleFont(size)),
    );
    const lineHeight = fitted.size * (needsTallLines(hero.title) ? 1.3 : ACCENTED.test(hero.title) ? 1.16 : 1.04);
    for (const line of fitted.lines) {
        y += lineHeight;
        if (draw) textAt(frame, line, start, y - fitted.size * 0.16, titleFont(fitted.size), C.ink);
    }

    if (hero.subtitle) {
        const subFont = (size: number) => `600 ${size}px ${fonts.sans}`;
        const sub = fitLine(hero.subtitle, column.width, spec.sub, size => measurer(ctx, subFont(size)));
        y += spec.gap * 0.5 + spec.sub;
        if (draw) textAt(frame, sub.text, start, y, subFont(sub.size), C.inkSoft);
    }
    return y;
}

/**
 * Stars, stats and the keycap. `direction` "row" lays them out side by side, "stack" one under
 * another (the narrow column of the square format). Returns the y below them.
 */
function drawBadges(frame: Frame, hero: PosterHero, column: Column, direction: "row" | "stack", draw: boolean): number {
    const C = frame.colors;
    const { ctx, spec, fonts, rtl } = frame;
    const start = startOf(frame, column);
    const sign = rtl ? -1 : 1;
    let y = column.top;

    if (hero.stars) {
        const size = spec.star;
        const gap = size * 0.28;
        for (let i = 0; i < 3; i++) {
            const cx = start + sign * (size / 2 + i * (size + gap));
            if (draw) star(ctx, C, cx, y + size / 2, size, i < hero.stars.count);
        }
        const labelFont = (size: number) => `700 ${size}px ${fonts.sans}`;
        const fitLabel = (available: number) =>
            fitLine(hero.stars!.label, available, spec.label, size => measurer(ctx, labelFont(size)));
        const starsWidth = 3 * size + 2 * gap;
        if (direction === "row") {
            const label = fitLabel(column.width - starsWidth - size * 0.5);
            const labelStart = start + sign * (starsWidth + size * 0.5);
            if (draw) textAt(frame, label.text, labelStart, y + size * 0.66, labelFont(label.size), C.ink);
            y += size + Math.max(3, size / 12);
        } else {
            y += size + Math.max(3, size / 12) + spec.gap * 0.5 + spec.label;
            const label = fitLabel(column.width);
            if (draw) textAt(frame, label.text, start, y, labelFont(label.size), C.ink);
        }
        y += spec.gap;
    }

    if (hero.stats?.length) {
        const row = direction === "row";
        const slot = row ? column.width / Math.max(3, hero.stats.length) : column.width;
        const room = row ? slot - spec.gap : column.width;
        const valueFont = (value: string, size: number) => displayFont(fonts, value, size);
        const labelFontAt = (size: number) => `600 ${size}px ${fonts.sans}`;
        // One size for the labels of a row, the smallest any of them needs
        const labelSize = Math.min(
            ...hero.stats.map(
                stat => fitLine(stat.label, room, spec.statLabel, size => measurer(ctx, labelFontAt(size))).size,
            ),
        );
        const labelFont = labelFontAt(labelSize);
        const fitValue = (value: string) =>
            fitLine(value, room, spec.statValue, size => measurer(ctx, valueFont(value, size)));
        const measureLabel = measurer(ctx, labelFont);
        const block = spec.statValue + spec.statLabel * 1.5;

        if (row) {
            hero.stats.forEach((stat, index) => {
                const x = start + sign * index * slot;
                const value = fitValue(stat.value);
                const label = truncateToWidth(stat.label, room, measureLabel);
                if (draw) {
                    const font = valueFont(value.text, value.size);
                    textAt(frame, value.text, x, y + spec.statValue * 0.9, font, stat.tone);
                    textAt(frame, label, x, y + block, labelFont, C.inkSoft);
                }
            });
            y += block + spec.gap;
        } else {
            for (const stat of hero.stats) {
                const value = fitValue(stat.value);
                const label = truncateToWidth(stat.label, room, measureLabel);
                if (draw) {
                    const font = valueFont(value.text, value.size);
                    textAt(frame, value.text, start, y + spec.statValue * 0.9, font, stat.tone);
                    textAt(frame, label, start, y + block, labelFont, C.inkSoft);
                }
                y += block + spec.gap * 0.6;
            }
            y += spec.gap * 0.4;
        }
    }

    if (hero.keycap) {
        const label = hero.keycap.text;
        const fontAt = (size: number) => displayFont(fonts, label, size);
        const padX = spec.keycap * 0.9;
        const height = spec.keycap * 2.3;
        const lift = Math.round(height / 9);
        const { text, size } = fitLine(label, column.width - padX * 2, spec.keycap, at => measurer(ctx, fontAt(at)));
        const font = fontAt(size);
        const width = measurer(ctx, font)(text) + padX * 2;
        if (draw) {
            const x = rtl ? start - width : start;
            ctx.save();
            // A sticker slapped on at an angle, the way the reward moments in the app tilt.
            ctx.translate(x + width / 2, y + height / 2);
            ctx.rotate(((rtl ? 2.5 : -2.5) * Math.PI) / 180);
            keycap(
                ctx,
                -width / 2,
                -height / 2,
                width,
                height,
                hero.keycap.face,
                hero.keycap.edge,
                lift,
                height * 0.24,
            );
            ctx.font = font;
            ctx.fillStyle = C.void;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.direction = rtl ? "rtl" : "ltr";
            ctx.fillText(text, 0, spec.keycap * 0.06);
            ctx.restore();
        }
        y += height + lift;
    }
    return y;
}

/** The terminal frame: night body, deep title bar with a lime LED and the session path. */
function drawTerminal(frame: Frame, box: Box, path: string, draw: (body: Box) => void) {
    const C = frame.colors;
    const { ctx, spec, fonts } = frame;
    const { radius, bar, border, sticker, tilt } = spec.term;
    ctx.save();
    ctx.translate(box.x + box.width / 2, box.y + box.height / 2);
    ctx.rotate((tilt * Math.PI) / 180);
    const x = -box.width / 2;
    const y = -box.height / 2;

    // Sticker: the hard lime offset behind the hero terminal on the landing page.
    roundRect(ctx, x + sticker, y + sticker, box.width, box.height, radius);
    ctx.fillStyle = C.lime;
    ctx.fill();

    roundRect(ctx, x, y, box.width, box.height, radius);
    ctx.fillStyle = C.night;
    ctx.fill();

    ctx.save();
    roundRect(ctx, x, y, box.width, box.height, radius);
    ctx.clip();
    ctx.fillStyle = C.deep;
    ctx.fillRect(x, y, box.width, bar);
    ctx.fillStyle = C.line;
    ctx.fillRect(x, y + bar - border, box.width, border);
    ctx.restore();

    roundRect(ctx, x, y, box.width, box.height, radius);
    ctx.lineWidth = border;
    ctx.strokeStyle = C.line;
    ctx.stroke();

    const led = bar * 0.16;
    ctx.beginPath();
    ctx.arc(x + bar * 0.62, y + bar / 2, led, 0, Math.PI * 2);
    ctx.fillStyle = C.lime;
    ctx.fill();

    ctx.font = `400 ${spec.term.path}px ${fonts.mono}`;
    ctx.fillStyle = C.inkDim;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.direction = "ltr";
    const pathX = x + bar * 0.62 + led + bar * 0.34;
    ctx.fillText(
        truncateToWidth(path, box.width - (pathX - x) - bar * 0.5, measurer(ctx, ctx.font)),
        pathX,
        y + bar / 2,
    );

    const inset = bar * 0.5;
    draw({
        x: x + inset,
        y: y + bar + inset * 0.8,
        width: box.width - inset * 2,
        height: box.height - bar - inset * 1.6,
    });
    ctx.restore();
}

const pillWidthOf = (ctx: Ctx, text: string, font: string, height: number) =>
    measurer(ctx, font)(text) + height * 0.42 * 2;

/** A pill with mono text. Returns its width. */
export function pill(
    ctx: Ctx,
    x: number,
    cy: number,
    text: string,
    font: string,
    face: string,
    ink: string,
    height: number,
) {
    ctx.save();
    ctx.font = font;
    const padX = height * 0.42;
    const width = pillWidthOf(ctx, text, font, height);
    roundRect(ctx, x, cy - height / 2, width, height, height / 2);
    ctx.fillStyle = face;
    ctx.fill();
    ctx.fillStyle = ink;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.direction = "ltr";
    ctx.fillText(text, x + padX, cy + height * 0.04);
    ctx.restore();
    return width;
}

/** The stage map, small: a lane that fills with lime, one station per stage. */
function drawRailArt(frame: Frame, body: Box, art: Extract<PosterArt, { kind: "rail" }>) {
    const C = frame.colors;
    const { ctx, spec, fonts, rtl } = frame;
    const scale = spec.term.path / 17;
    const stations = art.stations;
    if (stations.length === 0) return;

    const step = Math.min(84 * scale, body.height / stations.length);
    const radius = Math.min(20 * scale, step * 0.3);
    const top = body.y + (body.height - step * (stations.length - 1)) / 2;
    const x = body.x + radius + 6 * scale;
    const laneWidth = Math.max(8, radius * 0.5);
    const lastDone = stations.reduce((last, s, i) => (s.total > 0 && s.done >= s.total ? i : last), -1);
    const fillTo = art.current >= 0 ? Math.max(lastDone, art.current) : lastDone;

    // Lane: grape-edge track, lime as far as the player has come.
    roundRect(ctx, x - laneWidth / 2, top, laneWidth, step * (stations.length - 1), laneWidth / 2);
    ctx.fillStyle = C.grapeEdge;
    ctx.fill();
    if (fillTo > 0) {
        roundRect(ctx, x - laneWidth / 2, top, laneWidth, step * fillTo, laneWidth / 2);
        ctx.fillStyle = C.lime;
        ctx.fill();
    }

    const nameFontAt = (size: number) => `600 ${size}px ${fonts.sans}`;
    const countFont = `400 ${Math.round(16 * scale)}px ${fonts.mono}`;
    const pillFont = `600 ${Math.round(13 * scale)}px ${fonts.mono}`;
    const pillHeight = 24 * scale;
    const labelX = x + radius + 20 * scale;
    const isCurrent = (station: RailStation, index: number) =>
        index === art.current && !(station.total > 0 && station.done >= station.total);
    const roomForName = (station: RailStation, index: number) => {
        const pillWidth =
            isCurrent(station, index) && art.currentLabel
                ? pillWidthOf(ctx, art.currentLabel, pillFont, pillHeight) + 10 * scale
                : 0;
        const countWidth = measurer(ctx, countFont)(outOf(station.done, station.total, frame.language));
        return Math.max(20, body.x + body.width - labelX - pillWidth - countWidth - 16 * scale);
    };
    // One size for all the names, the smallest any of them needs
    const nameFont = nameFontAt(
        Math.min(
            ...stations.map(
                (station, index) =>
                    fitLine(station.name, roomForName(station, index), Math.round(20 * scale), size =>
                        measurer(ctx, nameFontAt(size)),
                    ).size,
            ),
        ),
    );

    stations.forEach((station, index) => {
        const y = top + index * step;
        const complete = station.total > 0 && station.done >= station.total;
        const current = isCurrent(station, index);
        const started = station.done > 0;

        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle = complete ? C.lime : current || started ? C.night : C.grape;
        ctx.fill();
        ctx.lineWidth = Math.max(3, 4 * scale);
        ctx.strokeStyle = complete ? C.limeEdge : current ? C.lime : started ? C.line : C.grapeEdge;
        ctx.stroke();
        if (complete) check(ctx, x, y, radius * 1.1, C.void);
        else if (!current && !started) padlock(ctx, x, y, radius * 0.95, C.inkSoft);
        else {
            ctx.beginPath();
            ctx.arc(x, y, radius * 0.36, 0, Math.PI * 2);
            ctx.fillStyle = current ? C.lime : C.inkDim;
            ctx.fill();
        }

        let cursor = labelX;
        if (current && art.currentLabel) {
            cursor += pill(ctx, cursor, y, art.currentLabel, pillFont, C.lime, C.void, pillHeight) + 10 * scale;
        }
        ctx.textBaseline = "middle";
        ctx.textAlign = "left";
        const count = outOf(station.done, station.total, frame.language);
        ctx.font = nameFont;
        // The rail keeps the terminal's left-to-right layout, but a Persian stage name still has to
        // run right to left inside itself, or "مقدمه‌ای بر Git" comes out in the wrong word order.
        ctx.direction = rtl ? "rtl" : "ltr";
        const name = truncateToWidth(station.name, roomForName(station, index), measurer(ctx, nameFont));
        ctx.fillStyle = complete || current || started ? C.ink : C.inkSoft;
        ctx.fillText(name, cursor, y + 1);
        cursor += ctx.measureText(name).width + 12 * scale;
        ctx.font = countFont;
        ctx.fillStyle = complete ? C.lime : C.inkDim;
        ctx.fillText(count, cursor, y + 1);
    });
}

/** A high-score screen: the number in gold, the best below it. */
function drawScoreArt(frame: Frame, body: Box, art: Extract<PosterArt, { kind: "score" }>) {
    const C = frame.colors;
    const { ctx, spec, fonts, rtl } = frame;
    const scale = spec.term.path / 17;
    const cx = body.x + body.width / 2;

    ctx.textAlign = "center";
    ctx.direction = rtl ? "rtl" : "ltr";
    ctx.textBaseline = "alphabetic";

    const labelSize = Math.round(20 * scale);
    const drawLabel = (text: string, baseline: number, color: string) => {
        const fontAt = (size: number) => `600 ${size}px ${fonts.mono}`;
        const line = fitLine(text, body.width, labelSize, size => measurer(ctx, fontAt(size)));
        ctx.font = fontAt(line.size);
        ctx.fillStyle = color;
        ctx.fillText(line.text, cx, baseline);
    };
    const scoreFit = fitText(art.score, body.width * 0.9, 1, Math.round(120 * scale), Math.round(48 * scale), size =>
        measurer(ctx, displayFont(fonts, art.score, size)),
    );
    const block = labelSize * 1.8 + scoreFit.size + (art.best ? labelSize * 2.2 : 0);
    let y = body.y + (body.height - block) / 2 + labelSize;
    drawLabel(art.scoreLabel, y, C.inkDim);

    y += labelSize * 0.8 + scoreFit.size * 0.9;
    // Gold numerals on a gold-edge drop: the coin counter's own treatment, blown up.
    ctx.font = displayFont(fonts, art.score, scoreFit.size);
    ctx.fillStyle = C.goldEdge;
    ctx.fillText(scoreFit.lines[0] ?? art.score, cx, y + Math.max(4, scoreFit.size / 16));
    ctx.fillStyle = C.gold;
    ctx.fillText(scoreFit.lines[0] ?? art.score, cx, y);

    if (!art.best) return;
    drawLabel(art.best, y + labelSize * 2, C.inkSoft);
}

function drawArt(frame: Frame, box: Box, art: PosterArt) {
    drawTerminal(frame, box, art.path, body => {
        if (art.kind === "rail") drawRailArt(frame, body, art);
        else if (art.kind === "score") drawScoreArt(frame, body, art);
        else art.draw(frame, body);
    });
}

/** The landing page's lime command ticker, now carrying the card's call to action. */
function drawTicker(frame: Frame, phrase: string) {
    const C = frame.colors;
    const { ctx, spec, fonts, rtl } = frame;
    const { center, height, angle, size } = spec.ticker;
    ctx.save();
    ctx.translate(spec.width / 2, center);
    ctx.rotate((angle * Math.PI) / 180);
    const w = spec.width * 1.2;
    ctx.fillStyle = C.lime;
    ctx.fillRect(-w / 2, -height / 2, w, height);
    ctx.fillStyle = C.limeEdge;
    const edge = Math.max(4, height / 14);
    ctx.fillRect(-w / 2, -height / 2, w, edge);
    ctx.fillRect(-w / 2, height / 2 - edge, w, edge);

    ctx.font = displayFont(fonts, phrase, size);
    ctx.fillStyle = C.void;
    ctx.textBaseline = "middle";
    ctx.direction = rtl ? "rtl" : "ltr";
    ctx.textAlign = "left";
    const unit = `${phrase}  ✦  ${frame.theme.host}  ✦  `;
    const unitWidth = Math.max(1, ctx.measureText(unit).width);
    // Start the run so the URL sits near the middle of the card, where nothing covers it.
    let x = -w / 2 - unitWidth * 0.35;
    while (x < w / 2) {
        ctx.fillText(unit, x, size * 0.06);
        x += unitWidth;
    }
    ctx.restore();
}

function drawTagline(frame: Frame, text: string) {
    const C = frame.colors;
    const { ctx, spec, fonts, rtl } = frame;
    const fontAt = (size: number) => `600 ${size}px ${fonts.sans}`;
    const line = fitLine(text, spec.width - spec.pad * 2, spec.label, size => measurer(ctx, fontAt(size)));
    ctx.save();
    ctx.font = fontAt(line.size);
    ctx.fillStyle = C.inkSoft;
    ctx.textAlign = "center";
    ctx.direction = rtl ? "rtl" : "ltr";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(line.text, spec.width / 2, spec.height - spec.pad * 0.75);
    ctx.restore();
}

function layoutCard(frame: Frame, hero: PosterHero, t: Translate) {
    const { spec, rtl } = frame;
    const mirror = (box: Box): Box => (rtl ? { ...box, x: spec.width - box.x - box.width } : box);
    const headerBottom = spec.headerTop + spec.mark + spec.gap * 1.4;

    if (spec.layout === "side") {
        const column = mirror({ x: spec.pad, y: 0, width: 540, height: 0 });
        const art = { x: 656, y: 58, width: 486, height: 452 };
        // A short column (a score, a rank) sits centred beside the terminal instead of leaving the
        // lower half of the card empty; a full one starts right under the logo as before.
        const place = (top: number, draw: boolean) => {
            const headBottom = drawHead(frame, hero, { x: column.x, width: column.width, top }, draw);
            return drawBadges(
                frame,
                hero,
                { x: column.x, width: column.width, top: headBottom + spec.gap },
                "row",
                draw,
            );
        };
        const height = place(headerBottom, false) - headerBottom;
        const room = art.y + art.height - headerBottom;
        place(headerBottom + Math.max(0, (room - height) / 2), true);
        drawArt(frame, mirror(art), hero.art);
        drawTicker(frame, hero.ticker);
        return;
    }

    const full = { x: spec.pad, width: spec.width - spec.pad * 2, top: headerBottom };
    const headBottom = drawHead(frame, hero, full, true);

    if (spec.layout === "split") {
        const leftWidth = 330;
        const top = headBottom + spec.gap * 1.3;
        const left = mirror({ x: spec.pad, y: top, width: leftWidth, height: 0 });
        drawBadges(frame, hero, { x: left.x, width: left.width, top }, "stack", true);
        const artX = spec.pad + leftWidth + spec.gap * 1.4;
        const artBottom = spec.ticker.center - spec.ticker.height - spec.gap * 0.4;
        const artTop = Math.min(top + spec.gap * 0.2, artBottom - 300);
        drawArt(
            frame,
            mirror({ x: artX, y: artTop, width: spec.width - spec.pad - artX, height: artBottom - artTop }),
            hero.art,
        );
        drawTicker(frame, hero.ticker);
        return;
    }

    // Story: everything stacked, the art gets whatever height is left.
    const badgesBottom = drawBadges(frame, hero, { ...full, top: headBottom + spec.gap * 1.2 }, "row", true);
    const artTop = badgesBottom + spec.gap * 1.6;
    const artBottom = spec.ticker.center - spec.ticker.height - spec.gap;
    drawArt(
        frame,
        mirror({ x: spec.pad, y: artTop, width: spec.width - spec.pad * 2, height: Math.max(360, artBottom - artTop) }),
        hero.art,
    );
    drawTicker(frame, hero.ticker);
    drawTagline(frame, t("share.card.footer"));
}

/** Draws a poster in one format onto a new canvas. */
export async function renderPoster(
    content: PosterHero,
    format: ShareFormatId,
    theme: PosterTheme,
    { t, language }: RenderPosterOptions,
): Promise<HTMLCanvasElement> {
    const hero = displayCapitals(content, language);
    const spec = SPECS[format];
    const fonts = resolveFonts();
    await loadFonts(fonts, `${heroText(hero)} ${t("share.card.footer")} ${theme.brandName} 0123456789`);

    const canvas = document.createElement("canvas");
    canvas.width = spec.width;
    canvas.height = spec.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas is not supported in this browser");

    const frame: Frame = { ctx, colors: theme.colors, theme, spec, fonts, language, rtl: isRightToLeft(language) };
    drawBackground(frame);
    drawHeader(frame);
    layoutCard(frame, hero, t);
    return canvas;
}

export async function renderPosterBlob(
    hero: PosterHero,
    format: ShareFormatId,
    theme: PosterTheme,
    options: RenderPosterOptions,
): Promise<Blob> {
    return canvasToBlob(await renderPoster(hero, format, theme, options));
}
