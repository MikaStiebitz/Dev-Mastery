import { exists, inCwd, isDir, mode, running, text } from "~/engine/checks";
import { loc, type Level } from "../types";

function task(
    id: string,
    title: [en: string, de: string, context?: string],
    taskText: [string, string],
    rest: Pick<Level, "fs" | "goal"> & Partial<Pick<Level, "cwd" | "procs" | "mustUse">>,
): Level {
    return {
        id,
        kind: "challenge",
        title: loc(...title),
        story: loc("", ""),
        task: loc(...taskText),
        hints: [],
        ...rest,
    };
}

const BEGINNER_EXAM: readonly Level[] = [
    task("ex-b-nav", ["Navigate", "Navigieren"], ["Go to `docs/2026/drafts`.", "Wechsle nach `docs/2026/drafts`."], {
        fs: { "docs/2026/drafts/a.md": "a\n", "docs/2025/b.md": "b\n", "todo.txt": "x\n" },
        goal: { kind: "state", check: s => inCwd(s, "docs/2026/drafts"), solution: ["cd docs/2026/drafts"] },
    }),
    task("ex-b-mkdir", ["Two folders", "Zwei Ordner"], ["Create the folders `trip/day1` and `trip/day2` (`trip` does not exist yet).", "Lege die Ordner `trip/day1` und `trip/day2` an (`trip` gibt es noch nicht)."], {
        fs: { "readme.txt": "hi\n" },
        goal: { kind: "state", check: s => isDir(s, "trip/day1") && isDir(s, "trip/day2"), solution: ["mkdir -p trip/day1 trip/day2"] },
    }),
    task("ex-b-copy", ["Archive a copy", "Kopie archivieren"], ["Copy `report.md` into the folder `archive`. The original must stay.", "Kopiere `report.md` in den Ordner `archive`. Das Original muss bleiben."], {
        fs: { "report.md": "# Report\n", "archive/old.md": "old\n" },
        goal: {
            kind: "state",
            check: s => text(s, "archive/report.md") === "# Report\n" && exists(s, "report.md") && exists(s, "archive/old.md"),
            solution: ["cp report.md archive/"],
        },
    }),
    task("ex-b-rename", ["Rename", "Umbenennen"], ["Rename `draft.txt` to `final.txt`.", "Benenne `draft.txt` in `final.txt` um."], {
        fs: { "draft.txt": "text\n", "other.txt": "o\n" },
        goal: { kind: "state", check: s => !exists(s, "draft.txt") && text(s, "final.txt") === "text\n" && exists(s, "other.txt"), solution: ["mv draft.txt final.txt"] },
    }),
    task("ex-b-count", ["Count lines", "Zeilen zählen"], ["Print only the number of lines of `diary.txt`, using `wc`.", "Gib nur die Anzahl der Zeilen von `diary.txt` mit `wc` aus."], {
        fs: { "diary.txt": "mon\ntue\nwed\nthu\nfri\nsat\nsun\n" },
        goal: { kind: "output", solution: "wc -l < diary.txt", variants: [{ "diary.txt": "a\nb\n" }] },
        mustUse: ["wc"],
    }),
    task("ex-b-clean", ["Clean up", "Aufräumen"], ["Delete every `.bak` file in the current folder; keep everything else.", "Lösche jede `.bak`-Datei im aktuellen Ordner; alles andere bleibt."], {
        fs: { "a.bak": "1", "b.bak": "2", "a.txt": "keep", "b.md": "keep" },
        goal: { kind: "state", check: s => !exists(s, "a.bak") && !exists(s, "b.bak") && exists(s, "a.txt") && exists(s, "b.md"), solution: ["rm *.bak"] },
    }),
];

