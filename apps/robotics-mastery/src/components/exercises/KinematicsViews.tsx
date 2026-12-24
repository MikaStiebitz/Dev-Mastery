"use client";

import { Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";

import { Calculator } from "~/components/widgets/Calculator";
import { Readout, Requirements, Slider } from "~/components/widgets/Controls";
import { NumberField } from "~/components/widgets/NumberField";
import { FrameAxes, Plane, TargetMark, type View } from "~/components/widgets/Plane";
import { ArmDrawing, DriveRobot, Obstacle, PathLine, Workspace } from "~/components/widgets/Robots";
import { ease, useTween } from "~/components/widgets/useTween";
import type { ArmExercise, DriveExercise, FrameExercise } from "~/content/types";
import { useI18n } from "~/contexts/LanguageContext";
import { formatNumber, formatPair } from "~/lib/calc";
import { allOk, armChecks, DRIVE_BODY, driveResult, frameChecks, readNumber } from "~/lib/exercises";
import { distance, forwardKinematics, poseMatrix, transformPoint, type DriveSegment, type Pose2 } from "~/lib/robotics";

import { CheckRow, ExerciseFrame } from "./ExerciseFrame";

/** A view that holds every given point with a margin, snapped to whole units. */
export function fitView(points: readonly (readonly [number, number])[], margin = 1): View {
    const xs = [0, ...points.map(p => p[0])];
    const ys = [0, ...points.map(p => p[1])];
    return {
        xMin: Math.floor(Math.min(...xs) - margin),
        xMax: Math.ceil(Math.max(...xs) + margin),
        yMin: Math.floor(Math.min(...ys) - margin),
        yMax: Math.ceil(Math.max(...ys) + margin),
    };
}

/** A 3×3 matrix, printed the way it is written on paper. */
export function MatrixView({ rows, label }: { rows: number[][]; label: string }) {
    const { language } = useI18n();
    return (
        <figure dir="ltr" className="flex items-center gap-3 rtl:justify-end">
            <figcaption className="text-gm-ink-soft font-[family-name:var(--font-code)] text-sm font-bold">
                {label} =
            </figcaption>
            <div className="border-gm-ink-soft relative grid grid-cols-3 gap-x-3 gap-y-0.5 border-x-2 px-2 py-1 font-[family-name:var(--font-code)] text-sm tabular-nums">
                {rows.flatMap((row, r) =>
                    row.map((value, c) => (
                        <span
                            key={`${r}${c}`}
                            className={`text-end ${c === 2 && r < 2 ? "text-gm-cyan" : "text-gm-ink"}`}>
                            {formatNumber(Math.abs(value) < 5e-4 ? 0 : value, language, 3)}
                        </span>
                    )),
                )}
            </div>
        </figure>
    );
}

/* ── Frames ── */

export function FrameView({ exercise, onSolved }: { exercise: FrameExercise; onSolved: (mistakes: number) => void }) {
    const { t, language } = useI18n();
    const [pose, setPose] = useState<Pose2>(exercise.start);
    const [mistakes, setMistakes] = useState(0);
    const [solved, setSolved] = useState(false);
    const [message, setMessage] = useState("");
    const view = useMemo(() => fitView([exercise.target, [exercise.start.x, exercise.start.y], [5, 4]], 1), [exercise]);
    const landed = transformPoint(pose, exercise.point);
    const checks = frameChecks(exercise, pose);
    const fmt = (value: number) => formatNumber(value, language, 3);

    const set = (patch: Partial<Pose2>) => {
        setPose(current => ({ ...current, ...patch }));
        setMessage("");
    };

    const check = () => {
        if (allOk(checks)) {
            setSolved(true);
            setMessage("");
            onSolved(mistakes);
        } else {
            setMistakes(count => count + 1);
            setMessage(t("frame.notYet"));
        }
    };

    const labels: Record<string, string> = {
        point: t("frame.req.point", {
            px: fmt(exercise.point[0]),
            py: fmt(exercise.point[1]),
            tx: fmt(exercise.target[0]),
            ty: fmt(exercise.target[1]),
        }),
        heading: t("frame.req.heading", { angle: fmt(exercise.heading ?? 0) }),
    };

    return (
        <ExerciseFrame heading={t("kind.frame")} lead={exercise.scenario} solved={solved} explain={exercise.explain}>
            <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr] lg:items-start">
                <Plane view={view} language={language} label={t("frame.planeLabel")}>
                    {map => (
                        <>
                            <TargetMark map={map} point={exercise.target} reached={checks[0]?.ok} />
                            <FrameAxes map={map} pose={{ x: 0, y: 0, theta: 0 }} label="W" muted />
                            <FrameAxes map={map} pose={pose} label="T" />
                            <line
                                x1={map.x(pose.x)}
                                y1={map.y(pose.y)}
                                x2={map.x(landed[0])}
                                y2={map.y(landed[1])}
                                className="stroke-gm-ink-dim"
                                strokeWidth={1.5}
                                strokeDasharray="4 3"
                                aria-hidden="true"
                            />
                            <circle
                                cx={map.x(landed[0])}
                                cy={map.y(landed[1])}
                                r={6}
                                className="fill-gm-cyan stroke-gm-void"
                                strokeWidth={2}
                                aria-hidden="true"
                            />
                            <text
                                x={map.x(landed[0]) + 9}
                                y={map.y(landed[1]) - 8}
                                className="fill-gm-cyan text-[12px] font-bold"
                                aria-hidden="true">
                                p
                            </text>
                        </>
                    )}
                </Plane>
                <div className="grid gap-4">
                    <Slider
                        label={t("frame.theta")}
                        value={pose.theta}
                        min={-180}
                        max={180}
                        step={5}
                        onChange={theta => set({ theta })}
                        format={v => `${v}°`}
                        language={language}
                        disabled={solved}
                    />
                    <Slider
                        label={t("frame.tx")}
                        value={pose.x}
                        min={-4}
                        max={8}
                        step={0.5}
                        onChange={x => set({ x })}
                        language={language}
                        disabled={solved}
                    />
                    <Slider
                        label={t("frame.ty")}
                        value={pose.y}
                        min={-4}
                        max={8}
                        step={0.5}
                        onChange={y => set({ y })}
                        language={language}
                        disabled={solved}
                    />
                    <MatrixView rows={poseMatrix(pose)} label="T" />
                    <Readout
                        items={[
                            {
                                label: t("frame.local"),
                                value: `(${formatPair(exercise.point[0], exercise.point[1], language, 3)})`,
                            },
                            {
                                label: t("frame.world"),
                                value: `(${formatPair(landed[0], landed[1], language, 3)})`,
                                tone: "text-gm-cyan",
                            },
                        ]}
                    />
                </div>
            </div>
            <Requirements
                title={t("exercise.requirements")}
                items={checks.map(check => ({ id: check.id, label: labels[check.id]!, ok: check.ok }))}
            />
            {!solved && <CheckRow onCheck={check} message={message} mistakes={mistakes} />}
        </ExerciseFrame>
    );
}

