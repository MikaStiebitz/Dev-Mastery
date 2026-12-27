"use client";

import { isRightToLeft } from "@mastery/i18n/languages";
import { ArrowRight } from "lucide-react";
import { useMemo, useState } from "react";

import { RichText } from "~/components/RichText";
import type { BinaryExercise, FillExercise, SubnetExercise, SubnetField } from "~/content/types";
import { useI18n } from "~/contexts/LanguageContext";
import {
    binaryAnswer,
    binaryCorrect,
    binaryRounds,
    fillCorrect,
    subnetAnswer,
    subnetFieldCorrect,
    subnetRounds,
} from "~/lib/exercises";
import { formatIp, prefixToMask, toBinaryOctet } from "~/lib/net/ip";
import type { TranslationKey } from "~/translations/en";

import { AnswerField } from "./AnswerField";
import { CheckRow, ExerciseFrame } from "./ExerciseFrame";

type Verdict = "right" | "wrong" | null;

/** A fresh seed per visit, so a replay draws new addresses. */
function useVisitSeed(seed: string) {
    return useState(() => `${seed}:${Math.floor(Math.random() * 1e9)}`)[0];
}

/* ── Subnetting ─────────────────────────────────────────────────────────────────────────────── */

const FIELD_PLACEHOLDER: Record<SubnetField, string> = {
    network: "192.168.1.0",
    broadcast: "192.168.1.255",
    first: "192.168.1.1",
    last: "192.168.1.254",
    hosts: "254",
    mask: "255.255.255.0",
    prefix: "/24",
    wildcard: "0.0.0.255",
};

export function SubnetView({ exercise, seed, onSolved }: { exercise: SubnetExercise; seed: string; onSolved: (mistakes: number) => void }) {
    const { t } = useI18n();
    const visit = useVisitSeed(seed);
    const rounds = useMemo(() => subnetRounds(visit, exercise.prefixes, exercise.rounds), [visit, exercise]);
    const [index, setIndex] = useState(0);
    const [values, setValues] = useState<Record<string, string>>({});
    const [verdicts, setVerdicts] = useState<Record<string, Verdict>>({});
    const [mistakes, setMistakes] = useState(0);
    const [roundMisses, setRoundMisses] = useState(0);
    const [roundDone, setRoundDone] = useState(false);
    const [solved, setSolved] = useState(false);
    const [binary, setBinary] = useState(false);
    const [message, setMessage] = useState("");

    const round = rounds[index]!;
    const last = index === rounds.length - 1;

    const check = () => {
        const next: Record<string, Verdict> = {};
        for (const field of exercise.fields) next[field] = subnetFieldCorrect(field, round, values[field] ?? "") ? "right" : "wrong";
        setVerdicts(next);
        if (exercise.fields.every(field => next[field] === "right")) {
            setMessage("");
            setRoundDone(true);
            if (last) {
                setSolved(true);
                onSolved(mistakes);
            }
        } else {
            setMistakes(count => count + 1);
            setRoundMisses(count => count + 1);
            setMessage(t("drill.someWrong"));
        }
    };

    const reveal = () => {
        const filled: Record<string, string> = {};
        for (const field of exercise.fields) filled[field] = subnetAnswer(field, round);
        setValues(filled);
        setVerdicts({});
        setMessage(t("drill.revealed"));
    };

    const nextRound = () => {
        setIndex(value => value + 1);
        setValues({});
        setVerdicts({});
        setRoundDone(false);
        setRoundMisses(0);
        setMessage("");
    };

    const mask = prefixToMask(round.prefix);

    return (
        <ExerciseFrame heading={t("kind.subnet")} lead={exercise.scenario} solved={solved} explain={exercise.explain}>
            <div className="gm-inset flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                    <p className="text-gm-ink-dim text-xs font-bold tracking-wide uppercase">
                        {t("drill.round", { index: index + 1, count: rounds.length })}
                    </p>
                    <p
                        data-testid="subnet-address"
                        className="text-gm-cyan mt-1 font-[family-name:var(--font-code)] text-2xl font-bold sm:text-3xl">
                        {formatIp(round.ip)}/{round.prefix}
                    </p>
                </div>
                <button type="button" onClick={() => setBinary(value => !value)} aria-pressed={binary} className="btn-arcade btn-arcade-night btn-arcade-sm">
                    {binary ? t("drill.hideBinary") : t("drill.showBinary")}
                </button>
                {binary && (
                    <div dir="ltr" className="w-full overflow-x-auto font-[family-name:var(--font-code)] text-xs leading-relaxed sm:text-sm">
                        <BinaryLine label={t("drill.address")} ip={round.ip} prefix={round.prefix} />
                        <BinaryLine label={t("drill.mask")} ip={mask} prefix={round.prefix} />
                    </div>
                )}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
                {exercise.fields.map(field => (
                    <AnswerField
                        key={`${index}-${field}`}
                        label={t(`subnet.${field}` as TranslationKey)}
                        value={values[field] ?? ""}
                        onChange={value => {
                            setValues(current => ({ ...current, [field]: value }));
                            setVerdicts(current => ({ ...current, [field]: null }));
                        }}
                        state={verdicts[field] ?? null}
                        disabled={roundDone}
                        placeholder={FIELD_PLACEHOLDER[field]}
                        inputMode={field === "hosts" ? "numeric" : field === "prefix" ? "text" : "decimal"}
                    />
                ))}
            </div>
            {!solved && (
                <div className="flex flex-wrap items-center gap-3">
                    {roundDone ? (
                        <button type="button" onClick={nextRound} className="btn-arcade btn-arcade-lime btn-arcade-sm">
                            {t("drill.next")}
                            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                        </button>
                    ) : (
                        <CheckRow onCheck={check} message={message} mistakes={mistakes} />
                    )}
                    {!roundDone && roundMisses >= 2 && (
                        <button type="button" onClick={reveal} className="btn-arcade btn-arcade-night btn-arcade-sm">
                            {t("drill.reveal")}
                        </button>
                    )}
                </div>
            )}
        </ExerciseFrame>
    );
}

