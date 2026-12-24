"use client";

import { textDirection } from "@mastery/i18n/languages";
import { useState } from "react";

import { Chart } from "~/components/widgets/Chart";
import { BridgeSchematic, DividerSchematic, LedSchematic } from "~/components/widgets/Circuits";
import { Readout, Requirements, Slider } from "~/components/widgets/Controls";
import type { BridgeExercise, BridgeGoal, CircuitExercise, PwmExercise } from "~/content/types";
import { useI18n } from "~/contexts/LanguageContext";
import { formatNumber, formatPercent } from "~/lib/calc";
import { allOk, circuitChecks, pwmCorrect } from "~/lib/exercises";
import { bridgeState, divider, E12_VALUES, formatOhms, ledCircuit, pwmAverage, type Bridge } from "~/lib/robotics";

import { CheckRow, ExerciseFrame } from "./ExerciseFrame";

const nearestIndex = (ohms: number) => {
    let best = 0;
    E12_VALUES.forEach((value, index) => {
        if (Math.abs(Math.log(value / ohms)) < Math.abs(Math.log(E12_VALUES[best]! / ohms))) best = index;
    });
    return best;
};

/** A resistor chooser: a slider over every E12 value from 10 Ω to 1 MΩ. */
export function ResistorSlider({
    label,
    ohms,
    onChange,
    disabled,
}: {
    label: string;
    ohms: number;
    onChange: (ohms: number) => void;
    disabled?: boolean;
}) {
    const { language } = useI18n();
    return (
        <Slider
            label={label}
            value={nearestIndex(ohms)}
            min={0}
            max={E12_VALUES.length - 1}
            step={1}
            onChange={index => onChange(E12_VALUES[index]!)}
            format={index => formatOhms(E12_VALUES[index]!, language)}
            language={language}
            disabled={disabled}
        />
    );
}

/** Pick E12 resistors for a voltage divider or an LED until every requirement is met. */
export function CircuitView({ exercise, onSolved }: { exercise: CircuitExercise; onSolved: (mistakes: number) => void }) {
    const { t, language } = useI18n();
    const circuit = exercise.circuit;
    const [resistors, setResistors] = useState<number[]>(
        circuit.type === "divider" ? [...circuit.start] : [circuit.start],
    );
    const [checked, setChecked] = useState(false);
    const [mistakes, setMistakes] = useState(0);
    const [solved, setSolved] = useState(false);
    const [message, setMessage] = useState("");

    const checks = circuitChecks(exercise, resistors);
    const show = exercise.liveReadout || checked || solved;
    const fmt = (value: number, digits = 3) => formatNumber(value, language, digits);

    const labels: Record<string, string> =
        circuit.type === "divider"
            ? {
                  vout: t("circuit.req.vout", { min: fmt(circuit.vout[0]), max: fmt(circuit.vout[1]) }),
                  current: t("circuit.req.current", { max: fmt(circuit.maxCurrentMa ?? 0) }),
                  source: t("circuit.req.source", { max: formatOhms(circuit.maxSourceOhms ?? 0, language) }),
              }
            : {
                  led: t("circuit.req.led", { min: fmt(circuit.currentMa[0]), max: fmt(circuit.currentMa[1]) }),
                  power: t("circuit.req.power", { max: fmt(circuit.maxPowerW ?? 0) }),
              };

    const update = (index: number, ohms: number) => {
        setResistors(current => current.map((value, i) => (i === index ? ohms : value)));
        setChecked(false);
        setMessage("");
    };

    const check = () => {
        setChecked(true);
        if (allOk(checks)) {
            setSolved(true);
            setMessage("");
            onSolved(mistakes);
        } else {
            setMistakes(count => count + 1);
            setMessage(t("circuit.notYet"));
        }
    };

    let readout: { label: string; value: string }[];
    let drawing;
    if (circuit.type === "divider") {
        const result = divider(circuit.vin, resistors[0]!, resistors[1]!);
        readout = [
            { label: "Vout", value: `${fmt(result.vout)} V` },
            { label: t("circuit.current"), value: `${fmt(result.current * 1000)} mA` },
            { label: "R1 ∥ R2", value: formatOhms(Math.round(result.sourceResistance), language) },
        ];
        drawing = (
            <DividerSchematic
                vin={circuit.vin}
                r1={resistors[0]!}
                r2={resistors[1]!}
                vout={show ? result.vout : null}
                language={language}
                label={t("circuit.dividerLabel")}
            />
        );
    } else {
        const result = ledCircuit(circuit.supply, circuit.forward, resistors[0]!);
        readout = [
            { label: t("circuit.ledCurrent"), value: `${fmt(result.current * 1000)} mA` },
            { label: t("circuit.resistorPower"), value: `${fmt(result.resistorPower, 2)} W` },
        ];
        drawing = (
            <LedSchematic
                supply={circuit.supply}
                forward={circuit.forward}
                resistor={resistors[0]!}
                currentMa={result.current * 1000}
                showCurrent={show}
                language={language}
                label={t("circuit.ledLabel")}
            />
        );
    }

    return (
        <ExerciseFrame heading={t("kind.circuit")} lead={exercise.scenario} solved={solved} explain={exercise.explain}>
            <div className="grid gap-5 md:grid-cols-[1.1fr_1fr] md:items-start">
                {drawing}
                <div className="grid gap-4">
                    {resistors.map((ohms, index) => (
                        <ResistorSlider
                            key={index}
                            label={circuit.type === "divider" ? `R${index + 1}` : "R"}
                            ohms={ohms}
                            onChange={value => update(index, value)}
                            disabled={solved}
                        />
                    ))}
                    {show ? (
                        <Readout items={readout} />
                    ) : (
                        <p className="text-gm-ink-dim text-sm">{t("circuit.calcFirst")}</p>
                    )}
                </div>
            </div>
            <Requirements
                title={t("exercise.requirements")}
                items={checks.map(check => ({ id: check.id, label: labels[check.id] ?? check.id, ok: show ? check.ok : null }))}
            />
            {!solved && <CheckRow onCheck={check} message={message} mistakes={mistakes} />}
        </ExerciseFrame>
    );
}

