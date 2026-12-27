"use client";

import { createCertificateClient } from "@mastery/account/certificates";
import { Check, Copy, ExternalLink, LoaderCircle, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useState, type CSSProperties, type FormEvent } from "react";

import { useAccountDialog } from "~/components/account/AccountDialog";
import { useAccount } from "~/components/account/HubAccountProvider";
import { useI18n } from "~/contexts/LanguageContext";
import {
    ACCENT_COLORS,
    ACCENTS,
    isLinkKind,
    LINK_EXAMPLES,
    LINK_KINDS,
    linkField,
    linkLabel,
    MAX_BIO_LENGTH,
    MAX_LINKS,
    MAX_NAME_LENGTH,
    profilePath,
    readLinks,
    SITE_NAMES,
    useOwnProfile,
    type LinkKind,
    type OwnProfileState,
    type ProfileAccount,
    type ProfileCertificate,
    type ProfileDraft,
    type SolvedLevels,
} from "~/lib/profile";
import type { TranslationKey } from "~/translations/en";

import { PlayerCard } from "./PlayerCard";

const FAILURES: Readonly<Record<string, TranslationKey>> = {
    bad_name: "profile.error.name",
    bad_bio: "profile.error.bio",
    bad_link: "profile.error.link",
    pro_required: "profile.error.pro",
    supporters_only: "profile.error.pro",
    rate_limited: "board.error.wait",
    not_available: "profile.unavailable",
};

function draftFrom({ profile, username, pro }: OwnProfileState): ProfileDraft {
    // A Google sign-in starts with a made-up "learner12345": nobody wants that as their name.
    const name = /^learner\d+$/i.test(username) ? "" : username;
    if (!profile) {
        return {
            name,
            bio: "",
            accent: "lime",
            links: [{ kind: "github", value: "" }],
            published: pro,
            showCertificates: false,
            showProgress: false,
        };
    }
    return {
        name: profile.name ?? "",
        bio: profile.bio,
        accent: ACCENTS.includes(profile.accent) ? profile.accent : "lime",
        links: readLinks(profile.links).map(link => ({ kind: link.kind, value: linkField(link) })),
        published: profile.published,
        showCertificates: profile.showCertificates,
        showProgress: profile.showProgress,
    };
}

/** What the card would list: the certificates the account has, asked only while they are switched on. */
function useCertificates(wanted: boolean): ProfileCertificate[] | null {
    const { baseUrl, session } = useAccount();
    const token = session?.token;
    const [list, setList] = useState<ProfileCertificate[] | null>(null);
    useEffect(() => {
        if (!wanted || !token) return;
        let live = true;
        void createCertificateClient({ baseUrl })
            .list(token)
            .then(result => {
                if (live && result.ok && Array.isArray(result.certificates)) setList(result.certificates);
            });
        return () => {
            live = false;
        };
    }, [baseUrl, token, wanted]);
    return wanted ? list : null;
}

function Toggle({
    checked,
    onChange,
    label,
    help,
}: {
    checked: boolean;
    onChange: (value: boolean) => void;
    label: string;
    help?: string;
}) {
    const id = useId();
    return (
        <div className="flex items-start gap-3">
            <input
                id={id}
                type="checkbox"
                role="switch"
                className="player-switch mt-0.5"
                checked={checked}
                aria-describedby={help ? `${id}-help` : undefined}
                onChange={event => onChange(event.target.checked)}
            />
            <span className="min-w-0">
                <label htmlFor={id} className="text-gm-ink block cursor-pointer text-sm font-semibold">
                    {label}
                </label>
                {help ? (
                    <span id={`${id}-help`} className="text-gm-ink-dim block text-xs leading-relaxed">
                        {help}
                    </span>
                ) : null}
            </span>
        </div>
    );
}

