"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Check, Gem, Heart, Loader2, Sparkles } from "lucide-react";

import { Button } from "@mastery/ui/button";
import { cn } from "@mastery/ui/cn";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@mastery/ui/dialog";

import { openAiTutor } from "../aiContext";
import { rememberHallOfFameAsked, useHallOfFameEntry } from "../hallOfFame";
import { useOptionalAccountServices, type AccountServices } from "../services";
import { useEntitlements } from "../useEntitlements";
import { HallOfFameQuestion } from "./HallOfFameAsk";

/**
 * The moment after a Pro purchase: confetti, a big gem, a thank-you from the person who builds the
 * apps, what is unlocked now, and the skins to try on at once. Opens once, when the browser comes
 * back from Checkout; a reload does not bring it back (the return signal is read once).
 *
 * While the webhook has not landed yet the dialog says so and keeps asking; the confetti waits for
 * the moment Pro is really there. Nothing moves for anyone who asked for reduced motion.
 */

function prefersMotion(): boolean {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const CONFETTI_TOKENS = [
    "--color-gm-gold",
    "--color-gm-cyan",
    "--color-gm-lime",
    "--color-gm-coral",
    "--color-gm-grape-hi",
];
const FALLBACK_COLORS = ["#f5c842", "#5fd4f4", "#7cf0b0", "#ff7a7a", "#a98bff"];

interface Piece {
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    angle: number;
    spin: number;
    tilt: number;
    color: string;
    round: boolean;
    life: number;
}

function confettiColors(): string[] {
    const style = getComputedStyle(document.documentElement);
    const colors = CONFETTI_TOKENS.map(token => style.getPropertyValue(token).trim()).filter(Boolean);
    return colors.length >= 3 ? colors : FALLBACK_COLORS;
}

/**
 * A full-screen canvas over everything (also over the dialog's overlay) that pieces of confetti fly
 * across. `burst()` throws one more handful; the canvas clears itself when the last piece is gone.
 */
function useConfetti(): { canvas: React.ReactNode; burst: (origin?: { x: number; y: number }) => void } {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const pieces = useRef<Piece[]>([]);
    const frame = useRef<number | null>(null);
    const [mounted, setMounted] = useState(false);
    useEffect(() => {
        setMounted(true);
        return () => {
            if (frame.current !== null) cancelAnimationFrame(frame.current);
        };
    }, []);

    const tick = useCallback(() => {
        const canvas = canvasRef.current;
        const context = canvas?.getContext("2d");
        if (!canvas || !context) {
            frame.current = null;
            return;
        }
        const ratio = window.devicePixelRatio || 1;
        const width = window.innerWidth;
        const height = window.innerHeight;
        if (canvas.width !== width * ratio || canvas.height !== height * ratio) {
            canvas.width = width * ratio;
            canvas.height = height * ratio;
        }
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        context.clearRect(0, 0, width, height);
        pieces.current = pieces.current.filter(piece => piece.y < height + 40 && piece.life > 0);
        for (const piece of pieces.current) {
            piece.vy += 0.16;
            piece.vx *= 0.985;
            piece.vy *= 0.985;
            piece.x += piece.vx + Math.sin(piece.tilt) * 0.6;
            piece.y += piece.vy;
            piece.angle += piece.spin;
            piece.tilt += 0.07;
            piece.life -= 1;
            context.save();
            context.globalAlpha = Math.min(1, piece.life / 40);
            context.translate(piece.x, piece.y);
            context.rotate(piece.angle);
            context.fillStyle = piece.color;
            if (piece.round) {
                context.beginPath();
                context.arc(0, 0, piece.size / 2, 0, Math.PI * 2);
                context.fill();
            } else {
                // Squashed by the tilt, so a strip seems to flip over as it falls.
                context.fillRect(-piece.size / 2, -piece.size / 4, piece.size, (piece.size / 2) * Math.cos(piece.tilt));
            }
            context.restore();
        }
        frame.current = pieces.current.length > 0 ? requestAnimationFrame(tick) : null;
        if (frame.current === null) context.clearRect(0, 0, width, height);
    }, []);

    const burst = useCallback(
        (origin?: { x: number; y: number }) => {
            if (!prefersMotion() || !canvasRef.current) return;
            const colors = confettiColors();
            const width = window.innerWidth;
            const height = window.innerHeight;
            const throws = origin
                ? [{ x: origin.x, y: origin.y, angle: -Math.PI / 2, spread: Math.PI * 0.9, count: 70, power: 11 }]
                : [
                      {
                          x: width * 0.5,
                          y: height * 0.38,
                          angle: -Math.PI / 2,
                          spread: Math.PI * 1.1,
                          count: 110,
                          power: 13,
                      },
                      { x: 0, y: height * 0.75, angle: -Math.PI / 3.2, spread: 0.6, count: 60, power: 17 },
                      {
                          x: width,
                          y: height * 0.75,
                          angle: -Math.PI + Math.PI / 3.2,
                          spread: 0.6,
                          count: 60,
                          power: 17,
                      },
                  ];
            for (const shot of throws) {
                for (let index = 0; index < shot.count; index++) {
                    const angle = shot.angle + (Math.random() - 0.5) * shot.spread;
                    const speed = shot.power * (0.45 + Math.random() * 0.75);
                    pieces.current.push({
                        x: shot.x,
                        y: shot.y,
                        vx: Math.cos(angle) * speed,
                        vy: Math.sin(angle) * speed,
                        size: 6 + Math.random() * 8,
                        angle: Math.random() * Math.PI,
                        spin: (Math.random() - 0.5) * 0.3,
                        tilt: Math.random() * Math.PI * 2,
                        color: colors[Math.floor(Math.random() * colors.length)]!,
                        round: Math.random() < 0.3,
                        life: 220 + Math.random() * 120,
                    });
                }
            }
            if (frame.current === null) frame.current = requestAnimationFrame(tick);
        },
        [tick],
    );

    const canvas = mounted
        ? createPortal(
              <canvas
                  ref={canvasRef}
                  aria-hidden="true"
                  className="pointer-events-none fixed inset-0 h-full w-full"
                  style={{ zIndex: 2147483000 }}
              />,
              document.body,
          )
        : null;
    return { canvas, burst };
}

/** How often, and how many times, to ask again while the webhook has not unlocked Pro yet. */
const RETRY_MS = 3000;
const RETRIES = 10;

export function ProCelebration({
    open,
    onClose,
    t,
    continueHref,
    skins,
}: {
    open: boolean;
    onClose: () => void;
    t: AccountServices["t"];
    /** Where "back to my level" goes (the page the buyer came from), if anywhere. */
    continueHref?: string | null;
    /** The skin picker, already wired to this page's language. */
    skins: React.ReactNode;
}) {
    const { pro, refresh } = useEntitlements();
    const { canvas, burst } = useConfetti();
    const [slow, setSlow] = useState(false);
    const celebrated = useRef(false);
    const username = useOptionalAccountServices()?.username ?? null;
    const wall = useHallOfFameEntry(open && pro);
    // Asked here, so the card does not ask again later.
    useEffect(() => {
        if (wall.state === "open" && username) rememberHallOfFameAsked(username);
    }, [wall.state, username]);

    // Not unlocked yet: ask again every few seconds for a while, then say it takes longer.
    useEffect(() => {
        if (!open || pro) return;
        let tries = 0;
        const timer = setInterval(() => {
            tries += 1;
            if (tries > RETRIES) {
                clearInterval(timer);
                setSlow(true);
                return;
            }
            void refresh();
        }, RETRY_MS);
        return () => clearInterval(timer);
    }, [open, pro, refresh]);

    // The confetti comes the moment Pro is really there, once; the dialog has a frame to draw first.
    useEffect(() => {
        if (!open || !pro || celebrated.current) return;
        celebrated.current = true;
        const timer = setTimeout(() => burst(), 120);
        return () => clearTimeout(timer);
    }, [open, pro, burst]);

    const perks = [t("proPerkCourses"), t("proPerkSkins"), t("proPerkBadge"), t("proPerkSupport")];

    return (
        <>
            {canvas}
            <Dialog open={open} onOpenChange={next => !next && onClose()}>
                <DialogContent className="max-w-lg overflow-y-auto p-0" closeLabel={t("close")}>
                    <div className="from-gm-gold/20 via-gm-grape/10 bg-linear-to-b to-transparent px-6 pt-8 pb-2 text-center">
                        <button
                            type="button"
                            onClick={event => {
                                const box = event.currentTarget.getBoundingClientRect();
                                burst({ x: box.left + box.width / 2, y: box.top + box.height / 2 });
                            }}
                            disabled={!pro}
                            aria-label={t("celebrateConfetti")}
                            title={t("celebrateConfetti")}
                            className="focus-visible:outline-gm-cyan group relative mx-auto block h-28 w-28 rounded-full focus-visible:outline-3 focus-visible:outline-offset-4 disabled:cursor-default">
                            <span className="pro-gem-ring absolute inset-0 rounded-full opacity-90 blur-[1px]" />
                            <span className="bg-gm-night absolute inset-[5px] rounded-full" />
                            <span className={cn("absolute inset-0 flex items-center justify-center", pro && "pro-pop")}>
                                {pro ? (
                                    <Gem
                                        className="text-gm-gold h-12 w-12 drop-shadow-[0_0_18px_var(--color-gm-gold)] transition-transform group-hover:scale-110 group-active:scale-95"
                                        aria-hidden="true"
                                    />
                                ) : (
                                    <Loader2
                                        className="text-gm-gold h-10 w-10 animate-spin motion-reduce:animate-none"
                                        aria-hidden="true"
                                    />
                                )}
                            </span>
                        </button>
                        <DialogTitle className="font-display text-gm-ink mt-5 text-2xl text-balance sm:text-3xl">
                            {pro ? t("celebrateTitle") : t("celebrateUnlocking")}
                        </DialogTitle>
                        {!pro && (
                            <DialogDescription
                                className="text-gm-ink-dim mt-2 text-sm leading-relaxed"
                                aria-live="polite">
                                {slow ? t("celebrateSlow") : t("purchasePending")}
                            </DialogDescription>
                        )}
                    </div>

                    {pro && (
                        <div className="space-y-5 px-6 pt-3 pb-6">
                            <DialogDescription asChild>
                                <figure
                                    className="border-gm-gold-edge/60 bg-gm-deep/60 pro-rise rounded-xl border p-4"
                                    style={{ "--pro-delay": "150ms" } as React.CSSProperties}>
                                    <blockquote className="text-gm-ink-soft text-sm leading-relaxed text-pretty">
                                        {t("celebrateNote")}
                                    </blockquote>
                                    <figcaption className="text-gm-gold mt-3 flex items-center gap-2 text-sm font-semibold">
                                        <Heart
                                            className="pro-beat fill-gm-coral text-gm-coral h-4 w-4"
                                            aria-hidden="true"
                                        />
                                        {t("celebrateSignature")}
                                    </figcaption>
                                </figure>
                            </DialogDescription>

                            <section className="space-y-2">
                                <h3 className="text-gm-ink text-sm font-semibold">{t("celebrateUnlocked")}</h3>
                                <ul className="space-y-1.5">
                                    {perks.map((perk, index) => (
                                        <li
                                            key={perk}
                                            className="pro-rise text-gm-ink-soft flex items-start gap-2 text-sm leading-relaxed"
                                            style={{ "--pro-delay": `${300 + index * 110}ms` } as React.CSSProperties}>
                                            <span className="bg-gm-lime/15 text-gm-lime mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full">
                                                <Check className="h-3 w-3" aria-hidden="true" />
                                            </span>
                                            {perk}
                                        </li>
                                    ))}
                                </ul>
                            </section>

                            <section
                                className="pro-rise space-y-2"
                                style={{ "--pro-delay": "750ms" } as React.CSSProperties}>
                                <h3 className="text-gm-ink flex items-center gap-2 text-sm font-semibold">
                                    <Sparkles className="text-gm-gold h-4 w-4 shrink-0" aria-hidden="true" />
                                    {t("celebrateTutor")}
                                </h3>
                                <p className="text-gm-ink-soft text-sm leading-relaxed">{t("celebrateTutorText")}</p>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => {
                                        onClose();
                                        // After the dialog has given the focus back.
                                        setTimeout(openAiTutor, 0);
                                    }}>
                                    {t("celebrateTutorTry")}
                                </Button>
                            </section>

                            {wall.state !== "none" && (
                                <div className="border-gm-gold-edge/60 rounded-xl border p-4">
                                    <HallOfFameQuestion entry={wall} />
                                </div>
                            )}

                            <section
                                className="pro-rise space-y-2"
                                style={{ "--pro-delay": "800ms" } as React.CSSProperties}>
                                <h3 className="text-gm-ink text-sm font-semibold">{t("celebrateSkins")}</h3>
                                {skins}
                            </section>

                            <div className="flex flex-wrap items-center gap-2 pt-1">
                                {continueHref ? (
                                    <Button asChild size="lg" className="pro-shine">
                                        <a href={continueHref}>
                                            {t("celebrateBack")}
                                            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                                        </a>
                                    </Button>
                                ) : null}
                                <Button
                                    type="button"
                                    size="lg"
                                    variant={continueHref ? "ghost" : "default"}
                                    className={continueHref ? undefined : "pro-shine"}
                                    onClick={onClose}>
                                    {t("celebrateContinue")}
                                </Button>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}
