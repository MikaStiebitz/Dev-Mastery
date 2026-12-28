"use client";

import { useMemo, useRef, useState } from "react";

import { RichText } from "~/components/RichText";
import { FilterChart, GAIN_RANGES, PidCharts, pidReadout } from "~/components/exercises/ControlViews";
import { BridgeToggles, PwmChart, ResistorSlider } from "~/components/exercises/ElectronicsViews";
import { armView, MatrixView } from "~/components/exercises/KinematicsViews";
import { BridgeSchematic, DividerSchematic, LedSchematic } from "~/components/widgets/Circuits";
import { Chart } from "~/components/widgets/Chart";
import { Readout, Slider } from "~/components/widgets/Controls";
import { Arrow, FrameAxes, Plane, TargetMark } from "~/components/widgets/Plane";
import { ArmDrawing, DriveRobot, PathLine, Workspace } from "~/components/widgets/Robots";
import type { DemoId, Localized } from "~/content/types";
import { useI18n } from "~/contexts/LanguageContext";
import { formatNumber, formatPair, formatPercent } from "~/lib/calc";
import {
    adcReading,
    bridgeState,
    complementaryFilter,
    DEFAULT_IMU,
    divider,
    filterMetrics,
    forwardKinematics,
    imuSignals,
    inverseKinematics2,
    inverseKinematics3,
    ledCircuit,
    pidMetrics,
    poseMatrix,
    pwmAverage,
    rcCharge,
    simulateDrive,
    simulatePid,
    transformPoint,
    type Bridge,
    type Elbow,
    type Gains,
    type Pose2,
    type Vec2,
} from "~/lib/robotics";

/* Free-play widgets for lessons and the lab. Nothing here is graded. */

function useFmt() {
    const { language } = useI18n();
    return (value: number, digits = 3) => formatNumber(value, language, digits);
}

function OhmDemo() {
    const { t, language } = useI18n();
    const fmt = useFmt();
    const [volts, setVolts] = useState(5);
    const [ohms, setOhms] = useState(220);
    const current = volts / ohms;
    return (
        <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
            <div className="grid gap-4">
                <Slider label={t("demo.voltage")} value={volts} min={0} max={24} step={0.5} onChange={setVolts} format={v => `${fmt(v)} V`} language={language} />
                <ResistorSlider label={t("demo.resistance")} ohms={ohms} onChange={setOhms} />
            </div>
            <Readout
                items={[
                    { label: "I = U / R", value: `${fmt(current * 1000)} mA`, tone: "text-gm-cyan" },
                    { label: "P = U · I", value: `${fmt(volts * current, 3)} W` },
                ]}
            />
        </div>
    );
}

function DividerDemo() {
    const { t, language } = useI18n();
    const fmt = useFmt();
    const [r1, setR1] = useState(10_000);
    const [r2, setR2] = useState(10_000);
    const result = divider(5, r1, r2);
    return (
        <div className="grid gap-4 md:grid-cols-[1.1fr_1fr] md:items-start">
            <DividerSchematic vin={5} r1={r1} r2={r2} vout={result.vout} language={language} label={t("circuit.dividerLabel")} />
            <div className="grid gap-4">
                <ResistorSlider label="R1" ohms={r1} onChange={setR1} />
                <ResistorSlider label="R2" ohms={r2} onChange={setR2} />
                <Readout
                    items={[
                        { label: "Vout", value: `${fmt(result.vout)} V`, tone: "text-gm-cyan" },
                        { label: t("circuit.current"), value: `${fmt(result.current * 1000)} mA` },
                    ]}
                />
            </div>
        </div>
    );
}

