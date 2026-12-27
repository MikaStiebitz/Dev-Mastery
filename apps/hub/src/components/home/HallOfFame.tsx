"use client";

import { Gem, Heart, Link2, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useId, useState, type CSSProperties, type FormEvent } from "react";

import { useAccountDialog } from "~/components/account/AccountDialog";
import { useAccount } from "~/components/account/HubAccountProvider";
import { LinkIcon } from "~/components/profile/LinkIcon";
import { useI18n } from "~/contexts/LanguageContext";
import { profilePath, SITE_NAMES } from "~/lib/profile";
import type { SupporterBoard, SupporterEntry } from "~/lib/supporters";
import type { TranslationKey } from "~/translations/en";

/** The board never looks deserted: at least this many places, the free ones waiting. */
const MIN_ROWS = 6;
/** Icons a row has room for (two on a phone); the rest are on the person's profile. */
const ROW_LINKS = 3;

/** 1ST, 2ND, 3RD: the ranks of an arcade score table, the same in every language. */
function rank(position: number): string {
    const tens = position % 100;
    const suffix = tens >= 11 && tens <= 13 ? "TH" : (["TH", "ST", "ND", "RD"][position % 10] ?? "TH");
    return `${position}${suffix}`;
}

/** `compact`: on a phone, a row with links keeps only the sign and leaves the word to screen readers. */
function KindMark({ kind, compact = false }: { kind: SupporterEntry["kind"]; compact?: boolean }) {
    const { t } = useI18n();
    const Icon = kind === "pro" ? Gem : Heart;
    return (
        <span
            className={`inline-flex items-center gap-1.5 text-xs font-bold ${kind === "pro" ? "text-gm-gold" : "text-gm-cyan"}`}>
            <Icon className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            <span className={compact ? "max-sm:sr-only" : undefined}>
                {t(kind === "pro" ? "board.pro" : "board.supporter")}
            </span>
        </span>
    );
}

/** The person's own links, as their sites' signs. */
function RowLinks({ entry }: { entry: SupporterEntry }) {
    const { t } = useI18n();
    if (!entry.links?.length) return null;
    return (
        <span className="flex shrink-0 items-center">
            {entry.links.slice(0, ROW_LINKS).map((link, index) => {
                const site = link.kind === "website" ? t("profile.website") : SITE_NAMES[link.kind];
                return (
                    <a
                        key={link.kind}
                        href={link.url}
                        target="_blank"
                        rel="nofollow ugc noopener noreferrer"
                        title={site}
                        aria-label={t("profile.board.link", { name: entry.name, site })}
                        className={`text-gm-ink-soft hover:text-gm-ink hover:bg-gm-deep focus-visible:outline-gm-cyan inline-flex h-8 w-7 items-center justify-center rounded-md focus-visible:outline-2 ${index >= 2 ? "max-sm:hidden" : ""}`}>
                        <LinkIcon kind={link.kind} />
                    </a>
                );
            })}
        </span>
    );
}

const FAILURES: Readonly<Record<string, TranslationKey>> = {
    bad_name: "board.error.name",
    supporters_only: "board.error.code",
    rate_limited: "board.error.wait",
};

