"use client";

import { useRef, useState } from "react";

import { Workspace, type Tab } from "~/components/editor/Workspace";
import type { PreviewHandle } from "~/components/editor/Preview";
import { findEntry } from "~/content";
import { DEFAULT_PREVIEW_WIDTH, type Files } from "~/content/types";

/** What a level's code looks like once solved: the solution laid over the starter (as the level's own "show solution"). */
function solved(files: Files, solution: Partial<Files>): Files {
    return { html: solution.html ?? files.html, css: solution.css ?? files.css };
}

/**
 * A live example under a guide's introduction: the solved code of the guide's level in the same editor
 * and preview the level uses. The reader changes it and watches the page react, without being graded;
 * the level itself, with its tasks and checks, is one click away.
 */
export function GuideDemo({ levelId }: { levelId: string }) {
    const entry = findEntry(levelId);
    const preview = useRef<PreviewHandle>(null);
    const level = entry?.type === "lesson" ? entry.level : null;
    const engine = level ? (level.engine ?? (entry?.type === "lesson" ? entry.course.engine : "css")) : "css";
    const [files, setFiles] = useState<Files>(() =>
        level ? solved(level.starter, level.solution) : { html: "", css: "" },
    );
    if (!level || entry?.type !== "lesson") return null;
    const editable: readonly Tab[] = level.editable ?? (engine === "tailwind" ? ["html"] : ["css"]);
    return (
        <section aria-labelledby="demo-title" lang="en" dir="ltr" className="grid gap-3">
            <h2 id="demo-title" className="font-display text-gm-ink text-xl">
                Try it live
            </h2>
            <p className="text-gm-ink-soft max-w-[68ch] text-sm leading-relaxed">
                This is a working example. Change the code and the preview updates as you type.
            </p>
            <Workspace
                engine={engine}
                files={files}
                onFiles={setFiles}
                editable={editable}
                previewWidth={level.previewWidth ?? DEFAULT_PREVIEW_WIDTH}
                responsive={level.responsive}
                previewRef={preview}
            />
        </section>
    );
}
