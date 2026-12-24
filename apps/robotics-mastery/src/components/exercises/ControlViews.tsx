"use client";

import { useMemo, useState } from "react";

import { GluedUnits } from "~/components/RichText";
import { Chart } from "~/components/widgets/Chart";
import { Readout, Requirements, Slider } from "~/components/widgets/Controls";
import type { FilterExercise, PidCriteria, PidExercise } from "~/content/types";
import { useI18n, type Translate } from "~/contexts/LanguageContext";
import { formatNumber, formatPercent } from "~/lib/calc";
import { allOk, filterResult, pidResult, type Check } from "~/lib/exercises";
import { imuSignals, type Gains, type ImuSpec, type PidMetrics, type PidRun } from "~/lib/robotics";

import { CheckRow, ExerciseFrame } from "./ExerciseFrame";

export const GAIN_RANGES = {
    kp: { min: 0, max: 60, step: 0.5 },
    ki: { min: 0, max: 60, step: 0.5 },
    kd: { min: 0, max: 15, step: 0.1 },
} as const;

/** The step response: position against the setpoint with its ±5 % band, and the motor force below. */
export function PidCharts({ run, showForce = true }: { run: PidRun; showForce?: boolean }) {
    const { t, language } = useI18n();
    const top = Math.max(run.setpoint * 1.6, Math.max(...run.x) * 1.05);
    const bottom = Math.min(0, Math.min(...run.x) * 1.1);
    const force = Math.max(1, ...run.u.map(Math.abs));
    return (
        <div className="grid gap-3">
            <Chart
                t={run.t}
                series={[{ values: run.x, tone: "stroke-gm-cyan", label: t("pid.position"), width: 2.5 }]}
                guides={[{ y: run.setpoint, tone: "stroke-gm-lime", label: t("pid.setpoint"), dashed: true }]}
                band={[run.setpoint * 0.95, run.setpoint * 1.05]}
                yMin={bottom}
                yMax={top}
                language={language}
                label={t("pid.chartLabel")}
                yUnit=" m"
            />
            {showForce && (
                <Chart
                    t={run.t}
                    series={[{ values: run.u, tone: "stroke-gm-gold", label: t("pid.force") }]}
                    guides={[{ y: 0, tone: "stroke-gm-line" }]}
                    yMin={-force * 1.1}
                    yMax={force * 1.1}
                    language={language}
                    label={t("pid.forceLabel")}
                    yUnit=" N"
                    height={130}
                />
            )}
        </div>
    );
}

export function pidReadout(metrics: PidMetrics, t: Translate, language: string) {
    const fmt = (value: number, unit: string) =>
        Number.isFinite(value) ? `${formatNumber(value, language, 3)} ${unit}` : "–";
    return [
        { label: t("pid.rise"), value: fmt(metrics.rise, "s") },
        {
            label: t("pid.overshoot"),
            value: Number.isFinite(metrics.overshoot) ? formatPercent(metrics.overshoot, language, 3) : "–",
        },
        { label: t("pid.settling"), value: fmt(metrics.settling, "s") },
        // To a tenth of a millimetre, or a good controller reads "1.27e-7 m".
        { label: t("pid.steadyError"), value: fmt(Number(metrics.steadyError.toFixed(4)), "m") },
    ];
}

function criteriaLabels(criteria: PidCriteria, t: Translate, language: string): Record<string, string> {
    const fmt = (value: number | undefined) => formatNumber(value ?? 0, language, 3);
    return {
        rise: t("pid.req.rise", { max: fmt(criteria.rise) }),
        overshoot: t("pid.req.overshoot", { max: fmt(criteria.overshoot) }),
        settling: t("pid.req.settling", { max: fmt(criteria.settling) }),
        steadyError: t("pid.req.steadyError", { max: fmt(criteria.steadyError) }),
    };
}

