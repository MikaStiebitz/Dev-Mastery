import { exists, inCwd, isDir, names, running, text } from "~/engine/checks";
import { loc, same, type Level } from "../types";
import type { ProcSpec } from "~/shell/shell";

const SERVER_PROCS: readonly ProcSpec[] = [
    { pid: 2210, cmd: "python3 server.py", cpu: 3.2, mem: 8.4 },
    { pid: 2305, cmd: "node worker.js", cpu: 41.7, mem: 6.2 },
    { pid: 2417, cmd: "python3 worker.py --queue a", cpu: 0.4, mem: 0.9 },
    { pid: 2418, cmd: "python3 worker.py --queue b", cpu: 0.3, mem: 0.9 },
    { pid: 2503, cmd: "tail -f /var/log/syslog", cpu: 0.1, mem: 0.1 },
];

const NAMES = "Ana\nBen\nCleo\n";

export const PRO: readonly Level[] = [
    {
        id: "ps-find-pid",
        kind: "challenge",
        title: loc("Who is running?", "Wer läuft da?"),
        story: loc(
            "A web server is misbehaving. First you need its process id.",
            "Ein Webserver spielt verrückt. Zuerst brauchst du seine Prozess-ID.",
        ),
        task: loc(
            "Print only the process id (PID) of the process running `server.py`, using `pgrep -f`.",
            "Gib nur die Prozess-ID (PID) des Prozesses aus, der `server.py` ausführt, mit `pgrep -f`.",
        ),
        concept: loc(
            "Every running program is a process with a number, its PID. `ps aux` lists all of them; `pgrep -f TEXT` prints the PIDs whose command line contains TEXT.",
            "Jedes laufende Programm ist ein Prozess mit einer Nummer, der PID. `ps aux` listet alle auf; `pgrep -f TEXT` gibt die PIDs aus, deren Kommandozeile TEXT enthält.",
        ),
        fs: {},
        procs: SERVER_PROCS,
        goal: { kind: "output", solution: "pgrep -f server.py" },
        mustUse: ["pgrep"],
        hints: [
            loc("Look at the whole list first: `ps aux`.", "Sieh dir zuerst die ganze Liste an: `ps aux`."),
            loc("`pgrep -f server.py`", "`pgrep -f server.py`"),
        ],
    },
    {
        id: "ps-busiest",
        kind: "challenge",
        title: loc("The busiest process", "Der fleißigste Prozess"),
        story: loc("The fan is loud. Which process eats the most CPU?", "Der Lüfter ist laut. Welcher Prozess frisst die meiste CPU?"),
        task: loc(
            "Print the single `ps aux` line of the process with the highest CPU usage (column 3).",
            "Gib die eine `ps aux`-Zeile des Prozesses mit der höchsten CPU-Auslastung (Spalte 3) aus.",
        ),
        concept: loc(
            "`ps aux` has a column per property: USER, PID, %CPU, %MEM, … Combine it with `sort -k3 -nr` (sort by column 3, biggest first) and `head -n 1`.",
            "`ps aux` hat pro Eigenschaft eine Spalte: USER, PID, %CPU, %MEM, … Kombiniere es mit `sort -k3 -nr` (nach Spalte 3, größte zuerst) und `head -n 1`.",
        ),
        fs: {},
        procs: SERVER_PROCS,
        goal: { kind: "output", solution: "ps aux | sort -k3 -nr | head -n 1" },
        mustUse: ["ps", "sort"],
        hints: [
            loc("The header line is not a number; sorting numerically puts it last.", "Die Kopfzeile ist keine Zahl; numerisch sortiert landet sie hinten."),
            loc("`ps aux | sort -k3 -nr | head -n 1`", "`ps aux | sort -k3 -nr | head -n 1`"),
        ],
    },
    {
        id: "kill-pid",
        kind: "challenge",
        title: loc("Stop that process", "Prozess beenden"),
        story: loc("`node worker.js` (PID 2305) is stuck at 41% CPU.", "`node worker.js` (PID 2305) hängt bei 41 % CPU."),
        task: loc("End process 2305 with `kill`, and leave all others alone.", "Beende den Prozess 2305 mit `kill` und lass alle anderen in Ruhe."),
        concept: loc(
            "`kill PID` sends the TERM signal (“please stop”). A program may clean up before it ends. `kill -9 PID` sends KILL, which cannot be ignored.",
            "`kill PID` schickt das Signal TERM („bitte aufhören“). Ein Programm darf vor dem Ende aufräumen. `kill -9 PID` schickt KILL, das sich nicht ignorieren lässt.",
        ),
        fs: {},
        procs: SERVER_PROCS,
        goal: {
            kind: "state",
            check: s => !running(s, 2305) && [2210, 2417, 2418, 2503].every(pid => running(s, pid)),
            solution: ["kill 2305"],
        },
        mustUse: ["kill"],
        hints: [loc("`kill` needs the PID.", "`kill` braucht die PID."), loc("`kill 2305`", "`kill 2305`")],
    },
    {
        id: "kill-by-name",
        kind: "challenge",
        title: loc("Stop them all by name", "Alle per Name beenden"),
        story: loc(
            "Two `worker.py` processes run. Looking up both PIDs is tedious.",
            "Es laufen zwei `worker.py`-Prozesse. Beide PIDs nachzuschlagen ist mühsam.",
        ),
        task: loc(
            "End every process whose command line contains `worker.py`, with one command. The `node worker.js` process and the server must keep running.",
            "Beende jeden Prozess, dessen Kommandozeile `worker.py` enthält, mit einem Befehl. Der Prozess `node worker.js` und der Server müssen weiterlaufen.",
        ),
        concept: loc(
            "`pkill -f TEXT` signals every process that matches TEXT. `killall NAME` matches the program name exactly.",
            "`pkill -f TEXT` schickt jedem Prozess, der zu TEXT passt, ein Signal. `killall NAME` trifft nur Programme, die genau NAME heißen.",
        ),
        fs: {},
        procs: SERVER_PROCS,
        goal: {
            kind: "state",
            check: s =>
                !s.world.procs.some(p => p.cmd.includes("worker.py")) && [2210, 2305, 2503].every(pid => running(s, pid)),
            solution: ["pkill -f worker.py"],
        },
        mustUse: ["pkill"],
        hints: [loc("Match on the command line with `-f`.", "Mit `-f` wird die ganze Kommandozeile durchsucht."), loc("`pkill -f worker.py`", "`pkill -f worker.py`")],
    },
    {
        id: "signals-quiz",
        kind: "quiz",
        title: loc("Signals and processes", "Signale und Prozesse"),
        story: loc("A little theory about what happens when you stop a program.", "Ein bisschen Theorie darüber, was beim Beenden eines Programms passiert."),
        task: loc("Answer all questions.", "Beantworte alle Fragen."),
        concept: loc(
            "A `&` at the end of a line runs the command in the background. Every command ends with an exit status: `0` means success, anything else failure, and `echo $?` prints it. `a && b` runs b only if a succeeded, `a || b` only if a failed.",
            "Ein `&` am Zeilenende lässt den Befehl im Hintergrund laufen. Jeder Befehl endet mit einem Exit-Status: `0` heißt Erfolg, alles andere Fehler, und `echo $?` zeigt ihn an. `a && b` führt b nur aus, wenn a erfolgreich war, `a || b` nur, wenn a fehlschlug.",
        ),
        fs: {},
        hints: [],
        quiz: [
            {
                prompt: loc("Which signal can a program not ignore?", "Welches Signal kann ein Programm nicht ignorieren?"),
                choices: [same("SIGTERM (15)"), same("SIGKILL (9)"), same("SIGHUP (1)")],
                answer: 1,
                explain: loc("KILL is handled by the kernel itself, so no cleanup is possible. Try TERM first.", "KILL erledigt der Kernel selbst, ein Aufräumen ist nicht möglich. Versuche zuerst TERM."),
            },
            {
                prompt: loc("What does a trailing `&` do in `sleep 60 &`?", "Was macht das `&` am Ende von `sleep 60 &`?"),
                choices: [
                    loc("Runs the command in the background", "Führt den Befehl im Hintergrund aus"),
                    loc("Runs it twice", "Führt ihn zweimal aus"),
                    loc("Joins two commands", "Verbindet zwei Befehle"),
                ],
                answer: 0,
                explain: loc("The prompt comes back at once; `jobs` lists what runs behind it.", "Die Eingabezeile ist sofort zurück; `jobs` listet auf, was im Hintergrund läuft."),
            },
            {
                prompt: loc("What does the exit status `0` mean?", "Was bedeutet der Exit-Status `0`?"),
                choices: [loc("Success", "Erfolg"), loc("Failure", "Fehler"), loc("The command was not found", "Der Befehl wurde nicht gefunden")],
                answer: 0,
                explain: loc("Everything else is a failure. `echo $?` shows the last status; 127 means “command not found”.", "Alles andere ist ein Fehler. `echo $?` zeigt den letzten Status; 127 heißt „Befehl nicht gefunden“."),
            },
            {
                prompt: loc("What does `cmd1 && cmd2` do?", "Was macht `cmd1 && cmd2`?"),
                choices: [
                    loc("Runs cmd2 only if cmd1 succeeded", "Führt cmd2 nur aus, wenn cmd1 erfolgreich war"),
                    loc("Runs both at the same time", "Führt beide gleichzeitig aus"),
                    loc("Runs cmd2 only if cmd1 failed", "Führt cmd2 nur aus, wenn cmd1 fehlschlug"),
                ],
                answer: 0,
                explain: loc("`||` is the opposite: run the second one only after a failure.", "`||` ist das Gegenteil: den zweiten nur nach einem Fehler ausführen."),
            },
        ],
    },
    {
        id: "background-job",
        kind: "challenge",
        title: loc("Run it in the background", "Im Hintergrund laufen lassen"),
        story: loc("A long task blocks your prompt.", "Eine lange Aufgabe blockiert deine Eingabezeile."),
        task: loc("Start `sleep 300` as a background job, so the prompt comes back at once.", "Starte `sleep 300` als Hintergrundjob, sodass die Eingabezeile sofort zurückkommt."),
        concept: loc(
            "A trailing `&` starts the command in the background. `jobs` lists your background jobs, `fg %1` brings job 1 to the front.",
            "Ein `&` am Ende startet den Befehl im Hintergrund. `jobs` listet deine Hintergrundjobs auf, `fg %1` holt Job 1 nach vorn.",
        ),
        fs: {},
        goal: { kind: "state", check: s => s.world.jobs.some(job => /sleep 300/.test(job.cmd)), solution: ["sleep 300 &"] },
        hints: [loc("Put `&` at the end of the line.", "Setze `&` ans Zeilenende."), loc("`sleep 300 &`", "`sleep 300 &`")],
    },
    {
        id: "jobs-stop",
        kind: "challenge",
        title: loc("Manage your jobs", "Jobs verwalten"),
        story: loc("You started something in the background and now want it gone.", "Du hast etwas im Hintergrund gestartet und willst es wieder los sein."),
        task: loc(
            "Start `sleep 500` in the background, check it with `jobs`, then stop it with `kill %1`.",
            "Starte `sleep 500` im Hintergrund, prüfe es mit `jobs` und beende es dann mit `kill %1`.",
        ),
        concept: loc(
            "A job has a small number in the shell: `%1`, `%2`, … `kill %1` signals job 1 without looking up its PID.",
            "Ein Job hat in der Shell eine kleine Nummer: `%1`, `%2`, … `kill %1` schickt Job 1 ein Signal, ohne dass du die PID nachschlagen musst.",
        ),
        fs: {},
        goal: {
            kind: "state",
            check: s =>
                s.world.history.some(line => /sleep 500\s*&/.test(line)) &&
                s.world.history.some(line => /(^|[;&|])\s*jobs\b/.test(line)) &&
                // `kill %1`, or another way to name the job: `%%`, `%+`, `%sleep`.
                s.world.history.some(line => /\bkill\b.*%/.test(line)) &&
                s.world.jobs.length === 0 &&
                !s.world.procs.some(p => p.cmd.includes("sleep 500")),
            solution: ["sleep 500 &", "jobs", "kill %1"],
        },
        hints: [loc("Three steps in a row.", "Drei Schritte nacheinander."), loc("`sleep 500 &`, `jobs`, `kill %1`", "`sleep 500 &`, `jobs`, `kill %1`")],
    },
    {
        id: "env-export",
        kind: "challenge",
        title: loc("Set a variable", "Eine Variable setzen"),
        story: loc("A program reads its greeting from the environment variable `GREETING`.", "Ein Programm liest seine Begrüßung aus der Umgebungsvariable `GREETING`."),
        task: loc("Set `GREETING` to `hello` so that programs you start can see it.", "Setze `GREETING` auf `hello`, sodass von dir gestartete Programme sie sehen können."),
        concept: loc(
            "`NAME=value` sets a variable in the shell only. `export NAME=value` also hands it to every program you start. `echo $NAME` prints it, `env` lists the exported ones.",
            "`NAME=wert` setzt eine Variable nur in der Shell. `export NAME=wert` gibt sie auch an jedes gestartete Programm weiter. `echo $NAME` gibt sie aus, `env` listet die exportierten auf.",
        ),
        fs: {},
        goal: {
            kind: "state",
            check: s => s.shell.vars.get("GREETING") === "hello" && s.shell.exported.has("GREETING"),
            solution: ["export GREETING=hello"],
        },
        mustUse: ["export"],
        hints: [loc("Without `export` it stays in the shell.", "Ohne `export` bleibt sie in der Shell."), loc("`export GREETING=hello`", "`export GREETING=hello`")],
    },
    {
        id: "env-path",
        kind: "challenge",
        title: loc("Teach the shell a new place", "Der Shell einen neuen Ort beibringen"),
        story: loc(
            "You wrote a tool, `mytool`, and put it into `~/bin`. The shell says “command not found”.",
            "Du hast ein Werkzeug `mytool` geschrieben und in `~/bin` gelegt. Die Shell sagt „command not found“.",
        ),
        task: loc(
            "Add `~/bin` to the end of `PATH`, then run `mytool` without any path.",
            "Hänge `~/bin` ans Ende von `PATH` und führe dann `mytool` ohne Pfad aus.",
        ),
        concept: loc(
            "`PATH` is a colon-separated list of folders the shell searches for commands. Extend it: `export PATH=$PATH:$HOME/bin`. `which NAME` shows where a command was found.",
            "`PATH` ist eine durch Doppelpunkte getrennte Liste von Ordnern, in denen die Shell nach Befehlen sucht. Erweitere sie: `export PATH=$PATH:$HOME/bin`. `which NAME` zeigt, wo ein Befehl gefunden wurde.",
        ),
        fs: { "bin/mytool": { content: "#!/bin/bash\necho tool says hi\n", mode: 0o755 } },
        goal: {
            kind: "state",
            // `mytool` has to run after `PATH` was changed, not only as the first try that fails.
            check: s => {
                const dirs = (s.shell.vars.get("PATH") ?? "").split(":").map(dir => dir.replace(/\/$/, ""));
                if (!dirs.includes("/usr/bin") || !(dirs.includes("/home/user/bin") || dirs.includes("~/bin"))) return false;
                const typed = s.world.history.join("\n");
                const since = [...typed.matchAll(/\bPATH\+?=/g)].pop()?.index ?? 0;
                return /(^|[;&|\n])\s*mytool(?=$|[\s;&|])/.test(typed.slice(since));
            },
            solution: ["export PATH=$PATH:$HOME/bin", "mytool"],
        },
        expectedErrors: [/^mytool$/],
        notes: [
            {
                when: s => !(s.shell.vars.get("PATH") ?? "").split(":").includes("/usr/bin"),
                say: loc(
                    "`PATH` lost its old folders, so the shell no longer finds `ls` and friends. Press “Reset the folder” and keep the old value: `$PATH:...`.",
                    "`PATH` hat seine alten Ordner verloren, deshalb findet die Shell `ls` und Co. nicht mehr. Drücke „Ordner zurücksetzen“ und behalte den alten Wert: `$PATH:...`.",
                ),
            },
            {
                when: (s, line) => /\bPATH=/.test(line) && (s.shell.vars.get("PATH") ?? "").split(":").some(dir => dir.replace(/\/$/, "") === "/home/user/bin" || dir.replace(/\/$/, "") === "~/bin"),
                say: loc("`PATH` now contains `~/bin`. Run `mytool` to see it work.", "`PATH` enthält jetzt `~/bin`. Führe `mytool` aus, um es zu sehen."),
            },
        ],
        hints: [
            loc("Keep the old `PATH`: `$PATH:...`.", "Behalte den alten `PATH`: `$PATH:...`."),
            loc("`export PATH=$PATH:$HOME/bin`, then `mytool`", "`export PATH=$PATH:$HOME/bin`, dann `mytool`"),
        ],
    },
    {
        id: "command-substitution",
        kind: "challenge",
        title: loc("Use output as input", "Ausgabe als Eingabe"),
        story: loc("You want a sentence that contains a number that a command computes.", "Du willst einen Satz, der eine Zahl enthält, die ein Befehl berechnet."),
        task: loc(
            "Print `There are N files here` where N is the number of entries in the current folder (computed, not typed).",
            "Gib `There are N files here` aus, wobei N die Anzahl der Einträge im aktuellen Ordner ist (berechnet, nicht getippt).",
        ),
        concept: loc(
            "`$(command)` is replaced by what the command prints. Inside double quotes you can mix it with text: `\"Today is $(date +%F)\"`.",
            "`$(befehl)` wird durch die Ausgabe des Befehls ersetzt. In doppelten Anführungszeichen lässt es sich mit Text mischen: `\"Heute ist $(date +%F)\"`.",
        ),
        // No folder in here: the sentence counts every entry as a file.
        fs: { "a.txt": "", "b.txt": "", "c.txt": "" },
        goal: {
            kind: "output",
            solution: 'echo "There are $(ls | wc -l) files here"',
            variants: [{ "x": "", "y": "" }],
        },
        mustUse: ["echo", "wc"],
        hints: [
            loc("`$(ls | wc -l)` inside an `echo` string.", "`$(ls | wc -l)` innerhalb eines `echo`-Texts."),
            loc('`echo "There are $(ls | wc -l) files here"`', '`echo "There are $(ls | wc -l) files here"`'),
        ],
    },
    {
        id: "script-hello",
        kind: "challenge",
        title: loc("Your first script", "Dein erstes Skript"),
        story: loc("A script is a file full of commands. Write one that greets the world.", "Ein Skript ist eine Datei voller Befehle. Schreibe eines, das die Welt begrüßt."),
        task: loc(
            "Create an executable script `hello.sh` that prints `Hello, Shell!`. Open an editor with `nano hello.sh`, save it, then make it executable with `chmod +x`.",
            "Erstelle ein ausführbares Skript `hello.sh`, das `Hello, Shell!` ausgibt. Öffne einen Editor mit `nano hello.sh`, speichere und mache es dann mit `chmod +x` ausführbar.",
        ),
        concept: loc(
            "A script starts with a shebang line, `#!/bin/bash`, which names the interpreter. After `chmod +x` you run it as `./hello.sh`: the `./` says “in this folder”, since the current folder is not in `PATH`.",
            "Ein Skript beginnt mit einer Shebang-Zeile, `#!/bin/bash`, die den Interpreter nennt. Nach `chmod +x` startest du es mit `./hello.sh`: Das `./` bedeutet „in diesem Ordner“, denn der aktuelle Ordner ist nicht im `PATH`.",
        ),
        fs: {},
        goal: {
            kind: "script",
            path: "hello.sh",
            executable: true,
            cases: [{ stdout: "Hello, Shell!" }],
            solution: { content: '#!/bin/bash\necho "Hello, Shell!"\n', mode: 0o755 },
        },
        hints: [
            loc("File content: a shebang line and an `echo`.", "Dateiinhalt: eine Shebang-Zeile und ein `echo`."),
            loc("Do not forget `chmod +x hello.sh`.", "Vergiss `chmod +x hello.sh` nicht."),
        ],
    },
    {
        id: "script-args",
        kind: "challenge",
        title: loc("Scripts with arguments", "Skripte mit Argumenten"),
        story: loc("A script that always says the same thing is boring.", "Ein Skript, das immer dasselbe sagt, ist langweilig."),
        task: loc(
            "Write `greet.sh` so that `./greet.sh Ana` prints `Hello, Ana!`.",
            "Schreibe `greet.sh` so, dass `./greet.sh Ana` die Ausgabe `Hello, Ana!` liefert.",
        ),
        concept: loc(
            "Inside a script `$1` is the first argument, `$2` the second, `$#` how many there are, `$@` all of them, `$0` the script's own name.",
            "In einem Skript ist `$1` das erste Argument, `$2` das zweite, `$#` die Anzahl, `$@` alle zusammen, `$0` der Name des Skripts selbst.",
        ),
        fs: {},
        goal: {
            kind: "script",
            path: "greet.sh",
            executable: true,
            cases: [
                { args: ["Ana"], stdout: "Hello, Ana!" },
                { args: ["Dr. Who"], stdout: "Hello, Dr. Who!" },
            ],
            solution: { content: '#!/bin/bash\necho "Hello, $1!"\n', mode: 0o755 },
        },
        hints: [loc("Use `$1` inside double quotes.", "Nutze `$1` in doppelten Anführungszeichen."), loc('`echo "Hello, $1!"`', '`echo "Hello, $1!"`')],
    },
    {
        id: "script-if",
        kind: "challenge",
        title: loc("Decisions", "Entscheidungen"),
        story: loc("Scripts become useful when they react to the world.", "Skripte werden nützlich, wenn sie auf die Welt reagieren."),
        task: loc(
            "Write `exists.sh`: given a file name as argument, print `found` if that file exists and `missing` if it does not.",
            "Schreibe `exists.sh`: Zu einem Dateinamen als Argument gibt es `found` aus, wenn die Datei existiert, sonst `missing`.",
        ),
        concept: loc(
            "`if CONDITION; then ...; else ...; fi` branches. `[ -f FILE ]` is true for an existing regular file, `[ -d DIR ]` for a folder, `[ -z \"$x\" ]` for an empty string, `[ \"$a\" = \"$b\" ]` compares strings, `-eq -lt -gt` compare numbers.",
            "`if BEDINGUNG; then ...; else ...; fi` verzweigt. `[ -f DATEI ]` gilt für eine vorhandene normale Datei, `[ -d ORDNER ]` für einen Ordner, `[ -z \"$x\" ]` für einen leeren Text, `[ \"$a\" = \"$b\" ]` vergleicht Texte, `-eq -lt -gt` vergleichen Zahlen.",
        ),
        fs: { "present.txt": "here\n" },
        goal: {
            kind: "script",
            path: "exists.sh",
            executable: true,
            cases: [
                { args: ["present.txt"], stdout: "found" },
                { args: ["nothing.txt"], stdout: "missing" },
                { args: ["other"], files: { other: "x" }, stdout: "found" },
            ],
            solution: {
                content: '#!/bin/bash\nif [ -f "$1" ]; then\n    echo found\nelse\n    echo missing\nfi\n',
                mode: 0o755,
            },
        },
        hints: [loc("`if [ -f \"$1\" ]; then`", "`if [ -f \"$1\" ]; then`"), loc("Do not forget `fi` at the end.", "Vergiss das `fi` am Ende nicht.")],
    },
    {
        id: "script-for",
        kind: "challenge",
        title: loc("Loops", "Schleifen"),
        story: loc("Repeating work is what computers are for.", "Wiederholte Arbeit ist das, wofür Computer da sind."),
        task: loc(
            "Write `list.sh` that prints the name of every `.txt` file in the current folder as `- NAME`, one per line.",
            "Schreibe `list.sh`, das den Namen jeder `.txt`-Datei im aktuellen Ordner als `- NAME` ausgibt, einen pro Zeile.",
        ),
        concept: loc(
            "`for x in LIST; do ...; done` runs the body once per item. The list can be a wildcard: `for f in *.txt`. Use `\"$f\"` in quotes so names with spaces survive.",
            "`for x in LISTE; do ...; done` führt den Rumpf einmal pro Element aus. Die Liste kann ein Platzhalter sein: `for f in *.txt`. Schreibe `\"$f\"` in Anführungszeichen, damit Namen mit Leerzeichen heil bleiben.",
        ),
        fs: { "a.txt": "", "b.txt": "", "c.md": "" },
        goal: {
            kind: "script",
            path: "list.sh",
            executable: true,
            cases: [
                { stdout: "- a.txt\n- b.txt" },
                { files: { "z.txt": "", "m.txt": "" }, stdout: "- a.txt\n- b.txt\n- m.txt\n- z.txt" },
            ],
            solution: { content: '#!/bin/bash\nfor f in *.txt; do\n    echo "- $f"\ndone\n', mode: 0o755 },
        },
        hints: [loc("`for f in *.txt; do ... done`", "`for f in *.txt; do ... done`")],
    },
    {
        id: "script-while-read",
        kind: "challenge",
        title: loc("Read line by line", "Zeile für Zeile lesen"),
        story: loc("`names.txt` holds one name per line.", "`names.txt` enthält pro Zeile einen Namen."),
        task: loc(
            "Write `hellos.sh` that prints `Hello NAME` for every line of `names.txt`.",
            "Schreibe `hellos.sh`, das für jede Zeile von `names.txt` `Hello NAME` ausgibt.",
        ),
        concept: loc(
            "`while read -r line; do ...; done < file` reads a file line by line. `read -r` keeps backslashes as they are. `while` also takes a test: `while [ $i -gt 0 ]; do ...; done` repeats as long as it holds.",
            "`while read -r zeile; do ...; done < datei` liest eine Datei Zeile für Zeile. `read -r` lässt Backslashes unverändert. `while` nimmt auch eine Bedingung: `while [ $i -gt 0 ]; do ...; done` wiederholt, solange sie gilt.",
        ),
        fs: { "names.txt": NAMES },
        goal: {
            kind: "script",
            path: "hellos.sh",
            executable: true,
            cases: [{ stdout: "Hello Ana\nHello Ben\nHello Cleo" }, { files: { "names.txt": "Zed\n" }, stdout: "Hello Zed" }],
            solution: {
                content: '#!/bin/bash\nwhile read -r name; do\n    echo "Hello $name"\ndone < names.txt\n',
                mode: 0o755,
            },
        },
        hints: [loc("`done < names.txt` feeds the loop.", "`done < names.txt` füttert die Schleife.")],
    },
    {
        id: "script-function",
        kind: "challenge",
        title: loc("Functions", "Funktionen"),
        story: loc("Code you use twice deserves a name.", "Code, den du zweimal brauchst, verdient einen Namen."),
        task: loc(
            "Write `squares.sh` that defines a function `square` and prints a line `N squared is M` for every argument N, where M is N times N.",
            "Schreibe `squares.sh`, das eine Funktion `square` definiert und für jedes Argument N eine Zeile `N squared is M` ausgibt. M ist dabei N mal N.",
        ),
        concept: loc(
            "`name() { ...; }` defines a function; inside it, `$1` is the function's own first argument. `$(( ... ))` does integer maths. `for x in \"$@\"` loops over all arguments.",
            "`name() { ...; }` definiert eine Funktion; darin ist `$1` das erste Argument der Funktion. `$(( ... ))` rechnet mit ganzen Zahlen. `for x in \"$@\"` läuft über alle Argumente.",
        ),
        fs: {},
        goal: {
            kind: "script",
            path: "squares.sh",
            executable: true,
            requires: [
                {
                    test: source =>
                        /(^|[;&|{]|\n)\s*(function\s+square\b|square\s*\(\s*\))/.test(source) &&
                        /(^|[;|&({\n]|\bdo\b|\bthen\b)\s*square[ \t]+["'$0-9]/.test(source),
                    say: loc(
                        "The output is right. Now do the work in a function: define `square` and call it for every argument.",
                        "Die Ausgabe stimmt. Erledige die Arbeit jetzt in einer Funktion: Definiere `square` und rufe sie für jedes Argument auf.",
                    ),
                },
            ],
            cases: [
                { args: ["3"], stdout: "3 squared is 9" },
                { args: ["2", "5", "12"], stdout: "2 squared is 4\n5 squared is 25\n12 squared is 144" },
            ],
            solution: {
                content: '#!/bin/bash\nsquare() {\n    echo "$1 squared is $(( $1 * $1 ))"\n}\nfor n in "$@"; do\n    square "$n"\ndone\n',
                mode: 0o755,
            },
        },
        hints: [loc("Define the function first, then call it.", "Definiere die Funktion zuerst, dann rufe sie auf.")],
    },
    {
        id: "script-exit-status",
        kind: "challenge",
        title: loc("Exit codes and usage", "Exit-Codes und Hilfetext"),
        story: loc("Good scripts tell their caller whether they worked.", "Gute Skripte sagen ihrem Aufrufer, ob es geklappt hat."),
        task: loc(
            "Write `need.sh`: without arguments print exactly `usage: need.sh NAME` and exit with status 1; with an argument like `Ana` print `ok Ana` and exit with 0.",
            "Schreibe `need.sh`: Ohne Argumente gibt es genau `usage: need.sh NAME` aus und endet mit Status 1; mit einem Argument wie `Ana` gibt es `ok Ana` aus und endet mit 0.",
        ),
        concept: loc(
            "`exit N` ends a script with status N (0 = success). `$#` counts the arguments: `if [ $# -eq 0 ]; then ...; fi`. The caller can read the status with `$?`.",
            "`exit N` beendet ein Skript mit Status N (0 = Erfolg). `$#` zählt die Argumente: `if [ $# -eq 0 ]; then ...; fi`. Der Aufrufer liest den Status mit `$?`.",
        ),
        fs: {},
        goal: {
            kind: "script",
            path: "need.sh",
            executable: true,
            cases: [
                { stdout: "usage: need.sh NAME", status: 1 },
                { args: ["Ana"], stdout: "ok Ana", status: 0 },
                { args: ["Ben"], stdout: "ok Ben", status: 0 },
            ],
            solution: {
                content: '#!/bin/bash\nif [ $# -eq 0 ]; then\n    echo "usage: need.sh NAME"\n    exit 1\nfi\necho "ok $1"\n',
                mode: 0o755,
            },
        },
        hints: [loc("`exit 1` stops right there.", "`exit 1` stoppt genau dort.")],
    },
    {
        id: "script-case",
        kind: "challenge",
        title: loc("Many branches", "Viele Zweige"),
        story: loc("Several `if`s in a row get ugly. `case` is tidier.", "Mehrere `if`s hintereinander werden hässlich. `case` ist aufgeräumter."),
        task: loc(
            "Write `answer.sh`: for the argument `yes` or `y` print `OK`, for `no` or `n` print `Cancelled`, for anything else `Unknown`.",
            "Schreibe `answer.sh`: Für das Argument `yes` oder `y` gib `OK` aus, für `no` oder `n` gib `Cancelled` aus, für alles andere `Unknown`.",
        ),
        concept: loc(
            "`case $x in a|b) ...;; c) ...;; *) ...;; esac` compares against patterns. `|` means “or”, `*` is the catch-all, `;;` ends a branch.",
            "`case $x in a|b) ...;; c) ...;; *) ...;; esac` vergleicht mit Mustern. `|` heißt „oder“, `*` fängt alles, `;;` beendet einen Zweig.",
        ),
        fs: {},
        goal: {
            kind: "script",
            path: "answer.sh",
            executable: true,
            cases: [
                { args: ["yes"], stdout: "OK" },
                { args: ["y"], stdout: "OK" },
                { args: ["no"], stdout: "Cancelled" },
                { args: ["n"], stdout: "Cancelled" },
                { args: ["maybe"], stdout: "Unknown" },
                { stdout: "Unknown" },
            ],
            solution: {
                content: '#!/bin/bash\ncase "$1" in\n    yes|y) echo OK ;;\n    no|n) echo Cancelled ;;\n    *) echo Unknown ;;\nesac\n',
                mode: 0o755,
            },
        },
        hints: [loc("Do not forget the `*)` branch.", "Vergiss den `*)`-Zweig nicht.")],
    },
    {
        id: "script-fizzbuzz",
        kind: "challenge",
        title: loc("A classic", "Ein Klassiker"),
        story: loc("Every programmer writes this once.", "Jeder Programmierer schreibt das einmal."),
        task: loc(
            "Write `fizz.sh` that prints the numbers from 1 to the argument N, one per line, but `Fizz` for multiples of 3, `Buzz` for multiples of 5 and `FizzBuzz` for both.",
            "Schreibe `fizz.sh`, das die Zahlen von 1 bis zum Argument N ausgibt, eine pro Zeile, aber `Fizz` bei Vielfachen von 3, `Buzz` bei Vielfachen von 5 und `FizzBuzz` bei beiden.",
        ),
        concept: loc(
            "`$(( a % b ))` is the remainder of a divided by b. `seq 1 $1` prints a number sequence you can loop over. `(( i % 15 == 0 ))` and `[ $((i % 15)) -eq 0 ]` both test whether `i` is a multiple of 15. `if ...; elif ...; else ...; fi` checks several cases in turn.",
            "`$(( a % b ))` ist der Rest von a geteilt durch b. `seq 1 $1` gibt eine Zahlenfolge aus, die du mit einer Schleife durchlaufen kannst. `(( i % 15 == 0 ))` und `[ $((i % 15)) -eq 0 ]` prüfen beide, ob `i` ein Vielfaches von 15 ist. `if ...; elif ...; else ...; fi` prüft mehrere Fälle nacheinander.",
        ),
        fs: {},
        goal: {
            kind: "script",
            path: "fizz.sh",
            executable: true,
            cases: [
                { args: ["5"], stdout: "1\n2\nFizz\n4\nBuzz" },
                { args: ["15"], stdout: "1\n2\nFizz\n4\nBuzz\nFizz\n7\n8\nFizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz" },
            ],
            solution: {
                content:
                    '#!/bin/bash\nfor i in $(seq 1 "$1"); do\n    if [ $((i % 15)) -eq 0 ]; then\n        echo FizzBuzz\n    elif [ $((i % 3)) -eq 0 ]; then\n        echo Fizz\n    elif [ $((i % 5)) -eq 0 ]; then\n        echo Buzz\n    else\n        echo "$i"\n    fi\ndone\n',
                mode: 0o755,
            },
        },
        hints: [loc("Test for 15 first.", "Teste zuerst auf 15."), loc("`elif` chains the checks.", "`elif` verkettet die Prüfungen.")],
    },
    {
        id: "script-backup",
        kind: "challenge",
        title: loc("Capstone: a backup script", "Abschluss: ein Backup-Skript"),
        story: loc(
            "Time to put everything together: a tool you could really use.",
            "Zeit, alles zusammenzusetzen: ein Werkzeug, das du wirklich gebrauchen könntest.",
        ),
        task: loc(
            "Write `backup.sh`: create a folder `backup` (if it does not exist yet), copy every `.txt` file of the current folder into it, and print `Backed up N files` with the right N. Run it with `./backup.sh` once so that `backup` exists.",
            "Schreibe `backup.sh`: Lege einen Ordner `backup` an (falls er noch nicht existiert), kopiere jede `.txt`-Datei des aktuellen Ordners hinein und gib `Backed up N files` mit der richtigen Zahl N aus. Führe es einmal mit `./backup.sh` aus, damit `backup` existiert.",
        ),
        concept: loc(
            "Combine what you know: `mkdir -p`, a `for` loop, `cp`, a counter with `n=$((n + 1))`. Variables start empty; set `n=0` first.",
            "Verbinde, was du kennst: `mkdir -p`, eine `for`-Schleife, `cp`, einen Zähler mit `n=$((n + 1))`. Variablen sind anfangs leer; setze zuerst `n=0`.",
        ),
        fs: { "a.txt": "A\n", "b.txt": "B\n", "c.txt": "C\n", "photo.jpg": "J" },
        goal: {
            kind: "script",
            path: "backup.sh",
            executable: true,
            requires: [
                {
                    test: (_source, after) => isDir(after, "backup") && ["a.txt", "b.txt", "c.txt"].every(name => text(after, name) !== null && text(after, `backup/${name}`) === text(after, name)),
                    say: loc(
                        "The message is right, but the files are not backed up: after the script, `backup` must hold a copy of every `.txt` file, and the originals must stay.",
                        "Die Meldung stimmt, aber die Dateien sind nicht gesichert: Nach dem Skript muss in `backup` eine Kopie jeder `.txt`-Datei liegen, und die Originale müssen bleiben.",
                    ),
                },
            ],
            cases: [
                { stdout: "Backed up 3 files" },
                { files: { "d.txt": "D\n", "e.txt": "E\n" }, stdout: "Backed up 5 files" },
            ],
            solution: {
                content:
                    '#!/bin/bash\nmkdir -p backup\nn=0\nfor f in *.txt; do\n    cp "$f" backup/\n    n=$((n + 1))\ndone\necho "Backed up $n files"\n',
                mode: 0o755,
            },
        },
        hints: [
            loc("Count inside the loop.", "Zähle innerhalb der Schleife."),
            loc("Print the summary after `done`.", "Gib die Zusammenfassung nach `done` aus."),
        ],
        after: loc(
            "You wrote a real tool. Cron, a scheduler, can now run it every night.",
            "Du hast ein echtes Werkzeug geschrieben. Cron, ein Zeitplaner, kann es jetzt jede Nacht ausführen.",
        ),
    },
    {
        id: "pro-quiz",
        kind: "quiz",
        title: loc("Scripting check", "Check: Skripte", "title of a short quiz"),
        story: loc("A last look at the traps scripts have.", "Ein letzter Blick auf die Fallen von Skripten."),
        task: loc("Answer all questions.", "Beantworte alle Fragen."),
        concept: loc(
            "A script carries on after a failed command unless you tell it not to: `set -e` near the top makes it stop at the first command that fails, `set +e` switches that off again.",
            "Ein Skript macht nach einem fehlgeschlagenen Befehl weiter, wenn du nichts anderes sagst: `set -e` am Anfang lässt es beim ersten fehlgeschlagenen Befehl anhalten, `set +e` schaltet das wieder ab.",
        ),
        fs: {},
        hints: [],
        quiz: [
            {
                prompt: loc("Why quote variables: `\"$file\"` instead of `$file`?", "Warum setzt man Variablen in Anführungszeichen, also `\"$file\"` statt `$file`?"),
                choices: [
                    loc("Names with spaces would otherwise split into several words", "Namen mit Leerzeichen würden sonst in mehrere Wörter zerfallen"),
                    loc("It makes the script faster", "Das macht das Skript schneller"),
                    loc("It is only for style", "Das ist nur Stil"),
                ],
                answer: 0,
                explain: loc("Unquoted, the shell splits the value at spaces and expands wildcards.", "Ohne Anführungszeichen teilt die Shell den Wert an Leerzeichen und ersetzt Platzhalter."),
            },
            {
                prompt: loc("What does `$#` hold?", "Was enthält `$#`?"),
                choices: [loc("The number of arguments", "Die Anzahl der Argumente"), loc("The exit status", "Den Exit-Status"), loc("The script name", "Den Skriptnamen")],
                answer: 0,
                explain: loc("`$?` is the status, `$0` the name.", "`$?` ist der Status, `$0` der Name."),
            },
            {
                prompt: loc("`./run.sh` says “Permission denied”. What is the most likely fix?", "`./run.sh` meldet „Permission denied“. Was ist die wahrscheinlichste Lösung?"),
                choices: [loc("`chmod +x run.sh`", "`chmod +x run.sh`"), loc("`rm run.sh`", "`rm run.sh`"), loc("`export run.sh`", "`export run.sh`")],
                answer: 0,
                explain: loc("The file lacks the execute bit. `bash run.sh` would work without it.", "Der Datei fehlt das Ausführen-Bit. `bash run.sh` ginge auch ohne."),
            },
            {
                prompt: loc("Which line makes a script stop at the first failing command?", "Welche Zeile lässt ein Skript beim ersten fehlschlagenden Befehl anhalten?"),
                choices: [loc("`set -e`", "`set -e`"), loc("`set +e`", "`set +e`"), loc("`exit 0`", "`exit 0`")],
                answer: 0,
                explain: loc("`set -e` exits on the first error; it is a common safety net.", "`set -e` beendet das Skript beim ersten Fehler; ein verbreitetes Sicherheitsnetz."),
            },
        ],
    },
];

export { exists, inCwd, names, text };
