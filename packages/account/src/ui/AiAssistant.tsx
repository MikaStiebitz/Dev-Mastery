"use client";

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from "react";
import {
    AudioLines,
    Dumbbell,
    Loader2,
    Maximize2,
    MessageSquareText,
    Minimize2,
    RotateCcw,
    Settings2,
    Sparkles,
    X,
} from "lucide-react";

import { textDirection } from "@mastery/i18n/languages";
import { Button } from "@mastery/ui/button";
import { cn } from "@mastery/ui/cn";
import { TabsList } from "@mastery/ui/tabs";

import { isExamPath, looksLikeLevelPath, useAiOpenRequest, useAiPageState } from "../aiContext";
import { useAiTranslator, type AiTranslate } from "../aiStrings";
import { useOptionalAccountServices } from "../services";
import { shopKnownClosed } from "../shopOpen";
import { useEntitlements } from "../useEntitlements";
import { stopSpeaking } from "../voice/speaker";
import { useTrialAccess } from "./AiTrial";
import { ChatView } from "./ai/ChatView";
import { Locked } from "./ai/Locked";
import { PracticeView } from "./ai/PracticeView";
import { TalkView } from "./ai/TalkView";
import { useConversation } from "./ai/useConversation";
import { useTutor } from "./ai/useTutor";
import { VoiceSettingsView } from "./ai/VoiceSettingsView";

export { AiMarkdown, tutorLinkPath } from "./ai/markdown";

/**
 * The AI tutor of Dev Mastery Pro: a button in the corner of every page of every app, and a panel behind it
 * with three ways to learn. **Chat**: "give me a hint" and "explain it differently" in a level (it reads the
 * page and what the learner typed), questions anywhere. **Practise**: rounds of questions, the ones that went
 * wrong, an interview, explaining a topic back, a look at one's own code. **Talk**: the same conversation by
 * voice. It never hands out a level's solution: that rule is the Worker's, in its system prompt.
 *
 * Without Pro a signed-in account gets a few free answers (`AiTrial.tsx`); after that, and for a visitor who
 * is signed out, the panel says what the tutor is and links to Pro. The Worker decides.
 */

/** The path, kept current across client-side navigation (which fires no event of its own). */
function usePathname(): string {
    const [path, setPath] = useState("");
    useEffect(() => {
        const read = () => setPath(window.location.pathname);
        read();
        const timer = window.setInterval(read, 800);
        window.addEventListener("popstate", read);
        return () => {
            window.clearInterval(timer);
            window.removeEventListener("popstate", read);
        };
    }, []);
    return path;
}

interface PanelProps {
    app: string;
    language: string;
    t: AiTranslate;
    onClose(): void;
    /** Does the panel fill the window? */
    large: boolean;
    onLarge(large: boolean): void;
    inLevel: boolean;
    /** A free account on its trial. */
    trial?: boolean;
}

type Tab = "chat" | "practice" | "talk";

const TABS = [
    { id: "chat", icon: MessageSquareText, label: "tabChat" },
    { id: "practice", icon: Dumbbell, label: "tabPractice" },
    { id: "talk", icon: AudioLines, label: "tabTalk" },
] as const;