function Links({
    links,
    onChange,
    broken,
}: {
    links: ProfileDraft["links"];
    onChange: (links: ProfileDraft["links"]) => void;
    /** The kind the Worker refused. */
    broken: string | null;
}) {
    const { t } = useI18n();
    const siteName = (kind: LinkKind) => (kind === "website" ? t("profile.website") : SITE_NAMES[kind]);
    const free = LINK_KINDS.filter(kind => !links.some(link => link.kind === kind));
    const set = (index: number, change: Partial<ProfileDraft["links"][number]>) =>
        onChange(links.map((link, at) => (at === index ? { ...link, ...change } : link)));

    return (
        <fieldset className="min-w-0 space-y-3">
            <legend className="text-gm-ink mb-3 font-bold">{t("profile.links")}</legend>
            {links.map((link, index) => (
                <div key={link.kind} className="flex gap-2">
                    <select
                        className="gm-field !w-[7.25rem] shrink-0 !px-2 sm:!w-[8.5rem]"
                        aria-label={t("profile.links.site")}
                        value={link.kind}
                        onChange={event => isLinkKind(event.target.value) && set(index, { kind: event.target.value })}>
                        {LINK_KINDS.filter(kind => kind === link.kind || free.includes(kind)).map(kind => (
                            <option key={kind} value={kind}>
                                {siteName(kind)}
                            </option>
                        ))}
                    </select>
                    <input
                        className={`gm-field min-w-0 flex-1 ${broken === link.kind ? "!border-gm-coral" : ""}`}
                        dir="ltr"
                        aria-label={siteName(link.kind)}
                        aria-invalid={broken === link.kind || undefined}
                        placeholder={LINK_EXAMPLES[link.kind]}
                        maxLength={200}
                        autoCapitalize="off"
                        autoComplete="off"
                        spellCheck={false}
                        value={link.value}
                        onChange={event => set(index, { value: event.target.value })}
                    />
                    <button
                        type="button"
                        onClick={() => onChange(links.filter((_, at) => at !== index))}
                        aria-label={t("profile.links.remove", { site: siteName(link.kind) })}
                        className="text-gm-ink-dim hover:text-gm-coral inline-flex min-h-11 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg">
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                </div>
            ))}
            {links.length < MAX_LINKS && free.length > 0 ? (
                <button
                    type="button"
                    onClick={() => onChange([...links, { kind: free[0]!, value: "" }])}
                    className="btn-arcade btn-arcade-sm btn-arcade-night">
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    {t("profile.links.add")}
                </button>
            ) : null}
        </fieldset>
    );
}

/** The address of the published page, to open or copy. */
function Address({ username }: { username: string }) {
    const { t } = useI18n();
    const [copied, setCopied] = useState(false);
    const path = profilePath(username);
    const copy = () =>
        void navigator.clipboard?.writeText(`${window.location.origin}${path}`).then(
            () => setCopied(true),
            () => {},
        );
    return (
        <div className="gm-inset flex flex-wrap items-center gap-3 p-3">
            <a
                href={path}
                className="text-gm-lime min-w-0 basis-full text-sm font-semibold underline underline-offset-4">
                <bdi dir="ltr" className="break-all">
                    devmastery.org{path}
                </bdi>
            </a>
            <a href={path} className="btn-arcade btn-arcade-sm btn-arcade-night">
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                {t("profile.view")}
            </a>
            <button type="button" onClick={copy} className="btn-arcade btn-arcade-sm btn-arcade-night">
                {copied ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                ) : (
                    <Copy className="h-4 w-4" aria-hidden="true" />
                )}
                <span role="status">{t(copied ? "cert.copied" : "cert.copy")}</span>
            </button>
        </div>
    );
}

