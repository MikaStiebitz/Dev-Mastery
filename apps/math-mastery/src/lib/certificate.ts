import type { CourseCertificate } from "@mastery/app";

/**
 * A course certificate is an honest completion certificate issued by Math Mastery itself (every level
 * done, the final exam passed), not an accredited qualification. This file builds its image as an SVG
 * string, so the same text can be shown, downloaded and printed. The name on it is typed by the
 * learner and stays on the device.
 */

export const CERTIFICATE_ISSUER = "Math Mastery";
export const CERTIFICATE_SIZE = { width: 2000, height: 1414 } as const;
export const CERTIFICATE_NAME_KEY = "math-mastery-certificate-name";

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
    /** The writing direction of the texts; left to right when left out. */
    direction?: "ltr" | "rtl";
    title: string;
    awarded: string;
    name: string;
    forCompleting: string;
    course: string;
    detail: string;
    date: string;
    id: string;
    footer: string;
}

/** How wide a line may get: the sheet without its frame and a margin. */
const LINE_WIDTH = 1760;

/** The font size at which a line fits on the sheet: SVG text does not wrap, and a long name must not run over the frame. */
export function fittingSize(value: string, size: number): number {
    // Marks sit above or below their letter and take no room of their own. A letter is a good half em wide.
    const letters = [...value.replace(/[\p{M}\u200c\u2066-\u2069]/gu, "")].length;
    return Math.min(size, Math.floor(LINE_WIDTH / (Math.max(1, letters) * 0.55)));
}

/** The certificate as an SVG document. Colours are fixed (it is an image, not a themed panel). */
export function certificateSvg(text: CertificateText): string {
    const { width, height } = CERTIFICATE_SIZE;
    const direction = text.direction === "rtl" ? ` direction="rtl"` : "";
    const line = (
        y: number,
        size: number,
        weight: number,
        fill: string,
        value: string,
        family = "Georgia, 'Times New Roman', serif",
    ) =>
        `<text x="${width / 2}" y="${y}" text-anchor="middle"${direction} font-family="${family}" font-size="${fittingSize(value, size)}" font-weight="${weight}" fill="${fill}">${escapeXml(value)}</text>`;
    return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${escapeXml(text.title)}">`,
        `<rect width="${width}" height="${height}" fill="#f7f5ec"/>`,
        `<rect x="48" y="48" width="${width - 96}" height="${height - 96}" fill="none" stroke="#1f4d33" stroke-width="10"/>`,
        `<rect x="76" y="76" width="${width - 152}" height="${height - 152}" fill="none" stroke="#1f4d33" stroke-width="3"/>`,
        `<circle cx="${width / 2}" cy="250" r="86" fill="#1f4d33"/>`,
        `<text x="${width / 2}" y="288" text-anchor="middle" font-family="system-ui, sans-serif" font-size="110" font-weight="800" fill="#f4e06a">Σ</text>`,
        line(450, 78, 700, "#14231a", text.title),
        line(540, 40, 400, "#56645a", text.awarded),
        line(700, 112, 700, "#1f4d33", text.name),
        `<line x1="520" y1="740" x2="${width - 520}" y2="740" stroke="#1f4d33" stroke-width="3"/>`,
        line(830, 40, 400, "#56645a", text.forCompleting),
        line(950, 92, 700, "#14231a", text.course),
        line(1040, 40, 400, "#56645a", text.detail),
        line(1230, 36, 400, "#14231a", `${text.date}   ·   ${text.id}`, "ui-monospace, Menlo, monospace"),
        line(1290, 30, 400, "#56645a", text.footer, "system-ui, sans-serif"),
        `</svg>`,
    ].join("");
}
