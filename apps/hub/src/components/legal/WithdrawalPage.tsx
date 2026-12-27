"use client";

import { LoaderCircle } from "lucide-react";
import { useState, type FormEvent } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { ACCOUNT_API_URL } from "~/lib/account";

import { LEGAL_UPDATED_DE, LEGAL_UPDATED_EN, LegalShell, Mail, OPERATOR } from "./LegalShell";

/**
 * devmastery.org/widerruf: the withdrawal function of § 356a BGB, linked from every footer as
 * "Vertrag widerrufen". No sign-in: name, which purchase, and where the receipt goes, then
 * "Widerruf bestätigen" (both labels are the statute's). The Worker mails the declaration to the
 * operator and the receipt to the buyer (worker/src/withdrawalRoutes.ts).
 */

const TEXT = {
    de: {
        title: "Vertrag widerrufen",
        intro: "Hier widerrufst du einen Kauf von Dev Mastery Pro. Du brauchst dafür kein Konto und keinen Grund. Du bekommst sofort eine Eingangsbestätigung per E-Mail.",
        terms: "Widerrufsbelehrung",
        name: "Dein Name",
        contract: "Welchen Kauf widerrufst du?",
        contractHint: "Zum Beispiel dein Benutzername, die Bestellnummer vom Beleg oder das Kaufdatum.",
        email: "E-Mail für die Bestätigung",
        statement: "Mit dem Knopf erklärst du: Ich widerrufe den oben genannten Vertrag.",
        confirm: "Widerruf bestätigen",
        failed: "Das Senden hat nicht geklappt. Schick deinen Widerruf bitte per E-Mail an",
        failedLink: "E-Mail mit deinen Angaben öffnen",
        rate: "Zu viele Versuche kurz hintereinander. Warte eine Minute oder schreib uns eine E-Mail an",
        doneTitle: "Dein Widerruf ist eingegangen",
        at: "Eingegangen am",
        sent: "Die Eingangsbestätigung ist unterwegs an",
        notSent:
            "Die Bestätigungsmail an deine Adresse ging nicht raus. Speichere oder fotografiere diese Seite, oder schreib uns an",
        mailSubject: "Widerruf Dev Mastery Pro",
        mailBody: "Ich widerrufe den unten genannten Vertrag.",
    },
    en: {
        title: "Withdraw from contract",
        intro: "Withdraw from a purchase of Dev Mastery Pro here. You need no account and no reason. You get a confirmation by email right away.",
        terms: "Withdrawal notice",
        name: "Your name",
        contract: "Which purchase are you withdrawing from?",
        contractHint: "For example your username, the order number on the receipt or the day you bought.",
        email: "Email for the confirmation",
        statement: "With this button you declare: I withdraw from the contract named above.",
        confirm: "Confirm withdrawal",
        failed: "Sending did not work. Please send your withdrawal by email to",
        failedLink: "Open an email with your details",
        rate: "Too many tries in a short time. Wait a minute or email us at",
        doneTitle: "We received your withdrawal",
        at: "Received on",
        sent: "The confirmation is on its way to",
        notSent: "The confirmation email to your address did not go out. Save or photograph this page, or write to",
        mailSubject: "Withdrawal Dev Mastery Pro",
        mailBody: "I withdraw from the contract named below.",
    },
} as const;

type State =
    | { phase: "form" }
    | { phase: "sending" }
    | { phase: "failed"; rate: boolean }
    | { phase: "done"; receivedAt: Date; receipt: boolean };

