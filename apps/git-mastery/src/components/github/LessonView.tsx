"use client";

import Link from "next/link";
import { useRef, useState, type KeyboardEvent } from "react";
import dynamic from "next/dynamic";
import {
    ArrowLeft,
    ArrowRight,
    Check,
    Circle,
    FolderOpen,
    Github,
    GitGraph as GitGraphIcon,
    Lightbulb,
    ListTodo,
    RotateCcw,
    TriangleAlert,
} from "lucide-react";
import { ProBadge } from "@mastery/account/Pro";
import { useAiLevel } from "@mastery/account/aiContext";
import { AskTutorButton } from "@mastery/account/AiTrial";

import { CommitDialog } from "~/components/CommitDialog";
import { FileEditor } from "~/components/FileEditor";
import { LevelVisualizer } from "~/components/LevelVisualizer";
import { PatchDialog } from "~/components/PatchDialog";
import { CASE_CARD_HEIGHT, CASE_GRID, CASE_TERMINAL_HEIGHT } from "~/components/simulation/CaseFrame";
import { ChatText } from "~/components/simulation/ChatText";
import { FileList } from "~/components/simulation/FileList";
import { Button } from "~/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "~/components/ui/dialog";
import { TerminalSkeleton } from "~/components/ui/TerminalSkeleton";
import { GameContextOverride } from "~/contexts/GameContext";
import { getNextLesson, LESSONS } from "~/github/lessons";
import type { Lesson } from "~/github/session";
import { cn } from "~/lib/utils";
import { RepoPanel } from "./RepoPanel";
import { useGhT } from "./useGhT";
import { useLesson } from "./useLesson";

const Terminal = dynamic(() => import("~/components/Terminal").then(mod => ({ default: mod.Terminal })), {
    ssr: false,
    loading: () => <TerminalSkeleton className="h-full" />,
});

type Panel = "task" | "github" | "files" | "graph";
const PANELS: { id: Panel; icon: typeof ListTodo; labelKey: string }[] = [
    { id: "task", icon: ListTodo, labelKey: "gh.ui.tab.task" },
    { id: "github", icon: Github, labelKey: "GitHub" },
    { id: "files", icon: FolderOpen, labelKey: "gh.ui.tab.files" },
    { id: "graph", icon: GitGraphIcon, labelKey: "gh.ui.tab.graph" },
];

const Code = ({ children }: { children: string }) => (
    <pre
        dir="ltr"
        className="bg-gm-void text-gm-ink-soft overflow-x-auto rounded-lg p-2.5 [font-family:var(--font-code)] text-xs leading-relaxed">
        {children}
    </pre>
);

/**
 * One lesson: the terminal on one side, and on the other the task, the simulated GitHub page, the
 * files and the commit graph. Client-only, because the repository is built in the browser.
 */
