"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useGameContext } from "~/contexts/GameContext";
import {
    normalizeCommandLine,
    parseCommand,
    splitChainedCommands,
    splitCommandRespectingQuotes,
} from "~/commands/base/CommandParser";
import {
    OPEN_MERGETOOL_MARKER,
    currentMergetoolPath,
    mergetoolAborted,
    mergetoolResolved,
} from "~/commands/git/MergetoolCommand";
import { OPEN_EDITOR_MARKER } from "~/commands/git/RebaseCommand";
import type { PatchSession } from "~/models/GitRepository";
import { didCommandFail } from "~/models/commandOutcome";
import { takeSnapshot } from "~/lib/graph/snapshot";
import { keepsUnseenChange } from "~/lib/graph/steps";
import type { GraphStep } from "~/lib/graph/types";
import { OPEN_PATCH_MARKER, type PatchAnswer } from "~/models/git/patch";
import { resolvePath } from "~/lib/utils";
import { recordSolved } from "~/github/progress";
import { LessonSession, type Lesson, type LessonUpdate } from "~/github/session";
import type { GameContextProps } from "~/types";
import { useGhT } from "./useGhT";

/** Lines a command prints only to steer the page (open the editor, the hunk picker); never shown. */
const isUiMarker = (line: string) =>
    line.startsWith(OPEN_EDITOR_MARKER) || line.startsWith(OPEN_MERGETOOL_MARKER) || line === OPEN_PATCH_MARKER;

interface EditorFile {
    open: boolean;
    name: string;
    content: string;
    mergetool?: boolean;
}

const CLOSED_EDITOR: EditorFile = { open: false, name: "", content: "" };

/**
 * The page side of a lesson: owns the session and builds the game context the real terminal,
 * editor, commit dialog and graph run against.
 */
