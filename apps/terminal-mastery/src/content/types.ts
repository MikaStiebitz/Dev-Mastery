import type { Localized } from "@mastery/i18n/text";
import { L as loc, same } from "@mastery/i18n/text";
import type { ProcSpec } from "~/shell/shell";
import type { Session } from "~/shell/session";
import type { FsSpec } from "~/shell/vfs";

export type { Localized };

/** A level's starting world, as authors write it: paths without a leading "/" live in the home directory. */
export type HomeFs = Readonly<Record<string, string | import("~/shell/vfs").FileSpec>>;

export interface Quiz {
    prompt: Localized;
    choices: Localized[];
    /** Index of the right choice. */
    answer: number;
    explain: Localized;
}

/** One case of a script goal: run the learner's script with these arguments in a world with these extra files. */
export interface ScriptCase {
    args?: string[];
    files?: HomeFs;
    /** What the script must print. */
    stdout: string;
    /** The exit status it must end with (default 0). */
    status?: number;
}

export type Goal =
    /** Some command the learner runs prints what the reference command prints, on this folder and on hidden ones. */
    | {
          kind: "output";
          solution: string;
          /** Other command lines whose output is right as well, like the same search written with `./` in front. */
          alternatives?: readonly string[];
          variants?: HomeFs[];
          sortLines?: boolean;
      }
    /** The world must look a certain way after a command. `solution` are lines that get there. */
    | { kind: "state"; check: (session: Session) => boolean; solution: readonly string[] }
    /** The learner writes a script; it must give the right output for every case. */
    | {
          kind: "script";
          path: string;
          cases: readonly ScriptCase[];
          /** What the output cannot show, like files the script has to leave behind. Looked at after each case. */
          requires?: readonly { test: (source: string, after: Session) => boolean; say: Localized }[];
          /** Must the file be executable and run as `./name`? Otherwise `bash name` is fine too. */
          executable?: boolean;
          /** A script that passes: written straight into the file system when the content is validated. */
          solution: { content: string; mode?: number };
      };

/** A remark for an attempt that is not right yet: shown when `when` is true for the world after the last command. */
export interface Note {
    when: (session: Session, line: string, stdout: string) => boolean;
    say: Localized;
}

export interface Level {
    id: string;
    kind: "challenge" | "quiz";
    title: Localized;
    /** One or two sentences that set the scene. */
    story: Localized;
    /** What to do; `backticks` mark commands. */
    task: Localized;
    /** The idea of the level in a few lines, shown before the task. */
    concept?: Localized;
    fs: HomeFs;
    cwd?: string;
    procs?: readonly ProcSpec[];
    /** Groups the learner is in, besides `user` and `sudo`. */
    groups?: readonly string[];
    goal?: Goal;
    /** Command names the winning command line has to use (so the level teaches what it is about). */
    mustUse?: readonly string[];
    /** Error-ending command lines the level invites (a hint says "try it and read the error"): they cost no star. */
    expectedErrors?: readonly RegExp[];
    /** Feedback for common near misses. The first one that applies is shown. */
    notes?: readonly Note[];
    /** From a nudge to nearly the answer. */
    hints: readonly Localized[];
    /** Shown once the level is solved. */
    after?: Localized;
    quiz?: readonly Quiz[];
}

/** Paths in an author's spec to absolute paths. */
export function homeFs(spec: HomeFs | undefined): FsSpec {
    const out: Record<string, string | import("~/shell/vfs").FileSpec> = {};
    for (const [path, value] of Object.entries(spec ?? {})) {
        out[path.startsWith("/") ? path : `/home/user/${path}`] = value;
    }
    return out;
}

export { loc, same };