function LedDemo() {
    const { t, language } = useI18n();
    const fmt = useFmt();
    const [r, setR] = useState(220);
    const result = ledCircuit(5, 2, r);
    return (
        <div className="grid gap-4 md:grid-cols-[1.1fr_1fr] md:items-start">
            <LedSchematic supply={5} forward={2} resistor={r} currentMa={result.current * 1000} showCurrent language={language} label={t("circuit.ledLabel")} />
            <div className="grid gap-4">
                <ResistorSlider label="R" ohms={r} onChange={setR} />
                <Readout
                    items={[
                        { label: t("circuit.ledCurrent"), value: `${fmt(result.current * 1000)} mA`, tone: "text-gm-cyan" },
                        { label: t("circuit.resistorPower"), value: `${fmt(result.resistorPower, 2)} W` },
                    ]}
                />
            </div>
        </div>
    );
}

function PwmDemo() {
    const { t, language } = useI18n();
    const fmt = useFmt();
    const [duty, setDuty] = useState(40);
    return (
        <div className="grid gap-4">
            <PwmChart supply={12} duty={duty} showAverage />
            <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
                <Slider label={t("pwm.duty")} value={duty} min={0} max={100} step={1} onChange={setDuty} format={v => formatPercent(v, language)} language={language} />
                <Readout items={[{ label: t("pwm.average"), value: `${fmt(pwmAverage(12, duty / 100))} V`, tone: "text-gm-lime" }]} />
            </div>
        </div>
    );
}

const CAPACITORS = [10, 22, 47, 100, 220, 470, 1000];

function RcDemo() {
    const { t, language } = useI18n();
    const fmt = useFmt();
    const [r, setR] = useState(4700);
    const [index, setIndex] = useState(3);
    const farads = CAPACITORS[index]! * 1e-6;
    const tau = r * farads;
    // A fixed time window, so a longer time constant is seen as a slower curve.
    const times = Array.from({ length: 101 }, (_, i) => i / 20);
    return (
        <div className="grid gap-4">
            <Chart
                t={times}
                series={[{ values: times.map(s => rcCharge(5, r, farads, s)), tone: "stroke-gm-cyan", label: "U_C" }]}
                yMin={0}
                yMax={5.5}
                guides={[
                    { y: 5, tone: "stroke-gm-ink-soft", label: "5 V", dashed: true },
                    { y: rcCharge(5, r, farads, tau), tone: "stroke-gm-gold", label: "63 %", dashed: true },
                ]}
                language={language}
                label={t("demo.rcChart")}
                yUnit="V"
            />
            <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
                <div className="grid gap-4">
                    <ResistorSlider label="R" ohms={r} onChange={setR} />
                    <Slider label="C" value={index} min={0} max={CAPACITORS.length - 1} step={1} onChange={setIndex} format={i => `${CAPACITORS[i]} µF`} language={language} />
                </div>
                <Readout items={[{ label: "τ = R · C", value: `${fmt(tau)} s`, tone: "text-gm-lime" }]} />
            </div>
        </div>
    );
}

function BridgeDemo() {
    const { t } = useI18n();
    const [bridge, setBridge] = useState<Bridge>({ hl: false, ll: false, hr: false, lr: false });
    const state = bridgeState(bridge);
    const toggle = (key: keyof Bridge) => setBridge(current => ({ ...current, [key]: !current[key] }));
    return (
        <div className="grid gap-4 md:grid-cols-[1.2fr_1fr] md:items-center">
            <BridgeSchematic bridge={bridge} state={state} onToggle={toggle} label={t("bridge.label")} />
            <div className="grid gap-3">
                <BridgeToggles bridge={bridge} onToggle={toggle} />
                <p className={`rounded-[0.8rem] border-2 px-3 py-2 text-sm font-bold ${state === "short" ? "border-gm-coral-edge text-gm-coral" : "border-gm-line text-gm-ink"}`} aria-live="polite">
                    {t("bridge.motor")}: {t(`bridge.state.${state}`)}
                </p>
            </div>
        </div>
    );
}