function Panel({ app, language, t, inLevel, onClose, large, onLarge, trial = false }: PanelProps) {
    const Resize = large ? Minimize2 : Maximize2;
    const tutor = useTutor(app, language, t, trial);
    const conversation = useConversation(tutor);
    const [tab, setTab] = useState<Tab>("chat");
    /** Something in front of the tabs. */
    const [front, setFront] = useState<"voice" | "pro" | null>(null);
    const id = useId();
    const { remaining, limit } = tutor;
    const showRemaining = remaining !== null && limit !== null && limit > 0;

    // Closing the panel stops everything it started.
    useEffect(() => () => stopSpeaking(), []);
    const show = (next: Tab) => {
        stopSpeaking();
        setTab(next);
    };

    if (front === "pro") return <Locked t={t} onClose={onClose} onBack={() => setFront(null)} />;

    const panel = (name: Tab) => ({
        role: "tabpanel",
        id: `${id}-panel-${name}`,
        "aria-labelledby": `${id}-tab-${name}`,
        hidden: front !== null || tab !== name,
        className: cn("min-h-0 flex-1 flex-col", front === null && tab === name ? "flex" : "hidden"),
    });

    return (
        <>
            <header className="border-gm-line space-y-2.5 border-b-2 px-4 pt-3 pb-2.5">
                <div className="flex items-start gap-3">
                    <span className="bg-gm-grape border-gm-grape-edge mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl border-2">
                        <Sparkles className="text-gm-ink h-4.5 w-4.5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                        <h2 className="text-gm-ink text-base leading-tight font-semibold">{t("title")}</h2>
                        <p className="text-gm-ink-dim mt-0.5 text-xs leading-snug">
                            {!showRemaining || (trial && remaining === 0)
                                ? t("subtitle")
                                : remaining === 1
                                  ? t(trial ? "trialLeftOne" : "remainingOne")
                                  : t(trial ? "trialLeft" : "remaining", { count: remaining })}
                        </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5">
                        {conversation.entries.length > 0 && tab === "chat" && front === null && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-9 w-9"
                                title={t("clear")}
                                aria-label={t("clear")}
                                onClick={() => {
                                    stopSpeaking();
                                    conversation.clear();
                                }}>
                                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                            </Button>
                        )}
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className={cn("h-9 w-9", front === "voice" && "bg-gm-deep text-gm-ink")}
                            aria-pressed={front === "voice"}
                            title={t("voiceTitle")}
                            aria-label={t("voiceTitle")}
                            onClick={() => setFront(front === "voice" ? null : "voice")}>
                            <Settings2 className="h-4 w-4" aria-hidden="true" />
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9"
                            title={t(large ? "shrink" : "enlarge")}
                            aria-label={t(large ? "shrink" : "enlarge")}
                            onClick={() => onLarge(!large)}>
                            <Resize className="h-4 w-4" aria-hidden="true" />
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9"
                            title={t("close")}
                            aria-label={t("close")}
                            onClick={onClose}>
                            <X className="h-4 w-4" aria-hidden="true" />
                        </Button>
                    </div>
                </div>
                {front === null && (
                    <TabsList className="flex w-full gap-1 p-1" aria-label={t("title")}>
                        {TABS.map(({ id: name, icon: Icon, label }) => (
                            <button
                                key={name}
                                type="button"
                                role="tab"
                                id={`${id}-tab-${name}`}
                                aria-selected={tab === name}
                                aria-controls={`${id}-panel-${name}`}
                                tabIndex={tab === name ? 0 : -1}
                                onClick={() => show(name)}
                                className={cn(
                                    "focus-visible:outline-gm-cyan inline-flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[0.6rem] px-2 py-1.5 text-xs font-semibold transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-1",
                                    tab === name
                                        ? "bg-gm-grape text-gm-ink"
                                        : "text-gm-ink-dim hover:bg-gm-deep hover:text-gm-ink",
                                )}>
                                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span className="truncate">{t(label)}</span>
                            </button>
                        ))}
                    </TabsList>
                )}
            </header>

            {front === "voice" && (
                <VoiceSettingsView
                    language={language}
                    t={t}
                    trial={trial}
                    onBack={() => setFront(null)}
                    onPro={() => setFront("pro")}
                />
            )}
            {/* All three stay mounted: a draft, a round and an answer that is being written survive a look elsewhere. */}
            <div {...panel("chat")}>
                <ChatView
                    tutor={tutor}
                    conversation={conversation}
                    inLevel={inLevel}
                    active={tab === "chat" && front === null}
                />
            </div>
            <div {...panel("practice")}>
                <PracticeView
                    tutor={tutor}
                    inLevel={inLevel}
                    active={tab === "practice" && front === null}
                    onSession={kind => {
                        show("chat");
                        void conversation.startSession(kind);
                    }}
                    onReview={code => {
                        show("chat");
                        void conversation.send("review", code);
                    }}
                    onAsk={text => {
                        show("chat");
                        void conversation.send("chat", text);
                    }}
                    onPro={() => setFront("pro")}
                />
            </div>
            <div {...panel("talk")}>
                <TalkView
                    tutor={tutor}
                    conversation={conversation}
                    active={tab === "talk" && front === null}
                    onChat={() => show("chat")}
                    onVoiceSettings={() => setFront("voice")}
                    onPro={() => setFront("pro")}
                />
            </div>
        </>
    );
}

