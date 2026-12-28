import type { Shell } from "./shell";

/** A process in the simulated process table (`ps`, `kill`, `top`). */
export interface Proc {
    pid: number;
    ppid: number;
    user: string;
    cpu: number;
    mem: number;
    stat: string;
    start: string;
    time: string;
    cmd: string;
}

/** A background job of the learner's shell (`jobs`, `fg`, `kill %1`). */
export interface Job {
    id: number;
    pid: number;
    cmd: string;
}

/** What a pager shows. */
export interface PagerRequest {
    /** The status line: the file name, or the man page. */
    title: string;
    text: string;
    /** `less -N`: with line numbers. */
    numbers: boolean;
}

/** What every shell of one session shares: the filesystem, the processes, the history. */
export interface World {
    vfs: import("./vfs").Vfs;
    procs: Proc[];
    jobs: Job[];
    history: string[];
    nextPid: number;
    nextJob: number;
    /** Commands run so far, so an endless loop ends instead of freezing the tab. */
    steps: number;
    /** The pid of the last background command (`$!`). */
    lastBackground: number;
    /** Set by `nano`: the file the page should open in its editor. */
    editorRequest: string | null;
    /** Set by `less` and `man`: the text the page should show in its pager. */
    pagerRequest: PagerRequest | null;
    /** Set by `clear`. */
    clearRequested: boolean;
    /** Set when a command met a real option this practice shell does not have: that is no mistake of the learner's. */
    notSimulated: boolean;
    /** The learner's language, for what the simulator itself has to say (`words.ts`). */
    language: string;
}

/** The three streams of one command. Output is pushed as it is produced. */
export interface IO {
    stdin: string;
    out: (text: string) => void;
    err: (text: string) => void;
    /** True when the output goes to the screen, not into a pipe or a file (`ls` then uses columns). */
    tty?: boolean;
}

export interface Ctx {
    /** The name the command was invoked by. */
    name: string;
    args: string[];
    io: IO;
    shell: Shell;
}

/** A command that lives outside the shell. Returns its exit status. */
export type NativeCommand = (ctx: Ctx) => number;
