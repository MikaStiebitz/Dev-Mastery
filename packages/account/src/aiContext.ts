"use client";

import { withoutMarks } from "@mastery/i18n/bidi";
import { useEffect, useSyncExternalStore } from "react";

import type { AiPageContext } from "./ai";
import { describeLearner, type AiLearnerSource } from "./aiLearner";

/**
 * What the AI tutor knows about the page it is opened on.
 *
 * Every app is built differently (a terminal, a SQL editor, a quiz, a graph), so instead of each app
 * describing its levels to the tutor, the tutor reads the page the way the learner sees it: the
 * visible text of the main area, and separately whatever the learner has typed (inputs, text areas,
 * code editors). Hidden things stay out (a closed "show solution" panel is not read), and so does
 * anything marked `data-ai-ignore`. An app adds what the page alone does not say with `useAiLevel`
 * (that this is a level, and its title), and turns the tutor off where it must not help with
 * `useAiOff` (a final exam). Exam paths are off without asking.
 */

export interface AiLevelInfo {
    /** The level's id in the app, e.g. "branches-3". */
    id: string;
    /** Its title in the current language. */
    title: string;
}

interface State {
    level: AiLevelInfo | null;
    off: number;
    learner: AiLearnerSource | null;
}

let state: State = { level: null, off: 0, learner: null };
const listeners = new Set<() => void>();

function set(next: Partial<State>): void {
    state = { ...state, ...next };
    for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

const SERVER_STATE: State = { level: null, off: 0, learner: null };

/** For the assistant: the level registered right now, and whether the tutor is turned off. */
export function useAiPageState(): State {
    return useSyncExternalStore(
        subscribe,
        () => state,
        () => SERVER_STATE,
    );
}

/** Tell the tutor which level this page is, for as long as the calling component is mounted. */
export function useAiLevel(info: AiLevelInfo | null): void {
    const id = info?.id ?? null;
    const title = info?.title ?? "";
    useEffect(() => {
        if (id === null) return;
        set({ level: { id, title } });
        return () => {
            if (state.level?.id === id) set({ level: null });
        };
    }, [id, title]);
}

/**
 * Tell the tutor about the learner's progress in this app (see `aiLearner.ts`), for as long as the
 * calling component is mounted. An app calls it once, where it mounts the assistant.
 */
export function useAiLearner(source: AiLearnerSource | null): void {
    useEffect(() => {
        if (!source) return;
        set({ learner: source });
        return () => {
            if (state.learner === source) set({ learner: null });
        };
    }, [source]);
}

/** Turn the tutor off while the calling component is mounted (an exam, a test without help). */
export function useAiOff(active = true): void {
    useEffect(() => {
        if (!active) return;
        set({ off: state.off + 1 });
        return () => set({ off: Math.max(state.off - 1, 0) });
    }, [active]);
}

/**
 * Paths where help would be cheating, in every app: the final exams, and the arcade, whose scores go
 * on a leaderboard.
 */
export function isExamPath(pathname: string): boolean {
    return /(^|\/)(exams?|arcade)(\/|$)/.test(pathname);
}

/** Paths that are levels in some app, for apps that have not registered their level. */
export function looksLikeLevelPath(pathname: string): boolean {
    return /(^|\/)levels?\//.test(pathname);
}

const SKIP = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "SVG", "CANVAS", "IFRAME", "TEMPLATE"]);
const BLOCK =
    /^(P|DIV|SECTION|ARTICLE|LI|UL|OL|H[1-6]|PRE|TR|TABLE|BR|HEADER|FOOTER|ASIDE|BLOCKQUOTE|FIGURE|DETAILS|SUMMARY|LABEL|FORM|DD|DT)$/;

function visible(element: Element): boolean {
    const withCheck = element as Element & { checkVisibility?: (options?: object) => boolean };
    if (typeof withCheck.checkVisibility === "function") {
        return withCheck.checkVisibility({ visibilityProperty: true, opacityProperty: false });
    }
    const style = window.getComputedStyle(element);
    return style.display !== "none" && style.visibility !== "hidden";
}

function fieldLabel(field: HTMLElement): string {
    const aria = field.getAttribute("aria-label");
    if (aria) return aria;
    const id = field.id;
    if (id) {
        const label = document.querySelector(`label[for="${CSS.escape(id)}"]`);
        if (label?.textContent) return label.textContent.trim();
    }
    return field.getAttribute("placeholder") ?? field.getAttribute("name") ?? "";
}

