"use client";

import { useEffect, useRef, useState } from "react";

import { Plane, TargetMark } from "~/components/widgets/Plane";
import { ArmDrawing, Workspace } from "~/components/widgets/Robots";
import { useI18n } from "~/contexts/LanguageContext";
import { formatNumber } from "~/lib/calc";
import { inverseKinematics2, type Vec2 } from "~/lib/robotics";

const LINKS = [2, 1.6] as const;

/**
 * The hero: a two-link arm that solves its inverse kinematics live. It traces a slow loop on its own
 * until the visitor points at the drawing; then it follows the pointer. Reduced motion: it stands still.
 */
export function HeroArm() {
    const { t, language } = useI18n();
    const [target, setTarget] = useState<Vec2>([2.3, 1.3]);
    const touched = useRef(false);
    const last = useRef<number[]>([20, 60]);

    useEffect(() => {
        if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
        let frame = 0;
        const began = performance.now();
        const tick = (now: number) => {
            if (touched.current) return;
            const s = (now - began) / 1000;
            setTarget([1.9 + 1.0 * Math.cos(s * 0.7), 1.2 + 0.9 * Math.sin(s * 1.1)]);
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, []);

    const result = inverseKinematics2(LINKS[0], LINKS[1], target);
    const solution = result.solutions.find(s => s.elbow === "down") ?? result.solutions[0];
    if (solution) last.current = solution.angles;
    const angles = last.current;
    const fmt = (value: number) => formatNumber(value, language, 3);

    return (
        <div className="gm-panel overflow-hidden">
            <div className="border-gm-line bg-gm-deep flex items-center gap-2 border-b-2 px-4 py-2.5">
                <span className="bg-gm-coral h-2.5 w-2.5 rounded-full" aria-hidden="true" />
                <span className="bg-gm-cyan h-2.5 w-2.5 rounded-full" aria-hidden="true" />
                <span className="bg-gm-lime h-2.5 w-2.5 rounded-full" aria-hidden="true" />
                <span className="text-gm-ink-dim ms-2 font-[family-name:var(--font-code)] text-xs">ik_solver.py</span>
            </div>
            <div className="p-3">
                <Plane
                    view={{ xMin: -1.2, xMax: 4, yMin: -1, yMax: 3.4 }}
                    language={language}
                    label={t("home.heroLabel")}
                    onPoint={point => {
                        touched.current = true;
                        setTarget(point);
                    }}>
                    {map => (
                        <>
                            <Workspace map={map} links={LINKS} />
                            <ArmDrawing map={map} links={LINKS} angles={angles} muted={!result.reachable} />
                            <TargetMark map={map} point={target} reached={result.reachable} />
                        </>
                    )}
                </Plane>
                <p className="mt-3 grid gap-0.5 font-[family-name:var(--font-code)] text-[0.8rem] leading-relaxed sm:text-sm" aria-live="off">
                    <span>
                        <span className="text-gm-grape-hi">target</span>
                        <span className="text-gm-ink-dim"> = </span>
                        <span className="text-gm-ink tabular-nums">
                            ({fmt(target[0])}, {fmt(target[1])})
                        </span>
                    </span>
                    <span>
                        <span className="text-gm-cyan">θ1, θ2</span>
                        <span className="text-gm-ink-dim"> = </span>
                        <span className="text-gm-ink tabular-nums">
                            {result.reachable ? (
                                `${fmt(angles[0]!)}°, ${fmt(angles[1]!)}°`
                            ) : (
                                <bdi>{t("home.heroOut")}</bdi>
                            )}
                        </span>
                    </span>
                    <span className="text-gm-ink-dim">
                        <span className="text-gm-cyan">▌</span> <bdi>{t("home.heroHint")}</bdi>
                    </span>
                </p>
            </div>
        </div>
    );
}
