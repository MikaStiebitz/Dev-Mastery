import { withoutMarks } from "@mastery/i18n/bidi";
import { fillTemplate } from "@mastery/i18n/fillTemplate";
import { isRightToLeft } from "@mastery/i18n/languages";
import { L, localize } from "@mastery/i18n/text";

import { courseLevels, type Course, type Localized } from "~/content";
import { findExam } from "~/content/exams";
import type { ExamResults } from "~/lib/exam/results";
import { isCourseFinished, type Progress } from "~/lib/progress";
import { pageUrl } from "~/lib/site";

/**
 * Course certificates: one per course, earned with every level of the course done AND its final
 * exam passed. Honest completion certificates issued by SQL Mastery itself, not an accredited
 * qualification; the issuer on the image and in LinkedIn's form is always SQL Mastery.
 *
 * The certificate share card (lib/share/kinds/certificate.ts) draws the same image from the same
 * facts, and issues the certificate through `issueCertificate()` so date and ID match the download.
 */

export const CERTIFICATE_ISSUER = "SQL Mastery";
export const CERTIFICATE_SIGNATORY = "Mika Stiebitz";
export const CERTIFICATE_DOMAIN = "sqlmastery.app";
/** localStorage: course id → { date first issued, name issued to } on this device. */
export const CERTIFICATE_ISSUED_KEY = "sql-mastery-certificate-issued";
/** localStorage: course ids whose certificate was earned on this device. Kept even if a course grows. */
export const CERTIFICATE_KEPT_KEY = "sql-mastery-certificate-kept";
/** Fired on this page when the kept or issued certificates change (storage events only reach other tabs). */
export const CERTIFICATES_CHANGE_EVENT = "sql-mastery-certificates-change";

/** A4 landscape, the shape people expect of a certificate. */
export const CERTIFICATE_SIZE = { width: 2000, height: 1414 } as const;

/** The name a certificate gives each course: fuller than the course tab's "Beginner". */
const CERTIFICATE_TITLES: Record<string, Localized> = {
    beginner: L("SQL Fundamentals", "SQL-Grundlagen"),
    "sql-advanced": L("Advanced SQL", "SQL für Fortgeschrittene"),
    "sql-pro": L("Professional SQL", "SQL für Profis"),
};

export function certificateTitle(course: Course): Localized {
    return CERTIFICATE_TITLES[course.id] ?? course.title;
}

export interface Certificate {
    course: Course;
    levelsTotal: number;
    levelsDone: number;
    /**
     * Levels the certificate vouches for: the whole course, or for a kept certificate whose course has
     * grown since, the levels that were done.
     */
    levelsCertified: number;
    stagesTotal: number;
    levelsComplete: boolean;
    /** The passed exam's best result; null while it is not passed. */
    exam: { solved: number; total: number } | null;
    /** Every level done, exam still to pass: the certificate is one exam away. */
    examPending: boolean;
    earned: boolean;
}

/**
 * `kept`: the certificate was earned before (see `isCertificateKept`). A certificate is never taken
 * back: not when levels are added to its course, and not when the rules change.
 */
export function getCertificate(course: Course, progress: Progress, exams: ExamResults, kept = false): Certificate {
    const levels = courseLevels(course);
    const levelsDone = levels.filter(entry => progress.levels[entry.level.id]).length;
    const allDone = levels.length > 0 && levelsDone === levels.length;
    // Finished before levels were added to the course counts too (content/legacy.ts).
    const levelsComplete = allDone || isCourseFinished(progress, course);
    const record = exams[course.id];
    // A course without an exam (none yet) cannot be certified: the exam is what the certificate says.
    const exam = findExam(course.id) && record?.passed ? { solved: record.bestSolved, total: record.total } : null;
    const earned = (levelsComplete && exam !== null) || kept;
    return {
        course,
        levelsTotal: levels.length,
        levelsDone,
        levelsCertified: allDone || !(kept || levelsComplete) ? levels.length : levelsDone || levels.length,
        stagesTotal: course.stages.length,
        levelsComplete,
        exam,
        examPending: levelsComplete && !earned,
        earned,
    };
}

function readKept(): string[] {
    try {
        const parsed: unknown = JSON.parse(localStorage.getItem(CERTIFICATE_KEPT_KEY) ?? "[]");
        return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
    } catch {
        return [];
    }
}

/** The course's certificate was earned on this device before: remembered, or issued (downloaded or shared). */
export function isCertificateKept(courseId: string): boolean {
    return readKept().includes(courseId) || getIssued(courseId) !== undefined;
}

