"use client";

import type { GradeOutcome, PythonTest, TestResult } from "@mastery/python-engine";
import { Check, EyeOff, X } from "lucide-react";

import { useI18n } from "~/contexts/LanguageContext";

import { ErrorReport, errorHint, errorText } from "./Console";
import { Inline } from "./RichText";

/** Set-up code up to this many lines is shown in full; longer code folds away behind a summary. */
const SETUP_INLINE_LINES = 4;

/** The two columns of a test: its label, and code or output in the console's type. */
const LABEL =
    "text-gm-ink-dim w-24 shrink-0 [font-family:var(--font-code)] [overflow-wrap:anywhere] rtl:[font-family:var(--font-sans)]";
const VALUE = "min-w-0 [font-family:var(--font-code)] [overflow-wrap:anywhere]";

/** What one visible test feeds in, in a line: the inputs, or the expression that is evaluated. */
export function describeTest(test: PythonTest): string {
    if (test.call !== undefined) return test.call;
    if (test.stdin && test.stdin.length > 0) return test.stdin.join(" ⏎ ");
    return "";
}

/**
 * The tests of a level and, once graded, how each went. A visible test shows its input, what the
 * reference solution prints (or returns) and what the learner's code did. A hidden test only says
 * passed or failed (and the error type, so a crash is not a mystery): what it feeds in stays hidden,
 * which is the point of it.
 */