export function useLesson(lesson: Lesson) {
    const outer = useGameContext();
    const { tg, text } = useGhT();
    const { progressManager } = outer;
    // The session outlives a language switch, so it reads the translator through a ref.
    const textRef = useRef(text);
    textRef.current = text;
    const tgRef = useRef(tg);
    tgRef.current = tg;

    const create = useCallback(
        () => new LessonSession(lesson, progressManager, value => textRef.current(value)),
        [lesson, progressManager],
    );
    const [session, setSession] = useState(create);
    const [attempt, setAttempt] = useState(0);
    const [terminalOutput, setTerminalOutput] = useState<string[]>(() => [...session.scrollback]);
    const [editor, setEditor] = useState<EditorFile>(CLOSED_EDITOR);
    const [patchSession, setPatchSession] = useState<PatchSession | null>(null);
    const [isCommitDialogOpen, setIsCommitDialogOpen] = useState(false);
    // Bumped after every action so views that read the session directly refresh.
    const [revision, setRevision] = useState(0);
    const [graphStep, setGraphStep] = useState<GraphStep | null>(null);
    const [seenGraphStep, setSeenGraphStep] = useState(0);
    const stepCounter = useRef(0);
    const seenRef = useRef(0);
    seenRef.current = seenGraphStep;
    const markGraphStepSeen = useCallback((id: number) => setSeenGraphStep(seen => Math.max(seen, id)), []);

    const append = useCallback((lines: string[]) => setTerminalOutput(previous => [...previous, ...lines]), []);

    const handleUpdate = useCallback(
        (update: LessonUpdate) => {
            const notices = update.activity.map(
                item => `🔔 ${item.author}: ${textRef.current(item.text).replace(/`/g, "")}`,
            );
            if (notices.length > 0) append(notices);
            if (update.status === "solved") {
                recordSolved(lesson.id);
                append([`✓ ${tgRef.current("gh.ui.solvedTitle")}`]);
            }
            setRevision(r => r + 1);
        },
        [append, lesson.id],
    );

    // "Solved" is announced once, not after every later command.
    const announced = useRef(false);
    const onUpdate = useCallback(
        (update: LessonUpdate) => {
            const status = update.status === "solved" && announced.current ? "playing" : update.status;
            if (update.status === "solved") announced.current = true;
            handleUpdate({ ...update, status });
        },
        [handleUpdate],
    );

    const openFileEditor = useCallback(
        (fileName: string) => {
            const path = resolvePath(fileName, session.commandProcessor.getCurrentDirectory());
            setEditor({ open: true, name: path, content: session.fileSystem.getFileContents(path) ?? "" });
        },
        [session],
    );

    const openMergetoolEditor = useCallback(
        (repoPath: string) => {
            const path = session.gitRepository.toFsPath(repoPath);
            setEditor({
                open: true,
                name: path,
                content: session.fileSystem.getFileContents(path) ?? "",
                mergetool: true,
            });
        },
        [session],
    );

    const runAndShow = useCallback(
        (command: string) => {
            const headBefore = session.gitRepository.getHeadCommitId();
            const before = takeSnapshot(session.gitRepository);
            const { output: raw, update } = session.run(command);
            const editorRequest = raw.find(line => line.startsWith(OPEN_EDITOR_MARKER));
            const mergetoolRequest = raw.find(line => line.startsWith(OPEN_MERGETOOL_MARKER));
            const output = raw.filter(line => !isUiMarker(line));
            append(output);
            if (!editorRequest && !mergetoolRequest && !raw.includes(OPEN_PATCH_MARKER)) {
                stepCounter.current += 1;
                const next: GraphStep = {
                    command,
                    before,
                    failed: didCommandFail(output, command),
                    id: stepCounter.current,
                    after: takeSnapshot(session.gitRepository),
                };
                setGraphStep(shown => (keepsUnseenChange(shown, next, seenRef.current) ? shown : next));
            }
            if (editorRequest) openFileEditor(editorRequest.substring(OPEN_EDITOR_MARKER.length));
            if (mergetoolRequest) openMergetoolEditor(mergetoolRequest.substring(OPEN_MERGETOOL_MARKER.length));
            if (raw.includes(OPEN_PATCH_MARKER)) setPatchSession(session.gitRepository.getPatchSession());
            if (
                parseCommand(command).command === "git commit" &&
                output.length === 0 &&
                session.gitRepository.getHeadCommitId() === headBefore
            ) {
                setIsCommitDialogOpen(true);
            }
            onUpdate(update);
        },
        [append, onUpdate, openFileEditor, openMergetoolEditor, session],
    );

    const handleCommand = useCallback(
        (typed: string) => {
            if (!typed.trim()) return;
            const command = normalizeCommandLine(typed).trim();
            if (command === "clear") {
                setTerminalOutput([]);
                return;
            }
            append([`$ ${typed}`]);
            if (command === "next") {
                append([tgRef.current("gh.ui.noNext")]);
                return;
            }
            if (command.startsWith("nano ")) {
                const fileName = splitCommandRespectingQuotes(command)[1];
                if (fileName) {
                    append([`Opening ${fileName} in editor...`]);
                    openFileEditor(fileName);
                    return;
                }
            }
            runAndShow(command);
        },
        [append, openFileEditor, runAndShow],
    );

    const handleCommandLine = useCallback(
        (line: string) => {
            for (const part of splitChainedCommands(line)) handleCommand(part);
        },
        [handleCommand],
    );

    const handleFileEdit = useCallback(
        (path: string, content: string) => {
            const fullPath = resolvePath(path, session.commandProcessor.getCurrentDirectory());
            session.fileSystem.writeFile(fullPath, content);
            append([tgRef.current("terminal.fileSaved").replace("{path}", path)]);
            const followUp = session.gitRepository.takeEditorFollowUp(fullPath);
            if (followUp) runAndShow(followUp);
            onUpdate(session.afterEdit());
        },
        [append, onUpdate, runAndShow, session],
    );

    const mergetoolPathFor = useCallback(
        (fileName: string) => {
            const path = currentMergetoolPath(session.gitRepository);
            return path !== null && session.gitRepository.toFsPath(path) === fileName ? path : null;
        },
        [session],
    );

    const resolveMergetoolFile = useCallback(
        (fileName: string, content: string) => {
            if (mergetoolPathFor(fileName) === null) return;
            session.fileSystem.writeFile(fileName, content);
            const lines = mergetoolResolved(session.gitRepository);
            const next = lines.find(line => line.startsWith(OPEN_MERGETOOL_MARKER));
            append(lines.filter(line => !isUiMarker(line)));
            if (next) openMergetoolEditor(next.substring(OPEN_MERGETOOL_MARKER.length));
            onUpdate(session.afterEdit());
        },
        [append, mergetoolPathFor, onUpdate, openMergetoolEditor, session],
    );

    const abortMergetool = useCallback(
        (fileName: string) => {
            if (mergetoolPathFor(fileName) === null) return;
            const lines = mergetoolAborted(session.gitRepository);
            if (lines.length > 0) append(lines);
        },
        [append, mergetoolPathFor, session],
    );

    const finishPatchSession = useCallback(
        (answers: PatchAnswer[]) => {
            const pending = patchSession;
            setPatchSession(null);
            if (!pending || session.gitRepository.getPatchSession() !== pending) return;
            const { transcript, applied } = session.gitRepository.finishPatchSession(answers);
            append(transcript);
            if (applied) onUpdate(session.afterEdit());
        },
        [append, onUpdate, patchSession, session],
    );

    const handleCommit = useCallback(
        (message: string) => {
            const escaped = message.replace(/[\\"$`]/g, char => `\\${char}`);
            setIsCommitDialogOpen(false);
            runAndShow(`git commit -m "${escaped}"`);
        },
        [runAndShow],
    );

    const takeHint = useCallback(() => {
        session.hint();
        setRevision(r => r + 1);
    }, [session]);

    const restart = useCallback(() => {
        const fresh = create();
        announced.current = false;
        setSession(fresh);
        setAttempt(a => a + 1);
        setTerminalOutput([...fresh.scrollback]);
        setEditor(CLOSED_EDITOR);
        setPatchSession(null);
        setIsCommitDialogOpen(false);
        setGraphStep(null);
    }, [create]);

    // Every visit is noted the moment it is solved, also when the page is left straight after.
    useEffect(() => {
        if (session.status === "solved") recordSolved(lesson.id);
    }, [lesson.id, revision, session]);

    const getEditableFiles = useCallback(() => {
        const files: { name: string; path: string }[] = [];
        const walk = (path: string) => {
            for (const [name, item] of Object.entries(session.fileSystem.getDirectoryContents(path) ?? {})) {
                if (name === ".git") continue;
                const full = path === "/" ? `/${name}` : `${path}/${name}`;
                if (item.type === "directory") walk(full);
                else files.push({ name, path: full });
            }
        };
        walk("/");
        return files.sort((a, b) => a.path.localeCompare(b.path));
        // `revision` changes after every action, which is when the files can have changed.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [session, revision]);

    const noop = useCallback(() => undefined, []);

    /**
     * The game as the terminal, editor, commit dialog and graph see it inside a lesson. Spelled out
     * field by field, with no spread of the real game, so nothing typed here can complete one of the
     * player's levels or pay coins (the same rule as the colleague simulation).
     */
    const context = useMemo(
        () =>
            ({
                fileSystem: session.fileSystem,
                gitRepository: session.gitRepository,
                commandProcessor: session.commandProcessor,
                levelManager: outer.levelManager,
                progressManager,

                currentStage: `github-${lesson.id}`,
                currentLevel: attempt + 1,
                isLevelCompleted: false,
                terminalOutput,
                isFileEditorOpen: editor.open,
                isAdvancedMode: outer.isAdvancedMode,
                isVisualMode: false,
                shouldShowStoryDialog: false,
                currentDifficulty: outer.currentDifficulty,
                currentFile: { name: editor.name, content: editor.content },
                isCommitDialogOpen,
                patchSession,
                graphStep,
                seenGraphStep,

                handleCommand,
                handleCommandLine,
                markGraphStepSeen,
                handleNextLevel: () => null,
                handleFileEdit,
                resetCurrentLevel: restart,
                resetAllProgress: noop,
                resetTerminalForPlayground: noop,
                resetTerminalForLevel: noop,
                openFileEditor,
                openCommitDialog: () => setIsCommitDialogOpen(true),
                setIsFileEditorOpen: (open: boolean) => setEditor(previous => ({ ...previous, open })),
                toggleAdvancedMode: noop,
                setVisualMode: noop,
                getEditableFiles,
                syncURLWithCurrentLevel: noop,
                handleLevelFromUrl: noop,
                setShouldShowStoryDialog: noop,
                setCurrentDifficulty: noop,
                handleCommit,
                closeCommitDialog: () => setIsCommitDialogOpen(false),
                finishPatchSession,
                resolveMergetoolFile,
                abortMergetool,

                debugGiveMoney: noop,
                debugUnlockAllLevels: noop,
                debugLockAllLevels: noop,
                debugCompleteCurrentLevel: noop,
            }) satisfies GameContextProps,
        [
            session,
            outer.levelManager,
            outer.isAdvancedMode,
            outer.currentDifficulty,
            progressManager,
            lesson.id,
            attempt,
            terminalOutput,
            editor,
            isCommitDialogOpen,
            patchSession,
            graphStep,
            seenGraphStep,
            handleCommand,
            handleCommandLine,
            markGraphStepSeen,
            handleFileEdit,
            restart,
            noop,
            openFileEditor,
            getEditableFiles,
            handleCommit,
            finishPatchSession,
            resolveMergetoolFile,
            abortMergetool,
        ],
    );

    return {
        session,
        attempt,
        context,
        revision,
        editor,
        takeHint,
        restart,
        openFileEditor,
        closeEditor: () => setEditor(previous => ({ ...previous, open: false })),
    };
}