function Form({ state, account }: { state: OwnProfileState; account: ProfileAccount }) {
    const { t } = useI18n();
    const { progress } = useAccount();
    const [draft, setDraft] = useState(() => draftFrom(state));
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
    const [broken, setBroken] = useState<string | null>(null);
    const [confirming, setConfirming] = useState(false);
    const certificates = useCertificates(draft.showCertificates);
    const bioId = useId();
    const { pro } = state;
    const saved = state.profile;
    const change = (part: Partial<ProfileDraft>) => {
        setDraft(current => ({ ...current, ...part }));
        setMessage(null);
        setBroken(null);
    };

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        if (busy) return;
        setBusy(true);
        setMessage(null);
        setBroken(null);
        const links = draft.links.filter(link => link.value.trim() !== "");
        const result = await account.save({ ...draft, links, published: pro && draft.published });
        setBusy(false);
        if (result.ok) {
            // What the Worker made of the fields: a pasted address becomes the name in it.
            setDraft(draftFrom({ ...state, profile: result.profile }));
            setMessage({
                ok: true,
                text: t(result.profile.published ? "profile.saved.public" : "profile.saved"),
            });
            return;
        }
        const site = isLinkKind(result.reason)
            ? result.reason === "website"
                ? t("profile.website")
                : SITE_NAMES[result.reason]
            : null;
        setBroken(result.reason ?? null);
        setMessage({
            ok: false,
            text:
                result.code === "bad_link" && site
                    ? t("profile.error.linkOf", { site })
                    : t(FAILURES[result.code] ?? "board.error.other"),
        });
    };

    const remove = async () => {
        setBusy(true);
        const result = await account.remove();
        setBusy(false);
        setConfirming(false);
        if (result.ok) {
            setDraft(draftFrom({ ...state, profile: null }));
            setMessage({ ok: true, text: t("profile.deleted") });
        } else setMessage({ ok: false, text: t("board.error.other") });
    };

    const solved: SolvedLevels[] = Object.entries(progress ?? {}).flatMap(([app, snapshot]) =>
        snapshot ? [{ app, levels: snapshot.levels }] : [],
    );
    const preview = {
        username: state.username,
        name: draft.name.trim() || null,
        bio: draft.bio.trim(),
        accent: draft.accent,
        links: draft.links
            .filter(link => linkLabel(link.kind, link.value) !== "")
            .map(link => ({ kind: link.kind, url: link.value })),
        certificates,
        progress: draft.showProgress ? solved : null,
    };

    return (
        <div className="mt-8 grid gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <form onSubmit={submit} className="min-w-0 space-y-8">
                {saved?.hidden ? (
                    <p role="alert" className="border-gm-coral text-gm-ink rounded-2xl border-2 p-4 text-sm">
                        {t("profile.hidden")}
                    </p>
                ) : null}
                {!pro ? (
                    <p className="border-gm-gold-edge text-gm-ink rounded-2xl border-2 p-4 text-sm leading-relaxed">
                        {t("profile.supporterOnly")}{" "}
                        <Link href="/pro/" className="text-gm-gold font-semibold underline underline-offset-4">
                            {t("home.pro.cta")}
                        </Link>
                    </p>
                ) : null}

                {pro ? (
                    <div className="space-y-4">
                        <label className="flex flex-col gap-1.5">
                            <span className="text-gm-ink font-bold">{t("profile.name")}</span>
                            <input
                                className="gm-field"
                                value={draft.name}
                                maxLength={MAX_NAME_LENGTH}
                                autoComplete="nickname"
                                placeholder={state.username}
                                onChange={event => change({ name: event.target.value })}
                            />
                        </label>
                        <div className="flex flex-col gap-1.5">
                            <label htmlFor={bioId} className="text-gm-ink font-bold">
                                {t("profile.bio")}
                            </label>
                            <textarea
                                id={bioId}
                                className="gm-field min-h-24 py-2.5"
                                dir="auto"
                                value={draft.bio}
                                maxLength={MAX_BIO_LENGTH}
                                aria-describedby={`${bioId}-help`}
                                onChange={event => change({ bio: event.target.value })}
                            />
                            <span id={`${bioId}-help`} className="text-gm-ink-dim flex justify-between gap-3 text-xs">
                                <span>{t("profile.bio.help")}</span>
                                <bdi dir="ltr" className="shrink-0 tabular-nums">
                                    {draft.bio.length}/{MAX_BIO_LENGTH}
                                </bdi>
                            </span>
                        </div>
                    </div>
                ) : null}

                <Links links={draft.links} broken={broken} onChange={links => change({ links })} />

                {pro ? (
                    <>
                        <fieldset className="min-w-0">
                            <legend className="text-gm-ink mb-3 font-bold">{t("profile.accent")}</legend>
                            <div className="flex flex-wrap gap-3">
                                {ACCENTS.map(accent => (
                                    <label key={accent} className="player-swatch">
                                        <input
                                            type="radio"
                                            name="accent"
                                            className="sr-only"
                                            checked={draft.accent === accent}
                                            onChange={() => change({ accent })}
                                        />
                                        <span
                                            aria-hidden="true"
                                            style={{ "--accent": ACCENT_COLORS[accent] } as CSSProperties}
                                        />
                                        <span className="sr-only">{t(`profile.accent.${accent}`)}</span>
                                    </label>
                                ))}
                            </div>
                        </fieldset>

                        <fieldset className="min-w-0 space-y-4">
                            <legend className="text-gm-ink mb-3 font-bold">{t("profile.visible")}</legend>
                            <Toggle
                                label={t("profile.showProgress")}
                                checked={draft.showProgress}
                                onChange={showProgress => change({ showProgress })}
                            />
                            <Toggle
                                label={t("profile.showCertificates")}
                                checked={draft.showCertificates}
                                onChange={showCertificates => change({ showCertificates })}
                            />
                        </fieldset>

                        <div className="gm-panel p-4">
                            <Toggle
                                label={t("profile.publish")}
                                help={t("profile.publish.help", { username: state.username })}
                                checked={draft.published}
                                onChange={published => change({ published })}
                            />
                        </div>
                    </>
                ) : (
                    <p className="text-gm-ink-dim text-xs leading-relaxed">{t("profile.boardOnly")}</p>
                )}

                <div className="space-y-3">
                    <button type="submit" disabled={busy} aria-busy={busy} className="btn-arcade btn-arcade-lime">
                        {busy ? <LoaderCircle className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" /> : null}
                        {t("profile.save")}
                    </button>
                    <p
                        role="status"
                        className={`text-sm empty:hidden ${message?.ok ? "text-gm-lime" : "text-gm-coral"}`}>
                        {message?.text}
                    </p>
                    {pro && saved?.published && !saved.hidden ? <Address username={state.username} /> : null}
                </div>

                {saved ? (
                    <div className="border-gm-line flex flex-wrap items-center gap-3 border-t-2 pt-5 text-sm">
                        {confirming ? (
                            <>
                                <span className="text-gm-ink">{t("profile.delete.ask")}</span>
                                <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => void remove()}
                                    className="btn-arcade btn-arcade-sm btn-arcade-coral">
                                    {t("profile.delete.yes")}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setConfirming(false)}
                                    className="btn-arcade btn-arcade-sm btn-arcade-night">
                                    {t("profile.delete.no")}
                                </button>
                            </>
                        ) : (
                            <button
                                type="button"
                                onClick={() => setConfirming(true)}
                                className="text-gm-ink-dim hover:text-gm-coral inline-flex min-h-11 cursor-pointer items-center gap-2 underline underline-offset-4">
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                                {t("profile.delete")}
                            </button>
                        )}
                    </div>
                ) : null}
            </form>

            <section aria-label={t("profile.preview")} className="min-w-0 lg:sticky lg:top-24 lg:self-start">
                <p className="text-gm-ink-dim mb-3 text-sm font-semibold">{t("profile.preview")}</p>
                <PlayerCard player={preview} pro={pro} preview />
            </section>
        </div>
    );
}