function AdcDemo() {
    const { t, language } = useI18n();
    const fmt = useFmt();
    const [volts, setVolts] = useState(1.65);
    const [bits, setBits] = useState(10);
    const reading = adcReading(volts, 3.3, bits);
    const lsb = 3.3 / 2 ** bits;
    return (
        <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
            <div className="grid gap-4">
                <Slider label={t("demo.inputVoltage")} value={volts} min={0} max={3.3} step={0.01} onChange={setVolts} format={v => `${fmt(v)} V`} language={language} />
                <Slider label={t("demo.bits")} value={bits} min={4} max={16} step={1} onChange={setBits} format={v => t("demo.bitValue", { bits: String(v) })} language={language} />
            </div>
            <Readout
                items={[
                    { label: t("demo.reading"), value: `${reading} / ${2 ** bits - 1}`, tone: "text-gm-cyan" },
                    { label: t("demo.lsb"), value: `${fmt(lsb * 1000)} mV` },
                    { label: t("demo.back"), value: `${fmt(reading * lsb)} V` },
                ]}
            />
        </div>
    );
}

function UnitCircleDemo() {
    const { t, language } = useI18n();
    const fmt = useFmt();
    const [angle, setAngle] = useState(35);
    const c = Math.cos((angle * Math.PI) / 180);
    const s = Math.sin((angle * Math.PI) / 180);
    return (
        <div className="grid gap-4 md:grid-cols-[1fr_1fr] md:items-start">
            <Plane
                view={{ xMin: -1.4, xMax: 1.4, yMin: -1.4, yMax: 1.4 }}
                grid={0.5}
                labelEvery={2}
                language={language}
                label={t("demo.unitCircle")}
                width={360}
                onPoint={([x, y]) => setAngle(Math.round((Math.atan2(y, x) * 180) / Math.PI))}>
                {map => (
                    <>
                        <circle cx={map.x(0)} cy={map.y(0)} r={map.scale} className="stroke-gm-grape-hi fill-none" strokeWidth={2} aria-hidden="true" />
                        <line x1={map.x(c)} y1={map.y(0)} x2={map.x(c)} y2={map.y(s)} className="stroke-gm-lime" strokeWidth={3} aria-hidden="true" />
                        <line x1={map.x(0)} y1={map.y(0)} x2={map.x(c)} y2={map.y(0)} className="stroke-gm-coral" strokeWidth={3} aria-hidden="true" />
                        <Arrow from={[map.x(0), map.y(0)]} to={[map.x(c), map.y(s)]} className="stroke-gm-cyan fill-gm-cyan" />
                        <circle cx={map.x(c)} cy={map.y(s)} r={7} className="fill-gm-cyan stroke-gm-void" strokeWidth={2} aria-hidden="true" />
                    </>
                )}
            </Plane>
            <div className="grid gap-4">
                <Slider label="θ" value={angle} min={-180} max={180} step={1} onChange={setAngle} format={v => `${v}°`} language={language} />
                <Readout
                    items={[
                        { label: "cos θ", value: fmt(c, 4), tone: "text-gm-coral" },
                        { label: "sin θ", value: fmt(s, 4), tone: "text-gm-lime" },
                        { label: t("demo.radians"), value: `${fmt((angle * Math.PI) / 180, 4)} rad` },
                        { label: "atan2(sin, cos)", value: `${fmt((Math.atan2(s, c) * 180) / Math.PI, 4)}°` },
                    ]}
                />
                <p className="text-gm-ink-dim text-sm">{t("demo.dragHint")}</p>
            </div>
        </div>
    );
}

