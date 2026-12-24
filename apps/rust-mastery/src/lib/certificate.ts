import type { CourseCertificate } from "@mastery/app";
import { textDirection } from "@mastery/i18n/languages";

/**
 * A course certificate is an honest completion certificate issued by Rust Mastery itself (every level
 * done, the final exam passed), not an accredited qualification. This file builds its image as an SVG
 * string, so the same text can be shown, downloaded and printed. The name on it is typed by the
 * learner and stays on the device.
 */

export const CERTIFICATE_ISSUER = "Rust Mastery";
export const CERTIFICATE_SIZE = { width: 2000, height: 1414 } as const;
export const CERTIFICATE_NAME_KEY = "rust-mastery-certificate-name";

/** A short ID that is the same for the same certificate: no secret, just a tidy reference. */
export function certificateId(certificate: Pick<CourseCertificate, "course" | "earnedAt">): string {
    let hash = 5381;
    for (const char of `${certificate.course}|${certificate.earnedAt}`) hash = ((hash * 33) ^ char.charCodeAt(0)) >>> 0;
    return `RM-${certificate.course.slice(0, 3).toUpperCase()}-${hash.toString(36).toUpperCase().padStart(6, "0").slice(-6)}`;
}

export function escapeXml(text: string): string {
    return text.replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);
}

export interface CertificateText {
    title: string;
    awarded: string;
    name: string;
    forCompleting: string;
    course: string;
    detail: string;
    date: string;
    id: string;
    footer: string;
    /** The language of the texts: it decides from which side they read. */
    language: string;
}

/** The space between the frame's sides. */
const LINE_WIDTH = 1800;
/** About how wide a letter is, as a part of the font size: an SVG string cannot measure its text. */
const LETTER_WIDTH = 0.52;

/** The font size, smaller for a line that would run into the frame. Marks above and below a letter take no space. */
function fittingSize(value: string, size: number): number {
    const letters = value.replace(/\p{M}/gu, "").length;
    return Math.min(size, Math.floor(LINE_WIDTH / (LETTER_WIDTH * Math.max(1, letters))));
}

/** The certificate as an SVG document. Colours are fixed (it is an image, not a themed panel). */
export function certificateSvg(text: CertificateText): string {
    const { width, height } = CERTIFICATE_SIZE;
    const direction = textDirection(text.language);
    const line = (
        y: number,
        size: number,
        weight: number,
        fill: string,
        value: string,
        family = "Georgia, 'Times New Roman', serif",
    ) =>
        `<text x="${width / 2}" y="${y}" text-anchor="middle" direction="${direction}" font-family="${family}" font-size="${fittingSize(value, size)}" font-weight="${weight}" fill="${fill}">${escapeXml(value)}</text>`;
    return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" lang="${text.language}" role="img" aria-label="${escapeXml(text.title)}">`,
        `<rect width="${width}" height="${height}" fill="#fbf6ef"/>`,
        `<rect x="48" y="48" width="${width - 96}" height="${height - 96}" fill="none" stroke="#b7410e" stroke-width="10"/>`,
        `<rect x="76" y="76" width="${width - 152}" height="${height - 152}" fill="none" stroke="#b7410e" stroke-width="3"/>`,
        `<circle cx="${width / 2}" cy="250" r="86" fill="#b7410e"/>`,
        `<text x="${width / 2}" y="288" text-anchor="middle" font-family="system-ui, sans-serif" font-size="110" font-weight="800" fill="#fbf6ef">R</text>`,
        line(450, 78, 700, "#2a1a10", text.title),
        line(540, 40, 400, "#6b5444", text.awarded),
        line(700, 112, 700, "#b7410e", text.name),
        `<line x1="520" y1="740" x2="${width - 520}" y2="740" stroke="#b7410e" stroke-width="3"/>`,
        line(830, 40, 400, "#6b5444", text.forCompleting),
        line(950, 92, 700, "#2a1a10", text.course),
        line(1040, 40, 400, "#6b5444", text.detail),
        line(1260, 36, 400, "#2a1a10", `${text.date}   ·   ${text.id}`, "ui-monospace, Menlo, monospace"),
        line(1320, 30, 400, "#6b5444", text.footer, "system-ui, sans-serif"),
        `</svg>`,
    ].join("");
}