/** One PWM signal: a few periods of the square wave at a duty cycle, plus its average. */
export function PwmChart({ supply, duty, showAverage }: { supply: number; duty: number; showAverage: boolean }) {
    const { t, language } = useI18n();
    const samples = 400;
    const periods = 4;
    const tAxis = Array.from({ length: samples + 1 }, (_, i) => (i / samples) * periods);
    const wave = tAxis.map(time => (time % 1 < duty / 100 - 1e-9 ? supply : 0));
    return (
        <Chart
            t={tAxis}
            series={[{ values: wave, tone: "stroke-gm-cyan", label: t("pwm.signal"), step: true }]}
            guides={
                showAverage
                    ? [{ y: pwmAverage(supply, duty / 100), tone: "stroke-gm-lime", label: t("pwm.average"), dashed: true }]
                    : []
            }
            yMin={0}
            yMax={supply * 1.1}
            language={language}
            label={t("pwm.chartLabel", { duty })}
            xUnit="T"
            yUnit=" V"
            height={180}
        />
    );
}

export function PwmView({ exercise, onSolved }: { exercise: PwmExercise; onSolved: (mistakes: number) => void }) {
    const { t, language } = useI18n();
    const [duty, setDuty] = useState(20);
    const [checked, setChecked] = useState(false);
    const [mistakes, setMistakes] = useState(0);
    const [solved, setSolved] = useState(false);
    const [message, setMessage] = useState("");
    const ok = pwmCorrect(exercise, duty);
    const show = exercise.liveReadout || checked || solved;
    const fmt = (value: number) => formatNumber(value, language, 3);

    const check = () => {
        setChecked(true);
        if (ok) {
            setSolved(true);
            setMessage("");
            onSolved(mistakes);
        } else {
            setMistakes(count => count + 1);
            setMessage(t("pwm.notYet", { average: fmt(pwmAverage(exercise.supply, duty / 100)) }));
        }
    };

    return (
        <ExerciseFrame heading={t("kind.pwm")} lead={exercise.scenario} solved={solved} explain={exercise.explain}>
            <PwmChart supply={exercise.supply} duty={duty} showAverage={show} />
            <Slider
                label={t("pwm.duty")}
                value={duty}
                min={0}
                max={100}
                step={1}
                onChange={value => {
                    setDuty(value);
                    setChecked(false);
                    setMessage("");
                }}
                format={value => formatPercent(value, language)}
                language={language}
                disabled={solved}
            />
            {show && (
                <Readout
                    items={[
                        { label: t("pwm.supply"), value: `${fmt(exercise.supply)} V` },
                        { label: t("pwm.average"), value: `${fmt(pwmAverage(exercise.supply, duty / 100))} V`, tone: "text-gm-lime" },
                    ]}
                />
            )}
            <Requirements
                title={t("exercise.requirements")}
                items={[
                    {
                        id: "avg",
                        label: t("pwm.req", { min: fmt(exercise.target[0]), max: fmt(exercise.target[1]) }),
                        ok: show ? ok : null,
                    },
                ]}
            />
            {!solved && <CheckRow onCheck={check} message={message} mistakes={mistakes} />}
        </ExerciseFrame>
    );
}

const OFF: Bridge = { hl: false, ll: false, hr: false, lr: false };