/** Remember an earned certificate, so a later change to the course cannot take it back. */
export function rememberCertificate(courseId: string): void {
    const kept = readKept();
    if (kept.includes(courseId)) return;
    try {
        localStorage.setItem(CERTIFICATE_KEPT_KEY, JSON.stringify([...kept, courseId]));
        window.dispatchEvent(new Event(CERTIFICATES_CHANGE_EVENT));
    } catch {
        // Storage blocked: the certificate shows while progress says so, it just is not remembered.
    }
}

/** Short, stable, readable id: the same name, course and date always give the same one. */
export function getCertificateId(name: string, courseId: string, issuedAt: Date): string {
    const input = `${name.trim().toLowerCase()}|sql:${courseId}|${formatIsoDate(issuedAt)}`;
    let hash = 0x811c9dc5; // FNV-1a
    for (let i = 0; i < input.length; i++) {
        hash ^= input.charCodeAt(i);
        hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    const code = hash.toString(36).toUpperCase().padStart(7, "0").slice(-7);
    const tier = courseId.replace(/^sql-/, "").slice(0, 3).toUpperCase();
    return `SM-${tier}-${code}`;
}

export function formatIsoDate(date: Date): string {
    return date.toISOString().slice(0, 10);
}

// ── Issued certificates ──────────────────────────────────────────────────────

export interface IssuedCertificate {
    /** ISO date (yyyy-mm-dd) of the first download. */
    date: string;
    name: string;
}

function readIssued(): Record<string, IssuedCertificate> {
    try {
        const data = JSON.parse(localStorage.getItem(CERTIFICATE_ISSUED_KEY) ?? "{}") as Record<string, unknown>;
        const issued: Record<string, IssuedCertificate> = {};
        for (const [course, value] of Object.entries(data ?? {})) {
            const entry = value as Partial<IssuedCertificate>;
            if (
                typeof entry?.date === "string" &&
                /^\d{4}-\d{2}-\d{2}$/.test(entry.date) &&
                typeof entry.name === "string"
            ) {
                issued[course] = { date: entry.date, name: entry.name };
            }
        }
        return issued;
    } catch {
        return {};
    }
}

/** The certificate issued for a course on this device, if any. */
export function getIssued(courseId: string): IssuedCertificate | undefined {
    return readIssued()[courseId];
}

/**
 * Issues a course's certificate to `name`: the first time, today's date is kept, so the ID stays the
 * same for every later download. A new name keeps the date.
 */
export function issueCertificate(courseId: string, name: string, now = new Date()): IssuedCertificate {
    const all = readIssued();
    const entry = { date: all[courseId]?.date ?? formatIsoDate(now), name: name.trim() };
    try {
        localStorage.setItem(CERTIFICATE_ISSUED_KEY, JSON.stringify({ ...all, [courseId]: entry }));
        window.dispatchEvent(new Event(CERTIFICATES_CHANGE_EVENT));
    } catch {
        // Storage blocked: the certificate still downloads, the date is just not kept.
    }
    return entry;
}

/** LinkedIn's "Add to profile → Licenses & certifications" form, prefilled. */
export function getLinkedInAddToProfileUrl(title: string, certId: string, issuedAt: Date): string {
    const params = new URLSearchParams({
        startTask: "CERTIFICATION_NAME",
        name: `SQL Mastery: ${withoutMarks(title)}`,
        organizationName: CERTIFICATE_ISSUER,
        issueYear: String(issuedAt.getUTCFullYear()),
        issueMonth: String(issuedAt.getUTCMonth() + 1),
        certUrl: pageUrl("/"),
        certId,
    });
    return `https://www.linkedin.com/profile/add?${params.toString()}`;
}

// ── The image ────────────────────────────────────────────────────────────────

/** Every line of text on the certificate, already in the learner's language. */
export interface CertificateText {
    name: string;
    date: string;
    completed: string;
    title: string;
    scope: string;
    exam: string;
    role: string;
    idLine: string;
    badge: [string, string];
    seal: string;
    /** Written right to left: the whole sheet is mirrored. */
    rightToLeft: boolean;
}

/** What the certificate says, independent of the language it is written in. */
export interface CertificateFacts {
    name: string;
    courseId: string;
    title: Localized;
    /** ISO date (yyyy-mm-dd) the certificate is issued on. */
    date: string;
    levelsTotal: number;
    stagesTotal: number;
    examSolved: number;
    examTotal: number;
}

/** The facts of an earned certificate, issued to `name` on `date`. */
export function certificateFacts(certificate: Certificate, name: string, date: string): CertificateFacts {
    return {
        name: name.trim(),
        courseId: certificate.course.id,
        title: certificateTitle(certificate.course),
        date,
        levelsTotal: certificate.levelsCertified,
        stagesTotal: certificate.stagesTotal,
        examSolved: certificate.exam?.solved ?? 0,
        examTotal: certificate.exam?.total ?? 0,
    };
}

/** Noon UTC of an ISO date, so the day is the same in every time zone. */
export const issueDate = (date: string) => new Date(`${date}T12:00:00Z`);

/**
 * Every line of the certificate in one language. `t` is the plain translation lookup (key → text),
 * so the panel and the share card (which only gets a plain lookup) write the same certificate.
 */
export function certificateText(
    facts: CertificateFacts,
    t: (key: string) => string,
    language: string,
): CertificateText {
    const date = issueDate(facts.date);
    const id = getCertificateId(facts.name, facts.courseId, date);
    return {
        name: facts.name,
        date: date.toLocaleDateString(language, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }),
        completed: t("cert.img.completed"),
        title: localize(facts.title, language),
        scope: fillTemplate(t("cert.img.scope"), { levels: facts.levelsTotal, stages: facts.stagesTotal }, language),
        exam: fillTemplate(t("cert.img.exam"), { solved: facts.examSolved, total: facts.examTotal }, language),
        role: t("cert.img.role"),
        idLine: fillTemplate(t("cert.img.id"), { id }, language),
        badge: [t("cert.img.badge1"), t("cert.img.badge2")],
        seal: t("cert.img.seal"),
        rightToLeft: isRightToLeft(language),
    };
}

