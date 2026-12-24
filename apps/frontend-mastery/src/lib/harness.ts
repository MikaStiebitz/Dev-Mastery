import type { Localized } from "@mastery/i18n/text";

import type { Engine, Files, Task } from "~/content/types";

import { DEFAULT_PREVIEW_WIDTH } from "~/content/types";
import { gradeTasks, runChecks, type TaskResult } from "./grade";
import { buildDocument, SANDBOX_ATTRIBUTE } from "./sandbox";
import { matchPercent, rasterise } from "./scene";

/**
 * The same code path as the page, packaged for the content tests: they bundle this file, load it into a
 * real Chrome and call it for every level's starter, solution and wrong answers.
 */

async function mount(
    engine: Engine,
    files: Files,
    width: number,
): Promise<{ frame: HTMLIFrameElement; error: Localized | null }> {
    const { srcdoc, error } = await buildDocument(engine, files);
    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", SANDBOX_ATTRIBUTE);
    frame.style.cssText = `width:${width}px;height:600px;border:0;display:block`;
    document.body.append(frame);
    await new Promise<void>(resolve => {
        frame.addEventListener("load", () => resolve(), { once: true });
        frame.srcdoc = srcdoc;
    });
    return { frame, error };
}

/** The grader itself, for the tests that look at what it does to a frame. */
export { runChecks };

export interface GradeOutcome {
    error: Localized | null;
    tasks: TaskResult[];
}

export async function gradeLevel(
    engine: Engine,
    files: Files,
    tasks: readonly Task[],
    width = DEFAULT_PREVIEW_WIDTH,
): Promise<GradeOutcome> {
    const { frame, error } = await mount(engine, files, width);
    try {
        return { error, tasks: gradeTasks(frame, tasks, { width }) };
    } finally {
        frame.remove();
    }
}

export async function battleMatch(target: Files, attempt: Files): Promise<number | null> {
    const [a, b] = await Promise.all([rasterise(target), rasterise(attempt)]);
    return a && b ? matchPercent(a, b) : null;
}