export function WithdrawalPage() {
    const { language } = useI18n();
    const lang = language === "de" ? "de" : "en";
    const text = TEXT[lang];
    const [name, setName] = useState("");
    const [contract, setContract] = useState("");
    const [email, setEmail] = useState("");
    const [state, setState] = useState<State>({ phase: "form" });

    const mailto = `mailto:${OPERATOR.email}?subject=${encodeURIComponent(text.mailSubject)}&body=${encodeURIComponent(
        `${text.mailBody}\n\nName: ${name}\n${text.contract} ${contract}\nE-Mail: ${email}`,
    )}`;

    async function submit(event: FormEvent) {
        event.preventDefault();
        if (!ACCOUNT_API_URL) {
            setState({ phase: "failed", rate: false });
            return;
        }
        setState({ phase: "sending" });
        try {
            const response = await fetch(`${ACCOUNT_API_URL}/v1/withdrawal`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, contract, email, language: lang }),
            });
            if (!response.ok) {
                setState({ phase: "failed", rate: response.status === 429 });
                return;
            }
            const answer = (await response.json()) as { receivedAt: string; receipt: boolean };
            setState({ phase: "done", receivedAt: new Date(answer.receivedAt), receipt: answer.receipt });
        } catch {
            setState({ phase: "failed", rate: false });
        }
    }

    return (
        <LegalShell title={text.title} updated={lang === "de" ? LEGAL_UPDATED_DE : LEGAL_UPDATED_EN}>
            {state.phase === "done" ? (
                <div role="status" className="space-y-4">
                    <h2>{text.doneTitle}</h2>
                    <p>
                        {text.at}{" "}
                        {new Intl.DateTimeFormat(lang === "de" ? "de-DE" : "en-GB", {
                            dateStyle: "long",
                            timeStyle: "long",
                        }).format(state.receivedAt)}
                    </p>
                    <ul>
                        <li>Name: {name}</li>
                        <li>
                            {text.contract} {contract}
                        </li>
                        <li>E-Mail: {email}</li>
                    </ul>
                    <p>
                        {state.receipt ? (
                            <>
                                {text.sent} {email}.
                            </>
                        ) : (
                            <>
                                {text.notSent} <Mail />.
                            </>
                        )}
                    </p>
                </div>
            ) : (
                <>
                    <p>
                        {text.intro} <a href="/pro/bedingungen/">{text.terms}</a>
                    </p>
                    <form onSubmit={submit} className="flex flex-col gap-4 pt-2">
                        <label className="flex flex-col gap-1.5">
                            <span className="text-gm-ink text-sm font-semibold">{text.name}</span>
                            <input
                                className="gm-field h-11"
                                value={name}
                                minLength={2}
                                maxLength={100}
                                autoComplete="name"
                                required
                                onChange={event => setName(event.target.value)}
                            />
                        </label>
                        <label className="flex flex-col gap-1.5">
                            <span className="text-gm-ink text-sm font-semibold">{text.contract}</span>
                            <input
                                className="gm-field h-11"
                                value={contract}
                                minLength={2}
                                maxLength={200}
                                aria-describedby="withdraw-contract-hint"
                                required
                                onChange={event => setContract(event.target.value)}
                            />
                            <span id="withdraw-contract-hint" className="text-gm-ink-dim text-xs">
                                {text.contractHint}
                            </span>
                        </label>
                        <label className="flex flex-col gap-1.5">
                            <span className="text-gm-ink text-sm font-semibold">{text.email}</span>
                            <input
                                type="email"
                                className="gm-field h-11"
                                value={email}
                                maxLength={254}
                                autoComplete="email"
                                required
                                onChange={event => setEmail(event.target.value)}
                            />
                        </label>
                        <p className="text-sm">{text.statement}</p>
                        <button
                            type="submit"
                            disabled={state.phase === "sending"}
                            aria-busy={state.phase === "sending"}
                            className="btn-arcade btn-arcade-gold self-start">
                            {state.phase === "sending" && (
                                <LoaderCircle className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />
                            )}
                            {text.confirm}
                        </button>
                        {state.phase === "failed" && (
                            <p role="alert" className="text-gm-coral text-sm">
                                {state.rate ? text.rate : text.failed} <Mail />. <a href={mailto}>{text.failedLink}</a>
                            </p>
                        )}
                    </form>
                </>
            )}
        </LegalShell>
    );
}