/** An account without Pro: its free trial while it lasts, the locked panel otherwise. */
function WithoutPro(props: Omit<PanelProps, "trial"> & { onSignIn?: () => void }) {
    const { onSignIn, ...panel } = props;
    const access = useTrialAccess();
    if (access === "pro" || access === "trial") return <Panel {...panel} trial={access === "trial"} />;
    if (access === "checking") {
        return (
            <div className="grid flex-1 place-items-center">
                <Loader2 className="text-gm-ink-dim h-6 w-6 animate-spin" aria-hidden="true" />
            </div>
        );
    }
    return <Locked t={panel.t} onClose={panel.onClose} onSignIn={onSignIn} used={access === "used"} />;
}

export interface AiAssistantProps {
    /** The app's id: `git`, `sql`, …, or `hub` on devmastery.org itself. */
    app: string;
    /** Overrides the services' language. */
    language?: string;
    /** Opens the app's own sign-in dialog, where it has one apart from the shared dialog (Git, the hub). */
    onSignIn?: () => void;
}

/**
 * On phones the on-screen keyboard shrinks only the visual viewport, so a panel pinned to the
 * layout viewport ends up behind the keyboard. Keep it inside the visible part instead.
 */
function usePhonePanelBox(active: boolean, large: boolean): CSSProperties | undefined {
    const [box, setBox] = useState<CSSProperties>();
    useEffect(() => {
        const viewport = window.visualViewport;
        if (!active || !viewport || !window.matchMedia) {
            setBox(undefined);
            return;
        }
        const phone = window.matchMedia("(max-width: 639px)");
        const update = () => {
            if (!phone.matches || viewport.scale > 1.01) {
                setBox(undefined);
                return;
            }
            const height = Math.min(viewport.height - 16, large ? Infinity : 672);
            setBox({ top: viewport.offsetTop + viewport.height - 8 - height, bottom: "auto", height });
        };
        update();
        viewport.addEventListener("resize", update);
        viewport.addEventListener("scroll", update);
        phone.addEventListener("change", update);
        return () => {
            viewport.removeEventListener("resize", update);
            viewport.removeEventListener("scroll", update);
            phone.removeEventListener("change", update);
        };
    }, [active, large]);
    return box;
}

/** The large view covers the page, so the Tab key stays inside it. */
function keepFocusIn(box: HTMLElement | null, event: KeyboardEvent): void {
    if (!box) return;
    const stops = [...box.querySelectorAll<HTMLElement>("a[href],button,input,select,textarea,[tabindex]")].filter(
        el => el.tabIndex >= 0 && !el.matches(":disabled") && el.getClientRects().length > 0,
    );
    const first = stops[0];
    const last = stops.at(-1);
    if (!first || !last) return;
    const inside = box.contains(document.activeElement);
    if (event.shiftKey ? !inside || document.activeElement === first : !inside || document.activeElement === last) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
    }
}

