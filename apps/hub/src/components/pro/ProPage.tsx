"use client";

import { ProCheckout, ProSkinPicker, safeBackPath, useProAccess } from "@mastery/account/Pro";
import { useAccountServices } from "@mastery/account/services";
import { AppIcon } from "@mastery/app/AppIcon";
import { Button } from "@mastery/ui/button";
import {
    ArrowLeft,
    AudioLines,
    Award,
    BadgeCheck,
    BookOpen,
    Briefcase,
    Check,
    Code2,
    Compass,
    Dumbbell,
    FileCode2,
    Gem,
    GraduationCap,
    Heart,
    IdCard,
    Languages,
    Lightbulb,
    MessageCircle,
    Mic,
    Palette,
    Pause,
    Play,
    Presentation,
    Sparkles,
    Timer,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { useAccountDialog } from "~/components/account/AccountDialog";
import { Fill } from "~/components/Fill";
import { useI18n } from "~/contexts/LanguageContext";
import { GAMES } from "~/lib/games";
import type { TranslationKey } from "~/translations/en";

/** The apps with a Pro course, in the cabinet's order. SQL has none. */
const PRO_APPS: Readonly<Record<string, TranslationKey>> = {
    git: "pro.app.git",
    terminal: "pro.app.terminal",
    python: "pro.app.python",
    rust: "pro.app.rust",
    agentic: "pro.app.agentic",
    frontend: "pro.app.frontend",
    api: "pro.app.api",
    math: "pro.app.math",
    robotics: "pro.app.robotics",
    network: "pro.app.network",
};

const SUPPORT_EMAIL = "support@devmastery.org";

const HIGHLIGHTS: readonly { icon: typeof Sparkles; title: TranslationKey; body: TranslationKey }[] = [
    { icon: Sparkles, title: "pro.highlight.ai.title", body: "pro.highlight.ai.body" },
    { icon: GraduationCap, title: "pro.highlight.courses.title", body: "pro.highlight.courses.body" },
    { icon: Palette, title: "pro.highlight.skins.title", body: "pro.highlight.skins.body" },
    { icon: Gem, title: "pro.highlight.badge.title", body: "pro.highlight.badge.body" },
];

const AI_POINTS: readonly { icon: typeof Sparkles; text: TranslationKey }[] = [
    { icon: Lightbulb, text: "pro.ai.point.hint" },
    { icon: BookOpen, text: "pro.ai.point.explain" },
    { icon: Compass, text: "pro.ai.point.plan" },
    { icon: MessageCircle, text: "pro.ai.point.chat" },
    { icon: Languages, text: "pro.ai.point.language" },
    { icon: Timer, text: "pro.ai.point.limit" },
];

/** What the tutor's "Practise" and "Talk" tabs do. */
const PRACTICE: readonly { icon: typeof Sparkles; title: TranslationKey; body: TranslationKey }[] = [
    { icon: Dumbbell, title: "pro.practice.round.title", body: "pro.practice.round.body" },
    { icon: Briefcase, title: "pro.practice.interview.title", body: "pro.practice.interview.body" },
    { icon: Presentation, title: "pro.practice.teach.title", body: "pro.practice.teach.body" },
    { icon: Code2, title: "pro.practice.code.title", body: "pro.practice.code.body" },
    { icon: Mic, title: "pro.practice.talk.title", body: "pro.practice.talk.body" },
    { icon: AudioLines, title: "pro.practice.voice.title", body: "pro.practice.voice.body" },
];

const FAQ: readonly { q: TranslationKey; a: TranslationKey }[] = [
    { q: "pro.faq.once.q", a: "pro.faq.once.a" },
    { q: "pro.faq.refund.q", a: "pro.faq.refund.a" },
    { q: "pro.faq.try.q", a: "pro.faq.try.a" },
    { q: "pro.faq.voice.q", a: "pro.faq.voice.a" },
    { q: "pro.faq.pay.q", a: "pro.faq.pay.a" },
    { q: "pro.faq.free.q", a: "pro.faq.free.a" },
];

function Bullet({ children, icon: Icon = Check }: { children: ReactNode; icon?: typeof Check }) {
    return (
        <li className="text-gm-ink-soft flex items-start gap-2.5 text-sm leading-relaxed">
            <Icon className="text-gm-lime mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0">{children}</span>
        </li>
    );
}

function SectionTitle({ id, kicker, children }: { id: string; kicker?: string; children: string }) {
    return (
        <div className="space-y-2">
            {kicker && (
                <p className="text-gm-gold flex items-center gap-2 text-xs font-bold tracking-wider uppercase">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    {kicker}
                </p>
            )}
            <h2
                id={id}
                className="font-display text-gm-ink text-[clamp(1.5rem,3.5vw,2.1rem)] leading-tight text-balance">
                {children}
            </h2>
        </div>
    );
}

/** The support address as a link, for the sentences that name it. */
function SupportMail() {
    return (
        <a
            href={`mailto:${SUPPORT_EMAIL}`}
            dir="ltr"
            className="text-gm-cyan underline-offset-4 hover:underline focus-visible:outline-2">
            {SUPPORT_EMAIL}
        </a>
    );
}

/** The demo's answer, said by the natural voice: recorded, so nobody downloads the voice to hear it. */
function VoiceSample() {
    const { t, language } = useI18n();
    const audio = useRef<HTMLAudioElement>(null);
    const [playing, setPlaying] = useState(false);
    const Icon = playing ? Pause : Play;
    return (
        <div className="flex flex-wrap items-center gap-3">
            <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                    if (playing) audio.current?.pause();
                    else void audio.current?.play().catch(() => setPlaying(false));
                }}>
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {playing ? t("pro.ai.demo.pause") : t("pro.ai.demo.listen")}
            </Button>
            <p className="text-gm-ink-dim min-w-0 flex-1 basis-48 text-xs leading-relaxed">{t("pro.ai.demo.voice")}</p>
            {/* The voice does not speak Persian: the English sample plays there, and the text says so */}
            <audio
                ref={audio}
                src={`/pro/tutor-voice-${language === "fa" ? "en" : language}.mp3`}
                preload="none"
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onEnded={() => setPlaying(false)}
            />
        </div>
    );
}

