/**
 * Account mail: confirming an address and resetting a password. Nothing else is ever sent; receipts
 * come from Stripe, and there is no newsletter.
 *
 * Sent through Cloudflare Email Service's `send_email` binding (`EMAIL`), from an address on a
 * domain onboarded there (`EMAIL_FROM`). Both are optional: without them the routes that need mail
 * answer `email_unavailable` and everything else works, the same way a Worker without its rate
 * limit bindings still runs.
 *
 * The links point at pages this Worker serves itself (`pages.ts`), so one mail works for every app,
 * and the token travels in the fragment (`#token=...`): a fragment is never sent to a server, so it
 * stays out of access logs, proxies and `Referer` headers.
 */

import type { Env } from "./types";

export type MailLanguage = "en" | "de";

/** The language of a request, from `Accept-Language`. Anything but German reads English. */
export function requestLanguage(request: Request): MailLanguage {
    const header = request.headers.get("Accept-Language") ?? "";
    const first = header.split(",")[0]?.trim().toLowerCase() ?? "";
    return first.startsWith("de") ? "de" : "en";
}

export function mailConfigured(env: Env): boolean {
    return env.EMAIL !== undefined && typeof env.EMAIL_FROM === "string" && env.EMAIL_FROM.includes("@");
}

export interface Mail {
    subject: string;
    text: string;
    html: string;
}

function escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);
}

function layout(lines: string[], action: { label: string; url: string }, footer: string): string {
    const body = lines.map(line => `<p style="margin:0 0 14px">${escapeHtml(line)}</p>`).join("");
    return `<!doctype html><html><body style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#18181b;line-height:1.5;max-width:520px;margin:0 auto;padding:24px">
<p style="font-weight:600;margin:0 0 20px">Dev Mastery</p>${body}
<p style="margin:24px 0"><a href="${escapeHtml(action.url)}" style="background:#18181b;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;display:inline-block">${escapeHtml(action.label)}</a></p>
<p style="font-size:13px;color:#71717a;margin:0">${escapeHtml(footer)}</p></body></html>`;
}

const COPY = {
    en: {
        verifySubject: "Confirm your email for Dev Mastery",
        verifyLines: (username: string) => [
            `Hi ${username},`,
            "please confirm that this address belongs to your Dev Mastery account. You need it to reset a forgotten password and for receipts.",
        ],
        verifyAction: "Confirm email",
        resetSubject: "Reset your Dev Mastery password",
        resetLines: (username: string) => [
            `Hi ${username},`,
            "someone asked to reset the password of your Dev Mastery account. If that was you, choose a new one with the button below.",
        ],
        resetAction: "Choose a new password",
        footer: (hours: number) =>
            `The link works once and for ${hours} ${hours === 1 ? "hour" : "hours"}. If you did not ask for this, ignore this mail; nothing changes.`,
    },
    de: {
        verifySubject: "Bestätige deine E-Mail für Dev Mastery",
        verifyLines: (username: string) => [
            `Hallo ${username},`,
            "bitte bestätige, dass diese Adresse zu deinem Dev-Mastery-Konto gehört. Du brauchst sie, um ein vergessenes Passwort zurückzusetzen, und für Belege.",
        ],
        verifyAction: "E-Mail bestätigen",
        resetSubject: "Setze dein Dev-Mastery-Passwort zurück",
        resetLines: (username: string) => [
            `Hallo ${username},`,
            "jemand möchte das Passwort deines Dev-Mastery-Kontos zurücksetzen. Wenn du das warst, wähle mit dem Knopf unten ein neues.",
        ],
        resetAction: "Neues Passwort wählen",
        footer: (hours: number) =>
            `Der Link funktioniert einmal und ${hours} ${hours === 1 ? "Stunde" : "Stunden"} lang. Wenn du das nicht angefragt hast, ignoriere diese Mail; es ändert sich nichts.`,
    },
} as const;

export function verificationMail(language: MailLanguage, username: string, url: string, hours: number): Mail {
    const copy = COPY[language];
    const lines = copy.verifyLines(username);
    const footer = copy.footer(hours);
    return {
        subject: copy.verifySubject,
        text: `${lines.join("\n\n")}\n\n${copy.verifyAction}: ${url}\n\n${footer}\n`,
        html: layout([...lines], { label: copy.verifyAction, url }, footer),
    };
}

export function resetMail(language: MailLanguage, username: string, url: string, hours: number): Mail {
    const copy = COPY[language];
    const lines = copy.resetLines(username);
    const footer = copy.footer(hours);
    return {
        subject: copy.resetSubject,
        text: `${lines.join("\n\n")}\n\n${copy.resetAction}: ${url}\n\n${footer}\n`,
        html: layout([...lines], { label: copy.resetAction, url }, footer),
    };
}

/**
 * Send one mail. Returns false instead of throwing: the caller decides what a failure means, and a
 * password-reset request must answer the same whether or not a mail went out.
 */
export async function sendMail(env: Env, to: string, mail: Mail): Promise<boolean> {
    if (!env.EMAIL || !env.EMAIL_FROM) return false;
    try {
        await env.EMAIL.send({
            to,
            from: { email: env.EMAIL_FROM, name: "Dev Mastery" },
            subject: mail.subject,
            text: mail.text,
            html: mail.html,
        });
        return true;
    } catch (error) {
        // The code only. The message can contain the recipient, which does not belong in logs.
        const code = error instanceof Error && "code" in error ? String((error as { code: unknown }).code) : "unknown";
        console.error("mail", code);
        return false;
    }
}

/**
 * The normalised form of an address, or null when it is not one.
 *
 * Deliberately simple: one `@`, something on both sides, a dot in the domain, no spaces, no more
 * than RFC 5321 allows. Whether an address really exists is what the confirmation mail is for, so
 * a stricter pattern would only refuse real addresses.
 */
export function normalizeEmail(raw: unknown): string | null {
    if (typeof raw !== "string") return null;
    const email = raw.trim().toLowerCase();
    if (email.length < 6 || email.length > 254) return null;
    if (!/^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/.test(email)) return null;
    const [local] = email.split("@") as [string];
    return local.length <= 64 ? email : null;
}