export function useBridgeNames(): Record<keyof Bridge, string> {
    const { t } = useI18n();
    return { hl: t("bridge.s1"), ll: t("bridge.s2"), hr: t("bridge.s3"), lr: t("bridge.s4") };
}

/** The four toggle buttons of an H-bridge, the accessible way to flip its switches. */
export function BridgeToggles({ bridge, onToggle, disabled }: { bridge: Bridge; onToggle: (key: keyof Bridge) => void; disabled?: boolean }) {
    const { t, language } = useI18n();
    const names = useBridgeNames();
    return (
        // The buttons stand where their switches are in the drawing, in every writing direction.
        <div dir="ltr" className="grid grid-cols-2 gap-2">
            {(["hl", "hr", "ll", "lr"] as const).map(key => (
                <button
                    key={key}
                    type="button"
                    dir={textDirection(language)}
                    aria-pressed={bridge[key]}
                    disabled={disabled}
                    onClick={() => onToggle(key)}
                    className={`focus-visible:outline-gm-cyan flex min-h-11 cursor-pointer flex-wrap content-center items-center justify-between gap-x-2 rounded-[0.8rem] border-2 px-3 py-1.5 text-start text-sm font-bold focus-visible:outline-3 disabled:cursor-not-allowed ${
                        bridge[key] ? "border-gm-cyan-edge bg-gm-cyan text-gm-void" : "border-gm-line bg-gm-deep text-gm-ink-soft hover:border-gm-grape-hi"
                    }`}>
                    <span className="min-w-0 break-words">{names[key]}</span>
                    <span className="text-xs">{bridge[key] ? t("bridge.on") : t("bridge.off")}</span>
                </button>
            ))}
        </div>
    );
}

export function BridgeView({ exercise, onSolved }: { exercise: BridgeExercise; onSolved: (mistakes: number) => void }) {
    const { t, language } = useI18n();
    const [bridge, setBridge] = useState<Bridge>(OFF);
    const [step, setStep] = useState(0);
    const [mistakes, setMistakes] = useState(0);
    const [solved, setSolved] = useState(false);
    const [message, setMessage] = useState("");
    const state = bridgeState(bridge);
    const goal: BridgeGoal | undefined = exercise.goals[step];

    const toggle = (key: keyof Bridge) => {
        if (solved) return;
        setBridge(current => ({ ...current, [key]: !current[key] }));
        setMessage("");
    };

    const check = () => {
        if (!goal) return;
        if (state === goal) {
            const next = step + 1;
            if (next >= exercise.goals.length) {
                setSolved(true);
                setMessage("");
                onSolved(mistakes);
            } else {
                setStep(next);
                setMessage(t("bridge.goalDone"));
            }
        } else {
            setMistakes(count => count + 1);
            setMessage(state === "short" ? t("bridge.shortWarn") : t(`bridge.wrong.${state}`));
        }
    };

    return (
        <ExerciseFrame heading={t("kind.hbridge")} lead={exercise.scenario} solved={solved} explain={exercise.explain}>
            <ol className="flex flex-wrap gap-2" aria-label={t("bridge.goals")}>
                {exercise.goals.map((item, index) => (
                    <li
                        key={index}
                        aria-current={index === step && !solved ? "step" : undefined}
                        className={`gm-chip border-2 whitespace-normal! ${
                            index < step || solved
                                ? "border-gm-lime-edge bg-gm-lime text-gm-void"
                                : index === step
                                  ? "border-gm-cyan text-gm-cyan"
                                  : "border-gm-line text-gm-ink-dim"
                        }`}>
                        {(index + 1).toLocaleString(language)}. {t(`bridge.state.${item}`)}
                    </li>
                ))}
            </ol>
            {!solved && goal && <p className="text-gm-ink font-semibold">{t(`bridge.task.${goal}`)}</p>}
            <div className="grid gap-5 md:grid-cols-[1.2fr_1fr] md:items-center">
                <BridgeSchematic bridge={bridge} state={state} onToggle={toggle} label={t("bridge.label")} />
                <div className="grid gap-3">
                    <BridgeToggles bridge={bridge} onToggle={toggle} disabled={solved} />
                    <p
                        className={`rounded-[0.8rem] border-2 px-3 py-2 text-sm font-bold ${
                            state === "short" ? "border-gm-coral-edge bg-gm-deep text-gm-coral" : "border-gm-line bg-gm-deep text-gm-ink"
                        }`}
                        aria-live="polite">
                        {t("bridge.motor")}: {t(`bridge.state.${state}`)}
                    </p>
                </div>
            </div>
            {!solved && <CheckRow onCheck={check} message={message} mistakes={mistakes} />}
        </ExerciseFrame>
    );
}