const ADVANCED_EXAM: readonly Level[] = [
    task("ex-a-fails", ["Count failures", "Fehler zählen"], ["Using `grep`, print the number of lines in `build.log` that contain `fail`, in any letter case.", "Gib mit `grep` die Anzahl der Zeilen in `build.log` aus, die `fail` enthalten, in beliebiger Schreibweise."], {
        fs: { "build.log": "ok step 1\nFAILED step 2\nok step 3\nfail again\nretry\nFail!\n" },
        goal: { kind: "output", solution: "grep -ic fail build.log", variants: [{ "build.log": "all good\nnothing\n" }] },
        mustUse: ["grep"],
    }),
    task("ex-a-top", ["Most common word", "Häufigstes Wort"], ["Print the most frequent line of `words.txt` together with its count. Count with `uniq`.", "Gib die häufigste Zeile von `words.txt` samt Anzahl aus. Zähle mit `uniq`."], {
        fs: { "words.txt": "tea\ncoffee\ntea\nmilk\ncoffee\ntea\n" },
        goal: { kind: "output", solution: "sort words.txt | uniq -c | sort -nr | head -n 1", variants: [{ "words.txt": "b\nb\na\nc\nc\nc\nc\n" }] },
        mustUse: ["uniq"],
    }),
    task("ex-a-md", ["Markdown files", "Markdown-Dateien"], ["Use `find` to list all `.md` files below `docs`, with their paths.", "Liste mit `find` alle `.md`-Dateien unterhalb von `docs` samt Pfad auf."], {
        fs: { "docs/a.md": "a", "docs/guide/b.md": "b", "docs/guide/c.txt": "c", "docs/img/d.png": "d", "other.md": "o" },
        goal: { kind: "output", solution: "find docs -name '*.md'",
            alternatives: ["find ./docs -name '*.md'", "find ~/docs -name '*.md'"], sortLines: true, variants: [{ "docs/z/y/x.md": "x", "docs/q.txt": "q" }] },
        mustUse: ["find"],
    }),
    task("ex-a-awk", ["Total spending", "Gesamtausgaben"], ["Print the sum of the numbers in the second column of `expenses.txt`, using `awk`.", "Gib mit `awk` die Summe der Zahlen in der zweiten Spalte von `expenses.txt` aus."], {
        fs: { "expenses.txt": "rent 700\nfood 220\ntrain 49\nbooks 31\n" },
        goal: { kind: "output", solution: "awk '{ s += $2 } END { print s }' expenses.txt", variants: [{ "expenses.txt": "a 1\nb 2\n" }] },
        mustUse: ["awk"],
    }),
    task("ex-a-chmod", ["Set the rights", "Rechte setzen"], ["With `chmod`, make `run.sh` executable for its owner and `private.txt` readable and writable for the owner only.", "Mache mit `chmod` `run.sh` für den Besitzer ausführbar und `private.txt` nur für den Besitzer les- und schreibbar."], {
        fs: { "run.sh": { content: "echo hi\n", mode: 0o644 }, "private.txt": { content: "x\n", mode: 0o644 } },
        goal: {
            kind: "state",
            check: s => ((mode(s, "run.sh") ?? 0) & 0o100) !== 0 && mode(s, "private.txt") === 0o600,
            solution: ["chmod u+x run.sh", "chmod 600 private.txt"],
        },
        mustUse: ["chmod"],
    }),
    task("ex-a-sed", ["Edit in place", "Direkt bearbeiten"], ["Use `sed` to replace every `foo` by `bar` inside `config.ini` itself (the file must change).", "Ersetze mit `sed` jedes `foo` durch `bar` in `config.ini` selbst (die Datei muss sich ändern)."], {
        fs: { "config.ini": "name=foo\nmode=foo-foo\nport=80\n" },
        goal: { kind: "state", check: s => text(s, "config.ini") === "name=bar\nmode=bar-bar\nport=80\n", solution: ["sed -i 's/foo/bar/g' config.ini"] },
        mustUse: ["sed"],
    }),
];

const PROCS = [
    { pid: 3101, cmd: "python3 backup.py", cpu: 22.0 },
    { pid: 3102, cmd: "python3 api.py", cpu: 2.0 },
    { pid: 3201, cmd: "crawler --site a", cpu: 7.5 },
    { pid: 3202, cmd: "crawler --site b", cpu: 7.1 },
] as const;