/** The tutor's button and panel. Mount once per app, inside the account services. */
export function AiAssistant({ app, language: languageProp, onSignIn }: AiAssistantProps) {
    const services = useOptionalAccountServices();
    const { pro } = useEntitlements();
    const { level, off } = useAiPageState();
    const path = usePathname();
    const [open, setOpen] = useState(false);
    const [large, setLarge] = useState(false);
    const [mounted, setMounted] = useState(false);
    const panel = useRef<HTMLElement>(null);
    const panelId = useId();
    const launcher = useRef<HTMLButtonElement>(null);
    const language = languageProp ?? services?.language ?? "en";
    const t = useAiTranslator(language);
    useEffect(() => setMounted(true), []);

    const hidden = off > 0 || isExamPath(path);
    const inLevel = level !== null || looksLikeLevelPath(path);
    const phoneBox = usePhonePanelBox(open, large);
    useAiOpenRequest(useCallback(() => setOpen(true), []));

    useEffect(() => {
        if (hidden) setOpen(false);
    }, [hidden]);

    useEffect(() => {
        if (!open) return;
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Tab" && large) keepFocusIn(panel.current, event);
            if (event.key !== "Escape") return;
            // Out of the large view first, so that nobody loses the conversation by one key too many.
            if (large) setLarge(false);
            else {
                setOpen(false);
                launcher.current?.focus();
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open, large]);

    if (!mounted || !services?.enabled || hidden) return null;

    return (
        <div data-ai-ignore="" className="contents">
            {!open && (
                <div className="fixed end-4 bottom-4 z-(--z-dropdown) sm:end-6 sm:bottom-6">
                    <button
                        ref={launcher}
                        type="button"
                        onClick={() => setOpen(true)}
                        aria-expanded={false}
                        aria-controls={panelId}
                        className="btn-arcade btn-arcade-grape btn-arcade-sm">
                        <Sparkles className="h-4 w-4" aria-hidden="true" />
                        <span className="max-sm:sr-only">{inLevel ? t("launcherLevel") : t("launcher")}</span>
                        {!pro && !shopKnownClosed() && (
                            <span className="border-gm-gold-edge bg-gm-void text-gm-gold rounded-full border px-1.5 py-px text-[0.65rem] leading-tight font-bold uppercase">
                                Pro
                            </span>
                        )}
                        {pro && inLevel && (
                            <span
                                className="bg-gm-lime absolute -end-1 -top-1 h-2.5 w-2.5 rounded-full"
                                aria-hidden="true"
                            />
                        )}
                    </button>
                </div>
            )}
            {open && large && (
                <div className="bg-gm-void/80 fixed inset-0 z-(--z-overlay)" onClick={() => setLarge(false)} />
            )}
            {open && (
                <section
                    ref={panel}
                    id={panelId}
                    role="dialog"
                    aria-modal={large}
                    data-large={large || undefined}
                    aria-label={t("title")}
                    style={phoneBox}
                    className={cn(
                        "gm-panel group/panel fixed inset-x-2 bottom-2 z-(--z-overlay) flex flex-col overflow-hidden rounded-[1.2rem] shadow-[0_18px_60px_rgb(0_0_0/0.5)] sm:bottom-6",
                        large
                            ? "h-[calc(100dvh-1rem)] sm:inset-x-6 sm:mx-auto sm:h-[calc(100dvh-3rem)] sm:max-w-[56rem]"
                            : "h-[min(42rem,calc(100dvh-1rem))] sm:inset-x-auto sm:end-6 sm:h-[min(40rem,calc(100dvh-3rem))] sm:w-[25rem]",
                    )}>
                    {/* The site around it stays left to right in every language; the panel's own words do not. */}
                    <div className="flex min-h-0 flex-1 flex-col" lang={language} dir={textDirection(language)}>
                        {pro ? (
                            <Panel
                                app={app}
                                language={language}
                                t={t}
                                inLevel={inLevel}
                                onClose={() => setOpen(false)}
                                large={large}
                                onLarge={setLarge}
                            />
                        ) : (
                            <WithoutPro
                                app={app}
                                language={language}
                                t={t}
                                inLevel={inLevel}
                                onSignIn={onSignIn}
                                onClose={() => setOpen(false)}
                                large={large}
                                onLarge={setLarge}
                            />
                        )}
                    </div>
                </section>
            )}
        </div>
    );
}