/** A made-up exchange that shows how the tutor answers: a nudge and a question back, no solution. */
function TutorDemo() {
    const { t } = useI18n();
    return (
        <figure
            className="gm-panel pro-aura relative space-y-4 border-transparent p-5 sm:p-6"
            aria-labelledby="pro-ai-demo">
            <figcaption id="pro-ai-demo" className="text-gm-ink-dim text-xs font-semibold tracking-wider uppercase">
                {t("pro.ai.demo.label")}
            </figcaption>
            <div className="flex justify-end">
                <div className="bg-gm-deep border-gm-line max-w-[85%] rounded-2xl rounded-ee-md border px-4 py-3">
                    <p className="text-gm-ink-dim mb-1 text-[0.7rem] font-semibold uppercase">{t("pro.ai.demo.you")}</p>
                    <p className="text-gm-ink text-sm leading-relaxed">{t("pro.ai.demo.question")}</p>
                </div>
            </div>
            <div className="flex items-end gap-2.5">
                <span className="bg-gm-grape border-gm-grape-edge grid h-9 w-9 shrink-0 place-items-center rounded-xl border-2">
                    <Sparkles className="text-gm-ink h-4 w-4" aria-hidden="true" />
                </span>
                <div className="border-gm-grape-edge bg-gm-grape/15 max-w-[85%] rounded-2xl rounded-es-md border px-4 py-3">
                    <p className="text-gm-cyan mb-1 text-[0.7rem] font-semibold uppercase">{t("pro.ai.demo.tutor")}</p>
                    <p className="text-gm-ink text-sm leading-relaxed">{t("pro.ai.demo.answer")}</p>
                </div>
            </div>
            <VoiceSample />
        </figure>
    );
}