/** Hex copies of the Tiefsee tokens: canvas does not read CSS variables. */
const COLORS = {
    paper: "#FFFFFF",
    band: "#030D1B",
    cobalt: "#2F55D4",
    amber: "#FFAE3B",
    amberEdge: "#C3610D",
    ink: "#0B1424",
    sub: "#4A5670",
    faint: "#7E889C",
    line: "#DDE3EE",
} as const;

const SERIF = '"SM Certificate Serif", Georgia, serif';
const SANS = '"SM Certificate Sans", system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
const SCRIPT = '"SM Certificate Signature", "Snell Roundhand", "Segoe Script", cursive';

/** The certificate's own fonts, served from /public so every device renders the same image. */
const FONT_FILES: [family: string, weight: string, file: string, unicodeRange?: string][] = [
    ["SM Certificate Serif", "400", "instrument-serif-latin-400-normal.woff2"],
    // ğ, ş, İ: only the large line with the name shows another font's letters
    ["SM Certificate Serif", "400", "instrument-serif-latin-ext-400-normal.woff2", "U+0100-02BA, U+1E00-1EFF"],
    ["SM Certificate Sans", "400", "inter-latin-400-normal.woff2"],
    ["SM Certificate Sans", "600", "inter-latin-600-normal.woff2"],
    ["SM Certificate Sans", "700", "inter-latin-700-normal.woff2"],
    ["SM Certificate Signature", "400", "mrs-saint-delafield-latin-400-normal.woff2"],
];

let fontsReady: Promise<void> | null = null;

/** Loads the fonts once. A font that fails falls back to the next family in its stack. */
function loadCertificateFonts(): Promise<void> {
    const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
    fontsReady ??= Promise.allSettled(
        FONT_FILES.map(async ([family, weight, file, unicodeRange]) => {
            const face = new FontFace(family, `url(${base}/fonts/certificate/${file})`, { weight, unicodeRange });
            document.fonts.add(await face.load());
        }),
    ).then(() => undefined);
    return fontsReady;
}

/** Shrinks the font until the text fits, so long names never overflow. */
function fitText(
    ctx: CanvasRenderingContext2D,
    text: string,
    maxWidth: number,
    start: number,
    font: string,
    weight = 400,
) {
    let size = start;
    do {
        ctx.font = `${weight} ${size}px ${font}`;
        size -= 2;
    } while (ctx.measureText(text).width > maxWidth && size > 24);
}