/* ── Arms ── */

export function armView(links: readonly number[]): View {
    const r = links.reduce((sum, l) => sum + l, 0);
    const edge = Math.ceil(r + 0.4);
    return { xMin: -edge, xMax: edge, yMin: -edge, yMax: edge };
}

export function ArmView({ exercise, onSolved }: { exercise: ArmExercise; onSolved: (mistakes: number) => void }) {
    const { t, language } = useI18n();
    const joints = exercise.links.length;
    const [angles, setAngles] = useState<number[]>(() => Array.from({ length: joints }, (_, i) => (i === 0 ? 45 : 30)));
    const [from, setFrom] = useState<number[]>(angles);
    const [goal, setGoal] = useState<number[]>(angles);
    const [typed, setTyped] = useState<string[]>(() => Array.from({ length: joints }, () => ""));
    const [index, setIndex] = useState(0);
    const [mistakes, setMistakes] = useState(0);
    const [solved, setSolved] = useState(false);
    const [message, setMessage] = useState("");
    const [attempted, setAttempted] = useState(false);
    const [flagUnreadable, setFlagUnreadable] = useState(false);
    const tween = useTween(700);
    const view = useMemo(() => armView(exercise.links), [exercise.links]);
    const target = exercise.targets[index] ?? exercise.targets[exercise.targets.length - 1]!;
    const fmt = (value: number, digits = 3) => formatNumber(value, language, digits);

    // While moving, draw the arm between the old and the new angles.
    const shown =
        exercise.input === "angles" && tween.running
            ? from.map((a, i) => a + (goal[i]! - a) * ease(tween.progress))
            : angles;
    const { points, heading } = forwardKinematics(exercise.links, shown);
    const tip = points[points.length - 1]!;
    const checks = armChecks(exercise, index, shown);
    const live = exercise.input === "sliders";

    const evaluate = (values: number[]) => {
        const result = armChecks(exercise, index, values);
        setAttempted(true);
        if (allOk(result)) {
            const next = index + 1;
            if (next >= exercise.targets.length) {
                setSolved(true);
                setMessage("");
                onSolved(mistakes);
            } else {
                setIndex(next);
                setAttempted(false);
                setMessage(t("arm.targetDone", { index: next + 1, count: exercise.targets.length }));
                setTyped(Array.from({ length: joints }, () => ""));
            }
        } else {
            setMistakes(count => count + 1);
            setMessage(result.find(check => check.id === "reach")?.ok ? t("arm.configWrong") : t("arm.missed"));
        }
    };

    const readAngle = (text: string) => readNumber(text, Boolean(exercise.calculator), "deg", "°");
    const move = () => {
        if (solved || tween.running) return;
        const parsed = typed.map(readAngle);
        if (parsed.some(item => !item.ok)) {
            const unreadable = parsed.some(item => !item.ok && item.reason !== "empty");
            setFlagUnreadable(unreadable);
            setMessage(t(unreadable ? "number.unreadable" : "number.fillAll"));
            return;
        }
        const values = parsed.map(item => (item.ok ? item.value : 0));
        setFrom(angles);
        setGoal(values);
        setAngles(values);
        setMessage("");
        tween.start(() => evaluate(values));
    };

    const labels: Record<string, string> = {
        reach: t("arm.req.reach", { x: fmt(target.point[0]), y: fmt(target.point[1]), tol: fmt(exercise.tolerance) }),
        elbow: t(target.elbow === "up" ? "arm.req.elbowUp" : "arm.req.elbowDown"),
        heading: t("arm.req.heading", { angle: fmt(target.heading ?? 0) }),
        limits: t("arm.req.limits", {
            limits: (exercise.limits ?? []).map(([lo, hi], i) => `θ${i + 1} ∈ [${lo}°, ${hi}°]`).join(", "),
        }),
    };

    return (
        <ExerciseFrame
            heading={t(live ? "kind.arm-fk" : "kind.arm-ik")}
            lead={exercise.scenario}
            solved={solved}
            explain={exercise.explain}>
            {exercise.targets.length > 1 && (
                <p className="text-gm-cyan text-sm font-bold">
                    {t("arm.targetOf", {
                        index: Math.min(index + 1, exercise.targets.length),
                        count: exercise.targets.length,
                    })}
                </p>
            )}
            <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr] lg:items-start">
                <Plane view={view} language={language} label={t("arm.planeLabel")}>
                    {map => (
                        <>
                            <Workspace map={map} links={exercise.links} />
                            <TargetMark map={map} point={target.point} reached={!tween.running && checks[0]?.ok} />
                            <ArmDrawing map={map} links={exercise.links} angles={shown} />
                        </>
                    )}
                </Plane>
                <div className="grid gap-4">
                    {live
                        ? shown.map((angle, i) => (
                              <Slider
                                  key={i}
                                  label={`θ${i + 1}`}
                                  value={angle}
                                  min={-180}
                                  max={180}
                                  step={1}
                                  onChange={value => {
                                      setAngles(current => current.map((a, k) => (k === i ? value : a)));
                                      setMessage("");
                                  }}
                                  format={value => `${value}°`}
                                  language={language}
                                  disabled={solved}
                              />
                          ))
                        : typed.map((text, i) => (
                              <NumberField
                                  key={i}
                                  compact
                                  label={`θ${i + 1}`}
                                  value={text}
                                  onChange={value => {
                                      setTyped(current => current.map((v, k) => (k === i ? value : v)));
                                      setFlagUnreadable(false);
                                  }}
                                  unit="°"
                                  expressions={Boolean(exercise.calculator)}
                                  state={flagUnreadable && text.trim() !== "" && !readAngle(text).ok ? "invalid" : null}
                                  disabled={solved || tween.running}
                                  onEnter={move}
                              />
                          ))}
                    <Readout
                        items={[
                            {
                                label: t("arm.tip"),
                                value: `(${formatPair(tip[0], tip[1], language, 3)})`,
                                tone: "text-gm-cyan",
                            },
                            // Rounded, or a solved target reads "7.51e-5".
                            { label: t("arm.distance"), value: fmt(Number(distance(tip, target.point).toFixed(3))) },
                            ...(joints === 3 ? [{ label: t("arm.heading"), value: `${fmt(heading)}°` }] : []),
                        ]}
                    />
                    <p className="text-gm-ink-dim text-xs">
                        {t("arm.links", { links: exercise.links.map(l => fmt(l)).join(" · ") })}
                    </p>
                </div>
            </div>
            {exercise.calculator && <Calculator />}
            <Requirements
                title={t("exercise.requirements")}
                items={checks.map(check => ({
                    id: check.id,
                    label: labels[check.id]!,
                    ok: live || (attempted && !tween.running) ? check.ok : null,
                }))}
            />
            {!solved &&
                (live ? (
                    <CheckRow onCheck={() => evaluate(angles)} message={message} mistakes={mistakes} />
                ) : (
                    <CheckRow
                        onCheck={move}
                        message={message}
                        mistakes={mistakes}
                        label={t("arm.move")}
                        disabled={tween.running}
                    />
                ))}
        </ExerciseFrame>
    );
}