export function TestResults({
    tests,
    grade,
    checking,
}: {
    tests: readonly PythonTest[];
    grade: GradeOutcome | null;
    checking: number | null;
}) {
    const { t, pick, language } = useI18n();
    const results: readonly (TestResult | undefined)[] = tests.map((_, index) => grade?.tests[index]);

    return (
        <section aria-label={t("tests.title")}>
            {/* Always in the page, so that a screen reader announces the result when it arrives. */}
            <p
                aria-live="polite"
                className={
                    grade
                        ? `mb-2 text-sm font-semibold tabular-nums ${grade.passed ? "text-gm-lime" : "text-gm-ink"}`
                        : "sr-only"
                }>
                {grade ? t("tests.summary", { passed: grade.passedCount, total: grade.total }) : ""}
            </p>
            {grade?.rules.some(rule => !rule.passed) && (
                <ul className="mb-3 grid gap-1.5">
                    {grade.rules
                        .filter(rule => !rule.passed)
                        .map((rule, index) => (
                            <li
                                key={index}
                                className="border-gm-coral-edge bg-gm-night text-gm-ink flex items-start gap-2 rounded-[0.6rem] border-2 px-3 py-2 text-sm">
                                <X className="text-gm-coral mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                                <span className="min-w-0">
                                    <Inline text={pick(rule.rule.message)} />
                                </span>
                            </li>
                        ))}
                </ul>
            )}
            <ol className="grid gap-2">
                {tests.map((test, index) => {
                    const result = results[index];
                    const hidden = Boolean(test.hidden);
                    const pending = checking !== null && checking <= index && !result;
                    const state = result ? (result.passed ? "pass" : "fail") : pending ? "pending" : "idle";
                    return (
                        <li
                            key={index}
                            className={`bg-gm-night animate-test-in rounded-[0.6rem] border-2 px-3 py-2 text-sm ${
                                state === "pass"
                                    ? "border-gm-lime-edge"
                                    : state === "fail"
                                      ? "border-gm-coral-edge"
                                      : "border-gm-line"
                            }`}>
                            <div className="flex items-center gap-2">
                                <span
                                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                                        state === "pass"
                                            ? "bg-gm-lime text-gm-void"
                                            : state === "fail"
                                              ? "bg-gm-coral text-gm-void"
                                              : "bg-gm-deep text-gm-ink-dim"
                                    }`}
                                    aria-hidden="true">
                                    {state === "pass" ? (
                                        <Check className="h-3.5 w-3.5" strokeWidth={3} />
                                    ) : state === "fail" ? (
                                        <X className="h-3.5 w-3.5" strokeWidth={3} />
                                    ) : hidden ? (
                                        <EyeOff className="h-3 w-3" />
                                    ) : (
                                        <span className="text-[10px] font-bold">
                                            {(index + 1).toLocaleString(language)}
                                        </span>
                                    )}
                                </span>
                                <span className="text-gm-ink font-semibold">
                                    {hidden ? t("tests.hidden") : t("tests.visible", { number: index + 1 })}
                                </span>
                                <span className="text-gm-ink-dim ms-auto text-xs">
                                    {state === "pass"
                                        ? t("tests.passed")
                                        : state === "fail"
                                          ? t("tests.failed")
                                          : pending
                                            ? t("tests.running")
                                            : ""}
                                </span>
                            </div>
                            {!hidden && (
                                <dl className="mt-2 grid gap-1 text-xs">
                                    {test.setup && (
                                        <div className="flex gap-2">
                                            <dt className={LABEL}>{t("tests.given")}</dt>
                                            <dd className={`${VALUE} text-gm-ink flex-1`}>
                                                {test.setup.split("\n").length <= SETUP_INLINE_LINES ? (
                                                    <pre className="w-fit max-w-full [overflow-wrap:anywhere] whitespace-pre-wrap">
                                                        {test.setup}
                                                    </pre>
                                                ) : (
                                                    <details>
                                                        <summary
                                                            dir="auto"
                                                            className="text-gm-ink-soft hover:text-gm-ink focus-visible:outline-gm-cyan cursor-pointer focus-visible:outline-2">
                                                            {t("tests.givenCode", {
                                                                lines: test.setup.split("\n").length,
                                                            })}
                                                        </summary>
                                                        <pre className="border-gm-line mt-1 overflow-x-auto rounded-[0.4rem] border px-2 py-1.5 leading-relaxed">
                                                            {test.setup}
                                                        </pre>
                                                    </details>
                                                )}
                                            </dd>
                                        </div>
                                    )}
                                    {describeTest(test) !== "" && (
                                        <div className="flex gap-2">
                                            <dt className={LABEL}>
                                                {test.call !== undefined ? t("tests.call") : t("tests.input")}
                                            </dt>
                                            <dd className={`${VALUE} text-gm-ink`}>{describeTest(test)}</dd>
                                        </div>
                                    )}
                                    {result && (
                                        <>
                                            {/* A skipped test carries no expected value: an empty one would read as "nothing". */}
                                            {!result.skipped && (
                                                <div className="flex gap-2">
                                                    <dt className={LABEL}>{t("tests.expected")}</dt>
                                                    <dd className={`${VALUE} text-gm-lime whitespace-pre-wrap`}>
                                                        {result.expected === "" ? t("tests.nothing") : result.expected}
                                                    </dd>
                                                </div>
                                            )}
                                            {!result.passed && (
                                                <div className="flex gap-2">
                                                    <dt className={LABEL}>{t("tests.actual")}</dt>
                                                    <dd className={`${VALUE} text-gm-coral whitespace-pre-wrap`}>
                                                        {result.skipped ? (
                                                            t("tests.skipped")
                                                        ) : result.timedOut ? (
                                                            t("console.timedOut")
                                                        ) : result.error ? (
                                                            <ErrorReport
                                                                error={result.error}
                                                                eofHint={t("tests.eofHint")}
                                                            />
                                                        ) : result.truncated ? (
                                                            t("console.truncated")
                                                        ) : result.actual === "" ? (
                                                            t("tests.nothing")
                                                        ) : (
                                                            result.actual
                                                        )}
                                                    </dd>
                                                </div>
                                            )}
                                        </>
                                    )}
                                </dl>
                            )}
                            {hidden && result && !result.passed && (
                                <p className="text-gm-ink-soft mt-1.5 text-xs">
                                    {result.skipped
                                        ? t("tests.skipped")
                                        : result.timedOut
                                          ? t("console.timedOut")
                                          : result.error
                                            ? [
                                                  errorText(result.error, t, language),
                                                  errorHint(result.error, t, t("tests.eofHint")),
                                              ]
                                                  .filter(Boolean)
                                                  .join(" ")
                                            : result.truncated
                                              ? t("console.truncated")
                                              : t("tests.hiddenFailed")}
                                </p>
                            )}
                        </li>
                    );
                })}
            </ol>
        </section>
    );
}