/** Putting one's own name on the board, changing it or taking it off. */
function EntryForm({
    board,
    needsCode,
    opened,
    inputId,
}: {
    board: SupporterBoard;
    needsCode: boolean;
    /** Just opened with a click: the first field takes the focus. */
    opened: boolean;
    inputId: string;
}) {
    const { t } = useI18n();
    const { session } = useAccount();
    const listed = board.me?.name ?? null;
    const username = session?.username ?? "";
    // A Google sign-in starts with a made-up "learner12345": nobody wants that on a board.
    const [name, setName] = useState(listed ?? (/^learner\d+$/i.test(username) ? "" : username));
    const [code, setCode] = useState("");
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
    const messageId = useId();

    const run = async (action: () => ReturnType<SupporterBoard["leave"]>, done: TranslationKey) => {
        setBusy(true);
        setMessage(null);
        const result = await action();
        setBusy(false);
        setMessage(
            result.ok
                ? { ok: true, text: t(done) }
                : { ok: false, text: t(FAILURES[result.code] ?? "board.error.other") },
        );
    };
    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (!busy) void run(() => board.enter(name, needsCode ? code : undefined), "board.entered");
    };

    return (
        <form
            onSubmit={submit}
            className="border-gm-line border-t-2 px-4 pt-4 pb-5 sm:px-5"
            aria-describedby={messageId}>
            <div className="flex flex-wrap items-end gap-3">
                <label htmlFor={inputId} className="flex min-w-[11rem] flex-1 flex-col gap-1.5">
                    <span className="text-gm-ink-soft text-sm font-semibold">{t("board.form.name")}</span>
                    <input
                        id={inputId}
                        className="gm-field"
                        value={name}
                        maxLength={32}
                        autoFocus={opened}
                        autoComplete="nickname"
                        onChange={event => setName(event.target.value)}
                        required
                    />
                </label>
                {needsCode ? (
                    <label className="flex min-w-[11rem] flex-1 flex-col gap-1.5">
                        <span className="text-gm-ink-soft text-sm font-semibold">{t("board.form.code")}</span>
                        <input
                            className="gm-field font-code"
                            value={code}
                            placeholder="GM1…"
                            autoComplete="off"
                            spellCheck={false}
                            onChange={event => setCode(event.target.value)}
                            required
                        />
                    </label>
                ) : null}
                <button
                    type="submit"
                    disabled={busy}
                    aria-busy={busy}
                    className="btn-arcade btn-arcade-sm btn-arcade-gold">
                    {busy ? <LoaderCircle className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" /> : null}
                    {t(listed ? "board.form.change" : "board.form.enter")}
                </button>
            </div>
            <p className="text-gm-ink-dim mt-3 text-xs leading-relaxed">
                {t("board.form.consent")}
                {listed ? (
                    <>
                        {" "}
                        <button
                            type="button"
                            disabled={busy}
                            onClick={() => void run(board.leave, "board.left")}
                            className="text-gm-ink-soft hover:text-gm-ink cursor-pointer font-semibold underline underline-offset-4">
                            {t("board.form.remove")}
                        </button>
                    </>
                ) : null}
            </p>
            <p
                id={messageId}
                role="status"
                className={`mt-2 text-sm empty:hidden ${message?.ok ? "text-gm-lime" : "text-gm-coral"}`}>
                {message?.text}
            </p>
        </form>
    );
}

/** The line under the table for everyone who cannot enter a name yet. */
function Invitation({
    before,
    action,
    onClick,
}: {
    before: TranslationKey;
    action: TranslationKey;
    onClick: () => void;
}) {
    const { t } = useI18n();
    return (
        <p className="border-gm-line text-gm-ink-soft border-t-2 px-4 py-3 text-sm sm:px-5">
            {t(before)}{" "}
            <button
                type="button"
                onClick={onClick}
                className="text-gm-ink cursor-pointer font-semibold underline underline-offset-4">
                {t(action)}
            </button>
        </p>
    );
}

/**
 * The arcade's score table, with the people who carry Dev Mastery instead of scores: Pro members and
 * supporters who entered their name themselves, in the order they came. It shows nobody who did not
 * ask for it and makes nobody up; while there is room, the next free place is the invitation.
 */
