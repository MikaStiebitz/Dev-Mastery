"use client";

import { isolateRuns } from "@mastery/i18n/bidi";
import { useMemo, useState } from "react";

import { TopologyDiagram, type PortMark } from "~/components/net/TopologyDiagram";
import { RichText } from "~/components/RichText";
import type { LpmExercise, StpExercise, VlsmExercise } from "~/content/types";
import { useI18n } from "~/contexts/LanguageContext";
import { checkVlsm, lpmAnswer, stpAnswers, type VlsmVerdict } from "~/lib/exercises";
import { isSwitchKind, shortInterface } from "~/lib/net/model";
import { buildNetwork } from "~/lib/net/scenario";
import { analyze } from "~/lib/net/sim";

import { AnswerField } from "./AnswerField";
import { CheckRow, ExerciseFrame } from "./ExerciseFrame";

/* ── VLSM ────────────────────────────────────────────────────────────────────────────────────── */

export function VlsmView({ exercise, onSolved }: { exercise: VlsmExercise; onSolved: (mistakes: number) => void }) {
    const { t, pick, language } = useI18n();
    const [values, setValues] = useState<Record<string, string>>({});
    const [verdicts, setVerdicts] = useState<Record<string, VlsmVerdict>>({});
    const [mistakes, setMistakes] = useState(0);
    const [solved, setSolved] = useState(false);
    const [message, setMessage] = useState("");

    const check = () => {
        const result = checkVlsm(exercise, values);
        setVerdicts(Object.fromEntries(result.map(verdict => [verdict.id, verdict])));
        if (result.every(verdict => verdict.ok)) {
            setSolved(true);
            setMessage("");
            onSolved(mistakes);
        } else {
            setMistakes(count => count + 1);
            setMessage(t("drill.someWrong"));
        }
    };

    return (
        <ExerciseFrame heading={t("kind.vlsm")} lead={exercise.scenario} solved={solved} explain={exercise.explain}>
            <p className="gm-inset text-gm-ink-soft p-4">
                {t("vlsm.block")}{" "}
                <span className="text-gm-cyan font-[family-name:var(--font-code)] text-xl font-bold">{exercise.block}</span>
            </p>
            <div className="grid gap-4">
                {exercise.needs.map(need => {
                    const verdict = verdicts[need.id];
                    return (
                        <div key={need.id} className="grid gap-x-4 sm:grid-cols-[1fr_16rem] sm:items-start">
                            <AnswerField
                                label={isolateRuns(`${pick(need.name)}: ${t("vlsm.hosts", { count: need.hosts })}`, language)}
                                value={values[need.id] ?? ""}
                                onChange={value => {
                                    setValues(current => ({ ...current, [need.id]: value }));
                                    setVerdicts(current => {
                                        const next = { ...current };
                                        delete next[need.id];
                                        return next;
                                    });
                                }}
                                state={verdict ? (verdict.ok ? "right" : "wrong") : null}
                                disabled={solved}
                                placeholder="10.0.0.0/26"
                            />
                            {verdict && !verdict.ok && verdict.problem && (
                                <p className="text-gm-gold mt-1 text-sm leading-snug sm:mt-7">
                                    <RichText text={t(`vlsm.problem.${verdict.problem}`)} />
                                </p>
                            )}
                        </div>
                    );
                })}
            </div>
            {!solved && <CheckRow onCheck={check} message={message} mistakes={mistakes} />}
        </ExerciseFrame>
    );
}

/* ── Longest prefix match ────────────────────────────────────────────────────────────────────── */

