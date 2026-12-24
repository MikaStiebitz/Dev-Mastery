import type { CourseCertificate } from "@mastery/app/certificate";

/**
 * The course certificate as an image: drawn on a canvas on this device, nothing is uploaded. The
 * learner's name is typed in and kept (with the date it was issued) per course, so a later download
 * is the same certificate with the same id.
 */

const WIDTH = 2000;
const HEIGHT = 1414;
const STORAGE_KEY = "frontend-mastery-certificates";

export interface IssuedCertificate {
    name: string;
    /** The day it was issued, `YYYY-MM-DD`. */
    date: string;
}

type Issued = Readonly<Record<string, IssuedCertificate>>;

function readAll(): Issued {
    try {
        const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
        return parsed && typeof parsed === "object" ? (parsed as Issued) : {};
    } catch {
        return {};
    }
}

export function getIssued(course: string): IssuedCertificate | undefined {
    const entry = readAll()[course];
    return entry && typeof entry.name === "string" && typeof entry.date === "string" ? entry : undefined;
}

export function formatIsoDate(date: Date): string {
    const pad = (value: number) => String(value).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Fixes the name and the date on the first download; later downloads keep the date. */
export function issueCertificate(course: string, name: string, now = new Date()): IssuedCertificate {
    const previous = getIssued(course);
    const entry: IssuedCertificate = { name: name.trim(), date: previous?.date ?? formatIsoDate(now) };
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...readAll(), [course]: entry }));
    } catch {
        // Storage blocked: the download still works, the date is just not kept.
    }
    return entry;
}

/** A short id derived from the facts, so the same certificate always carries the same one. */
export function certificateId(name: string, course: string, date: string): string {
    let hash = 2166136261;
    for (const char of `${name.trim().toLowerCase()}|frontend|${course}|${date}`) {
        hash ^= char.codePointAt(0)!;
        hash = Math.imul(hash, 16777619) >>> 0;
    }
    return `FM-${hash.toString(36).toUpperCase().padStart(7, "0")}`;
}

export interface CertificateText {
    heading: string;
    awarded: string;
    name: string;
    body: string;
    course: string;
    result: string;
    dateLine: string;
    idLine: string;
    footer: string;
    /** The way the learner's language is written: a Persian line ends on the left. */
    direction?: "ltr" | "rtl";
}

const COLORS = {
    void: "#130d08",
    night: "#1d1610",
    line: "#4a3a2c",
    sky: "#fe7fc0",
    gold: "#ffe27a",
    ink: "#fbf6ef",
    soft: "#dcd0c4",
    green: "#6cf0b0",
};

function fit(
    context: CanvasRenderingContext2D,
    text: string,
    maxWidth: number,
    size: number,
    weight: string,
    family: string,
) {
    let current = size;
    context.font = `${weight} ${current}px ${family}`;
    while (context.measureText(text).width > maxWidth && current > 24) {
        current -= 2;
        context.font = `${weight} ${current}px ${family}`;
    }
}

export async function renderCertificate(text: CertificateText): Promise<HTMLCanvasElement> {
    const canvas = document.createElement("canvas");
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is not available.");
    const sans = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
    const mono = "ui-monospace, SFMono-Regular, Menlo, monospace";

    context.fillStyle = COLORS.void;
    context.fillRect(0, 0, WIDTH, HEIGHT);
    context.strokeStyle = COLORS.sky;
    context.lineWidth = 10;
    context.strokeRect(60, 60, WIDTH - 120, HEIGHT - 120);
    context.strokeStyle = COLORS.line;
    context.lineWidth = 3;
    context.strokeRect(92, 92, WIDTH - 184, HEIGHT - 184);

    context.textAlign = "center";
    context.direction = text.direction ?? "ltr";
    context.fillStyle = COLORS.sky;
    context.font = `700 44px ${mono}`;
    context.fillText("Frontend Mastery", WIDTH / 2, 210);

    context.fillStyle = COLORS.ink;
    fit(context, text.heading, 1500, 120, "800", sans);
    context.fillText(text.heading, WIDTH / 2, 380);

    context.fillStyle = COLORS.soft;
    fit(context, text.awarded, 1600, 44, "400", sans);
    context.fillText(text.awarded, WIDTH / 2, 500);

    context.fillStyle = COLORS.gold;
    fit(context, text.name, 1500, 130, "700", sans);
    context.fillText(text.name, WIDTH / 2, 670);
    context.fillRect(WIDTH / 2 - 600, 705, 1200, 4);

    context.fillStyle = COLORS.soft;
    fit(context, text.body, 1600, 44, "400", sans);
    context.fillText(text.body, WIDTH / 2, 810);

    context.fillStyle = COLORS.sky;
    fit(context, text.course, 1600, 92, "800", sans);
    context.fillText(text.course, WIDTH / 2, 930);

    context.fillStyle = COLORS.green;
    fit(context, text.result, 1600, 44, "600", sans);
    context.fillText(text.result, WIDTH / 2, 1030);

    context.fillStyle = COLORS.soft;
    const issued = `${text.dateLine}   ·   ${text.idLine}`;
    fit(context, issued, 1700, 34, "400", mono);
    context.fillText(issued, WIDTH / 2, 1200);
    context.fillStyle = COLORS.line;
    context.font = `400 30px ${sans}`;
    context.fillText(text.footer, WIDTH / 2, 1260);
    return canvas;
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
    return new Promise((resolve, reject) =>
        canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error("The image could not be made."))), "image/png"),
    );
}

export type { CourseCertificate };