/**
 * devmastery.org/pro: what Dev Mastery Pro is, what it opens in each app, and the button to Stripe.
 * Every app's Pro lock and the tutor's locked panel link here with `?back=` (its own path on this
 * origin), so a buyer gets back to the level they were on.
 *
 * Layout: the buying card sits beside the intro on wide screens (and stays in view while the reasons
 * scroll past), right under the intro on phones; every grid below falls back to one column.
 */
export function ProPage() {
    const { t, language } = useI18n();
    const services = useAccountServices();
    const dialog = useAccountDialog();
    const { pro } = useProAccess();
    const [back, setBack] = useState<string | null>(null);

    useEffect(() => {
        setBack(safeBackPath(new URLSearchParams(window.location.search).get("back")));
    }, []);

    const apps = GAMES.filter(game => PRO_APPS[game.id] !== undefined);
    const backClass =
        "text-gm-ink-soft hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex items-center gap-2 rounded-lg text-sm font-semibold focus-visible:outline-3 focus-visible:outline-offset-4";

    return (
        <div className="mx-auto max-w-6xl px-4 pt-8 pb-24 sm:px-6 sm:pt-12">
            {back ? (
                <a href={back} className={backClass}>
                    <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                    {t("pro.back")}
                </a>
            ) : (
                <Link href="/" className={backClass}>
                    <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                    {t("progress.page.back")}
                </Link>
            )}

            {/* Intro and the buying card. */}
            <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,23rem)] lg:items-start lg:gap-10">
                <div className="min-w-0">
                    <p className="text-gm-gold flex items-center gap-2 text-xs font-bold tracking-wider uppercase">
                        <Gem className="pro-float h-4 w-4" aria-hidden="true" />
                        {t("pro.kicker")}
                    </p>
                    <h1 className="font-display text-gm-ink mt-3 text-[clamp(2.2rem,7vw,4rem)] leading-[1.02] text-balance">
                        {t("pro.title")}
                    </h1>
                    <p className="text-gm-ink-soft mt-4 max-w-[40rem] text-base leading-relaxed text-pretty sm:text-lg">
                        {t("pro.lead")}
                    </p>
                    <ul className="mt-7 grid gap-3 sm:grid-cols-2">
                        {HIGHLIGHTS.map(({ icon: Icon, title, body }) => (
                            <li key={title} className="gm-panel pro-lift flex items-start gap-3 p-4">
                                <span className="bg-gm-grape border-gm-grape-edge grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2">
                                    <Icon className="text-gm-ink h-5 w-5" aria-hidden="true" />
                                </span>
                                <span className="min-w-0">
                                    <span className="text-gm-ink block text-sm font-semibold">{t(title)}</span>
                                    <span className="text-gm-ink-soft block text-sm leading-relaxed">{t(body)}</span>
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>

                <section
                    id="pro-buy"
                    aria-labelledby="pro-buy-title"
                    className="gm-panel pro-aura scroll-mt-24 border-transparent p-5 sm:p-7 lg:sticky lg:top-24">
                    <h2 id="pro-buy-title" className="font-display text-gm-ink flex items-center gap-2 text-xl">
                        {pro ? (
                            <BadgeCheck className="text-gm-lime h-5 w-5" aria-hidden="true" />
                        ) : (
                            <Sparkles className="text-gm-gold pro-float h-5 w-5" aria-hidden="true" />
                        )}
                        {t("pro.buy.title")}
                    </h2>
                    <ProCheckout className="mt-4" onSignIn={() => dialog?.openAccount()} continueHref={back} />
                    <p className="text-gm-ink-dim mt-4 text-xs leading-relaxed">
                        <Fill
                            id="pro.legal"
                            values={{
                                terms: (
                                    <a
                                        href="/pro/bedingungen/"
                                        className="text-gm-cyan underline-offset-4 hover:underline">
                                        {t("footer.proTerms")}
                                    </a>
                                ),
                                privacy: (
                                    <a href="/datenschutz/" className="text-gm-cyan underline-offset-4 hover:underline">
                                        {t("footer.privacy")}
                                    </a>
                                ),
                            }}
                        />
                    </p>
                </section>
            </div>

            {/* The tutor: the reason to buy that every app shares, Git and SQL included. */}
            <section
                aria-labelledby="pro-ai"
                className="mt-16 grid gap-8 sm:mt-20 lg:grid-cols-2 lg:items-center lg:gap-12">
                <div className="min-w-0 space-y-5">
                    <SectionTitle id="pro-ai" kicker={t("pro.ai.kicker")}>
                        {t("pro.ai.title")}
                    </SectionTitle>
                    <p className="text-gm-ink-soft max-w-[36rem] leading-relaxed text-pretty">{t("pro.ai.lead")}</p>
                    <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                        {AI_POINTS.map(({ icon, text }) => (
                            <Bullet key={text} icon={icon}>
                                {t(text)}
                            </Bullet>
                        ))}
                    </ul>
                </div>
                <TutorDemo />
            </section>

            {/* Practising and talking with it. */}
            <section aria-labelledby="pro-practice" className="mt-16 sm:mt-20">
                <SectionTitle id="pro-practice">{t("pro.practice.title")}</SectionTitle>
                <p className="text-gm-ink-soft mt-2 text-sm">{t("pro.practice.lead")}</p>
                <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {PRACTICE.map(({ icon: Icon, title, body }) => (
                        <li key={title} className="gm-panel p-5">
                            <h3 className="text-gm-ink flex items-center gap-2.5 text-sm font-semibold">
                                <Icon className="text-gm-gold h-5 w-5 shrink-0" aria-hidden="true" />
                                {t(title)}
                            </h3>
                            <p className="text-gm-ink-soft mt-2 text-sm leading-relaxed text-pretty">{t(body)}</p>
                        </li>
                    ))}
                </ul>
            </section>

            {/* The pro course of each app. */}
            <section aria-labelledby="pro-courses" className="mt-16 sm:mt-20">
                <SectionTitle id="pro-courses">{t("pro.courses.title")}</SectionTitle>
                <p className="text-gm-ink-soft mt-2 text-sm">{t("pro.courses.note")}</p>
                <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {apps.map(app => (
                        <li key={app.id} className={`${app.palette} h-full`}>
                            <a
                                href={app.id === "git" ? `${app.path}github/` : app.path}
                                className="gm-panel pro-lift group focus-visible:outline-gm-cyan flex h-full items-start gap-3 p-4 focus-visible:outline-2 focus-visible:outline-offset-2">
                                <span className="border-gm-grape-edge bg-gm-grape text-gm-ink flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 transition-transform duration-200 group-hover:-rotate-6 motion-reduce:transition-none">
                                    <AppIcon name={app.icon} className="h-5 w-5" />
                                </span>
                                <span className="min-w-0">
                                    <span className="text-gm-ink group-hover:text-gm-cyan block text-sm font-semibold">
                                        {app.name}
                                    </span>
                                    <span className="text-gm-ink-soft block text-sm leading-relaxed">
                                        {t(PRO_APPS[app.id]!)}
                                    </span>
                                </span>
                            </a>
                        </li>
                    ))}
                </ul>
            </section>

            {/* Skins, tried on in place. */}
            <section aria-labelledby="pro-skins" className="gm-panel mt-16 space-y-4 p-5 sm:mt-20 sm:p-7">
                <div className="space-y-1">
                    <h2 id="pro-skins" className="font-display text-gm-ink text-xl">
                        {t("pro.skins.title")}
                    </h2>
                    <p className="text-gm-ink-soft text-sm">{t("pro.skins.lead")}</p>
                </div>
                <ProSkinPicker enabled={pro} preview t={services.t} language={language} />
            </section>

            {/* Free against Pro. */}
            <section
                aria-label={`${t("pro.free.title")} · ${t("pro.plus.title")}`}
                className="mt-6 grid gap-6 md:grid-cols-2">
                <div className="gm-panel p-5 sm:p-7">
                    <h2 className="font-display text-gm-ink text-xl">{t("pro.free.title")}</h2>
                    <ul className="mt-4 grid gap-2.5">
                        <Bullet>{t("pro.free.git")}</Bullet>
                        <Bullet>{t("pro.free.courses")}</Bullet>
                        <Bullet>{t("pro.free.account")}</Bullet>
                    </ul>
                </div>
                <div className="gm-panel border-gm-gold-edge p-5 sm:p-7">
                    <h2 className="font-display text-gm-ink flex items-center gap-2 text-xl">
                        <Gem className="text-gm-gold h-5 w-5" aria-hidden="true" />
                        {t("pro.plus.title")}
                    </h2>
                    <ul className="mt-4 grid gap-2.5">
                        <Bullet icon={Sparkles}>{t("pro.plus.ai")}</Bullet>
                        <Bullet icon={GraduationCap}>{t("pro.plus.courses")}</Bullet>
                        <Bullet icon={FileCode2}>
                            <a href="/agentic/presets/" className="underline underline-offset-4">
                                {t("pro.plus.presets")}
                            </a>
                        </Bullet>
                        <Bullet icon={Palette}>{t("pro.plus.skins")}</Bullet>
                        <Bullet icon={Award}>
                            <a href="/certificates/" className="underline underline-offset-4">
                                {t("pro.plus.certificates")}
                            </a>
                        </Bullet>
                        <Bullet icon={IdCard}>
                            <a href="/profile/" className="underline underline-offset-4">
                                {t("pro.plus.profile")}
                            </a>
                        </Bullet>
                        <Bullet icon={Heart}>{t("pro.plus.perks")}</Bullet>
                    </ul>
                </div>
            </section>

            {/* Quick questions. */}
            <section aria-labelledby="pro-faq" className="mt-16 sm:mt-20">
                <SectionTitle id="pro-faq">{t("pro.faq.title")}</SectionTitle>
                <dl className="mt-6 grid gap-3 md:grid-cols-2">
                    {FAQ.map(({ q, a }) => (
                        <div key={q} className="gm-panel p-5">
                            <dt className="text-gm-ink text-sm font-semibold">{t(q)}</dt>
                            <dd className="text-gm-ink-soft mt-1.5 text-sm leading-relaxed">
                                <Fill id={a} values={{ email: <SupportMail /> }} />
                            </dd>
                        </div>
                    ))}
                </dl>
            </section>

            {/* Closing call, back up to the buying card. */}
            {!pro && (
                <section
                    aria-labelledby="pro-cta"
                    className="gm-panel pro-aura mt-16 flex flex-col items-start gap-4 border-transparent p-6 sm:mt-20 sm:flex-row sm:items-center sm:justify-between sm:p-8">
                    <div className="min-w-0 space-y-1">
                        <h2 id="pro-cta" className="font-display text-gm-ink text-2xl">
                            {t("pro.cta.title")}
                        </h2>
                        <p className="text-gm-ink-soft max-w-[36rem] text-sm leading-relaxed">{t("pro.cta.body")}</p>
                    </div>
                    <Button asChild size="lg" className="pro-shine shrink-0">
                        <a href="#pro-buy">
                            <Gem className="h-4 w-4" aria-hidden="true" />
                            {t("pro.cta.button")}
                        </a>
                    </Button>
                </section>
            )}

            <p className="text-gm-ink-dim mt-8 text-sm">
                <Fill id="pro.help" values={{ email: <SupportMail /> }} />
            </p>
        </div>
    );
}