export function LpmView({ exercise, onSolved }: { exercise: LpmExercise; onSolved: (mistakes: number) => void }) {
    const { t } = useI18n();
    const [picked, setPicked] = useState<Record<string, string>>({});
    const [verdicts, setVerdicts] = useState<Record<string, boolean>>({});
    const [mistakes, setMistakes] = useState(0);
    const [solved, setSolved] = useState(false);
    const [message, setMessage] = useState("");

    const check = () => {
        const next: Record<string, boolean> = {};
        for (const destination of exercise.destinations) next[destination] = picked[destination] === String(lpmAnswer(exercise, destination));
        setVerdicts(next);
        if (exercise.destinations.every(destination => next[destination])) {
            setSolved(true);
            setMessage("");
            onSolved(mistakes);
        } else {
            setMistakes(count => count + 1);
            setMessage(t("drill.someWrong"));
        }
    };

    const routeLabel = (index: number) =>
        index < 0 ? t("lpm.drop") : `${exercise.routes[index]!.prefix} → ${exercise.routes[index]!.via}`;

    return (
        <ExerciseFrame heading={t("kind.lpm")} lead={exercise.scenario} solved={solved} explain={exercise.explain}>
            <div dir="ltr" className="gm-inset overflow-x-auto p-1">
                <table className="w-full text-left font-[family-name:var(--font-code)] text-sm">
                    <caption className="text-gm-ink-dim px-3 pt-2 text-left text-xs font-bold tracking-wide uppercase">{t("lpm.table")}</caption>
                    <thead>
                        <tr className="text-gm-ink-dim">
                            <th className="px-3 py-2 text-left font-semibold">{t("lpm.prefix")}</th>
                            <th className="px-3 py-2 text-left font-semibold">{t("lpm.via")}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {exercise.routes.map((route, index) => (
                            <tr key={index} className="border-gm-line border-t">
                                <td className="text-gm-cyan px-3 py-2 font-bold">{route.prefix}</td>
                                <td className="text-gm-ink px-3 py-2">{route.via}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className="grid gap-3">
                {exercise.destinations.map(destination => {
                    const verdict = verdicts[destination];
                    return (
                        <label key={destination} className="grid gap-1.5 sm:grid-cols-[11rem_1fr] sm:items-center">
                            <span className="text-gm-ink font-[family-name:var(--font-code)] font-bold">
                                {t("lpm.to", { destination })}
                            </span>
                            <select
                                value={picked[destination] ?? ""}
                                onChange={event => {
                                    setPicked(current => ({ ...current, [destination]: event.target.value }));
                                    setVerdicts(current => {
                                        const next = { ...current };
                                        delete next[destination];
                                        return next;
                                    });
                                }}
                                disabled={solved}
                                aria-invalid={verdict === false || undefined}
                                className={`gm-field font-[family-name:var(--font-code)] ${
                                    verdict === true ? "!border-gm-lime-edge" : verdict === false ? "!border-gm-coral" : ""
                                }`}>
                                <option value="" disabled>
                                    {t("lpm.choose")}
                                </option>
                                {exercise.routes.map((_, index) => (
                                    <option key={index} value={String(index)}>
                                        {routeLabel(index)}
                                    </option>
                                ))}
                                <option value="-1">{routeLabel(-1)}</option>
                            </select>
                        </label>
                    );
                })}
            </div>
            {!solved && <CheckRow onCheck={check} message={message} mistakes={mistakes} />}
        </ExerciseFrame>
    );
}

/* ── Spanning tree ───────────────────────────────────────────────────────────────────────────── */

export function StpView({ exercise, onSolved }: { exercise: StpExercise; onSolved: (mistakes: number) => void }) {
    const { t } = useI18n();
    const network = useMemo(() => buildNetwork(exercise.network), [exercise]);
    const answers = useMemo(() => stpAnswers(network, exercise.vlan), [network, exercise]);
    const analysis = analyze(network);
    const switches = network.topology.devices.filter(device => isSwitchKind(device.kind));

    // Ports between two switches: the only ones spanning tree can block.
    const trunkPorts = network.topology.links
        .filter(link => isSwitchKind(network.spec(link.a[0]).kind) && isSwitchKind(network.spec(link.b[0]).kind))
        .flatMap(link => [link.a, link.b])
        .map(([device, port]) => `${device}|${port}`);

    const [root, setRoot] = useState("");
    const [rootPorts, setRootPorts] = useState<Record<string, string>>({});
    const [blocked, setBlocked] = useState<string[]>([]);
    const [result, setResult] = useState<{ root: boolean; ports: Record<string, boolean>; blocked: boolean } | null>(null);
    const [mistakes, setMistakes] = useState(0);
    const [solved, setSolved] = useState(false);
    const [message, setMessage] = useState("");

    const bridgeInfo = Object.fromEntries(
        switches.map(device => {
            const bridge = analysis.stp.get(device.id)?.get(exercise.vlan);
            return [device.id, bridge ? `${bridge.priority} · ${bridge.mac}` : ""];
        }),
    );

    const toggle = (key: string) => {
        if (solved || !trunkPorts.includes(key)) return;
        setBlocked(current => (current.includes(key) ? current.filter(item => item !== key) : [...current, key]));
        setResult(null);
    };

    const check = () => {
        const ports: Record<string, boolean> = {};
        for (const device of switches) if (device.id !== answers.root) ports[device.id] = rootPorts[device.id] === answers.rootPorts[device.id];
        const verdict = {
            root: root === answers.root,
            ports,
            blocked: blocked.length === answers.blocked.length && blocked.every(key => answers.blocked.includes(key)),
        };
        setResult(verdict);
        if (verdict.root && Object.values(ports).every(Boolean) && verdict.blocked) {
            setSolved(true);
            setMessage("");
            onSolved(mistakes);
        } else {
            setMistakes(count => count + 1);
            setMessage(t("drill.someWrong"));
        }
    };

    const marks: Record<string, PortMark> = {};
    for (const key of blocked) marks[key] = result ? (answers.blocked.includes(key) ? "right" : "wrong") : "picked";
    if (solved) for (const key of answers.blocked) marks[key] = "right";

    const tone = (ok: boolean | undefined) => (ok === undefined ? "" : ok ? "!border-gm-lime-edge" : "!border-gm-coral");

    return (
        <ExerciseFrame heading={t("kind.stp")} lead={exercise.scenario} solved={solved} explain={exercise.explain}>
            <div className="gm-inset p-2 sm:p-3">
                <TopologyDiagram network={network} showStp={solved} bridgeInfo={bridgeInfo} portMarks={marks} onPort={(device, port) => toggle(`${device}|${port}`)} />
                <p className="text-gm-ink-dim px-2 pb-1 text-xs">
                    <RichText text={t("stp.legend", { vlan: String(exercise.vlan) })} />
                </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid content-start gap-1">
                    <span className="text-gm-ink-soft text-sm font-semibold">{t("stp.root")}</span>
                    <select
                        value={root}
                        onChange={event => {
                            setRoot(event.target.value);
                            setResult(null);
                        }}
                        disabled={solved}
                        className={`gm-field font-[family-name:var(--font-code)] ${tone(result?.root)}`}>
                        <option value="" disabled>
                            {t("lpm.choose")}
                        </option>
                        {switches.map(device => (
                            <option key={device.id} value={device.id}>
                                {network.name(device.id)}
                            </option>
                        ))}
                    </select>
                </label>
                {switches
                    .filter(device => device.id !== root)
                    .map(device => {
                        const ports = trunkPorts.filter(key => key.startsWith(`${device.id}|`)).map(key => key.split("|")[1]!);
                        return (
                            <label key={device.id} className="grid content-start gap-1">
                                <span className="text-gm-ink-soft text-sm font-semibold">{t("stp.rootPort", { device: network.name(device.id) })}</span>
                                <select
                                    value={rootPorts[device.id] ?? ""}
                                    onChange={event => {
                                        setRootPorts(current => ({ ...current, [device.id]: event.target.value }));
                                        setResult(null);
                                    }}
                                    disabled={solved}
                                    className={`gm-field font-[family-name:var(--font-code)] ${tone(result?.ports[device.id])}`}>
                                    <option value="" disabled>
                                        {t("lpm.choose")}
                                    </option>
                                    {ports.map(port => (
                                        <option key={port} value={port}>
                                            {shortInterface(port)}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        );
                    })}
            </div>
            <fieldset className="grid gap-2">
                <legend className="text-gm-ink-soft mb-2 text-sm font-semibold">{t("stp.blocked")}</legend>
                <div className="flex flex-wrap gap-2">
                    {trunkPorts.map(key => {
                        const [device, port] = key.split("|") as [string, string];
                        const on = blocked.includes(key);
                        return (
                            <button
                                key={key}
                                type="button"
                                aria-pressed={on}
                                disabled={solved}
                                onClick={() => toggle(key)}
                                className={`min-h-11 cursor-pointer rounded-full border-2 px-3.5 font-[family-name:var(--font-code)] text-sm font-bold transition-colors ${
                                    on ? `border-gm-gold bg-gm-deep text-gm-gold` : "border-gm-line text-gm-ink-soft hover:border-gm-grape-hi"
                                } ${on && result ? tone(result.blocked) : ""}`}>
                                {network.name(device)} {shortInterface(port)}
                            </button>
                        );
                    })}
                </div>
            </fieldset>
            {!solved && <CheckRow onCheck={check} message={message} mistakes={mistakes} />}
            {solved && <p className="text-gm-ink-soft text-sm">{t("stp.solved")}</p>}
        </ExerciseFrame>
    );
}