/** An address in binary with the network bits bright and the host bits dim. */
function BinaryLine({ label, ip, prefix }: { label: string; ip: number; prefix: number }) {
    const bits = [0, 1, 2, 3].map(octet => toBinaryOctet((ip >>> (24 - octet * 8)) & 255)).join("");
    return (
        <p className="flex flex-col items-start whitespace-nowrap sm:flex-row sm:gap-3">
            <span dir="auto" className="text-gm-ink-dim shrink-0 sm:min-w-24">
                {label}
            </span>
            <span>
                {bits.split("").map((bit, position) => (
                    <span key={position} className={position < prefix ? "text-gm-cyan" : "text-gm-ink-dim"}>
                        {bit}
                        {position % 8 === 7 && position < 31 ? "." : ""}
                    </span>
                ))}
            </span>
        </p>
    );
}

/* ── Binary ──────────────────────────────────────────────────────────────────────────────────── */

const WEIGHTS = [128, 64, 32, 16, 8, 4, 2, 1];

export function BinaryView({ exercise, seed, onSolved }: { exercise: BinaryExercise; seed: string; onSolved: (mistakes: number) => void }) {
    const { t } = useI18n();
    const visit = useVisitSeed(seed);
    const rounds = useMemo(() => binaryRounds(visit, exercise.direction, exercise.rounds), [visit, exercise]);
    const [index, setIndex] = useState(0);
    const [bits, setBits] = useState<boolean[]>(Array(8).fill(false));
    const [typed, setTyped] = useState("");
    const [verdict, setVerdict] = useState<Verdict>(null);
    const [mistakes, setMistakes] = useState(0);
    const [solved, setSolved] = useState(false);
    const [message, setMessage] = useState("");

    const round = rounds[index]!;
    const toBinary = round.ask === "to-binary";
    const answer = toBinary ? bits.map(bit => (bit ? "1" : "0")).join("") : typed;
    const sum = bits.reduce((total, bit, position) => total + (bit ? WEIGHTS[position]! : 0), 0);

    const check = () => {
        if (binaryCorrect(round, answer)) {
            setVerdict("right");
            setMessage("");
            if (index === rounds.length - 1) {
                setSolved(true);
                onSolved(mistakes);
            } else {
                setIndex(value => value + 1);
                setBits(Array(8).fill(false));
                setTyped("");
                setVerdict(null);
                setMessage(t("drill.rightNext"));
            }
        } else {
            setVerdict("wrong");
            setMistakes(count => count + 1);
            setMessage(toBinary ? t("binary.wrongBits", { sum: String(sum) }) : t("drill.wrongOne"));
        }
    };

    return (
        <ExerciseFrame heading={t("kind.binary")} lead={exercise.scenario} solved={solved} explain={exercise.explain}>
            <div className="gm-inset p-4">
                <p className="text-gm-ink-dim text-xs font-bold tracking-wide uppercase">
                    {/* Not a middle dot: behind a Persian digit it reads as a zero. */}
                    {t("drill.round", { index: index + 1, count: rounds.length })}:{" "}
                    {toBinary ? t("binary.toBinary") : t("binary.toDecimal")}
                </p>
                <p data-testid="binary-value" className="text-gm-cyan mt-1 font-[family-name:var(--font-code)] text-3xl font-bold tracking-wider rtl:text-right">
                    {toBinary ? round.value : binaryAnswer({ value: round.value, ask: "to-binary" })}
                </p>
            </div>
            {toBinary ? (
                <div>
                    <div dir="ltr" className="grid grid-cols-8 gap-1.5 sm:gap-2" role="group" aria-label={t("binary.bits")}>
                        {WEIGHTS.map((weight, position) => (
                            <button
                                key={weight}
                                type="button"
                                aria-pressed={bits[position]}
                                aria-label={t("binary.bit", { weight: String(weight) })}
                                disabled={solved}
                                onClick={() => {
                                    setBits(current => current.map((bit, i) => (i === position ? !bit : bit)));
                                    setVerdict(null);
                                }}
                                className={`flex min-h-16 cursor-pointer flex-col items-center justify-center rounded-[0.8rem] border-2 font-[family-name:var(--font-code)] transition-colors ${
                                    bits[position] ? "border-gm-cyan bg-gm-deep text-gm-cyan" : "border-gm-line bg-gm-night text-gm-ink-dim hover:border-gm-grape-hi"
                                }`}>
                                <span className="text-2xl font-bold">{bits[position] ? 1 : 0}</span>
                                <span className="text-[0.7rem] font-semibold">{weight}</span>
                            </button>
                        ))}
                    </div>
                    <p className="text-gm-ink-soft mt-2 text-sm">
                        <RichText text={t("binary.sum", { sum: `**${sum}**` })} />
                    </p>
                </div>
            ) : (
                <div className="max-w-xs">
                    <AnswerField
                        key={index}
                        label={t("binary.decimal")}
                        value={typed}
                        onChange={value => {
                            setTyped(value);
                            setVerdict(null);
                        }}
                        state={verdict}
                        inputMode="numeric"
                        placeholder="0–255"
                    />
                </div>
            )}
            {!solved && <CheckRow onCheck={check} message={message} mistakes={mistakes} />}
        </ExerciseFrame>
    );
}