function isAnnouncement(element: Element): boolean {
    const role = element.getAttribute("role");
    if (role === "alert" || role === "status") return true;
    if (element.hasAttribute("data-ai-feedback")) return true;
    const live = element.getAttribute("aria-live");
    return live === "polite" || live === "assertive";
}

const tidy = (text: string) =>
    withoutMarks(text)
        .replace(/[ \t\u00a0]+/g, " ")
        .replace(/ *\n */g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();

/**
 * Read the page: its visible text, and what the learner typed. `root` defaults to the element marked
 * `data-ai-context`, else `<main>`, else the body.
 */
export function readPage(root?: Element | null): { text: string; attempt: string; feedback: string } {
    if (typeof document === "undefined") return { text: "", attempt: "", feedback: "" };
    const start =
        root ?? document.querySelector("[data-ai-context]") ?? document.querySelector("main") ?? document.body;
    const text: string[] = [];
    const typed: string[] = [];
    const feedback: string[] = [];

    const walk = (node: Node) => {
        if (node.nodeType === Node.TEXT_NODE) {
            text.push(node.textContent ?? "");
            return;
        }
        if (node.nodeType !== Node.ELEMENT_NODE) return;
        const element = node as HTMLElement;
        if (SKIP.has(element.tagName) || element.hasAttribute("data-ai-ignore")) return;
        if (element.getAttribute("aria-hidden") === "true" || !visible(element)) return;

        if (element instanceof HTMLTextAreaElement || element instanceof HTMLInputElement) {
            const type = element instanceof HTMLInputElement ? element.type : "textarea";
            if (["password", "hidden", "file", "submit", "button", "reset", "image"].includes(type)) return;
            if (type === "checkbox" || type === "radio") {
                if (element instanceof HTMLInputElement && element.checked)
                    typed.push(`[x] ${fieldLabel(element)}`.trim());
                return;
            }
            if (element.value.trim()) {
                const label = fieldLabel(element);
                typed.push(label ? `${label}: ${element.value}` : element.value);
            }
            return;
        }
        if (element instanceof HTMLSelectElement) {
            const chosen = element.selectedOptions[0]?.textContent?.trim();
            if (chosen) typed.push(`${fieldLabel(element) || "choice"}: ${chosen}`);
            return;
        }
        // A code editor (CodeMirror and friends): what is in it is the learner's, not the page's.
        const editable = element.getAttribute("contenteditable");
        if (editable === "true" || editable === "" || editable === "plaintext-only") {
            const value = (element.innerText ?? element.textContent ?? "").trim();
            if (value) typed.push(value);
            return;
        }

        const block = BLOCK.test(element.tagName);
        if (block) text.push("\n");
        const from = text.length;
        for (const child of element.childNodes) walk(child);
        // What the app announces (an error, "not quite", a passed check) is its feedback on the attempt.
        if (isAnnouncement(element)) {
            const said = tidy(text.slice(from).join(""));
            if (said) feedback.push(said);
        }
        if (block) text.push("\n");
    };

    walk(start);
    return {
        text: tidy(text.join("")).slice(0, 6000),
        attempt: tidy(typed.join("\n")).slice(0, 2000),
        // The newest announcements matter most; they are at the end.
        feedback: tidy(feedback.join("\n")).slice(-600),
    };
}

/** The whole context for a request, from the page as it is right now. */
export function pageContext(level: AiLevelInfo | null, learner: AiLearnerSource | null = null): AiPageContext {
    if (typeof window === "undefined") return { title: "", url: "", text: "", attempt: "", level: false };
    const { text, attempt, feedback } = readPage();
    const path = window.location.pathname;
    const where = learner ? withoutMarks(describeLearner(learner, path, window.location.search).location) : "";
    return {
        title: withoutMarks(level?.title || document.title),
        url: path,
        text,
        attempt,
        level: level !== null || where !== "" || looksLikeLevelPath(path),
        location: where,
        feedback,
    };
}

/** The learner's progress for a request, or "" when this app tells the tutor none. */
export function learnerProgress(learner: AiLearnerSource | null): string {
    if (!learner || typeof window === "undefined") return "";
    return withoutMarks(describeLearner(learner, window.location.pathname, window.location.search).progress);
}

const OPEN_EVENT = "mastery:open-tutor";

/** Open the tutor's panel from somewhere else on the page (a level's "ask the tutor" button). */
export function openAiTutor(): void {
    window.dispatchEvent(new Event(OPEN_EVENT));
}

export function useAiOpenRequest(open: () => void): void {
    useEffect(() => {
        window.addEventListener(OPEN_EVENT, open);
        return () => window.removeEventListener(OPEN_EVENT, open);
    }, [open]);
}