export function LessonView({ lesson }: { lesson: Lesson }) {
    const { tg, language } = useGhT();
    const play = useLesson(lesson);
    const { session } = play;
    const [panel, setPanel] = useState<Panel>("task");
    const [confirmRestart, setConfirmRestart] = useState(false);
    const tabRefs = useRef<Partial<Record<Panel, HTMLButtonElement | null>>>({});
    useAiLevel({ id: `github:${lesson.id}`, title: tg(`gh.${lesson.id}.title`) });

    const index = LESSONS.findIndex(l => l.id === lesson.id);
    const next = getNextLesson(lesson.id);
    const goals = session.goals();
    const status = session.status;
    const workingTree = session.gitRepository.getWorkingTreeStatus();

    const restart = () => {
        setConfirmRestart(false);
        setPanel("task");
        play.restart();
    };

    const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
        const current = PANELS.findIndex(p => p.id === panel);
        let target: number | null = null;
        if (event.key === "ArrowRight") target = current + 1;
        else if (event.key === "ArrowLeft") target = current - 1;
        else if (event.key === "Home") target = 0;
        else if (event.key === "End") target = PANELS.length - 1;
        if (target === null) return;
        event.preventDefault();
        const id = PANELS[(target + PANELS.length) % PANELS.length]!.id;
        setPanel(id);
        tabRefs.current[id]?.focus();
    };

    const key = (suffix: string) => `gh.${lesson.id}.${suffix}`;

    return (
        <GameContextOverride value={play.context}>
            <div role="status" className="sr-only">
                {goals
                    .filter(g => g.done)
                    .map(g => `${tg("gh.ui.goalDone")}: ${tg(key(`goal.${g.id}`)).replace(/`/g, "")}. `)}
            </div>

            <div className="container mx-auto p-3 sm:p-4">
                <header className="mb-3 flex items-center gap-3 sm:mb-4">
                    <Link
                        href="/github"
                        aria-label={tg("gh.ui.allLessons")}
                        title={tg("gh.ui.allLessons")}
                        className="border-gm-line bg-gm-night text-gm-ink-soft hover:border-gm-grape-hi hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[0.85rem] border-2 transition-colors focus-visible:outline-3 focus-visible:outline-offset-2">
                        <ArrowLeft className="h-5 w-5 rtl:rotate-180" aria-hidden="true" />
                    </Link>
                    <div className="min-w-0">
                        <p className="text-gm-ink-dim flex items-center gap-2 text-xs">
                            <span className="truncate">
                                {tg("gh.ui.title")} ·{" "}
                                {tg("gh.ui.lessonOf", { n: String(index + 1), total: String(LESSONS.length) })}
                            </span>
                            {!lesson.free && <ProBadge />}
                        </p>
                        <h1 className="font-display text-gm-ink text-lg text-balance sm:text-2xl">
                            {tg(key("title"))}
                        </h1>
                        <AskTutorButton
                            language={language}
                            className="mt-1 h-auto max-w-full text-start whitespace-normal"
                        />
                    </div>
                </header>

                <div className={CASE_GRID}>
                    <section
                        className={cn(
                            "gm-panel order-1 flex min-w-0 flex-col gap-2.5 overflow-hidden p-3 sm:p-4 lg:order-2",
                            CASE_CARD_HEIGHT,
                        )}>
                        <div role="tablist" aria-label={tg(key("title"))} className="gm-inset flex shrink-0 gap-1 p-1">
                            {PANELS.map(({ id, icon: Icon, labelKey }) => (
                                <button
                                    key={id}
                                    ref={element => {
                                        tabRefs.current[id] = element;
                                    }}
                                    type="button"
                                    role="tab"
                                    id={`gh-tab-${id}`}
                                    aria-selected={panel === id}
                                    aria-controls="gh-panel"
                                    tabIndex={panel === id ? 0 : -1}
                                    onClick={() => setPanel(id)}
                                    onKeyDown={onTabKeyDown}
                                    className={cn(
                                        "focus-visible:outline-gm-cyan flex min-h-10 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[0.7rem] px-2 text-sm font-semibold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2",
                                        panel === id
                                            ? "bg-gm-grape text-gm-ink"
                                            : "text-gm-ink-dim hover:bg-gm-deep hover:text-gm-ink",
                                    )}>
                                    <Icon className="h-4 w-4 shrink-0 max-[399px]:hidden" aria-hidden="true" />
                                    <span className="truncate">{tg(labelKey)}</span>
                                </button>
                            ))}
                        </div>

                        {status === "solved" && (
                            <div className="border-gm-lime-edge bg-gm-lime/10 shrink-0 space-y-2 rounded-xl border-2 p-3">
                                <p className="text-gm-lime flex items-center gap-2 text-sm font-semibold">
                                    <Check className="h-4 w-4 shrink-0" strokeWidth={3} aria-hidden="true" />
                                    {tg("gh.ui.solvedTitle")}
                                </p>
                                <p className="text-gm-ink-soft text-sm leading-relaxed">
                                    <ChatText text={tg(key("done"))} />
                                </p>
                                <Button size="sm" asChild>
                                    <Link href={next ? `/github/${next.id}` : "/github"}>
                                        {next ? tg("gh.ui.next") : tg("gh.ui.allLessons")}
                                        <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                                    </Link>
                                </Button>
                            </div>
                        )}
                        {status === "failed" && session.failure && (
                            <div
                                role="alert"
                                className="border-gm-coral-edge bg-gm-coral/10 shrink-0 space-y-2 rounded-xl border-2 p-3">
                                <p className="text-gm-coral flex items-center gap-2 text-sm font-semibold">
                                    <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                                    {tg("gh.ui.failedTitle")}
                                </p>
                                <p className="text-gm-ink-soft text-sm leading-relaxed">
                                    <ChatText text={tg(key(`fail.${session.failure}`))} />
                                </p>
                                <Button size="sm" onClick={restart}>
                                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                                    {tg("gh.ui.tryAgain")}
                                </Button>
                            </div>
                        )}

                        <div
                            role="tabpanel"
                            id="gh-panel"
                            aria-labelledby={`gh-tab-${panel}`}
                            className={cn(
                                "gm-scroll min-h-0 flex-1 overflow-y-auto",
                                panel === "graph" && "flex flex-col",
                            )}>
                            {panel === "task" && (
                                <div className="space-y-4 pe-1">
                                    <p className="text-gm-ink leading-relaxed">
                                        <ChatText text={tg(key("story"))} />
                                    </p>
                                    <section aria-label={tg("gh.ui.goals")} className="space-y-1.5">
                                        <h2 className="text-gm-ink text-sm font-semibold">{tg("gh.ui.goals")}</h2>
                                        <ul className="space-y-1.5">
                                            {goals.map(goal => (
                                                <li key={goal.id} className="flex items-start gap-2 text-sm">
                                                    {goal.done ? (
                                                        <Check
                                                            className="text-gm-lime mt-0.5 h-4 w-4 shrink-0"
                                                            strokeWidth={3}
                                                            aria-hidden="true"
                                                        />
                                                    ) : (
                                                        <Circle
                                                            className="text-gm-ink-dim mt-0.5 h-4 w-4 shrink-0"
                                                            aria-hidden="true"
                                                        />
                                                    )}
                                                    <span
                                                        className={goal.done ? "text-gm-ink-dim" : "text-gm-ink-soft"}>
                                                        <ChatText text={tg(key(`goal.${goal.id}`))} />
                                                    </span>
                                                </li>
                                            ))}
                                        </ul>
                                    </section>
                                    <details className="gm-inset p-3">
                                        <summary className="text-gm-ink cursor-pointer text-sm font-semibold">
                                            {tg("gh.ui.learn")}
                                        </summary>
                                        <div className="mt-2 space-y-2">
                                            <p className="text-gm-ink-soft text-sm leading-relaxed">
                                                <ChatText text={tg(key("learn"))} />
                                            </p>
                                            {lesson.example && <Code>{lesson.example}</Code>}
                                        </div>
                                    </details>
                                    {session.hintsShown > 0 && (
                                        <ol className="space-y-3" aria-live="polite">
                                            {lesson.hints.slice(0, session.hintsShown).map(hint => (
                                                <li key={hint.key} className="space-y-1.5">
                                                    <p className="text-gm-ink-soft flex items-start gap-2 text-sm">
                                                        <Lightbulb
                                                            className="text-gm-gold mt-0.5 h-4 w-4 shrink-0"
                                                            aria-hidden="true"
                                                        />
                                                        <span>
                                                            <ChatText text={tg(hint.key)} />
                                                        </span>
                                                    </p>
                                                    {hint.code && <Code>{hint.code}</Code>}
                                                </li>
                                            ))}
                                        </ol>
                                    )}
                                    {status === "playing" && session.hintsShown < lesson.hints.length && (
                                        <Button variant="outline" size="sm" onClick={play.takeHint}>
                                            <Lightbulb className="text-gm-gold h-4 w-4" aria-hidden="true" />
                                            {tg(session.hintsShown > 0 ? "gh.ui.hintNext" : "gh.ui.hint")}
                                        </Button>
                                    )}
                                </div>
                            )}
                            {panel === "github" && (
                                <RepoPanel
                                    key={play.attempt}
                                    session={session}
                                    initial={lesson.part === "actions" ? "actions" : "pulls"}
                                />
                            )}
                            {panel === "files" && (
                                <div className="space-y-2">
                                    <p className="text-gm-ink-dim text-sm">
                                        <ChatText text={tg("gh.ui.files.hint")} />
                                    </p>
                                    <FileList
                                        files={play.context.getEditableFiles()}
                                        statusOf={path => workingTree[path.replace(/^\//, "")]}
                                        conflicted={session.gitRepository.getUnmergedPaths()}
                                        onEdit={play.openFileEditor}
                                    />
                                </div>
                            )}
                            {panel === "graph" && (
                                <LevelVisualizer
                                    className="min-h-0 flex-1"
                                    realAuthors
                                    showRemoteRefs
                                    followHead
                                    compactToolbar
                                />
                            )}
                        </div>
                    </section>

                    <div className={cn("order-2 min-w-0 lg:order-1", CASE_TERMINAL_HEIGHT)}>
                        <Terminal
                            key={play.attempt}
                            className="h-full"
                            sessionPath="~/shop"
                            syncCounts="tracking"
                            autoFocus={false}
                            resetLabel={tg("gh.ui.restart")}
                            onResetClick={() => setConfirmRestart(true)}
                        />
                    </div>
                </div>

                <FileEditor
                    isOpen={play.editor.open}
                    onClose={play.closeEditor}
                    fileName={play.editor.name}
                    initialContent={play.editor.content}
                    mergetool={play.editor.mergetool}
                />
                <CommitDialog />
                <PatchDialog />
            </div>

            <Dialog open={confirmRestart} onOpenChange={setConfirmRestart}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{tg("gh.ui.restartTitle")}</DialogTitle>
                        <DialogDescription>{tg("gh.ui.restartBody")}</DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="ghost" onClick={() => setConfirmRestart(false)}>
                            {tg("gh.ui.cancel")}
                        </Button>
                        <Button onClick={restart}>
                            <RotateCcw className="h-4 w-4" aria-hidden="true" />
                            {tg("gh.ui.restart")}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </GameContextOverride>
    );
}