/** Tune the gains until the step response meets every criterion. The response redraws as you slide. */
export function PidView({ exercise, onSolved }: { exercise: PidExercise; onSolved: (mistakes: number) => void }) {
    const { t, language } = useI18n();
    const [gains, setGains] = useState<Gains>(exercise.start);
    const [mistakes, setMistakes] = useState(0);
    const [solved, setSolved] = useState(false);
    const [message, setMessage] = useState("");
    const result = useMemo(() => pidResult(exercise, gains), [exercise, gains]);
    const labels = criteriaLabels(exercise.criteria, t, language);

    const check = () => {
        if (allOk(result.checks)) {
            setSolved(true);
            setMessage("");
            onSolved(mistakes);
        } else {
            setMistakes(count => count + 1);
            setMessage(t("pid.notYet"));
        }
    };

    return (
        <ExerciseFrame heading={t("kind.pid")} lead={exercise.scenario} solved={solved} explain={exercise.explain}>
            <PidCharts run={result.run} />
            <div className="grid gap-4 sm:grid-cols-3">
                {(["kp", "ki", "kd"] as const).map(term => (
                    <Slider
                        key={term}
                        label={t(`pid.${term}`)}
                        value={gains[term]}
                        {...GAIN_RANGES[term]}
                        onChange={value => {
                            setGains(current => ({ ...current, [term]: value }));
                            setMessage("");
                        }}
                        language={language}
                        disabled={solved || !exercise.terms.includes(term)}
                    />
                ))}
            </div>
            <p className="text-gm-ink-dim text-xs">
                <GluedUnits
                    text={t("pid.plant", {
                        m: formatNumber(exercise.plant.mass, language, 3),
                        c: formatNumber(exercise.plant.friction, language, 3),
                        load: formatNumber(exercise.plant.load, language, 3),
                        max: formatNumber(exercise.plant.maxForce, language, 3),
                    })}
                />
            </p>
            <Readout items={pidReadout(result.metrics, t, language)} />
            <Requirements
                title={t("exercise.requirements")}
                items={result.checks.map((check: Check) => ({ id: check.id, label: labels[check.id]!, ok: check.ok }))}
            />
            {!solved && <CheckRow onCheck={check} message={message} mistakes={mistakes} />}
        </ExerciseFrame>
    );
}

/** Truth, the raw accelerometer angle and the fused estimate over time. */
export function FilterChart({ imu, estimate }: { imu: ImuSpec; estimate: readonly number[] }) {
    const { t, language } = useI18n();
    const signals = useMemo(() => imuSignals(imu), [imu]);
    const gyroOnly = useMemo(() => {
        const out: number[] = [];
        let value = signals.accel[0]!;
        signals.gyro.forEach((rate, k) => {
            if (k > 0) value += rate * signals.dt;
            out.push(value);
        });
        return out;
    }, [signals]);
    return (
        <Chart
            t={signals.t}
            series={[
                { values: signals.accel, tone: "stroke-gm-grape", label: t("filter.accel"), width: 1.2 },
                { values: gyroOnly, tone: "stroke-gm-coral", label: t("filter.gyro"), width: 1.5, dashed: true },
                { values: signals.truth, tone: "stroke-gm-ink-dim", label: t("filter.truth"), width: 2 },
                { values: estimate, tone: "stroke-gm-cyan", label: t("filter.estimate"), width: 2.5 },
            ]}
            yMin={-60}
            yMax={60}
            language={language}
            label={t("filter.chartLabel")}
            yUnit="°"
            height={240}
        />
    );
}

export function FilterView({ exercise, onSolved }: { exercise: FilterExercise; onSolved: (mistakes: number) => void }) {
    const { t, language } = useI18n();
    const [alpha, setAlpha] = useState(exercise.start);
    const [mistakes, setMistakes] = useState(0);
    const [solved, setSolved] = useState(false);
    const [message, setMessage] = useState("");
    const result = useMemo(() => filterResult(exercise, alpha), [exercise, alpha]);
    const fmt = (value: number) => formatNumber(value, language, 3);
    const tau = alpha >= 1 ? Infinity : (alpha * exercise.imu.dt) / (1 - alpha);

    const check = () => {
        if (allOk(result.checks)) {
            setSolved(true);
            setMessage("");
            onSolved(mistakes);
        } else {
            setMistakes(count => count + 1);
            setMessage(t("filter.notYet"));
        }
    };

    return (
        <ExerciseFrame heading={t("kind.filter")} lead={exercise.scenario} solved={solved} explain={exercise.explain}>
            <FilterChart imu={exercise.imu} estimate={result.estimate} />
            <Slider
                label="α"
                value={alpha}
                min={0}
                max={1}
                step={0.005}
                onChange={value => {
                    setAlpha(value);
                    setMessage("");
                }}
                format={value => formatNumber(value, language, 3)}
                language={language}
                disabled={solved}
            />
            <Readout
                items={[
                    { label: t("filter.rms"), value: `${fmt(result.metrics.rms)}°` },
                    { label: t("filter.drift"), value: `${fmt(result.metrics.drift)}°` },
                    { label: t("filter.tau"), value: Number.isFinite(tau) ? `${fmt(tau)} s` : "∞" },
                ]}
            />
            <Requirements
                title={t("exercise.requirements")}
                items={[
                    { id: "rms", label: t("filter.req.rms", { max: fmt(exercise.maxRms) }), ok: result.checks[0]!.ok },
                    {
                        id: "drift",
                        label: t("filter.req.drift", { max: fmt(exercise.maxDrift) }),
                        ok: result.checks[1]!.ok,
                    },
                ]}
            />
            {!solved && <CheckRow onCheck={check} message={message} mistakes={mistakes} />}
        </ExerciseFrame>
    );
}
