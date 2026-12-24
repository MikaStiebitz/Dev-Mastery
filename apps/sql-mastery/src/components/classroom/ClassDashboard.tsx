"use client";

import {
    CLASS_LIMITS,
    classRules,
    formatCode,
    HINT_POLICIES,
    type ApiFailure,
    type ClassRules,
    type HintPolicy,
    type TeacherClassDetail,
} from "@mastery/account";
import { ArrowLeft, BarChart3, KeyRound, ListOrdered, Loader2, Settings2, Trash2, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { fromLocalInput, samePlan, sameRules, toLocalInput, type Plan } from "~/lib/classPlan";
import { CLASSROOM_PATH, classroomApi, joinUrl } from "~/lib/classroom";

import { Roster } from "./Roster";
import { ConfirmDialog, CopyButton, ErrorLine, useClassroomAccount } from "./shared";
import { ClassStats } from "./teacher/ClassStats";
import { LevelPlanner } from "./teacher/LevelPlanner";
import { NeedsHelp } from "./teacher/NeedsHelp";

type Tab = "progress" | "stats" | "levels" | "settings";
const TABS: readonly Tab[] = ["progress", "stats", "levels", "settings"];
const TAB_ICONS: Record<Tab, ReactNode> = {
    progress: <Users className="h-4 w-4" aria-hidden="true" />,
    stats: <BarChart3 className="h-4 w-4" aria-hidden="true" />,
    levels: <ListOrdered className="h-4 w-4" aria-hidden="true" />,
    settings: <Settings2 className="h-4 w-4" aria-hidden="true" />,
};

export interface DashboardProps {
    detail: TeacherClassDetail;
    loadedAt: number;
    /** A change made here, already confirmed by the Worker. */
    onChange: (next: TeacherClassDetail) => void;
    onReload: () => void;
}

/**
 * A class as its teacher sees it: the invite, then four tabs. Progress (who is stuck where, and the
 * sheet of every learner), statistics per level, the level plan with its per-level rules, and the
 * settings. Unsaved plan edits are a draft held here, so switching tabs keeps them.
 */
export function ClassDashboard({ detail, loadedAt, onChange, onReload }: DashboardProps) {
    const { t } = useI18n();
    const [tab, setTab] = useState<Tab>("progress");
    const rulesSupported = detail.rules !== undefined;
    const savedRules = classRules(detail);
    const [planDraft, setPlanDraft] = useState<Plan | null>(null);
    const [rulesDraft, setRulesDraft] = useState<ClassRules | null>(null);
    const plan = planDraft ?? detail.levels;
    const rules = rulesDraft ?? savedRules;
    const dirty =
        (planDraft !== null && !samePlan(planDraft, detail.levels)) ||
        (rulesDraft !== null && !sameRules(rulesDraft, savedRules));

    // Leaving the page with an unsaved plan asks first.
    useEffect(() => {
        if (!dirty) return;
        const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener("beforeunload", onBeforeUnload);
        return () => window.removeEventListener("beforeunload", onBeforeUnload);
    }, [dirty]);

    const onTabKey = (event: KeyboardEvent<HTMLDivElement>) => {
        const index = TABS.indexOf(tab);
        const target =
            event.key === "Home"
                ? 0
                : event.key === "End"
                  ? TABS.length - 1
                  : event.key === "ArrowRight"
                    ? (index + 1) % TABS.length
                    : event.key === "ArrowLeft"
                      ? (index - 1 + TABS.length) % TABS.length
                      : undefined;
        if (target === undefined) return;
        event.preventDefault();
        const next = TABS[target]!;
        setTab(next);
        document.getElementById(`class-tab-${next}`)?.focus();
    };

    return (
        <div className="space-y-10">
            <div>
                <Link
                    href={CLASSROOM_PATH}
                    className="text-gm-ink-soft hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex min-h-11 items-center gap-1.5 rounded text-sm font-semibold focus-visible:outline-3 focus-visible:outline-offset-2">
                    <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                    {t("classroom.class.back")}
                </Link>
                <h1 className="font-display text-gm-ink mt-3 text-[clamp(1.9rem,5vw,3rem)] leading-[1.05] [text-wrap:balance] [overflow-wrap:anywhere]">
                    {detail.name}
                </h1>
                {detail.note && (
                    <p className="text-gm-ink-soft mt-3 max-w-[65ch] leading-relaxed whitespace-pre-line" dir="auto">
                        {detail.note}
                    </p>
                )}
            </div>

            <InvitePanel detail={detail} onChange={onChange} />

            <div>
                <div
                    role="tablist"
                    aria-label={t("classTeach.tabs")}
                    onKeyDown={onTabKey}
                    className="border-gm-line gm-scroll -mx-1 flex gap-1 overflow-x-auto border-b-2 px-1">
                    {TABS.map(item => (
                        <button
                            key={item}
                            type="button"
                            role="tab"
                            id={`class-tab-${item}`}
                            aria-selected={tab === item}
                            aria-controls={`class-panel-${item}`}
                            tabIndex={tab === item ? 0 : -1}
                            onClick={() => setTab(item)}
                            className={`focus-visible:outline-gm-cyan -mb-[2px] inline-flex min-h-12 shrink-0 cursor-pointer items-center gap-2 rounded-t-[0.7rem] border-2 px-4 text-sm font-semibold transition-colors duration-150 focus-visible:outline-3 focus-visible:-outline-offset-2 ${
                                tab === item
                                    ? "border-gm-line border-b-gm-void bg-gm-void text-gm-ink"
                                    : "text-gm-ink-dim hover:text-gm-ink border-transparent"
                            }`}>
                            {TAB_ICONS[item]}
                            {t(`classTeach.tab.${item}`)}
                            {item === "levels" && dirty && (
                                <span
                                    className="bg-gm-gold h-2 w-2 rounded-full"
                                    aria-label={t("classTeach.save.unsaved")}
                                />
                            )}
                        </button>
                    ))}
                </div>

                <div className="pt-6">
                    <TabPanel id="progress" active={tab}>
                        <div className="space-y-8">
                            <NeedsHelp detail={detail} loadedAt={loadedAt} />
                            <Roster
                                detail={detail}
                                loadedAt={loadedAt}
                                onReload={onReload}
                                onRemoved={username =>
                                    onChange({
                                        ...detail,
                                        members: detail.members.filter(member => member.username !== username),
                                    })
                                }
                            />
                        </div>
                    </TabPanel>
                    <TabPanel id="stats" active={tab}>
                        <ClassStats detail={detail} loadedAt={loadedAt} />
                    </TabPanel>
                    <TabPanel id="levels" active={tab}>
                        <LevelPlanner
                            detail={detail}
                            plan={plan}
                            rules={rules}
                            rulesSupported={rulesSupported}
                            dirty={dirty}
                            onPlan={setPlanDraft}
                            onRules={setRulesDraft}
                            onDiscard={() => {
                                setPlanDraft(null);
                                setRulesDraft(null);
                            }}
                            onSaved={next => {
                                setPlanDraft(null);
                                setRulesDraft(null);
                                onChange(next);
                            }}
                        />
                    </TabPanel>
                    <TabPanel id="settings" active={tab}>
                        <ClassSettings detail={detail} onChange={onChange} rulesSupported={rulesSupported} />
                    </TabPanel>
                </div>
            </div>
        </div>
    );
}

/** Every panel stays mounted, so a half-filled form or a scrolled sheet survives a tab switch. */
function TabPanel({ id, active, children }: { id: Tab; active: Tab; children: ReactNode }) {
    return (
        <div role="tabpanel" id={`class-panel-${id}`} aria-labelledby={`class-tab-${id}`} hidden={active !== id}>
            {children}
        </div>
    );
}

function InvitePanel({ detail, onChange }: Pick<DashboardProps, "detail" | "onChange">) {
    const { t } = useI18n();
    const id = useId();
    const { authed } = useClassroomAccount()!;
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [toggling, setToggling] = useState(false);
    const [failure, setFailure] = useState<ApiFailure | null>(null);
    const link = joinUrl(detail.code);

    const newCode = async (): Promise<ApiFailure | null> => {
        const result = await authed(token => classroomApi.newCode(token, detail.id));
        if (!result.ok) return result;
        onChange({ ...detail, code: result.code });
        return null;
    };

    const toggleJoin = async (joinOpen: boolean) => {
        setToggling(true);
        setFailure(null);
        const result = await authed(token => classroomApi.update(token, detail.id, { joinOpen }));
        setToggling(false);
        if (result.ok) onChange(result.class);
        else setFailure(result);
    };

    return (
        <section aria-labelledby={`${id}-title`} className="gm-panel overflow-hidden">
            <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
                <div className="min-w-0">
                    <h2 id={`${id}-title`} className="font-display text-gm-ink text-xl">
                        {t("classroom.invite.title")}
                    </h2>
                    <p className="text-gm-ink-soft mt-2 max-w-[55ch] text-sm leading-relaxed">
                        {t("classroom.invite.text")}
                    </p>
                    <p className="text-gm-ink-dim mt-4 [font-family:var(--font-code)] text-xs break-all">{link}</p>
                </div>
                <div className="gm-inset flex flex-col items-start gap-1 p-4 lg:min-w-[17rem]">
                    <span className="text-gm-ink-dim [font-family:var(--font-code)] text-xs">
                        {t("classroom.invite.code")}
                    </span>
                    <span
                        className={`[font-family:var(--font-code)] text-[clamp(1.75rem,7vw,2.5rem)] leading-none font-semibold tracking-[0.08em] ${detail.joinOpen ? "text-gm-cyan" : "text-gm-ink-dim line-through"}`}>
                        {formatCode(detail.code)}
                    </span>
                </div>
            </div>
            <div className="border-gm-line bg-gm-deep/40 flex flex-wrap items-center gap-3 border-t-2 px-5 py-4 sm:px-6">
                <CopyButton text={formatCode(detail.code)} label={t("classroom.invite.copyCode")} />
                <CopyButton text={link} label={t("classroom.invite.copyLink")} />
                <button
                    type="button"
                    onClick={() => setConfirmOpen(true)}
                    className="btn-arcade btn-arcade-sm btn-arcade-night">
                    <KeyRound className="h-4 w-4" aria-hidden="true" />
                    {t("classroom.invite.newCode")}
                </button>
                <label className="text-gm-ink flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold sm:ms-auto">
                    <input
                        type="checkbox"
                        role="switch"
                        checked={detail.joinOpen}
                        disabled={toggling}
                        onChange={event => void toggleJoin(event.target.checked)}
                        aria-describedby={detail.joinOpen ? undefined : `${id}-closed`}
                        className="peer sr-only"
                    />
                    <span
                        aria-hidden="true"
                        className="border-gm-line bg-gm-void peer-checked:border-gm-lime-edge peer-checked:bg-gm-lime peer-focus-visible:outline-gm-cyan after:bg-gm-ink-dim peer-checked:after:bg-gm-void relative h-7 w-12 shrink-0 rounded-full border-2 transition-colors duration-150 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 after:absolute after:start-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:transition-transform after:duration-150 peer-checked:after:translate-x-5 motion-reduce:after:transition-none rtl:peer-checked:after:-translate-x-5"
                    />
                    {toggling && (
                        <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                    )}
                    {t("classroom.invite.joinOpen")}
                </label>
            </div>
            {!detail.joinOpen && (
                <p id={`${id}-closed`} className="text-gm-gold border-gm-line border-t-2 px-5 py-3 text-sm sm:px-6">
                    {t("classroom.invite.joinClosedHint")}
                </p>
            )}
            {failure && <ErrorLine failure={failure} className="border-gm-line border-t-2 px-5 py-3 sm:px-6" />}
            <ConfirmDialog
                open={confirmOpen}
                title={t("classroom.invite.newCodeTitle")}
                text={t("classroom.invite.newCodeText")}
                confirmLabel={t("classroom.invite.newCodeConfirm")}
                onConfirm={newCode}
                onClose={() => setConfirmOpen(false)}
            />
        </section>
    );
}

function ClassSettings({
    detail,
    onChange,
    rulesSupported,
}: Pick<DashboardProps, "detail" | "onChange"> & { rulesSupported: boolean }) {
    const { t } = useI18n();
    const id = useId();
    const router = useRouter();
    const { authed } = useClassroomAccount()!;
    const saved0 = classRules(detail);
    const [name, setName] = useState(detail.name);
    const [note, setNote] = useState(detail.note);
    const [due, setDue] = useState(toLocalInput(detail.dueAt));
    const [sequential, setSequential] = useState(detail.sequential ?? false);
    const [hints, setHints] = useState<HintPolicy>(saved0.hints);
    const [builder, setBuilder] = useState(saved0.builder);
    const [busy, setBusy] = useState(false);
    const [saved, setSaved] = useState(false);
    const [failure, setFailure] = useState<ApiFailure | null>(null);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const dueIso = fromLocalInput(due);
    const dueChanged =
        (dueIso === null ? null : Date.parse(dueIso)) !== (detail.dueAt ? Date.parse(detail.dueAt) : null);
    const rulesChanged = rulesSupported && (hints !== saved0.hints || builder !== saved0.builder);
    const changed =
        name !== detail.name ||
        note !== detail.note ||
        dueChanged ||
        sequential !== (detail.sequential ?? false) ||
        rulesChanged;
    const touch = () => setSaved(false);

    const save = async (event: FormEvent) => {
        event.preventDefault();
        setBusy(true);
        setSaved(false);
        setFailure(null);
        const result = await authed(token =>
            classroomApi.update(token, detail.id, {
                name,
                note,
                sequential,
                ...(dueChanged ? { dueAt: dueIso } : {}),
                // The per-level rules belong to the Levels tab: sent back as saved.
                ...(rulesChanged ? { rules: { ...classRules(detail), hints, builder } } : {}),
            }),
        );
        setBusy(false);
        if (!result.ok) {
            setFailure(result);
            return;
        }
        // The Worker cleans what it stores (spaces, invisible characters); show what it kept.
        setName(result.class.name);
        setNote(result.class.note);
        setDue(toLocalInput(result.class.dueAt));
        setSequential(result.class.sequential ?? false);
        setHints(classRules(result.class).hints);
        setBuilder(classRules(result.class).builder);
        setSaved(true);
        onChange(result.class);
    };

    const remove = async (): Promise<ApiFailure | null> => {
        const result = await authed(token => classroomApi.remove(token, detail.id));
        if (!result.ok && result.code !== "class_not_found") return result;
        router.push(CLASSROOM_PATH);
        return null;
    };

    return (
        <section aria-labelledby={`${id}-title`} className="pt-2">
            <h2 id={`${id}-title`} className="font-display text-gm-ink text-xl">
                {t("classroom.settings.title")}
            </h2>
            <form onSubmit={event => void save(event)} className="mt-5 max-w-2xl space-y-5">
                <div className="space-y-2">
                    <label htmlFor={`${id}-name`} className="text-gm-ink block text-sm font-semibold">
                        {t("classroom.create.name")}
                    </label>
                    <input
                        id={`${id}-name`}
                        dir="auto"
                        value={name}
                        onChange={event => {
                            setName(event.target.value);
                            setSaved(false);
                        }}
                        maxLength={CLASS_LIMITS.nameMax * 2}
                        autoComplete="off"
                        className="gm-field h-11"
                    />
                </div>
                <div className="space-y-2">
                    <label htmlFor={`${id}-note`} className="text-gm-ink block text-sm font-semibold">
                        {t("classroom.create.note")}
                    </label>
                    <textarea
                        id={`${id}-note`}
                        dir="auto"
                        value={note}
                        onChange={event => {
                            setNote(event.target.value);
                            setSaved(false);
                        }}
                        rows={3}
                        aria-describedby={`${id}-note-hint`}
                        className="gm-field gm-scroll min-h-24 resize-y"
                    />
                    <p id={`${id}-note-hint`} className="text-gm-ink-dim text-xs">
                        {t("classroom.create.noteHint")}
                    </p>
                </div>

                <fieldset className="border-gm-line space-y-5 border-t-2 pt-5">
                    <legend className="text-gm-ink pe-3 font-semibold">{t("classTeach.settings.play")}</legend>
                    <div className="space-y-2">
                        <label htmlFor={`${id}-due`} className="text-gm-ink block text-sm font-semibold">
                            {t("classTeach.settings.due")}
                        </label>
                        <div className="flex max-w-sm gap-2">
                            <input
                                id={`${id}-due`}
                                type="datetime-local"
                                value={due}
                                onChange={event => {
                                    setDue(event.target.value);
                                    touch();
                                }}
                                aria-describedby={`${id}-due-hint`}
                                className="gm-field h-11 min-w-0 flex-1"
                            />
                            {due && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setDue("");
                                        touch();
                                    }}
                                    className="btn-arcade btn-arcade-sm btn-arcade-night">
                                    {t("classTeach.settings.noDue")}
                                </button>
                            )}
                        </div>
                        <p id={`${id}-due-hint`} className="text-gm-ink-dim text-xs">
                            {t("classTeach.settings.dueHint")}
                        </p>
                    </div>

                    <SwitchRow
                        checked={sequential}
                        onChange={value => {
                            setSequential(value);
                            touch();
                        }}
                        label={t("classTeach.settings.sequential")}
                        hint={t("classTeach.settings.sequentialHint")}
                    />

                    {rulesSupported ? (
                        <>
                            <fieldset className="space-y-2">
                                <legend className="text-gm-ink text-sm font-semibold">
                                    {t("classTeach.settings.hints")}
                                </legend>
                                <div className="grid gap-2 sm:grid-cols-3">
                                    {HINT_POLICIES.map(policy => (
                                        <label
                                            key={policy}
                                            className={`has-[:focus-visible]:outline-gm-cyan flex cursor-pointer flex-col gap-1 rounded-[0.75rem] border-2 p-3 transition-colors duration-150 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 ${
                                                hints === policy ? "border-gm-cyan bg-gm-cyan/5" : "border-gm-line"
                                            }`}>
                                            <span className="flex items-center gap-2">
                                                <input
                                                    type="radio"
                                                    name={`${id}-hints`}
                                                    value={policy}
                                                    checked={hints === policy}
                                                    onChange={() => {
                                                        setHints(policy);
                                                        touch();
                                                    }}
                                                    className="accent-[var(--color-gm-cyan)]"
                                                />
                                                <span className="text-gm-ink text-sm font-semibold">
                                                    {t(`classTeach.hints.${policy}`)}
                                                </span>
                                            </span>
                                            <span className="text-gm-ink-dim text-xs leading-relaxed">
                                                {t(`classTeach.hints.${policy}Hint`)}
                                            </span>
                                        </label>
                                    ))}
                                </div>
                                <p className="text-gm-ink-dim text-xs">{t("classTeach.settings.hintsLevel")}</p>
                            </fieldset>

                            <SwitchRow
                                checked={builder}
                                onChange={value => {
                                    setBuilder(value);
                                    touch();
                                }}
                                label={t("classTeach.settings.builder")}
                                hint={t("classTeach.settings.builderHint")}
                            />
                        </>
                    ) : (
                        <p className="text-gm-gold text-sm">{t("classTeach.settings.outdated")}</p>
                    )}
                    <p className="text-gm-ink-dim text-xs leading-relaxed">{t("classTeach.settings.guide")}</p>
                </fieldset>
                {failure && <ErrorLine failure={failure} />}
                <div className="flex flex-wrap items-center gap-4">
                    <button
                        type="submit"
                        disabled={busy || !changed}
                        className="btn-arcade btn-arcade-sm btn-arcade-cyan">
                        {busy && (
                            <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                        )}
                        {busy ? t("classroom.settings.saving") : t("classroom.settings.save")}
                    </button>
                    <span role="status" className="text-gm-lime text-sm">
                        {saved ? t("classroom.settings.saved") : ""}
                    </span>
                </div>
            </form>

            <button
                type="button"
                onClick={() => setDeleteOpen(true)}
                className="btn-arcade btn-arcade-sm btn-arcade-night mt-10 [--btn-ink:var(--color-gm-coral)]">
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                {t("classroom.settings.delete")}
            </button>
            <ConfirmDialog
                open={deleteOpen}
                title={t("classroom.settings.deleteTitle", { name: detail.name })}
                text={t("classroom.settings.deleteText")}
                confirmLabel={t("classroom.settings.deleteConfirm")}
                danger
                onConfirm={remove}
                onClose={() => setDeleteOpen(false)}
            />
        </section>
    );
}