/** Draws the certificate and returns the canvas. Browser only. */
export async function renderCertificate(text: CertificateText): Promise<HTMLCanvasElement> {
    if (!text.name.trim()) throw new Error("A name is required to issue a certificate");
    await loadCertificateFonts();

    const { width: W, height: H } = CERTIFICATE_SIZE;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas is not supported in this browser");

    ctx.fillStyle = COLORS.paper;
    ctx.fillRect(0, 0, W, H);

    // The navy band at the end of the line (right, in Persian left), with an amber ribbon and the seal.
    const bandWidth = 560;
    const bx = text.rightToLeft ? 0 : W - bandWidth;
    const cx = bx + bandWidth / 2;
    ctx.fillStyle = COLORS.band;
    ctx.fillRect(bx, 0, bandWidth, H);
    ctx.fillStyle = COLORS.amber;
    ctx.beginPath();
    ctx.moveTo(cx - 130, 0);
    ctx.lineTo(cx + 130, 0);
    ctx.lineTo(cx + 130, 760);
    ctx.lineTo(cx, 700);
    ctx.lineTo(cx - 130, 760);
    ctx.closePath();
    ctx.fill();
    drawSeal(ctx, cx, 520, 190, text.seal);
    ctx.fillStyle = COLORS.amber;
    ctx.font = `600 30px ${SANS}`;
    drawSpaced(ctx, text.badge[0], cx, 900, 10);
    drawSpaced(ctx, text.badge[1], cx, 950, 10);

    const margin = 150;
    const start = text.rightToLeft ? W - margin : margin;
    const forward = text.rightToLeft ? -1 : 1;
    const maxWidth = W - bandWidth - margin - 120;
    ctx.direction = text.rightToLeft ? "rtl" : "ltr";
    ctx.textAlign = "start";
    ctx.textBaseline = "alphabetic";

    ctx.fillStyle = COLORS.sub;
    ctx.font = `400 34px ${SANS}`;
    ctx.fillText(text.date, start, 250);

    ctx.fillStyle = COLORS.ink;
    fitText(ctx, text.name.trim(), maxWidth, 132, SERIF);
    ctx.fillText(text.name.trim(), start, 420);

    ctx.fillStyle = COLORS.sub;
    fitText(ctx, text.completed, maxWidth, 36, SANS);
    ctx.fillText(text.completed, start, 520);

    ctx.fillStyle = COLORS.ink;
    fitText(ctx, text.title, maxWidth, 84, SANS, 700);
    ctx.fillText(text.title, start, 635);

    ctx.fillStyle = COLORS.sub;
    // Two lines of one sentence: both in the size the longer one needs.
    const scopeIsLonger = ctx.measureText(text.scope).width > ctx.measureText(text.exam).width;
    fitText(ctx, scopeIsLonger ? text.scope : text.exam, maxWidth, 32, SANS);
    ctx.fillText(text.scope, start, 720);
    ctx.fillText(text.exam, start, 768);

    // The signature.
    ctx.fillStyle = COLORS.ink;
    ctx.font = `400 110px ${SCRIPT}`;
    ctx.fillText(CERTIFICATE_SIGNATORY, start + 10 * forward, 1090);
    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(start, 1116);
    ctx.lineTo(start + 560 * forward, 1116);
    ctx.stroke();
    ctx.fillStyle = COLORS.ink;
    ctx.font = `600 30px ${SANS}`;
    ctx.fillText(CERTIFICATE_SIGNATORY, start, 1162);
    ctx.fillStyle = COLORS.sub;
    ctx.font = `400 26px ${SANS}`;
    ctx.fillText(text.role, start, 1200);

    ctx.fillStyle = COLORS.faint;
    ctx.font = `400 24px ${SANS}`;
    ctx.fillText(text.idLine, start, H - 90);

    return canvas;
}

/** Persian letters join and Hindi letters hang from one line, so neither can be set letter by letter. */
const JOINED_SCRIPT = /[\p{Script=Arabic}\p{Script=Devanagari}]/u;

function drawSpaced(ctx: CanvasRenderingContext2D, text: string, cx: number, y: number, spacing: number) {
    if (JOINED_SCRIPT.test(text)) {
        ctx.save();
        ctx.textAlign = "center";
        ctx.fillText(text, cx, y);
        ctx.restore();
        return;
    }
    const chars = [...text];
    const widths = chars.map(c => ctx.measureText(c).width + spacing);
    let x = cx - (widths.reduce((a, b) => a + b, 0) - spacing) / 2;
    ctx.save();
    ctx.textAlign = "left";
    chars.forEach((c, i) => {
        ctx.fillText(c, x, y);
        x += widths[i]!;
    });
    ctx.restore();
}

/** The database mark from public/icon.svg (a cylinder), drawn in a 64-unit box scaled to `size`. */
function drawMark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 64, size / 64);
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.ellipse(32, 19, 15, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(17, 19);
    ctx.lineTo(17, 45);
    ctx.ellipse(32, 45, 15, 6, 0, Math.PI, 0, true);
    ctx.lineTo(47, 19);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(32, 32, 15, 6, 0, Math.PI, 0, true);
    ctx.stroke();
    ctx.restore();
}