function FrameDemo() {
    const { t, language } = useI18n();
    const fmt = useFmt();
    const [pose, setPose] = useState<Pose2>({ x: 2, y: 1, theta: 30 });
    const point: Vec2 = [1.5, 0.5];
    const world = transformPoint(pose, point);
    return (
        <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr] lg:items-start">
            <Plane view={{ xMin: -2, xMax: 6, yMin: -2, yMax: 5 }} language={language} label={t("frame.planeLabel")}>
                {map => (
                    <>
                        <FrameAxes map={map} pose={{ x: 0, y: 0, theta: 0 }} label="W" muted />
                        <FrameAxes map={map} pose={pose} label="T" />
                        <circle cx={map.x(world[0])} cy={map.y(world[1])} r={6} className="fill-gm-cyan" aria-hidden="true" />
                    </>
                )}
            </Plane>
            <div className="grid gap-4">
                <Slider label={t("frame.theta")} value={pose.theta} min={-180} max={180} step={5} onChange={theta => setPose(p => ({ ...p, theta }))} format={v => `${v}°`} language={language} />
                <Slider label={t("frame.tx")} value={pose.x} min={-1} max={5} step={0.5} onChange={x => setPose(p => ({ ...p, x }))} language={language} />
                <Slider label={t("frame.ty")} value={pose.y} min={-1} max={4} step={0.5} onChange={y => setPose(p => ({ ...p, y }))} language={language} />
                <MatrixView rows={poseMatrix(pose)} label="T" />
                <Readout
                    items={[
                        { label: t("frame.local"), value: `(${formatPair(point[0], point[1], language, 3)})` },
                        { label: t("frame.world"), value: `(${formatPair(world[0], world[1], language, 3)})`, tone: "text-gm-cyan" },
                    ]}
                />
            </div>
        </div>
    );
}

function ArmFkDemo() {
    const { t, language } = useI18n();
    const fmt = useFmt();
    const links = [2, 1.5] as const;
    const [angles, setAngles] = useState([40, 50]);
    const { points } = forwardKinematics(links, angles);
    const tip = points[2]!;
    return (
        <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr] lg:items-start">
            <Plane view={armView(links)} language={language} label={t("arm.planeLabel")}>
                {map => (
                    <>
                        <Workspace map={map} links={links} />
                        <ArmDrawing map={map} links={links} angles={angles} />
                    </>
                )}
            </Plane>
            <div className="grid gap-4">
                {angles.map((angle, i) => (
                    <Slider key={i} label={`θ${i + 1}`} value={angle} min={-180} max={180} step={1} onChange={v => setAngles(a => a.map((x, k) => (k === i ? v : x)))} format={v => `${v}°`} language={language} />
                ))}
                <Readout
                    items={[
                        { label: "x = L1·cos θ1 + L2·cos(θ1+θ2)", value: fmt(tip[0]), tone: "text-gm-cyan" },
                        { label: "y = L1·sin θ1 + L2·sin(θ1+θ2)", value: fmt(tip[1]), tone: "text-gm-cyan" },
                    ]}
                />
                <p className="text-gm-ink-dim text-xs">{t("arm.links", { links: `${fmt(2)} · ${fmt(1.5)}` })}</p>
            </div>
        </div>
    );
}

