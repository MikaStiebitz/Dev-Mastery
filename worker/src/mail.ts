/**
 * Account mail: confirming an address, resetting a password, the security notices that go with
 * them (password changed, address changed, account deleted) and a thank-you when Pro is bought.
 * Plus the two mails of an online withdrawal (withdrawalRoutes.ts): the declaration to the operator and
 * the receipt to the buyer. Nothing else is ever sent: receipts for a purchase come from Stripe's Link,
 * and there is no newsletter.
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

/** Who sends every mail, with the address of the legal notice: the operator of Dev Mastery. */
const OPERATOR_LINE =
    "Dev Mastery · Mikkon Studios, Mika Stiebitz, Harmoniestraße 10, 90489 Nürnberg · https://devmastery.org/impressum/";

function layout(lines: string[], action: { label: string; url: string } | null, footer: string): string {
    const body = lines.map(line => `<p style="margin:0 0 14px">${escapeHtml(line)}</p>`).join("");
    const button = action
        ? `<p style="margin:24px 0"><a href="${escapeHtml(action.url)}" style="background:#18181b;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;display:inline-block">${escapeHtml(action.label)}</a></p>`
        : "";
    return `<!doctype html><html><body style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#18181b;line-height:1.5;max-width:520px;margin:0 auto;padding:24px">
<p style="font-weight:600;margin:0 0 20px">Dev Mastery</p>${body}${button}
<p style="font-size:13px;color:#71717a;margin:0">${escapeHtml(footer)}</p>
<p style="font-size:12px;color:#71717a;margin:16px 0 0">${escapeHtml(OPERATOR_LINE)}</p></body></html>`;
}

/** A mail of lines, an optional button and a footer, as text and HTML. */
function compose(
    subject: string,
    lines: string[],
    action: { label: string; url: string } | null,
    footer: string,
): Mail {
    const actionText = action ? `${action.label}: ${action.url}\n\n` : "";
    return {
        subject,
        text: `${lines.join("\n\n")}\n\n${actionText}${footer}\n\n${OPERATOR_LINE}\n`,
        html: layout(lines, action, footer),
    };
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
        passwordChangedSubject: "Your Dev Mastery password was changed",
        passwordChangedLines: (username: string) => [
            `Hi ${username},`,
            "the password of your Dev Mastery account was just changed, and every device was signed out.",
        ],
        emailChangedSubject: "Your Dev Mastery email address was changed",
        emailChangedLines: (username: string) => [
            `Hi ${username},`,
            "your Dev Mastery account no longer uses this address. Mails about the account, such as password resets, now go to the new one.",
        ],
        deletedSubject: "Your Dev Mastery account was deleted",
        deletedLines: (username: string) => [
            `Hi ${username},`,
            "your Dev Mastery account and the progress saved in it were deleted, as you asked. Progress on your devices stays where it is.",
        ],
        securityFooter: "If that was not you, write to us by replying to this mail.",
        deletedFooter: "If that was not you, reply to this mail. Thanks for learning with us.",
        proSubject: "Dev Mastery Pro is yours",
        proLines: (username: string) => [
            `Hi ${username},`,
            "thank you for buying Dev Mastery Pro. It is unlocked on your account now, in every app: the pro courses, the pro skins and your supporter badge in the hub.",
            "Sign in with this account on any device and it is there. Your receipt comes in a separate mail from Link, which processes the payment for us.",
        ],
        proAction: "Open Dev Mastery",
        proFooter: "Questions or problems? Just reply to this mail.",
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
        passwordChangedSubject: "Dein Dev-Mastery-Passwort wurde geändert",
        passwordChangedLines: (username: string) => [
            `Hallo ${username},`,
            "das Passwort deines Dev-Mastery-Kontos wurde gerade geändert, und alle Geräte wurden abgemeldet.",
        ],
        emailChangedSubject: "Deine E-Mail-Adresse bei Dev Mastery wurde geändert",
        emailChangedLines: (username: string) => [
            `Hallo ${username},`,
            "dein Dev-Mastery-Konto nutzt diese Adresse nicht mehr. Mails zum Konto, etwa zum Zurücksetzen des Passworts, gehen jetzt an die neue.",
        ],
        deletedSubject: "Dein Dev-Mastery-Konto wurde gelöscht",
        deletedLines: (username: string) => [
            `Hallo ${username},`,
            "dein Dev-Mastery-Konto und der Fortschritt darin wurden gelöscht, wie gewünscht. Der Fortschritt auf deinen Geräten bleibt, wo er ist.",
        ],
        securityFooter: "Warst du das nicht? Dann antworte einfach auf diese Mail.",
        deletedFooter: "Warst du das nicht? Dann antworte auf diese Mail. Danke, dass du mit uns gelernt hast.",
        proSubject: "Dev Mastery Pro gehört dir",
        proLines: (username: string) => [
            `Hallo ${username},`,
            "danke, dass du Dev Mastery Pro gekauft hast. Es ist jetzt in deinem Konto freigeschaltet, in jeder App: die Pro-Kurse, die Pro-Skins und dein Supporter-Abzeichen im Hub.",
            "Melde dich auf jedem Gerät mit diesem Konto an, dann ist es da. Den Beleg bekommst du in einer eigenen Mail von Link, das die Zahlung für uns abwickelt.",
        ],
        proAction: "Dev Mastery öffnen",
        proFooter: "Fragen oder Probleme? Antworte einfach auf diese Mail.",
    },
} as const;

