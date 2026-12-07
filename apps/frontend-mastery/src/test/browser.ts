import { build } from "esbuild";
import path from "node:path";
import { chromium, type Browser, type Page } from "playwright-core";

import type { Engine, Files, Task } from "~/content/types";
import type { GradeOutcome } from "~/lib/harness";

/**
 * A real Chrome for the content tests. jsdom has no layout engine, so "is the box 200 px wide" and
 * "does the media query apply" can only be answered by a browser: the tests bundle `lib/harness.ts`,
 * load it into a headless Chrome and ask it about every level.
 *
 * Chrome is found like Playwright finds it: the installed Google Chrome (`channel: "chrome"`), which
 * GitHub's runners and a developer's Mac both have. Set CHROME_PATH to use another binary.
 */

export interface Harness {
    gradeLevel(engine: Engine, files: Files, tasks: readonly Task[], width?: number): Promise<GradeOutcome>;
    battleMatch(target: Files, attempt: Files): Promise<number | null>;
}

let bundle: Promise<string> | null = null;

function harnessBundle(): Promise<string> {
    bundle ??= build({
        entryPoints: [path.resolve(__dirname, "../lib/harness.ts")],
        bundle: true,
        write: false,
        format: "iife",
        globalName: "FrontendHarness",
        platform: "browser",
        target: "es2022",
        alias: { "~": path.resolve(__dirname, "..") },
        define: { "process.env.NODE_ENV": '"test"' },
        logLevel: "silent",
    }).then(result => result.outputFiles[0]!.text);
    return bundle;
}

export async function launchBrowser(): Promise<Browser> {
    const executablePath = process.env.CHROME_PATH;
    return chromium.launch({ headless: true, ...(executablePath ? { executablePath } : { channel: "chrome" }) });
}

export async function openHarness(browser: Browser): Promise<{ page: Page; harness: Harness }> {
    const page = await browser.newPage({ viewport: { width: 1000, height: 800 } });
    await page.goto("about:blank");
    await page.addScriptTag({ content: await harnessBundle() });
    const harness: Harness = {
        gradeLevel: (engine, files, tasks, width) =>
            page.evaluate(
                ([e, f, t, w]) =>
                    (window as unknown as { FrontendHarness: { gradeLevel: Function } }).FrontendHarness.gradeLevel(
                        e,
                        f,
                        t,
                        w,
                    ),
                [engine, files, tasks, width] as const,
            ) as Promise<GradeOutcome>,
        battleMatch: (target, attempt) =>
            page.evaluate(
                ([a, b]) =>
                    (window as unknown as { FrontendHarness: { battleMatch: Function } }).FrontendHarness.battleMatch(
                        a,
                        b,
                    ),
                [target, attempt] as const,
            ) as Promise<number | null>,
    };
    return { page, harness };
}