export function HallOfFame({ board, supporter }: { board: SupporterBoard; supporter: boolean }) {
    const { t } = useI18n();
    const account = useAccount();
    const dialog = useAccountDialog();
    const inputId = useId();
    const [withCode, setWithCode] = useState(false);
    const { entries, me } = board;
    const signedIn = account.session !== null;
    const mayEnter = me !== null && me.available && (me.pro || supporter || withCode || me.name !== null);
    const listed = me?.name ?? null;
    const mine = listed === null ? -1 : entries.findIndex(entry => entry.name === listed);
    const freeRows = listed === null ? 1 : 0;
    const blanks = Math.max(0, MIN_ROWS - entries.length - freeRows);
    const freeClass = "board-row board-row-free w-full cursor-pointer";
    const free = (
        <>
            <span className="board-rank">
                <bdi dir="ltr">{rank(entries.length + 1)}</bdi>
            </span>
            <span className="font-display flex-1 text-start">
                {t("board.free")}
                <span className="board-caret" aria-hidden="true" />
            </span>
        </>
    );

    return (
        <div className="board">
            <div className="board-sign">
                <h3 className="font-display text-[clamp(1.3rem,5.5vw,1.9rem)] leading-none">{t("board.title")}</h3>
                <span aria-hidden="true" className="board-bulbs" />
            </div>

            <ol className="gm-scroll max-h-[21rem] overflow-y-auto pt-2" tabIndex={entries.length > 7 ? 0 : undefined}>
                {entries.map((entry, index) => (
                    <li key={index} className="board-row" style={{ "--i": Math.min(index, 8) } as CSSProperties}>
                        <span className="board-rank">
                            <bdi dir="ltr">{rank(index + 1)}</bdi>
                        </span>
                        <span className="text-gm-ink min-w-0 flex-1 truncate font-semibold">
                            {entry.profile ? (
                                <Link
                                    href={profilePath(entry.profile)}
                                    prefetch={false}
                                    aria-label={t("profile.board.open", { name: entry.name })}
                                    className="decoration-gm-line hover:decoration-gm-lime underline decoration-2 underline-offset-4">
                                    <bdi>{entry.name}</bdi>
                                </Link>
                            ) : (
                                <bdi>{entry.name}</bdi>
                            )}
                        </span>
                        {index === mine ? (
                            <span className="bg-gm-lime text-gm-void rounded-md px-1.5 text-xs font-bold">
                                {t("board.you")}
                            </span>
                        ) : null}
                        <RowLinks entry={entry} />
                        <KindMark kind={entry.kind} compact={Boolean(entry.links?.length)} />
                    </li>
                ))}
                {listed === null ? (
                    <li className={`board-free ${entries.length >= MIN_ROWS ? "border-gm-line border-t-2" : ""}`}>
                        {mayEnter ? (
                            <button
                                type="button"
                                className={freeClass}
                                onClick={() => document.getElementById(inputId)?.focus()}>
                                {free}
                            </button>
                        ) : (
                            <a href="/pro/" className={freeClass}>
                                {free}
                            </a>
                        )}
                    </li>
                ) : null}
                {Array.from({ length: blanks }, (_, index) => (
                    <li
                        key={`blank-${index}`}
                        aria-hidden="true"
                        className={`board-row opacity-45 ${index >= 2 ? "board-row-spare" : ""}`}>
                        <span className="board-rank">
                            <bdi dir="ltr">{rank(entries.length + freeRows + 1 + index)}</bdi>
                        </span>
                        <span className="border-gm-line h-0 flex-1 border-b-3 border-dotted" />
                    </li>
                ))}
            </ol>

            {mayEnter ? (
                <>
                    <EntryForm
                        key={account.session?.username}
                        board={board}
                        needsCode={!me.pro && !listed}
                        opened={withCode}
                        inputId={inputId}
                    />
                    {me.pro || listed !== null ? (
                        <p className="border-gm-line border-t-2 px-4 py-3 text-sm sm:px-5">
                            <Link
                                href="/profile/"
                                prefetch={false}
                                className="text-gm-ink inline-flex items-center gap-2 font-semibold underline underline-offset-4">
                                <Link2 className="text-gm-cyan h-4 w-4 shrink-0" aria-hidden="true" />
                                {t("profile.board.add")}
                            </Link>
                        </p>
                    ) : null}
                </>
            ) : me?.available ? (
                <Invitation before="board.code.before" action="board.code.action" onClick={() => setWithCode(true)} />
            ) : account.enabled && dialog && !signedIn ? (
                <Invitation before="board.signIn.before" action="board.signIn.action" onClick={dialog.openAccount} />
            ) : null}
        </div>
    );
}
