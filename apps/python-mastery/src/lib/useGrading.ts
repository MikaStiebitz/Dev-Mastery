"use client";

import { gradeSubmission, type Gradable, type GradeOutcome, type RunOutcome, type RunRequest } from "@mastery/python-engine";
import { useCallback, useRef, useState } from "react";

import { run } from "~/lib/engine";

/** The reference solution's answers, kept for the page's lifetime: grading again costs only the learner's runs. */
const expectedCache = new Map<string, string>();

/**
 * Running and grading in a component: `execute` runs the code once (the Run button), `check` grades it
 * against every test (the Check button) and reports each test as it finishes. One thing at a time: a
 * second press while busy is ignored, so a restart of the worker never swallows an unrelated request.
 */
export function useGrading() {
    const [outcome, setOutcome] = useState<RunOutcome | null>(null);
    const [grade, setGrade] = useState<GradeOutcome | null>(null);
    const [running, setRunning] = useState(false);
    /** The index of the test being graded, or null. */
    const [checking, setChecking] = useState<number | null>(null);
    const [failure, setFailure] = useState<string | null>(null);
    const busy = useRef(false);

    const execute = useCallback(async (request: RunRequest) => {
        if (busy.current) return null;
        busy.current = true;
        setRunning(true);
        setFailure(null);
        try {
            const result = await run(request);
            setOutcome(result);
            return result;
        } finally {
            busy.current = false;
            setRunning(false);
        }
    }, []);

    const check = useCallback(async (level: Gradable, code: string) => {
        if (busy.current) return null;
        busy.current = true;
        setChecking(0);
        setGrade(null);
        setFailure(null);
        try {
            const result = await gradeSubmission(run, level, code, {
                expectedCache,
                onTest: finished => setChecking(finished.index + 1),
            });
            setGrade(result);
            return result;
        } catch (error) {
            setFailure(error instanceof Error ? error.message : String(error));
            return null;
        } finally {
            busy.current = false;
            setChecking(null);
        }
    }, []);

    const clear = useCallback(() => {
        setOutcome(null);
        setGrade(null);
        setFailure(null);
    }, []);

    return { outcome, grade, running, checking, failure, execute, check, clear, busy: running || checking !== null };
}