export function verificationMail(language: MailLanguage, username: string, url: string, hours: number): Mail {
    const copy = COPY[language];
    const lines = copy.verifyLines(username);
    const footer = copy.footer(hours);
    return {
        subject: copy.verifySubject,
        text: `${lines.join("\n\n")}\n\n${copy.verifyAction}: ${url}\n\n${footer}\n\n${OPERATOR_LINE}\n`,
        html: layout([...lines], { label: copy.verifyAction, url }, footer),
    };
}

export function resetMail(language: MailLanguage, username: string, url: string, hours: number): Mail {
    const copy = COPY[language];
    const lines = copy.resetLines(username);
    const footer = copy.footer(hours);
    return {
        subject: copy.resetSubject,
        text: `${lines.join("\n\n")}\n\n${copy.resetAction}: ${url}\n\n${footer}\n\n${OPERATOR_LINE}\n`,
        html: layout([...lines], { label: copy.resetAction, url }, footer),
    };
}

export function passwordChangedMail(language: MailLanguage, username: string): Mail {
    const copy = COPY[language];
    return compose(copy.passwordChangedSubject, copy.passwordChangedLines(username), null, copy.securityFooter);
}

/** To the address an account just stopped using, so a takeover does not go unnoticed. */
export function emailChangedMail(language: MailLanguage, username: string): Mail {
    const copy = COPY[language];
    return compose(copy.emailChangedSubject, copy.emailChangedLines(username), null, copy.securityFooter);
}

export function accountDeletedMail(language: MailLanguage, username: string): Mail {
    const copy = COPY[language];
    return compose(copy.deletedSubject, copy.deletedLines(username), null, copy.deletedFooter);
}

/**
 * The confirmation of the contract on a durable medium that § 312f BGB asks for, with the withdrawal
 * notice and the model form. Same wording as devmastery.org/pro/bedingungen (ProTermsPage.tsx): change
 * both together. Without it the 14 days would not start.
 */