/** Drag the target: the arm follows with inverse kinematics, the other solution as a ghost. */
export function ArmIkDemo({ three = false }: { three?: boolean }) {
    const { t, language } = useI18n();
    const fmt = useFmt();
    const links = three ? ([1.8, 1.4, 0.6] as const) : ([2, 1.5] as const);
    const [target, setTarget] = useState<Vec2>(three ? [2.2, 1.2] : [2.4, 1.4]);
    const [elbow, setElbow] = useState<Elbow>("down");
    const [heading, setHeading] = useState(0);
    const result = three ? inverseKinematics3(links as readonly [number, number, number], target, heading) : inverseKinematics2(links[0], links[1], target);
    const chosen = result.solutions.find(s => s.elbow === elbow) ?? result.solutions[0];
    const other = result.solutions.find(s => s !== chosen);
    // Out of reach, the arm keeps its last pose.
    const last = useRef<number[]>(three ? [30, 30, 0] : [30, 30]);
    if (chosen) last.current = chosen.angles;
    const angles = last.current;
    return (
        <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr] lg:items-start">
            <Plane
                view={armView(links)}
                language={language}
                label={t("arm.ikPlaneLabel")}
                onPoint={([x, y]) => setTarget([Math.round(x * 20) / 20, Math.round(y * 20) / 20])}>
                {map => (
                    <>
                        <Workspace map={map} links={three ? [links[0], links[1]] : links} />
                        {other && <ArmDrawing map={map} links={links} angles={other.angles} ghost />}
                        <ArmDrawing map={map} links={links} angles={angles} muted={!result.reachable} />
                        <TargetMark map={map} point={target} reached={result.reachable} />
                    </>
                )}
            </Plane>
            <div className="grid gap-4">
                <div role="group" aria-label={t("arm.elbow")} className="border-gm-line inline-flex w-fit max-w-full rounded-[1.5rem] border-2 p-0.5">
                    {(["up", "down"] as const).map(option => (
                        <button
                            key={option}
                            type="button"
                            aria-pressed={elbow === option}
                            onClick={() => setElbow(option)}
                            className={`focus-visible:outline-gm-cyan min-h-10 cursor-pointer rounded-[1.25rem] px-3.5 py-1 text-sm leading-tight font-bold focus-visible:outline-2 ${elbow === option ? "bg-gm-cyan text-gm-void" : "text-gm-ink-soft hover:text-gm-ink"}`}>
                            {t(option === "up" ? "arm.elbowUp" : "arm.elbowDown")}
                        </button>
                    ))}
                </div>
                {three && <Slider label={t("arm.toolHeading")} value={heading} min={-180} max={180} step={5} onChange={setHeading} format={v => `${v}°`} language={language} />}
                <Slider label={t("arm.targetX")} value={target[0]} min={-4} max={4} step={0.05} onChange={x => setTarget([x, target[1]])} language={language} />
                <Slider label={t("arm.targetY")} value={target[1]} min={-4} max={4} step={0.05} onChange={y => setTarget([target[0], y])} language={language} />
                {result.reachable ? (
                    <Readout items={angles.map((a, i) => ({ label: `θ${i + 1}`, value: `${fmt(a, 4)}°`, tone: "text-gm-cyan" }))} />
                ) : (
                    <p className="text-gm-coral font-semibold" role="status">
                        {t("arm.unreachable")}
                    </p>
                )}
                <p className="text-gm-ink-dim text-sm">{t("arm.dragHint")}</p>
            </div>
        </div>
    );
}

function DriveDemo() {
    const { t, language } = useI18n();
    const fmt = useFmt();
    const [left, setLeft] = useState(0.3);
    const [right, setRight] = useState(0.5);
    const [time, setTime] = useState(4);
    const wheelBase = 0.3;
    const path = useMemo(() => simulateDrive({ x: 0, y: 0, theta: 0 }, wheelBase, [{ left, right, time }]), [left, right, time]);
    const end = path[path.length - 1]!;
    const omega = ((right - left) / wheelBase) * (180 / Math.PI);
    return (
        <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr] lg:items-start">
            <Plane view={{ xMin: -2.5, xMax: 3, yMin: -2.5, yMax: 3 }} grid={0.5} labelEvery={2} language={language} label={t("drive.planeLabel")}>
                {map => (
                    <>
                        <PathLine map={map} path={path} />
                        <DriveRobot map={map} pose={end} size={0.36} />
                    </>
                )}
            </Plane>
            <div className="grid gap-4">
                <Slider label={t("drive.left")} value={left} min={-0.5} max={0.5} step={0.05} onChange={setLeft} format={v => `${fmt(v)} m/s`} language={language} />
                <Slider label={t("drive.right")} value={right} min={-0.5} max={0.5} step={0.05} onChange={setRight} format={v => `${fmt(v)} m/s`} language={language} />
                <Slider label={t("drive.time")} value={time} min={0.5} max={12} step={0.5} onChange={setTime} format={v => `${fmt(v)} s`} language={language} />
                <Readout
                    items={[
                        { label: "v", value: `${fmt((left + right) / 2)} m/s` },
                        { label: "ω", value: `${fmt(omega)} °/s` },
                        { label: t("drive.end"), value: `(${formatPair(end.x, end.y, language, 3)})`, tone: "text-gm-cyan" },
                        { label: t("drive.endHeading"), value: `${fmt(end.theta)}°` },
                    ]}
                />
            </div>
        </div>
    );
}