/** /profile: setting up one's own page. */
export function ProfileEditor() {
    const { t } = useI18n();
    const account = useOwnProfile();
    const dialog = useAccountDialog();
    const { state } = account;

    return (
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
            <h1 className="font-display text-gm-ink text-[clamp(1.8rem,6vw,3rem)] leading-[1.05] [overflow-wrap:anywhere]">
                {t("profile.title")}
            </h1>
            <p className="text-gm-ink-soft mt-3 max-w-[36rem] leading-relaxed">{t("profile.lead")}</p>

            {typeof state !== "string" && state.available && (state.pro || state.supporter) ? (
                <Form key={state.username} state={state} account={account} />
            ) : (
                <div className="gm-panel mt-8 max-w-xl space-y-4 p-6">
                    <p className="text-gm-ink leading-relaxed" role="status">
                        {t(
                            state === "loading"
                                ? "profile.loading"
                                : state === "signedOut"
                                  ? "profile.signIn"
                                  : state === "failed"
                                    ? "profile.failed"
                                    : !state.available
                                      ? "profile.unavailable"
                                      : "profile.needsPro",
                        )}
                    </p>
                    {state === "signedOut" && dialog ? (
                        <button
                            type="button"
                            onClick={dialog.openAccount}
                            className="btn-arcade btn-arcade-sm btn-arcade-lime">
                            {t("nav.signIn")}
                        </button>
                    ) : null}
                    {typeof state !== "string" && state.available ? (
                        <Link href="/pro/" className="btn-arcade btn-arcade-sm btn-arcade-gold">
                            {t("home.pro.cta")}
                        </Link>
                    ) : null}
                </div>
            )}
        </div>
    );
}