const PRO_EXAM: readonly Level[] = [
    task("ex-p-kill", ["Stop the backup", "Backup stoppen"], ["End the process that runs `backup.py`. Everything else keeps running.", "Beende den Prozess, der `backup.py` ausführt. Alles andere läuft weiter."], {
        fs: {},
        procs: PROCS,
        goal: {
            kind: "state",
            check: s => !running(s, 3101) && [3102, 3201, 3202].every(pid => running(s, pid)),
            solution: ["kill 3101"],
        },
    }),
    task("ex-p-pkill", ["Stop the crawlers", "Crawler stoppen"], ["End every `crawler` process with one `pkill` command.", "Beende jeden `crawler`-Prozess mit einem einzigen `pkill`-Befehl."], {
        fs: {},
        procs: PROCS,
        goal: {
            kind: "state",
            check: s => !s.world.procs.some(p => p.cmd.startsWith("crawler")) && [3101, 3102].every(pid => running(s, pid)),
            solution: ["pkill crawler"],
        },
        mustUse: ["pkill"],
    }),
    task("ex-p-export", ["Environment", "Umgebung", "environment variables"], ["Make `EDITOR` hold `nano` for the programs you start.", "Setze `EDITOR` so auf `nano`, dass auch die von dir gestarteten Programme den Wert sehen."], {
        fs: {},
        goal: { kind: "state", check: s => s.shell.vars.get("EDITOR") === "nano" && s.shell.exported.has("EDITOR"), solution: ["export EDITOR=nano"] },
    }),
    task("ex-p-sum", ["Script: sum", "Skript: Summe"], ["Write `sum.sh`: it prints the sum of all its arguments (numbers); with no arguments it prints `0`.", "Schreibe `sum.sh`: Es gibt die Summe aller Argumente (Zahlen) aus; ohne Argumente gibt es `0` aus."], {
        fs: {},
        goal: {
            kind: "script",
            path: "sum.sh",
            executable: true,
            cases: [{ args: ["1", "2", "3"], stdout: "6" }, { args: ["10"], stdout: "10" }, { stdout: "0" }],
            solution: { content: '#!/bin/bash\ntotal=0\nfor n in "$@"; do\n    total=$((total + n))\ndone\necho "$total"\n', mode: 0o755 },
        },
    }),
    task("ex-p-count", ["Script: count a word", "Skript: Wort zählen"], ["Write `count.sh WORD FILE`: it prints how many lines of FILE contain WORD.", "Schreibe `count.sh WORT DATEI`: Es gibt aus, wie viele Zeilen von DATEI WORT enthalten."], {
        fs: { "log.txt": "ok\nerror a\nok\nerror b\nok\n" },
        goal: {
            kind: "script",
            path: "count.sh",
            executable: true,
            cases: [
                { args: ["error", "log.txt"], stdout: "2" },
                { args: ["ok", "log.txt"], stdout: "3" },
                { args: ["b", "words.txt"], files: { "words.txt": "a b c\nxyz\n" }, stdout: "1" },
            ],
            solution: { content: '#!/bin/bash\ngrep -c "$1" "$2"\n', mode: 0o755 },
        },
    }),
    task("ex-p-countdown", ["Script: countdown", "Skript: Countdown"], ["Write `countdown.sh N`: it prints N, N-1, … 1 and then `Liftoff!`, each on its own line.", "Schreibe `countdown.sh N`: Es gibt N, N-1, … 1 und danach `Liftoff!` aus, jeweils in einer eigenen Zeile."], {
        fs: {},
        goal: {
            kind: "script",
            path: "countdown.sh",
            executable: true,
            cases: [{ args: ["3"], stdout: "3\n2\n1\nLiftoff!" }, { args: ["1"], stdout: "1\nLiftoff!" }, { args: ["0"], stdout: "Liftoff!" }],
            solution: { content: '#!/bin/bash\ni=$1\nwhile [ "$i" -gt 0 ]; do\n    echo "$i"\n    i=$((i - 1))\ndone\necho "Liftoff!"\n', mode: 0o755 },
        },
    }),
];

export const EXAM_TASKS: Readonly<Record<string, readonly Level[]>> = {
    beginner: BEGINNER_EXAM,
    advanced: ADVANCED_EXAM,
    pro: PRO_EXAM,
};

/** Minutes per exam. */
export const EXAM_MINUTES: Readonly<Record<string, number>> = { beginner: 15, advanced: 20, pro: 30 };