function drawSeal(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, label: string) {
    ctx.fillStyle = COLORS.cobalt;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 58, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#FFFFFF";
    let size = Math.round(r * 0.15);
    ctx.font = `600 ${size}px ${SANS}`;
    ctx.textAlign = "center";
    const radius = r - 35;
    const drawAt = (piece: string, angle: number, sink = 6) => {
        ctx.save();
        ctx.translate(cx + radius * Math.cos(angle), cy + radius * Math.sin(angle));
        ctx.rotate(angle + Math.PI / 2);
        ctx.fillText(piece, 0, sink);
        ctx.restore();
    };
    if (JOINED_SCRIPT.test(label)) {
        // Word by word, each as wide as it is, the rest of the ring shared out between them
        const words = label.split(/\s+/).filter(Boolean);
        // A word is straight, the ring is not: as large as the ends of the longest word allow
        const [inner, outer] = [r - 54, r - 16];
        const reach = (word: string) => {
            const ink = ctx.measureText(word);
            const lowest = inner + ink.actualBoundingBoxDescent;
            return { lowest, highest: Math.sqrt(outer ** 2 - (ink.width / 2) ** 2) - ink.actualBoundingBoxAscent };
        };
        while (size > 16 && words.some(word => reach(word).highest < reach(word).lowest)) {
            ctx.font = `600 ${--size}px ${SANS}`;
        }
        const spans = words.map(word => ctx.measureText(word).width / radius);
        const gap = Math.max(0, (Math.PI * 2 - spans.reduce((a, b) => a + b, 0)) / words.length);
        const turn = /\p{Script=Arabic}/u.test(label) ? -1 : 1;
        let angle = -Math.PI / 2;
        words.forEach((word, i) => {
            const { lowest, highest } = reach(word);
            drawAt(word, angle + (turn * spans[i]!) / 2, radius - (lowest + highest) / 2);
            angle += turn * (spans[i]! + gap);
        });
    } else {
        const chars = [...label];
        chars.forEach((ch, i) => drawAt(ch, (i / chars.length) * Math.PI * 2 - Math.PI / 2));
    }
    drawMark(ctx, cx - r * 0.5, cy - r * 0.5, r, "#FFFFFF");
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
    return new Promise((resolve, reject) => {
        canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error("Could not create image"))), "image/png");
    });
}

// ── Across devices ───────────────────────────────────────────────────────────

/** The courses whose certificate was earned or issued here, for the account sync. */
export function readKeptCourses(): string[] {
    const kept = new Set(readKept());
    for (const course of Object.keys(readIssued())) kept.add(course);
    return [...kept];
}

/** Course → date first issued. Dates only: the name a certificate was issued to never leaves the device. */
export function readIssuedDates(): Record<string, string> {
    return Object.fromEntries(Object.entries(readIssued()).map(([course, entry]) => [course, entry.date]));
}

/**
 * Takes in what the account merged (`lib/extrasSync.ts`): courses earned elsewhere are kept here too,
 * and a certificate first issued on another device keeps that date (so its ID is the same everywhere),
 * with the name left for this device's owner to type. A date only ever moves earlier.
 */
export function adoptCertificates(kept: readonly string[], issuedDates: Readonly<Record<string, string>>): void {
    try {
        const keptNow = readKept();
        const keptNext = [...keptNow, ...kept.filter(course => !keptNow.includes(course))];
        if (keptNext.length !== keptNow.length) localStorage.setItem(CERTIFICATE_KEPT_KEY, JSON.stringify(keptNext));

        const issued = readIssued();
        let changed = false;
        for (const [course, date] of Object.entries(issuedDates)) {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(date.slice(0, 10))) continue;
            const day = date.slice(0, 10);
            const current = issued[course];
            if (!current) {
                issued[course] = { date: day, name: "" };
                changed = true;
            } else if (day < current.date) {
                issued[course] = { ...current, date: day };
                changed = true;
            }
        }
        if (changed) localStorage.setItem(CERTIFICATE_ISSUED_KEY, JSON.stringify(issued));
        if (changed || keptNext.length !== keptNow.length) window.dispatchEvent(new Event(CERTIFICATES_CHANGE_EVENT));
    } catch {
        // Storage blocked: the certificates show while progress and exams say so.
    }
}

export function subscribeCertificates(onChange: () => void): () => void {
    const onStorage = (event: StorageEvent) => {
        if (event.key === CERTIFICATE_KEPT_KEY || event.key === CERTIFICATE_ISSUED_KEY || event.key === null)
            onChange();
    };
    window.addEventListener(CERTIFICATES_CHANGE_EVENT, onChange);
    window.addEventListener("storage", onStorage);
    return () => {
        window.removeEventListener(CERTIFICATES_CHANGE_EVENT, onChange);
        window.removeEventListener("storage", onStorage);
    };
}