/* ── Differential drive ── */

interface SegmentText {
    left: string;
    right: string;
    time: string;
}

export function DriveView({ exercise, onSolved }: { exercise: DriveExercise; onSolved: (mistakes: number) => void }) {
    const { t, language } = useI18n();
    const expressions = Boolean(exercise.calculator);
    const [rows, setRows] = useState<SegmentText[]>([{ left: "", right: "", time: "" }]);
    const [path, setPath] = useState<Pose2[] | null>(null);
    const [checks, setChecks] = useState<ReturnType<typeof driveResult>["checks"] | null>(null);
    const [mistakes, setMistakes] = useState(0);
    const [solved, setSolved] = useState(false);
    const [message, setMessage] = useState("");
    const tween = useTween(1600);
    const fmt = (value: number, digits = 3) => formatNumber(value, language, digits);

    const view = useMemo(() => {
        const pts: [number, number][] = [
            [exercise.start.x, exercise.start.y],
            [exercise.goal.x, exercise.goal.y],
            ...(exercise.obstacles ?? []).flatMap(([x, y, w, h]) => [
                [x, y] as [number, number],
                [x + w, y + h] as [number, number],
            ]),
        ];
        return fitView(pts, 0.6);
    }, [exercise]);

    const parsedRows = rows.map(row => ({
        left: readNumber(row.left, expressions, "deg", "m/s"),
        right: readNumber(row.right, expressions, "deg", "m/s"),
        time: readNumber(row.time, expressions, "deg", "s"),
    }));

    const drive = () => {
        if (solved || tween.running) return;
        const cells = parsedRows.flatMap(row => [row.left, row.right, row.time]);
        if (cells.some(cell => !cell.ok)) {
            setMessage(
                t(cells.some(cell => !cell.ok && cell.reason !== "empty") ? "number.unreadable" : "number.fillAll"),
            );
            return;
        }
        const segments: DriveSegment[] = parsedRows.map(row => ({
            left: row.left.ok ? row.left.value : 0,
            right: row.right.ok ? row.right.value : 0,
            time: row.time.ok ? row.time.value : 0,
        }));
        const result = driveResult(exercise, segments);
        setPath(result.path);
        setChecks(null);
        setMessage("");
        tween.start(() => {
            setChecks(result.checks);
            if (allOk(result.checks)) {
                setSolved(true);
                onSolved(mistakes);
            } else {
                setMistakes(count => count + 1);
                setMessage(t("drive.notYet"));
            }
        });
    };

    const visible = path ? path.slice(0, Math.max(1, Math.ceil(path.length * tween.progress))) : null;
    const robot = visible ? visible[visible.length - 1]! : exercise.start;
    const labels: Record<string, string> = {
        position: t("drive.req.position", {
            x: fmt(exercise.goal.x),
            y: fmt(exercise.goal.y),
            tol: fmt(exercise.tolerance.position),
        }),
        heading: t("drive.req.heading", { angle: fmt(exercise.goal.theta), tol: fmt(exercise.tolerance.heading) }),
        obstacles: t("drive.req.obstacles"),
        speed: t("drive.req.speed", { max: fmt(exercise.maxSpeed) }),
    };
    const requirementIds = ["position", "heading", ...(exercise.obstacles?.length ? ["obstacles"] : []), "speed"];

    return (
        <ExerciseFrame
            heading={t("kind.diffdrive")}
            lead={exercise.scenario}
            solved={solved}
            explain={exercise.explain}>
            <Plane view={view} grid={0.5} labelEvery={2} language={language} label={t("drive.planeLabel")}>
                {map => (
                    <>
                        {(exercise.obstacles ?? []).map((box, i) => (
                            <Obstacle key={i} map={map} box={box} />
                        ))}
                        <DriveRobot map={map} pose={exercise.goal} ghost size={exercise.wheelBase * DRIVE_BODY} />
                        {visible && <PathLine map={map} path={visible} />}
                        <DriveRobot map={map} pose={robot} size={exercise.wheelBase * DRIVE_BODY} />
                    </>
                )}
            </Plane>
            <p className="text-gm-ink-dim text-sm">
                {t("drive.setup", {
                    b: fmt(exercise.wheelBase),
                    max: fmt(exercise.maxSpeed),
                    segments: exercise.maxSegments,
                })}
            </p>
            <div className="gm-inset p-3">
                <ol className="grid gap-3">
                    {rows.map((row, i) => {
                        const p = parsedRows[i]!;
                        const v = p.left.ok && p.right.ok ? (p.left.value + p.right.value) / 2 : null;
                        const w =
                            p.left.ok && p.right.ok
                                ? ((p.right.value - p.left.value) / exercise.wheelBase) * (180 / Math.PI)
                                : null;
                        const field = (key: keyof SegmentText, label: string) => {
                            const unreadable = row[key].trim() !== "" && !p[key].ok;
                            return (
                                <label className="flex min-w-0 flex-col justify-end gap-1">
                                    <span className="text-gm-ink-dim text-xs leading-tight font-bold break-words">
                                        {label}
                                    </span>
                                    <input
                                        dir="ltr"
                                        aria-label={`${label} ${i + 1}`}
                                        value={row[key]}
                                        onChange={event =>
                                            setRows(current =>
                                                current.map((r, k) =>
                                                    k === i ? { ...r, [key]: event.target.value } : r,
                                                ),
                                            )
                                        }
                                        onKeyDown={event => {
                                            if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                                                event.preventDefault();
                                                drive();
                                            }
                                        }}
                                        disabled={solved || tween.running}
                                        inputMode={expressions ? "text" : "decimal"}
                                        autoComplete="off"
                                        spellCheck={false}
                                        aria-invalid={unreadable ? true : undefined}
                                        className={`gm-field min-h-10 px-2! py-1.5! font-[family-name:var(--font-code)] tabular-nums ${unreadable ? "border-gm-coral-edge!" : ""}`}
                                    />
                                </label>
                            );
                        };
                        return (
                            <li
                                key={i}
                                className="border-gm-line grid gap-2 border-b border-dashed pb-3 last:border-b-0 last:pb-0">
                                <div className="flex min-h-10 items-center justify-between gap-2">
                                    <p className="text-gm-ink text-sm font-bold">
                                        {t("drive.segment", { index: i + 1 })}
                                    </p>
                                    {rows.length > 1 && !solved && (
                                        <button
                                            type="button"
                                            onClick={() => setRows(current => current.filter((_, k) => k !== i))}
                                            disabled={tween.running}
                                            aria-label={t("drive.remove", { index: i + 1 })}
                                            className="text-gm-ink-dim hover:text-gm-coral focus-visible:outline-gm-cyan inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-md focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-50">
                                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                                        </button>
                                    )}
                                </div>
                                <div className="grid max-w-xl grid-cols-3 gap-2">
                                    {field("left", t("drive.left"))}
                                    {field("right", t("drive.right"))}
                                    {field("time", t("drive.time"))}
                                </div>
                                <p className="text-gm-ink-soft font-[family-name:var(--font-code)] text-xs tabular-nums rtl:text-right">
                                    {v === null || w === null
                                        ? "v = – · ω = –"
                                        : `v = ${fmt(v)} m/s · ω = ${fmt(w)} °/s`}
                                </p>
                            </li>
                        );
                    })}
                </ol>
                {rows.length < exercise.maxSegments && !solved && (
                    <button
                        type="button"
                        onClick={() => setRows(current => [...current, { left: "", right: "", time: "" }])}
                        disabled={tween.running}
                        className="text-gm-cyan hover:text-gm-ink focus-visible:outline-gm-cyan mt-2 inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md px-1 text-sm font-bold focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-50">
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        {t("drive.add")}
                    </button>
                )}
            </div>
            {expressions && <Calculator />}
            {path && !tween.running && (
                <Readout
                    items={[
                        {
                            label: t("drive.end"),
                            value: `(${formatPair(path[path.length - 1]!.x, path[path.length - 1]!.y, language, 3)})`,
                            tone: "text-gm-cyan",
                        },
                        { label: t("drive.endHeading"), value: `${fmt(path[path.length - 1]!.theta)}°` },
                    ]}
                />
            )}
            <Requirements
                title={t("exercise.requirements")}
                items={requirementIds.map(id => ({
                    id,
                    label: labels[id]!,
                    ok: checks?.find(check => check.id === id)?.ok ?? null,
                }))}
            />
            {!solved && (
                <CheckRow
                    onCheck={drive}
                    message={message}
                    mistakes={mistakes}
                    label={t("drive.run")}
                    disabled={tween.running}
                />
            )}
        </ExerciseFrame>
    );
}