/* ── Fill in ─────────────────────────────────────────────────────────────────────────────────── */

export function FillView({ exercise, onSolved }: { exercise: FillExercise; onSolved: (mistakes: number) => void }) {
    const { t, pick, language } = useI18n();
    const [values, setValues] = useState<Record<string, string>>({});
    const [verdicts, setVerdicts] = useState<Record<string, Verdict>>({});
    const [mistakes, setMistakes] = useState(0);
    const [solved, setSolved] = useState(false);
    const [message, setMessage] = useState("");

    const check = () => {
        const next: Record<string, Verdict> = {};
        for (const part of exercise.parts) next[part.id] = fillCorrect(part.format, part.answer, values[part.id] ?? "") ? "right" : "wrong";
        setVerdicts(next);
        if (exercise.parts.every(part => next[part.id] === "right")) {
            setSolved(true);
            setMessage("");
            onSolved(mistakes);
        } else {
            setMistakes(count => count + 1);
            setMessage(t("drill.someWrong"));
        }
    };

    // Without it the bracket of "a)" jumps to the other side when a value or an address follows.
    const mark = isRightToLeft(language) ? "\u200f" : "";

    return (
        <ExerciseFrame heading={t("kind.fill")} lead={exercise.scenario} solved={solved} explain={exercise.explain}>
            {exercise.given && exercise.given.length > 0 && (
                <dl className="gm-inset grid gap-x-6 gap-y-1 p-4 sm:grid-cols-2">
                    {exercise.given.map((row, index) => (
                        <div key={index} className="border-gm-line flex items-baseline justify-between gap-3 border-b border-dashed py-1">
                            <dt className="text-gm-ink-soft text-sm">
                                <RichText text={pick(row.label)} />
                            </dt>
                            <dd className="text-gm-ink font-[family-name:var(--font-code)] text-sm font-bold">{row.value}</dd>
                        </div>
                    ))}
                </dl>
            )}
            {exercise.code && (
                <pre className="gm-inset gm-scroll text-gm-ink-soft overflow-x-auto p-4 font-[family-name:var(--font-code)] text-[0.82rem] leading-relaxed">
                    {exercise.code}
                </pre>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
                {exercise.parts.map((part, index) => (
                    <AnswerField
                        key={part.id}
                        label={`${exercise.parts.length > 1 ? `${String.fromCharCode(97 + index)})${mark} ` : ""}${pick(part.prompt)}`}
                        value={values[part.id] ?? ""}
                        onChange={value => {
                            setValues(current => ({ ...current, [part.id]: value }));
                            setVerdicts(current => ({ ...current, [part.id]: null }));
                        }}
                        state={verdicts[part.id] ?? null}
                        disabled={solved}
                        hint={part.hint ? pick(part.hint) : undefined}
                        inputMode={part.format === "number" ? "numeric" : "text"}
                        wide={part.format === "ipv6" || part.format === "text"}
                    />
                ))}
            </div>
            {!solved && <CheckRow onCheck={check} message={message} mistakes={mistakes} />}
        </ExerciseFrame>
    );
}