const CONTRACT: Record<MailLanguage, string[]> = {
    de: [
        "Deine Vertragsbestätigung: Dev Mastery Pro, einmaliger Kauf ohne Abo. Verkäufer ist Mikkon Studios (Inhaber Mika Stiebitz), Harmoniestraße 10, 90489 Nürnberg, Telefon +49 1520 2998592, E-Mail support@devmastery.org. Der Preis enthält die Umsatzsteuer; den bezahlten Betrag zeigt der Beleg von Link. Die Bedingungen: https://devmastery.org/pro/bedingungen/",
        "Enthaltene Kurse: Bei Käufen ab dem 1. Januar 2027 sind alle Pro-Kurse enthalten, die es beim Kauf gibt, samt späteren Updates dieser Kurse; neue Pro-Kurse, die danach dazukommen, können extra kosten oder Teil eines Abos sein. Bei Käufen vor dem 1. Januar 2027 sind auch alle später dazukommenden Pro-Kurse ohne Aufpreis enthalten.",
        "Nutzung: Pro ist für dich persönlich. Kursinhalte darfst du nicht weitergeben, veröffentlichen oder verkaufen, auch nicht verändert und auch nicht kostenlos. Deine Zertifikate und eigenen Lösungen darfst du teilen.",
        "Widerrufsbelehrung. Widerrufsrecht: Sie haben das Recht, binnen vierzehn Tagen ohne Angabe von Gründen diesen Vertrag zu widerrufen. Die Widerrufsfrist beträgt vierzehn Tage ab dem Tag des Vertragsabschlusses. Um Ihr Widerrufsrecht auszuüben, müssen Sie uns (Mikkon Studios, Inhaber Mika Stiebitz, Harmoniestraße 10, 90489 Nürnberg, Telefon +49 1520 2998592, E-Mail support@devmastery.org) mittels einer eindeutigen Erklärung (z. B. ein mit der Post versandter Brief oder E-Mail) über Ihren Entschluss, diesen Vertrag zu widerrufen, informieren. Sie können dafür das unten stehende Muster-Widerrufsformular verwenden, das jedoch nicht vorgeschrieben ist. Sie können Ihr Widerrufsrecht auch online unter https://devmastery.org/widerruf/ ausüben. Wenn Sie diese Online-Funktion nutzen, so übermitteln wir Ihnen unverzüglich auf einem dauerhaften Datenträger (z. B. durch eine E-Mail) eine Eingangsbestätigung mit Informationen zu dem Inhalt der Widerrufserklärung sowie dem Datum und der Uhrzeit ihres Eingangs. Zur Wahrung der Widerrufsfrist reicht es aus, dass Sie die Mitteilung über die Ausübung des Widerrufsrechts vor Ablauf der Widerrufsfrist absenden.",
        "Folgen des Widerrufs: Wenn Sie diesen Vertrag widerrufen, haben wir Ihnen alle Zahlungen, die wir von Ihnen erhalten haben, unverzüglich und spätestens binnen vierzehn Tagen ab dem Tag zurückzuzahlen, an dem die Mitteilung über Ihren Widerruf dieses Vertrags bei uns eingegangen ist. Für diese Rückzahlung verwenden wir dasselbe Zahlungsmittel, das Sie bei der ursprünglichen Transaktion eingesetzt haben, es sei denn, mit Ihnen wurde ausdrücklich etwas anderes vereinbart; in keinem Fall werden Ihnen wegen dieser Rückzahlung Entgelte berechnet.",
        "Muster-Widerrufsformular (wenn Sie den Vertrag widerrufen wollen, füllen Sie bitte dieses Formular aus und senden Sie es zurück): An Mikkon Studios, Harmoniestraße 10, 90489 Nürnberg, E-Mail support@devmastery.org. Hiermit widerrufe(n) ich/wir (*) den von mir/uns (*) abgeschlossenen Vertrag über den Kauf der folgenden Waren (*)/die Erbringung der folgenden Dienstleistung (*). Bestellt am (*)/erhalten am (*). Name des/der Verbraucher(s). Anschrift des/der Verbraucher(s). Unterschrift des/der Verbraucher(s) (nur bei Mitteilung auf Papier). Datum. (*) Unzutreffendes streichen.",
    ],
    en: [
        "Your contract confirmation: Dev Mastery Pro, one payment, no subscription. The seller is Mikkon Studios (owner Mika Stiebitz), Harmoniestraße 10, 90489 Nürnberg, Germany, phone +49 1520 2998592, email support@devmastery.org. The price includes VAT; the amount you paid is on the receipt from Link. The terms: https://devmastery.org/pro/bedingungen/",
        "Courses included: purchases from 1 January 2027 include all Pro courses that exist at the time of purchase, with later updates to those courses; new Pro courses added after that may cost extra or be part of a subscription. Purchases before 1 January 2027 also include all Pro courses added later at no extra cost.",
        "Use: Pro is for you personally. You may not pass on, publish or sell course content, not changed and not for free either. You may share your certificates and your own solutions.",
        "Right of withdrawal: you have the right to withdraw from this contract within fourteen days without giving a reason. The period ends fourteen days after the day the contract was concluded. To withdraw, tell us (Mikkon Studios, address, phone and email above) with a clear statement, for example by letter or email. You can also withdraw online at https://devmastery.org/widerruf/. If you do, we send you a confirmation right away, by email, with what you declared and the date and time we received it. It is enough to send your statement before the period ends.",
        "What happens then: we refund everything you paid us, without undue delay and at the latest within fourteen days of receiving your withdrawal, with the same means of payment you used, unless we expressly agree otherwise, and without any fee.",
        "Model withdrawal form (complete and return this form only if you wish to withdraw from the contract): To Mikkon Studios, Harmoniestraße 10, 90489 Nürnberg, email support@devmastery.org. I/We (*) hereby give notice that I/We (*) withdraw from my/our (*) contract of sale of the following goods (*)/for the provision of the following service (*). Ordered on (*)/received on (*). Name of consumer(s). Address of consumer(s). Signature of consumer(s) (only if this form is notified on paper). Date. (*) Delete as appropriate.",
    ],
};