function PidDemo() {
    const { t, language } = useI18n();
    const [gains, setGains] = useState<Gains>({ kp: 20, ki: 0, kd: 2 });
    const [load, setLoad] = useState(false);
    const plant = { mass: 1, friction: 0.5, load: load ? 5 : 0, maxForce: 20 };
    const run = useMemo(() => simulatePid(plant, gains, 1, 6), [gains, load]); // eslint-disable-line react-hooks/exhaustive-deps
    const metrics = pidMetrics(run);
    return (
        <div className="grid gap-4">
            <PidCharts run={run} />
            <div className="grid gap-4 sm:grid-cols-3">
                {(["kp", "ki", "kd"] as const).map(term => (
                    <Slider key={term} label={t(`pid.${term}`)} value={gains[term]} {...GAIN_RANGES[term]} onChange={v => setGains(g => ({ ...g, [term]: v }))} language={language} />
                ))}
            </div>
            <label className="text-gm-ink-soft flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold">
                <input type="checkbox" checked={load} onChange={event => setLoad(event.target.checked)} className="accent-gm-cyan h-5 w-5 shrink-0" />
                {t("pid.loadToggle")}
            </label>
            <Readout items={pidReadout(metrics, t, language)} />
        </div>
    );
}

function FilterDemo() {
    const { t, language } = useI18n();
    const fmt = useFmt();
    const [alpha, setAlpha] = useState(0.9);
    const signals = useMemo(() => imuSignals(DEFAULT_IMU), []);
    const estimate = useMemo(() => complementaryFilter(signals, alpha), [signals, alpha]);
    const metrics = filterMetrics(signals, estimate);
    return (
        <div className="grid gap-4">
            <FilterChart imu={DEFAULT_IMU} estimate={estimate} />
            <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
                <Slider label="α" value={alpha} min={0} max={1} step={0.005} onChange={setAlpha} format={v => fmt(v)} language={language} />
                <Readout
                    items={[
                        { label: t("filter.rms"), value: `${fmt(metrics.rms)}°` },
                        { label: t("filter.drift"), value: `${fmt(metrics.drift)}°` },
                    ]}
                />
            </div>
        </div>
    );
}

export const DEMOS: Record<DemoId, () => React.ReactNode> = {
    ohm: OhmDemo,
    divider: DividerDemo,
    led: LedDemo,
    pwm: PwmDemo,
    rc: RcDemo,
    hbridge: BridgeDemo,
    adc: AdcDemo,
    "unit-circle": UnitCircleDemo,
    frame: FrameDemo,
    "arm-fk": ArmFkDemo,
    "arm-ik": () => <ArmIkDemo />,
    "arm-3": () => <ArmIkDemo three />,
    diffdrive: DriveDemo,
    pid: PidDemo,
    filter: FilterDemo,
};

/** A live widget inside a lesson, with a "try it" label and an optional caption. */
export function Demo({ demo, caption }: { demo: DemoId; caption?: Localized }) {
    const { t, pick } = useI18n();
    const Widget = DEMOS[demo];
    return (
        <figure className="border-gm-cyan-edge bg-gm-void/40 grid gap-3 rounded-[1rem] border-2 border-dashed p-4">
            <p className="text-gm-cyan text-xs font-bold tracking-wider uppercase">{t("demo.tryIt")}</p>
            <Widget />
            {caption && (
                <figcaption className="text-gm-ink-soft text-sm leading-relaxed">
                    <RichText text={pick(caption)} />
                </figcaption>
            )}
        </figure>
    );
}