/** A labelled on/off switch with a hint below, the same look as the invite panel's. */
function SwitchRow({
    checked,
    onChange,
    label,
    hint,
}: {
    checked: boolean;
    onChange: (value: boolean) => void;
    label: string;
    hint: string;
}) {
    const id = useId();
    return (
        <div className="space-y-1">
            <label className="text-gm-ink flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold">
                <input
                    type="checkbox"
                    role="switch"
                    checked={checked}
                    onChange={event => onChange(event.target.checked)}
                    aria-describedby={`${id}-hint`}
                    className="peer sr-only"
                />
                <span
                    aria-hidden="true"
                    className="border-gm-line bg-gm-void peer-checked:border-gm-lime-edge peer-checked:bg-gm-lime peer-focus-visible:outline-gm-cyan after:bg-gm-ink-dim peer-checked:after:bg-gm-void relative h-7 w-12 shrink-0 rounded-full border-2 transition-colors duration-150 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 after:absolute after:start-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:transition-transform after:duration-150 peer-checked:after:translate-x-5 motion-reduce:after:transition-none rtl:peer-checked:after:-translate-x-5"
                />
                {label}
            </label>
            <p id={`${id}-hint`} className="text-gm-ink-dim ps-[3.75rem] text-xs leading-relaxed">
                {hint}
            </p>
        </div>
    );
}