/** After a paid Pro purchase. `hubUrl` is where the button leads; without one there is no button. */
export function proThanksMail(language: MailLanguage, username: string, hubUrl: string | undefined): Mail {
    const copy = COPY[language];
    const url = hubUrl?.trim().replace(/\/+$/, "");
    return compose(
        copy.proSubject,
        [...copy.proLines(username), ...CONTRACT[language]],
        url ? { label: copy.proAction, url: `${url}/pro` } : null,
        copy.proFooter,
    );
}

/** What a buyer declared on devmastery.org/widerruf, as it goes into both mails. */
export interface Withdrawal {
    name: string;
    /** What identifies the contract: a username, an order number, the day of the purchase. */
    contract: string;
    email: string;
}

/** Date and time the way both sides read it, on the clock of the operator. */
function berlinTime(language: MailLanguage, at: Date): string {
    return new Intl.DateTimeFormat(language === "de" ? "de-DE" : "en-GB", {
        dateStyle: "long",
        timeStyle: "long",
        timeZone: "Europe/Berlin",
    }).format(at);
}

/**
 * The receipt § 356a (4) BGB asks for, on a durable medium: what was declared, and the date and time
 * it arrived. It confirms receipt, not that the withdrawal is valid.
 */
export function withdrawalReceiptMail(language: MailLanguage, withdrawal: Withdrawal, at: Date): Mail {
    const when = berlinTime(language, at);
    if (language === "de") {
        return compose(
            "Eingang deines Widerrufs bei Dev Mastery",
            [
                `Hallo ${withdrawal.name},`,
                `dein Widerruf ist am ${when} bei uns eingegangen. Du hast erklärt:`,
                "„Ich widerrufe den unten genannten Vertrag.“",
                `Name: ${withdrawal.name}`,
                `Vertrag: ${withdrawal.contract}`,
                `E-Mail: ${withdrawal.email}`,
                "Ist der Widerruf wirksam, bekommst du den gezahlten Betrag spätestens binnen vierzehn Tagen zurück, über dasselbe Zahlungsmittel.",
            ],
            null,
            "Fragen? Antworte einfach auf diese Mail.",
        );
    }
    return compose(
        "We received your withdrawal (Dev Mastery)",
        [
            `Hi ${withdrawal.name},`,
            `your withdrawal reached us on ${when}. You declared:`,
            "“I withdraw from the contract named below.”",
            `Name: ${withdrawal.name}`,
            `Contract: ${withdrawal.contract}`,
            `Email: ${withdrawal.email}`,
            "If the withdrawal is valid, you get the amount you paid back within fourteen days at the latest, with the same means of payment.",
        ],
        null,
        "Questions? Just reply to this mail.",
    );
}

/** To the operator: the declaration and what to do about it. */
export function withdrawalNoticeMail(withdrawal: Withdrawal, at: Date): Mail {
    const due = new Date(at.getTime() + 14 * 86_400_000);
    return compose(
        "Widerruf eingegangen (Dev Mastery Pro)",
        [
            `Eingegangen: ${berlinTime("de", at)} (${at.toISOString()})`,
            `Name: ${withdrawal.name}`,
            `Vertrag: ${withdrawal.contract}`,
            `E-Mail: ${withdrawal.email}`,
            `Zu tun: Kauf prüfen und im Stripe-Dashboard unter „Zahlungen“ voll erstatten, spätestens bis ${new Intl.DateTimeFormat("de-DE", { dateStyle: "long", timeZone: "Europe/Berlin" }).format(due)}. Die Erstattung nimmt Pro automatisch zurück.`,
        ],
        null,
        "Antworten auf diese Mail gehen an die Person, die widerrufen hat. Diese Mail als Nachweis aufbewahren.",
    );
}

/**
 * Send one mail. Returns false instead of throwing: the caller decides what a failure means, and a
 * password-reset request must answer the same whether or not a mail went out.
 */
export async function sendMail(env: Env, to: string, mail: Mail, replyTo = env.EMAIL_REPLY_TO): Promise<boolean> {
    if (!env.EMAIL || !env.EMAIL_FROM) return false;
    try {
        await env.EMAIL.send({
            to,
            from: { email: env.EMAIL_FROM, name: "Dev Mastery (Mikkon Studios)" },
            // Replies reach a person: the sender address itself takes no mail.
            ...(replyTo?.includes("@") ? { replyTo } : {}),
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
