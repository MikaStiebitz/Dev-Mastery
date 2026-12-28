import { exists, group, isLink, linkTarget, mode, names, owner, text } from "~/engine/checks";
import { gunzipData, tarball, unpackTar } from "~/shell/archive";
import { EPOCH, normalizePath } from "~/shell/vfs";
import { loc, same, type HomeFs, type Level } from "../types";

const LOG = [
    "2026-12-06 08:01:12 INFO  server started",
    "2026-12-06 08:02:45 WARN  disk almost full",
    "2026-12-06 08:03:10 ERROR database timeout",
    "2026-12-06 08:03:11 INFO  retrying",
    "2026-12-06 08:05:00 ERROR cannot read config",
    "2026-12-06 08:06:30 INFO  user login: ana",
    "2026-12-06 08:07:02 error lowercase failure",
    "2026-12-06 08:09:55 INFO  user login: ben",
    "2026-12-06 08:10:01 ERROR database timeout",
    "",
].join("\n");

const LOG_B = "2026-12-07 07:00:00 INFO  boot\n2026-12-07 07:00:09 ERROR no network\n2026-12-07 07:01:00 INFO  ready\n";

const FRUIT = "banana\napple\ncherry\napple\nbanana\napple\ndate\n";

const SALES = "region,rep,units,price\nnorth,ana,12,4.5\nsouth,ben,7,10\nnorth,cleo,20,3\neast,dan,5,12.5\nsouth,eva,9,8\n";

const SRC: HomeFs = {
    "src/app.py": "import os\n# TODO: handle errors\nprint('app')\n",
    "src/util.py": "def helper():\n    return 1\n# TODO: write tests\n",
    "src/notes/ideas.md": "# Ideas\nTODO: dark mode\n",
    "src/README.md": "Project readme\n",
    "src/data/big.dat": "x".repeat(2400),
    "src/data/small.dat": "tiny",
};

const ACCESS_LOG = "GET /index.html 200\n".repeat(30);

const PROJECT: Readonly<Record<string, string>> = {
    "project/README.md": "# Project\nHow to run it.\n",
    "project/src/main.py": "print('start')\n",
    "project/data/list.csv": "id,name\n1,ana\n2,ben\n",
};

const BACKUP: Readonly<Record<string, string>> = {
    "notes/todo.txt": "water the plants\n",
    "notes/ideas.md": "# Ideas\n",
    "contacts.csv": "name,phone\nana,555-1234\n",
};

/** What `project.tar.gz` holds, as paths without a leading "./"; null when there is no such archive. */
const packed = (content: string | null) => {
    const data = content === null ? null : gunzipData(content)?.data;
    const entries = data ? unpackTar(data) : null;
    return entries && new Map(entries.map(entry => [entry.path.replace(/^(\.\/)+/, ""), entry.content]));
};

/** `/var/www/site/uploads` and everything in it. */
const UPLOADS = ["", "/logo.png", "/old", "/old/banner.png"].map(path => `/var/www/site/uploads${path}`);

export const ADVANCED: readonly Level[] = [
    {
        id: "pipe-intro",
        kind: "challenge",
        title: loc("Connect two commands", "Zwei Befehle verbinden"),
        story: loc(
            "Small tools that do one thing well become powerful when you chain them. The glue is the pipe.",
            "Kleine Werkzeuge, die genau eins gut können, werden mächtig, wenn man sie verkettet. Der Kleber ist die Pipe.",
        ),
        task: loc(
            "Count how many entries are in the current folder: send the output of `ls` into `wc -l`.",
            "Zähle, wie viele Einträge im aktuellen Ordner liegen: Leite die Ausgabe von `ls` in `wc -l`.",
        ),
        concept: loc(
            "`A | B` connects A's output to B's input. Nothing is saved in between: the text just flows.",
            "`A | B` verbindet die Ausgabe von A mit der Eingabe von B. Dazwischen wird nichts gespeichert: Der Text fließt einfach.",
        ),
        fs: { "a.txt": "1", "b.txt": "2", "c.md": "3", "d.md": "4", "e.sh": "5", "photos/x.jpg": "j" },
        goal: { kind: "output", solution: "ls | wc -l", variants: [{ "one": "1", "two": "2" }] },
        mustUse: ["ls", "wc"],
        hints: [loc("The pipe key is `|`.", "Das Pipe-Zeichen ist `|`."), loc("`ls | wc -l`", "`ls | wc -l`")],
        after: loc("This is the Unix way: tools that talk through text.", "Das ist der Unix-Weg: Werkzeuge, die über Text reden."),
    },
    {
        id: "sort-lines",
        kind: "challenge",
        title: loc("Put it in order", "Ordnung schaffen"),
        story: loc("`fruit.txt` is a jumble.", "`fruit.txt` ist ein Durcheinander."),
        task: loc("Print the lines of `fruit.txt` sorted alphabetically.", "Gib die Zeilen von `fruit.txt` alphabetisch sortiert aus."),
        concept: loc(
            "`sort` orders lines. `-r` reverses, `-n` sorts numbers by value, `-u` drops duplicates.",
            "`sort` ordnet Zeilen. `-r` kehrt um, `-n` sortiert Zahlen nach Wert, `-u` entfernt Doppelte.",
        ),
        fs: { "fruit.txt": FRUIT },
        goal: { kind: "output", solution: "sort fruit.txt", variants: [{ "fruit.txt": "zebra\nmango\nkiwi\n" }] },
        mustUse: ["sort"],
        hints: [loc("One word.", "Ein Wort."), loc("`sort fruit.txt`", "`sort fruit.txt`")],
    },
    {
        id: "uniq-count",
        kind: "challenge",
        title: loc("Count the repeats", "Wiederholungen zählen"),
        story: loc(
            "How often does each fruit appear in `fruit.txt`?",
            "Wie oft kommt jede Frucht in `fruit.txt` vor?",
        ),
        task: loc(
            "Print every distinct fruit with the number of times it occurs.",
            "Gib jede verschiedene Frucht mit der Anzahl ihres Vorkommens aus.",
        ),
        concept: loc(
            "`uniq` only merges *neighbouring* equal lines, so sort first. `uniq -c` prefixes each line with its count.",
            "`uniq` fasst nur *benachbarte* gleiche Zeilen zusammen, also zuerst sortieren. `uniq -c` setzt die Anzahl vor jede Zeile.",
        ),
        fs: { "fruit.txt": FRUIT },
        goal: { kind: "output", solution: "sort fruit.txt | uniq -c", sortLines: true, variants: [{ "fruit.txt": "x\ny\nx\nz\nz\nz\n" }] },
        mustUse: ["sort", "uniq"],
        hints: [
            loc("`uniq` needs sorted input.", "`uniq` braucht sortierte Eingabe."),
            loc("`sort fruit.txt | uniq -c`", "`sort fruit.txt | uniq -c`"),
        ],
    },
    {
        id: "grep-basic",
        kind: "challenge",
        title: loc("Find the needle", "Die Nadel finden"),
        story: loc("`app.log` is long. You only want the failures.", "`app.log` ist lang. Du willst nur die Fehler."),
        task: loc("Print only the lines of `app.log` that contain `ERROR`.", "Gib nur die Zeilen von `app.log` aus, die `ERROR` enthalten."),
        concept: loc(
            "`grep PATTERN FILE` prints the lines that match. Matching is case-sensitive.",
            "`grep MUSTER DATEI` gibt die passenden Zeilen aus. Die Suche unterscheidet Groß- und Kleinschreibung.",
        ),
        fs: { "app.log": LOG },
        goal: { kind: "output", solution: "grep ERROR app.log", variants: [{ "app.log": LOG_B }] },
        mustUse: ["grep"],
        hints: [loc("`grep WORD FILE`", "`grep WORT DATEI`"), loc("`grep ERROR app.log`", "`grep ERROR app.log`")],
    },
    {
        id: "grep-count",
        kind: "challenge",
        title: loc("How many errors?", "Wie viele Fehler?"),
        story: loc("The boss asks for a number, not a list.", "Der Chef will eine Zahl, keine Liste."),
        task: loc(
            "Print just the number of lines in `app.log` containing `ERROR` or `error`, ignoring case.",
            "Gib nur die Anzahl der Zeilen in `app.log` aus, die `ERROR` oder `error` enthalten, egal in welcher Schreibweise.",
        ),
        concept: loc(
            "`-i` ignores case, `-c` counts matching lines, `-v` inverts (lines that do *not* match), `-n` shows line numbers.",
            "`-i` ignoriert Groß-/Kleinschreibung, `-c` zählt passende Zeilen, `-v` kehrt um (Zeilen, die *nicht* passen), `-n` zeigt Zeilennummern.",
        ),
        fs: { "app.log": LOG },
        goal: { kind: "output", solution: "grep -ic error app.log", variants: [{ "app.log": LOG_B }] },
        mustUse: ["grep"],
        hints: [
            loc("Combine `-i` and `-c`.", "Kombiniere `-i` und `-c`."),
            loc("`grep -ic error app.log`", "`grep -ic error app.log`"),
        ],
    },
    {
        id: "grep-invert",
        kind: "challenge",
        title: loc("Everything but", "Alles außer"),
        story: loc("You want the log without the noisy INFO lines.", "Du willst das Log ohne die lauten INFO-Zeilen."),
        task: loc("Print all lines of `app.log` that do *not* contain `INFO`.", "Gib alle Zeilen von `app.log` aus, die `INFO` *nicht* enthalten."),
        fs: { "app.log": LOG },
        goal: { kind: "output", solution: "grep -v INFO app.log", variants: [{ "app.log": LOG_B }] },
        mustUse: ["grep"],
        hints: [loc("`-v` flips the match.", "`-v` dreht die Suche um."), loc("`grep -v INFO app.log`", "`grep -v INFO app.log`")],
    },
    {
        id: "grep-recursive",
        kind: "challenge",
        title: loc("Search everywhere", "Überall suchen"),
        story: loc(
            "Somewhere in `src` there are `TODO` comments. Find every one of them.",
            "Irgendwo in `src` stehen `TODO`-Kommentare. Finde jeden einzelnen.",
        ),
        task: loc(
            "Search `src` recursively for `TODO` and show file name and line number of each hit.",
            "Durchsuche `src` rekursiv nach `TODO` und zeige zu jedem Treffer Dateiname und Zeilennummer.",
        ),
        concept: loc(
            "`grep -r PATTERN DIR` searches every file below DIR. With `-n` you also see the line number.",
            "`grep -r MUSTER ORDNER` durchsucht jede Datei unterhalb von ORDNER. Mit `-n` siehst du auch die Zeilennummer.",
        ),
        fs: SRC,
        goal: {
            kind: "output",
            solution: "grep -rn TODO src",
            alternatives: ["grep -rn TODO ./src"],
            sortLines: true,
            variants: [{ "src/a.txt": "nothing\n", "src/sub/b.txt": "TODO one\nTODO two\n", "notes.txt": "TODO outside src\n" }],
        },
        mustUse: ["grep"],
        hints: [loc("`-r` for recursive, `-n` for numbers.", "`-r` für rekursiv, `-n` für Nummern."), loc("`grep -rn TODO src`", "`grep -rn TODO src`")],
    },
    {
        id: "grep-regex",
        kind: "challenge",
        title: loc("Patterns with power", "Muster mit Kraft"),
        story: loc(
            "`people.txt` lists names and phone numbers. You need the lines with a number like `555-1234`.",
            "In `people.txt` stehen Namen und Telefonnummern. Du brauchst die Zeilen mit einer Nummer wie `555-1234`.",
        ),
        task: loc(
            "Print the lines of `people.txt` that contain three digits, a dash, then four digits.",
            "Gib die Zeilen von `people.txt` aus, die drei Ziffern, einen Bindestrich und vier Ziffern enthalten.",
        ),
        concept: loc(
            "A regular expression describes a shape of text. `[0-9]` is one digit, `{3}` repeats what stands before it three times (`a{3}` matches `aaa`), `.` is any character, `^` and `$` mark line start and end. `grep -E` enables the extended syntax.",
            "Ein regulärer Ausdruck beschreibt eine Textform. `[0-9]` ist eine Ziffer, `{3}` wiederholt das, was davor steht, dreimal (`a{3}` passt auf `aaa`), `.` ist ein beliebiges Zeichen, `^` und `$` markieren Zeilenanfang und -ende. `grep -E` aktiviert die erweiterte Syntax.",
        ),
        fs: { "people.txt": "Ana 555-1234\nBen no phone\nCleo 555-9876\nDan 55-123\nEva 555-0001 (work)\n" },
        goal: {
            kind: "output",
            solution: "grep -E '[0-9]{3}-[0-9]{4}' people.txt",
            variants: [{ "people.txt": "x 123-4567\ny 12-345\nz 999-8888 ok\n" }],
        },
        mustUse: ["grep"],
        hints: [
            loc("Use `grep -E` and a character class like `[0-9]`.", "Nimm `grep -E` und eine Zeichenklasse wie `[0-9]`."),
            loc("`grep -E '[0-9]{3}-[0-9]{4}' people.txt`", "`grep -E '[0-9]{3}-[0-9]{4}' people.txt`"),
        ],
    },
    {
        id: "cut-columns",
        kind: "challenge",
        title: loc("Pick a column", "Eine Spalte herauspicken"),
        story: loc("`sales.csv` has several columns. You only want the reps.", "`sales.csv` hat mehrere Spalten. Du willst nur die Vertriebsleute."),
        task: loc("Print the second column (`rep`) of `sales.csv`, header included.", "Gib die zweite Spalte (`rep`) von `sales.csv` aus, samt Kopfzeile."),
        concept: loc(
            "`cut -d, -f2` splits every line at commas (`-d`) and keeps field 2 (`-f`). Lists work too: `-f1,3`.",
            "`cut -d, -f2` teilt jede Zeile an Kommas (`-d`) und behält Feld 2 (`-f`). Listen gehen auch: `-f1,3`.",
        ),
        fs: { "sales.csv": SALES },
        goal: { kind: "output", solution: "cut -d, -f2 sales.csv", variants: [{ "sales.csv": "a,b,c\n1,2,3\n" }] },
        mustUse: ["cut"],
        hints: [loc("The delimiter is a comma.", "Der Trenner ist ein Komma."), loc("`cut -d, -f2 sales.csv`", "`cut -d, -f2 sales.csv`")],
    },
    {
        id: "sort-numeric",
        kind: "challenge",
        title: loc("Top of the list", "Spitzenreiter"),
        story: loc("Which three rows of `sales.csv` sold the most units?", "Welche drei Zeilen von `sales.csv` haben die meisten Einheiten verkauft?"),
        task: loc(
            "Skip the header, sort the rows by the number in column 3 (largest first) and print the top three.",
            "Überspringe die Kopfzeile, sortiere die Zeilen nach der Zahl in Spalte 3 (größte zuerst) und gib die obersten drei aus.",
        ),
        concept: loc(
            "`sort -t, -k3 -nr` splits at commas, sorts by field 3 as a number (`-n`), reversed (`-r`). `tail -n +2` starts at line 2, skipping the header.",
            "`sort -t, -k3 -nr` teilt an Kommas, sortiert nach Feld 3 als Zahl (`-n`), umgekehrt (`-r`). `tail -n +2` beginnt bei Zeile 2 und überspringt die Kopfzeile.",
        ),
        fs: { "sales.csv": SALES },
        goal: {
            kind: "output",
            solution: "tail -n +2 sales.csv | sort -t, -k3 -nr | head -n 3",
            variants: [{ "sales.csv": "h,h,h\nx,1,100\ny,2,5\nz,3,50\nw,4,7\n" }],
        },
        mustUse: ["sort", "head"],
        hints: [
            loc("Three steps: skip header, sort, take three.", "Drei Schritte: Kopfzeile weg, sortieren, drei nehmen."),
            loc("`tail -n +2 sales.csv | sort -t, -k3 -nr | head -n 3`", "`tail -n +2 sales.csv | sort -t, -k3 -nr | head -n 3`"),
        ],
    },
    {
        id: "find-name",
        kind: "challenge",
        title: loc("Where did I put it?", "Wo habe ich das hingelegt?"),
        story: loc("You know a file called `config.json` exists somewhere below `projects`.", "Du weißt, dass irgendwo unter `projects` eine Datei `config.json` liegt."),
        task: loc("Print the path of every file called `config.json` below `projects`.", "Gib den Pfad jeder Datei namens `config.json` unterhalb von `projects` aus."),
        concept: loc(
            "`find WHERE -name PATTERN` walks a folder tree and prints matches. Quote the pattern so the shell does not expand it first.",
            "`find WO -name MUSTER` durchläuft einen Ordnerbaum und gibt Treffer aus. Setze das Muster in Anführungszeichen, damit die Shell es nicht vorher ersetzt.",
        ),
        fs: {
            "projects/web/config.json": "{}",
            "projects/web/src/index.js": "js",
            "projects/api/config.json": "{}",
            "projects/api/config.yml": "a: 1",
            "projects/docs/readme.md": "doc",
            "old/config.json": "{}",
        },
        goal: {
            kind: "output",
            solution: "find projects -name config.json",
            alternatives: ["find ./projects -name config.json", "find ~/projects -name config.json"],
            sortLines: true,
            variants: [{ "projects/x/y/config.json": "{}", "projects/z.txt": "t" }],
        },
        mustUse: ["find"],
        hints: [loc("`find DIR -name NAME`", "`find ORDNER -name NAME`"), loc("`find projects -name config.json`", "`find projects -name config.json`")],
    },
    {
        id: "find-filters",
        kind: "challenge",
        title: loc("Find by size and type", "Nach Größe und Typ suchen"),
        story: loc("Disk space is tight. Which regular files in `src` are bigger than 1 kilobyte?", "Der Speicher wird knapp. Welche normalen Dateien in `src` sind größer als 1 Kilobyte?"),
        task: loc("List every regular file below `src` that is larger than 1k.", "Liste jede normale Datei unterhalb von `src` auf, die größer als 1k ist."),
        concept: loc(
            "`-type f` means regular files (`d` folders), `-size +1k` means more than 1 kilobyte, `-mtime -2` modified in the last two days. Tests combine: all must match.",
            "`-type f` heißt normale Dateien (`d` Ordner), `-size +1k` mehr als 1 Kilobyte, `-mtime -2` in den letzten zwei Tagen geändert. Tests lassen sich kombinieren: Alle müssen zutreffen.",
        ),
        fs: SRC,
        goal: {
            kind: "output",
            solution: "find src -type f -size +1k",
            alternatives: ["find ./src -type f -size +1k", "find ~/src -type f -size +1k"],
            variants: [{ "src/a": "x", "src/b/c": "y".repeat(5000) }],
        },
        mustUse: ["find"],
        hints: [loc("Two tests: `-type f` and `-size`.", "Zwei Tests: `-type f` und `-size`."), loc("`find src -type f -size +1k`", "`find src -type f -size +1k`")],
    },
    {
        id: "find-delete",
        kind: "challenge",
        title: loc("Sweep the temp files", "Temporäre Dateien wegfegen"),
        story: loc(
            "Editors left `.tmp` files all over `work`. Remove them, but leave everything else.",
            "Editoren haben überall in `work` `.tmp`-Dateien hinterlassen. Entferne sie, aber lass alles andere stehen.",
        ),
        task: loc("Delete every `.tmp` file below `work` with a single `find` command.", "Lösche jede `.tmp`-Datei unterhalb von `work` mit einem einzigen `find`-Befehl."),
        concept: loc(
            "`find ... -delete` removes the matches. `-exec CMD {} \\;` runs CMD for each match. Always run the `find` without the action first to see what it will touch.",
            "`find ... -delete` entfernt die Treffer. `-exec BEFEHL {} \\;` führt BEFEHL für jeden Treffer aus. Führe `find` zuerst ohne die Aktion aus, um zu sehen, was getroffen wird.",
        ),
        fs: {
            "work/a.tmp": "x",
            "work/a.txt": "keep",
            "work/sub/b.tmp": "x",
            "work/sub/deep/c.tmp": "x",
            "work/sub/deep/c.txt": "keep",
            "work/tmp.md": "keep",
        },
        goal: {
            kind: "state",
            check: s =>
                !exists(s, "work/a.tmp") &&
                !exists(s, "work/sub/b.tmp") &&
                !exists(s, "work/sub/deep/c.tmp") &&
                exists(s, "work/a.txt") &&
                exists(s, "work/sub/deep/c.txt") &&
                exists(s, "work/tmp.md"),
            solution: ["find work -name '*.tmp' -delete"],
        },
        mustUse: ["find"],
        notes: [
            {
                when: s => !exists(s, "work/a.txt") || !exists(s, "work/sub/deep/c.txt") || !exists(s, "work/tmp.md"),
                say: loc(
                    "Files that should stay are gone. `find` works from left to right: `-delete` must come after the test that picks the files. Press “Reset the folder” and try again.",
                    "Dateien, die bleiben sollten, sind weg. `find` arbeitet von links nach rechts: `-delete` muss hinter dem Test stehen, der die Dateien auswählt. Drücke „Ordner zurücksetzen“ und versuche es noch einmal.",
                ),
            },
        ],
        hints: [
            loc("Quote the pattern: `'*.tmp'`.", "Setze das Muster in Anführungszeichen: `'*.tmp'`."),
            loc("`find work -name '*.tmp' -delete`", "`find work -name '*.tmp' -delete`"),
        ],
    },
    {
        id: "xargs-pipeline",
        kind: "challenge",
        title: loc("Feed the results onward", "Ergebnisse weiterreichen"),
        story: loc(
            "`find` gives you file names. Now you want to know which of those files mention `TODO`.",
            "`find` liefert dir Dateinamen. Jetzt willst du wissen, welche dieser Dateien `TODO` erwähnen.",
        ),
        task: loc(
            "List the names of the `.py` files below `src` that contain `TODO`, using `find` and `xargs grep`.",
            "Liste die Namen der `.py`-Dateien unterhalb von `src` auf, die `TODO` enthalten, mit `find` und `xargs grep`.",
        ),
        concept: loc(
            "`xargs CMD` turns lines of input into arguments for CMD. `grep -l` prints only the names of matching files.",
            "`xargs BEFEHL` macht aus Eingabezeilen Argumente für BEFEHL. `grep -l` gibt nur die Namen passender Dateien aus.",
        ),
        fs: SRC,
        goal: {
            kind: "output",
            solution: "find src -name '*.py' | xargs grep -l TODO",
            alternatives: ["find ./src -name '*.py' | xargs grep -l TODO", "find ~/src -name '*.py' | xargs grep -l TODO"],
            sortLines: true,
            variants: [{ "src/a.py": "TODO\n", "src/b.py": "ok\n", "src/c.txt": "TODO\n" }],
        },
        mustUse: ["find", "xargs"],
        hints: [
            loc("`find ... | xargs grep -l TODO`", "`find ... | xargs grep -l TODO`"),
            loc("`find src -name '*.py' | xargs grep -l TODO`", "`find src -name '*.py' | xargs grep -l TODO`"),
        ],
    },
    {
        id: "redirect-errors",
        kind: "challenge",
        title: loc("Catch the errors", "Fehler abfangen"),
        story: loc(
            "Commands have two outputs: the normal one and one for errors. You want the errors in a file.",
            "Befehle haben zwei Ausgaben: die normale und eine für Fehler. Du willst die Fehler in einer Datei.",
        ),
        task: loc(
            "Run `ls missing-folder` so that its error message ends up in `errors.txt`.",
            "Führe `ls missing-folder` so aus, dass die Fehlermeldung in `errors.txt` landet.",
        ),
        concept: loc(
            "Output stream 1 is normal output, stream 2 is errors. `2> file` redirects errors, `> file` the normal output, `2>&1` joins errors into the normal stream, `2>/dev/null` throws them away.",
            "Ausgabekanal 1 ist die normale Ausgabe, Kanal 2 die Fehler. `2> datei` leitet Fehler um, `> datei` die normale Ausgabe, `2>&1` führt Fehler in den normalen Kanal, `2>/dev/null` wirft sie weg.",
        ),
        fs: { "notes.txt": "hi\n" },
        goal: {
            kind: "state",
            check: s => /^ls: cannot access '(\.\/)?missing-folder\/?': No such file or directory$/.test((text(s, "errors.txt") ?? "").trim()),
            solution: ["ls missing-folder 2> errors.txt"],
        },
        mustUse: ["ls"],
        expectedErrors: [/^ls\s+missing-folder\/?$/],
        notes: [
            {
                when: s => text(s, "errors.txt") === "",
                say: loc(
                    "`errors.txt` is empty: a plain `>` only catches normal output. Errors travel on stream 2.",
                    "`errors.txt` ist leer: Ein einfaches `>` fängt nur die normale Ausgabe. Fehler laufen über Kanal 2.",
                ),
            },
        ],
        hints: [
            loc("Errors are stream number 2.", "Fehler sind Kanal Nummer 2."),
            loc("`ls missing-folder 2> errors.txt`", "`ls missing-folder 2> errors.txt`"),
        ],
    },
    {
        id: "tee-save",
        kind: "challenge",
        title: loc("Save and keep going", "Speichern und weitermachen"),
        story: loc("You want the sorted list on disk *and* to count it, without running the sort twice.", "Du willst die sortierte Liste speichern *und* ihre Zeilen zählen, ohne zweimal zu sortieren."),
        task: loc(
            "Sort `fruit.txt`, save the result to `sorted.txt` and print how many lines it has, in one pipeline.",
            "Sortiere `fruit.txt`, speichere das Ergebnis in `sorted.txt` und gib die Zeilenzahl aus, in einer einzigen Pipeline.",
        ),
        concept: loc(
            "`tee FILE` copies its input to a file and also passes it on, like a T-junction in a pipe.",
            "`tee DATEI` kopiert seine Eingabe in eine Datei und reicht sie auch weiter, wie ein T-Stück in einer Leitung.",
        ),
        fs: { "fruit.txt": FRUIT },
        goal: {
            kind: "state",
            check: s => text(s, "sorted.txt") === "apple\napple\napple\nbanana\nbanana\ncherry\ndate\n",
            solution: ["sort fruit.txt | tee sorted.txt | wc -l"],
        },
        mustUse: ["tee", "wc"],
        hints: [loc("`tee` sits in the middle.", "`tee` sitzt in der Mitte."), loc("`sort fruit.txt | tee sorted.txt | wc -l`", "`sort fruit.txt | tee sorted.txt | wc -l`")],
    },
    {
        id: "sed-replace",
        kind: "challenge",
        title: loc("Search and replace", "Suchen und ersetzen"),
        story: loc("The word `colour` should be `color` throughout the document.", "Das Wort `colour` soll im ganzen Dokument `color` heißen."),
        task: loc("Print `doc.txt` with every `colour` replaced by `color`. Do not change the file itself.", "Gib `doc.txt` aus, wobei jedes `colour` durch `color` ersetzt ist. Ändere die Datei selbst nicht."),
        concept: loc(
            "`sed 's/old/new/g' FILE` substitutes text. The `g` replaces every match in a line, not just the first. With `-i` sed edits the file in place.",
            "`sed 's/alt/neu/g' DATEI` ersetzt Text. Das `g` ersetzt jeden Treffer einer Zeile, nicht nur den ersten. Mit `-i` ändert sed die Datei direkt.",
        ),
        fs: { "doc.txt": "The colour of the sky.\nA colour wheel has many colour tones.\nNothing here.\n" },
        goal: {
            kind: "output",
            solution: "sed 's/colour/color/g' doc.txt",
            variants: [{ "doc.txt": "colour colour\nx\n" }],
        },
        mustUse: ["sed"],
        hints: [loc("`s/old/new/g`", "`s/alt/neu/g`"), loc("`sed 's/colour/color/g' doc.txt`", "`sed 's/colour/color/g' doc.txt`")],
    },
    {
        id: "awk-print",
        kind: "challenge",
        title: loc("Columns with awk", "Spalten mit awk"),
        story: loc("`awk` is a tiny language for text that is organised in columns.", "`awk` ist eine winzige Sprache für Text, der in Spalten organisiert ist."),
        task: loc(
            "Print the name (column 1) and the price (column 3) of each row of `prices.txt`, separated by a space.",
            "Gib Name (Spalte 1) und Preis (Spalte 3) jeder Zeile von `prices.txt` aus, durch ein Leerzeichen getrennt.",
        ),
        concept: loc(
            "awk splits every line into fields `$1`, `$2`, … (whitespace by default; `-F,` for commas). `awk '{ print $1, $3 }'` prints chosen fields. `$NF` is the last one.",
            "awk teilt jede Zeile in Felder `$1`, `$2`, … (Standard: Leerraum; `-F,` für Kommas). `awk '{ print $1, $3 }'` gibt gewählte Felder aus. `$NF` ist das letzte.",
        ),
        fs: { "prices.txt": "apple 3 0.50\npear 10 0.75\nfig 7 2.00\n" },
        goal: { kind: "output", solution: "awk '{ print $1, $3 }' prices.txt", variants: [{ "prices.txt": "a 1 9\nb 2 8\n" }] },
        mustUse: ["awk"],
        hints: [loc("`awk '{ print $1, $3 }' FILE`", "`awk '{ print $1, $3 }' DATEI`")],
    },
    {
        id: "awk-sum",
        kind: "challenge",
        title: loc("Do the maths", "Rechnen mit awk"),
        story: loc("How many units did the company sell in total?", "Wie viele Einheiten hat die Firma insgesamt verkauft?"),
        task: loc("Print the sum of the `units` column (column 3) of `sales.csv`, skipping the header.", "Gib die Summe der Spalte `units` (Spalte 3) von `sales.csv` aus, ohne die Kopfzeile."),
        concept: loc(
            "awk keeps variables between lines. `s += $3` adds up, `END { print s }` runs once after the last line. `NR > 1` skips the first line.",
            "awk behält Variablen zwischen den Zeilen. `s += $3` addiert, `END { print s }` läuft einmal nach der letzten Zeile. `NR > 1` überspringt die erste Zeile.",
        ),
        fs: { "sales.csv": SALES },
        goal: {
            kind: "output",
            solution: "awk -F, 'NR > 1 { s += $3 } END { print s }' sales.csv",
            variants: [{ "sales.csv": "h,h,h\na,b,100\nc,d,23\n" }],
        },
        mustUse: ["awk"],
        hints: [
            loc("Use `-F,` and an `END` block.", "Nimm `-F,` und einen `END`-Block."),
            loc("`awk -F, 'NR > 1 { s += $3 } END { print s }' sales.csv`", "`awk -F, 'NR > 1 { s += $3 } END { print s }' sales.csv`"),
        ],
    },
    {
        id: "tr-case",
        kind: "challenge",
        title: loc("Shout it", "Laut werden"),
        story: loc("A heading should be in capitals.", "Eine Überschrift soll in Großbuchstaben stehen."),
        task: loc("Print `title.txt` in upper case using `tr`.", "Gib `title.txt` in Großbuchstaben aus, mit `tr`."),
        concept: loc(
            "`tr SET1 SET2` translates characters one for one. `tr a-z A-Z` upper-cases. `tr -d X` deletes characters, `tr -s ' '` squeezes repeated spaces. It reads standard input only.",
            "`tr MENGE1 MENGE2` übersetzt Zeichen eins zu eins. `tr a-z A-Z` wandelt Klein- in Großbuchstaben um. `tr -d X` löscht Zeichen, `tr -s ' '` fasst wiederholte Leerzeichen zusammen. Es liest nur die Standardeingabe.",
        ),
        fs: { "title.txt": "a quiet morning\nin the mountains\n" },
        goal: { kind: "output", solution: "tr a-z A-Z < title.txt", variants: [{ "title.txt": "hello world\n" }] },
        mustUse: ["tr"],
        hints: [
            loc("`tr` does not take file names. Use `<` or a pipe.", "`tr` nimmt keine Dateinamen. Nutze `<` oder eine Pipe."),
            loc("`tr a-z A-Z < title.txt`", "`tr a-z A-Z < title.txt`"),
        ],
    },
    {
        id: "diff-files",
        kind: "challenge",
        title: loc("What changed?", "Was hat sich geändert?"),
        story: loc("Two versions of a config exist. Which line differs?", "Es gibt zwei Versionen einer Konfiguration. Welche Zeile unterscheidet sich?"),
        task: loc("Compare `old.conf` and `new.conf` with `diff`.", "Vergleiche `old.conf` und `new.conf` mit `diff`."),
        concept: loc(
            "`diff A B` lists the differences. Lines starting with `<` are only in A, `>` only in B. `diff -u` adds context like Git does.",
            "`diff A B` listet die Unterschiede auf. Zeilen mit `<` stehen nur in A, mit `>` nur in B. `diff -u` ergänzt Kontext wie Git.",
        ),
        fs: { "old.conf": "port=80\nmode=dev\nlog=on\n", "new.conf": "port=80\nmode=prod\nlog=on\n" },
        goal: {
            kind: "output",
            solution: "diff old.conf new.conf",
            alternatives: ["diff -u old.conf new.conf", "diff new.conf old.conf", "diff -u new.conf old.conf"],
        },
        mustUse: ["diff"],
        hints: [loc("`diff FILE1 FILE2`", "`diff DATEI1 DATEI2`")],
    },
    {
        id: "symlink",
        kind: "challenge",
        title: loc("A shortcut to the new version", "Eine Verknüpfung zur neuen Version"),
        story: loc(
            "A program always reads from `current`. The new version lies in `releases/v2`, and nothing should have to be copied.",
            "Ein Programm liest immer aus `current`. Die neue Version liegt in `releases/v2`, und nichts soll kopiert werden müssen.",
        ),
        task: loc(
            "Create a symbolic link called `current` that points to the folder `releases/v2`.",
            "Lege einen symbolischen Link namens `current` an, der auf den Ordner `releases/v2` zeigt.",
        ),
        concept: loc(
            "`ln -s TARGET NAME` creates a symbolic link: a tiny entry that holds only the path to another file or folder. `ls -l` shows it as `NAME -> TARGET`. Opening the link opens the target, and removing the link leaves the target alone. A relative TARGET is read from the folder the link is in.",
            "`ln -s ZIEL NAME` legt einen symbolischen Link an: einen winzigen Eintrag, der nur den Pfad zu einer anderen Datei oder einem Ordner enthält. `ls -l` zeigt ihn als `NAME -> ZIEL`. Wer den Link öffnet, öffnet das Ziel, und den Link zu löschen lässt das Ziel stehen. Ein relatives ZIEL wird von dem Ordner aus gelesen, in dem der Link liegt.",
        ),
        fs: { "releases/v1/app.conf": "version=1\n", "releases/v2/app.conf": "version=2\n" },
        goal: {
            kind: "state",
            check: s => isLink(s, "current") && normalizePath(linkTarget(s, "current") ?? "", "/home/user") === "/home/user/releases/v2",
            solution: ["ln -s releases/v2 current"],
        },
        mustUse: ["ln"],
        notes: [
            {
                when: s => exists(s, "releases/v2/current"),
                say: loc(
                    "The two names are the other way round: the target comes first, then the name of the link. Press “Reset the folder” and try again.",
                    "Die beiden Namen stehen verkehrt herum: Zuerst kommt das Ziel, dann der Name des Links. Drücke „Ordner zurücksetzen“ und versuche es noch einmal.",
                ),
            },
            {
                when: s => exists(s, "current") && !isLink(s, "current"),
                say: loc(
                    "`current` is a file or folder of its own, not a link. Remove it and use `ln -s`.",
                    "`current` ist eine eigene Datei oder ein eigener Ordner, kein Link. Entferne es und nimm `ln -s`.",
                ),
            },
            {
                when: s => isLink(s, "current") && normalizePath(linkTarget(s, "current") ?? "", "/home/user") !== "/home/user/releases/v2",
                say: loc(
                    "`current` is a link, but it does not lead to `releases/v2`. Look with `ls -l`, remove the link with `rm current` and create it again.",
                    "`current` ist ein Link, führt aber nicht zu `releases/v2`. Sieh mit `ls -l` nach, entferne den Link mit `rm current` und lege ihn neu an.",
                ),
            },
        ],
        hints: [loc("First the target, then the name of the link.", "Erst das Ziel, dann der Name des Links."), loc("`ln -s releases/v2 current`", "`ln -s releases/v2 current`")],
    },
    {
        id: "gzip-file",
        kind: "challenge",
        title: loc("Make it smaller", "Kleiner machen"),
        story: loc(
            "`access.log` says almost the same thing on every line. Text like that compresses very well.",
            "In `access.log` steht in jeder Zeile fast dasselbe. Solcher Text lässt sich sehr gut komprimieren.",
        ),
        task: loc(
            "Compress `access.log` with `gzip` into `access.log.gz`, and keep the original file too.",
            "Komprimiere `access.log` mit `gzip` zu `access.log.gz` und behalte dabei auch die ursprüngliche Datei.",
        ),
        concept: loc(
            "`gzip FILE` compresses one file into `FILE.gz` and removes the original; with `-k` (keep) it stays. `gunzip FILE.gz` unpacks it again, `zcat FILE.gz` prints the content without unpacking. `ls -l` shows how much smaller it got.",
            "`gzip DATEI` komprimiert eine einzelne Datei zu `DATEI.gz` und entfernt das Original; mit `-k` (keep, behalten) bleibt es. `gunzip DATEI.gz` entpackt sie wieder, `zcat DATEI.gz` gibt den Inhalt aus, ohne zu entpacken. `ls -l` zeigt, wie viel kleiner sie geworden ist.",
        ),
        fs: { "access.log": ACCESS_LOG },
        goal: {
            kind: "state",
            check: s => text(s, "access.log") === ACCESS_LOG && gunzipData(text(s, "access.log.gz") ?? "")?.data === ACCESS_LOG,
            solution: ["gzip -k access.log"],
        },
        mustUse: ["gzip"],
        notes: [
            {
                when: s => !exists(s, "access.log") && exists(s, "access.log.gz"),
                say: loc(
                    "The original is gone: plain `gzip` replaces the file. Bring it back with `gunzip access.log.gz` and try again with `-k`.",
                    "Das Original ist weg: `gzip` allein ersetzt die Datei. Hol es mit `gunzip access.log.gz` zurück und versuche es noch einmal mit `-k`.",
                ),
            },
        ],
        hints: [loc("`-k` stands for “keep”.", "`-k` steht für „keep“, also behalten."), loc("`gzip -k access.log`", "`gzip -k access.log`")],
    },
    {
        id: "tar-create",
        kind: "challenge",
        title: loc("One file for a whole folder", "Eine Datei für einen ganzen Ordner"),
        story: loc(
            "You want to send the folder `project` to a colleague, as a single small file.",
            "Du willst den Ordner `project` jemandem im Team schicken, als eine einzige kleine Datei.",
        ),
        task: loc(
            "Pack the folder `project` into a compressed archive called `project.tar.gz`.",
            "Packe den Ordner `project` in ein komprimiertes Archiv namens `project.tar.gz`.",
        ),
        concept: loc(
            "`tar` packs many files into one archive. `-c` creates it, `-z` compresses it with gzip and `-f NAME` names the archive file, so `f` comes last among the letters: `tar -czf photos.tar.gz photos`. `tar -tzf NAME` lists what is inside.",
            "`tar` packt viele Dateien in ein Archiv. `-c` erzeugt es, `-z` komprimiert es mit gzip und `-f NAME` nennt die Archivdatei, deshalb steht `f` bei den Buchstaben zuletzt: `tar -czf photos.tar.gz photos`. `tar -tzf NAME` listet auf, was darin ist.",
        ),
        fs: PROJECT,
        goal: {
            kind: "state",
            check: s => {
                const files = packed(text(s, "project.tar.gz"));
                return !!files && Object.entries(PROJECT).every(([path, content]) => files.get(path) === content);
            },
            solution: ["tar -czf project.tar.gz project"],
        },
        mustUse: ["tar"],
        notes: [
            {
                when: s => unpackTar(text(s, "project.tar.gz") ?? "") !== null,
                say: loc(
                    "`project.tar.gz` is packed but not compressed: `-z` is missing.",
                    "`project.tar.gz` ist gepackt, aber nicht komprimiert: `-z` fehlt.",
                ),
            },
            {
                when: s => {
                    const files = packed(text(s, "project.tar.gz"));
                    return !!files && !Object.keys(PROJECT).every(path => files.has(path));
                },
                say: loc(
                    "The archive does not hold the folder `project` with everything in it. Stay where you are and name the folder itself: `project`.",
                    "Das Archiv enthält nicht den Ordner `project` mit allem darin. Bleib, wo du bist, und nenne den Ordner selbst: `project`.",
                ),
            },
        ],
        hints: [loc("Three letters: create, gzip, file.", "Drei Buchstaben: create, gzip, file."), loc("`tar -czf project.tar.gz project`", "`tar -czf project.tar.gz project`")],
    },
    {
        id: "tar-extract",
        kind: "challenge",
        title: loc("Look before you unpack", "Erst hineinschauen, dann auspacken"),
        story: loc(
            "You were sent `backup.tar.gz`. You do not want its files poured all over your folder without knowing what they are.",
            "Du hast `backup.tar.gz` bekommen. Du willst nicht, dass sich die Dateien über deinen Ordner verteilen, ohne dass du weißt, was es ist.",
        ),
        task: loc(
            "First list what is in `backup.tar.gz` with `tar`, then unpack it into the folder `restore`.",
            "Liste zuerst mit `tar` auf, was in `backup.tar.gz` steckt, und entpacke es dann in den Ordner `restore`.",
        ),
        concept: loc(
            "`tar -tzf NAME` lists an archive without unpacking it (`t` as in table of contents). With `-x` instead of `-t` it extracts. The files land in the current folder unless `-C DIR` names another one, which has to exist already.",
            "`tar -tzf NAME` listet ein Archiv auf, ohne es zu entpacken (`t` wie table of contents, Inhaltsverzeichnis). Mit `-x` statt `-t` wird entpackt. Die Dateien landen im aktuellen Ordner, außer `-C ORDNER` nennt einen anderen, den es schon geben muss.",
        ),
        fs: { "backup.tar.gz": tarball(BACKUP, EPOCH - 86_400_000), "restore/": "" },
        goal: {
            kind: "state",
            check: s =>
                Object.entries(BACKUP).every(([path, content]) => text(s, `restore/${path}`) === content) &&
                s.world.history.some(line => /(^|[;&|])\s*tar\s+(-?\w*t\w*|.*\s-\w*t\w*|.*--list)/.test(line)),
            solution: ["tar -tzf backup.tar.gz", "tar -xzf backup.tar.gz -C restore"],
        },
        mustUse: ["tar"],
        notes: [
            {
                when: s => exists(s, "contacts.csv"),
                say: loc(
                    "The files landed in the current folder. `-C restore` unpacks them into `restore`.",
                    "Die Dateien sind im aktuellen Ordner gelandet. `-C restore` entpackt sie nach `restore`.",
                ),
            },
            {
                when: s => exists(s, "restore/contacts.csv"),
                say: loc(
                    "The files are in `restore`. The task also asks you to look into the archive: `tar -tzf backup.tar.gz`.",
                    "Die Dateien liegen in `restore`. Die Aufgabe will auch, dass du ins Archiv schaust: `tar -tzf backup.tar.gz`.",
                ),
            },
        ],
        hints: [
            loc("`-t` lists, `-x` extracts, `-C` says where to.", "`-t` listet auf, `-x` entpackt, `-C` sagt, wohin."),
            loc("`tar -tzf backup.tar.gz`, then `tar -xzf backup.tar.gz -C restore`", "`tar -tzf backup.tar.gz`, dann `tar -xzf backup.tar.gz -C restore`"),
        ],
    },
    {
        id: "chmod-numeric",
        kind: "challenge",
        title: loc("Lock it down", "Zuschließen"),
        story: loc("`secret.txt` holds a password and everybody can read it right now.", "`secret.txt` enthält ein Passwort, und im Moment kann es jeder lesen."),
        task: loc("Make `secret.txt` readable and writable by you only (mode 600).", "Mache `secret.txt` nur für dich les- und schreibbar (Modus 600)."),
        concept: loc(
            "`chmod MODE FILE` changes permissions. `ls -l` shows them as letters: `r` read, `w` write, `x` execute, `-` not allowed. With numbers, add 4 (read), 2 (write), 1 (execute) per group: owner, group, others. 600 = `rw-------`.",
            "`chmod MODUS DATEI` ändert Rechte. `ls -l` zeigt sie als Buchstaben: `r` lesen, `w` schreiben, `x` ausführen, `-` nicht erlaubt. Mit Zahlen addierst du pro Gruppe 4 (lesen), 2 (schreiben), 1 (ausführen): Besitzer, Gruppe, Andere. 600 = `rw-------`.",
        ),
        fs: { "secret.txt": { content: "hunter2\n", mode: 0o644 } },
        goal: { kind: "state", check: s => mode(s, "secret.txt") === 0o600, solution: ["chmod 600 secret.txt"] },
        mustUse: ["chmod"],
        hints: [loc("Owner 6, group 0, others 0.", "Besitzer 6, Gruppe 0, Andere 0."), loc("`chmod 600 secret.txt`", "`chmod 600 secret.txt`")],
    },
    {
        id: "permissions-read",
        kind: "quiz",
        title: loc("Reading permissions", "Rechte lesen"),
        story: loc("`ls -l` starts each line with ten characters. They tell you who may do what.", "`ls -l` beginnt jede Zeile mit zehn Zeichen. Sie sagen, wer was darf."),
        task: loc("Decode the permission strings.", "Entschlüssele die Rechte-Zeichenfolgen."),
        concept: loc(
            "`-rwxr-xr--`: the first character is the type (`-` file, `d` directory, `l` link). Then three groups of three: owner, group, others. `r` read (4), `w` write (2), `x` execute (1).",
            "`-rwxr-xr--`: Das erste Zeichen ist der Typ (`-` Datei, `d` Ordner, `l` Link). Danach drei Dreiergruppen: Besitzer, Gruppe, Andere. `r` lesen (4), `w` schreiben (2), `x` ausführen (1).",
        ),
        fs: {},
        hints: [],
        quiz: [
            {
                prompt: loc("What may *others* do with a file whose mode is `-rwxr-xr--`?", "Was dürfen *andere* mit einer Datei im Modus `-rwxr-xr--`?"),
                choices: [loc("Read it only", "Nur lesen"), loc("Read and run it", "Lesen und ausführen"), loc("Nothing", "Nichts")],
                answer: 0,
                explain: loc("The last group is `r--`: read only.", "Die letzte Gruppe ist `r--`: nur lesen."),
            },
            {
                prompt: loc("Which number is `rw-r--r--`?", "Welche Zahl ist `rw-r--r--`?"),
                choices: [loc("755", "755"), loc("644", "644"), loc("600", "600")],
                answer: 1,
                explain: same("rw- = 4+2 = 6, r-- = 4, r-- = 4."),
            },
            {
                prompt: loc("A directory shows `drwx------`. Who can enter it?", "Ein Ordner zeigt `drwx------`. Wer darf hinein?"),
                choices: [loc("Everyone", "Alle"), loc("Only the owner", "Nur der Besitzer"), loc("Nobody", "Niemand")],
                answer: 1,
                explain: loc("For folders `x` means “may enter”. Only the owner has it.", "Bei Ordnern heißt `x` „darf betreten“. Das hat nur der Besitzer."),
            },
            {
                prompt: loc("What does 755 mean?", "Was bedeutet 755?"),
                choices: [
                    loc("Owner everything, others read and run", "Besitzer alles, andere lesen und ausführen"),
                    loc("Everyone everything", "Alle alles"),
                    loc("Owner read only", "Besitzer nur lesen"),
                ],
                answer: 0,
                explain: same("7 = rwx, 5 = r-x, 5 = r-x."),
            },
        ],
    },
    {
        id: "chmod-symbolic",
        kind: "challenge",
        title: loc("Make it runnable", "Ausführbar machen"),
        story: loc("`deploy.sh` is a script, but it cannot be run yet.", "`deploy.sh` ist ein Skript, lässt sich aber noch nicht ausführen."),
        task: loc("Give the owner permission to execute `deploy.sh` without changing anything else.", "Gib dem Besitzer das Recht, `deploy.sh` auszuführen, ohne sonst etwas zu ändern."),
        concept: loc(
            "Symbolic mode edits single bits: `u` user (owner), `g` group, `o` others, `a` all; `+` adds, `-` removes. `chmod +x file` makes a file executable for everyone, `chmod u+x file` only for its owner; `chmod go-w file` removes write from group and others.",
            "Der symbolische Modus ändert einzelne Bits: `u` user (Besitzer), `g` group, `o` others, `a` alle; `+` fügt hinzu, `-` entfernt. `chmod +x datei` macht eine Datei für alle ausführbar, `chmod u+x datei` nur für den Besitzer; `chmod go-w datei` nimmt Gruppe und Anderen das Schreiben.",
        ),
        fs: { "deploy.sh": { content: "#!/bin/bash\necho deploying\n", mode: 0o644 } },
        goal: {
            kind: "state",
            check: s => mode(s, "deploy.sh") === 0o744,
            solution: ["chmod u+x deploy.sh"],
        },
        mustUse: ["chmod"],
        notes: [
            {
                when: s => ((mode(s, "deploy.sh") ?? 0) & 0o011) !== 0,
                say: loc(
                    "Now the group or others may run the script too. Only the owner should: take it back with `chmod go-x deploy.sh` and put `u` in front of `+x`.",
                    "Jetzt dürfen auch Gruppe oder Andere das Skript ausführen. Nur der Besitzer soll das: Nimm es mit `chmod go-x deploy.sh` zurück und setze `u` vor `+x`.",
                ),
            },
            {
                when: s => ((mode(s, "deploy.sh") ?? 0) & 0o100) !== 0 && mode(s, "deploy.sh") !== 0o744,
                say: loc(
                    "The owner can run it now, but other permissions changed as well. The file should end up as `rwxr--r--` (744). Check with `ls -l`.",
                    "Der Besitzer darf es jetzt ausführen, aber andere Rechte haben sich mitgeändert. Am Ende soll die Datei `rwxr--r--` (744) haben. Prüfe mit `ls -l`.",
                ),
            },
        ],
        hints: [
            loc("`+x` adds execute. A letter in front says for whom.", "`+x` fügt Ausführen hinzu. Ein Buchstabe davor sagt, für wen."),
            loc("`chmod u+x deploy.sh`", "`chmod u+x deploy.sh`"),
        ],
    },
    {
        id: "permission-denied",
        kind: "challenge",
        title: loc("Permission denied", "Zugriff verweigert"),
        story: loc(
            "You try to read `report.txt` and the shell says no. You own the file, so you can fix that.",
            "Du willst `report.txt` lesen und die Shell sagt nein. Die Datei gehört dir, also kannst du das beheben.",
        ),
        task: loc("Make `report.txt` readable again and print its content.", "Mache `report.txt` wieder lesbar und gib den Inhalt aus."),
        fs: { "report.txt": { content: "Q4 results: great\n", mode: 0o200 } },
        goal: {
            kind: "state",
            // Readable again, and `cat` ran after (or together with) the last `chmod`.
            check: s => {
                if (((mode(s, "report.txt") ?? 0) & 0o400) === 0) return false;
                const history = s.world.history;
                const fixed = history.map(line => /\bchmod\b/.test(line)).lastIndexOf(true);
                return history.slice(Math.max(0, fixed)).some(line => /\bcat\b.*\breport\.txt/.test(line));
            },
            solution: ["chmod u+r report.txt", "cat report.txt"],
        },
        mustUse: ["chmod", "cat"],
        expectedErrors: [/^cat\s+(\.\/)?report\.txt$/],
        notes: [
            {
                when: (s, line) => ((mode(s, "report.txt") ?? 0) & 0o400) !== 0 && /\bchmod\b/.test(line),
                say: loc("The file is readable again. Now print it with `cat report.txt`.", "Die Datei ist wieder lesbar. Gib sie jetzt mit `cat report.txt` aus."),
            },
        ],
        hints: [
            loc("Try `cat report.txt` first and read the message.", "Probiere zuerst `cat report.txt` und lies die Meldung."),
            loc("`chmod u+r report.txt`, then `cat report.txt`", "`chmod u+r report.txt`, dann `cat report.txt`"),
        ],
    },
    {
        id: "group-share",
        kind: "challenge",
        title: loc("Share it with the team", "Mit dem Team teilen"),
        story: loc(
            "`plan.md` is yours. The team `devs` should edit it with you, and nobody else needs to see it.",
            "`plan.md` gehört dir. Das Team `devs` soll mit dir daran arbeiten, und sonst muss es niemand sehen.",
        ),
        task: loc(
            "Give `plan.md` to the group `devs`, let the group write to it and take every right away from others.",
            "Übergib `plan.md` an die Gruppe `devs`, erlaube der Gruppe das Schreiben und nimm den Anderen alle Rechte.",
        ),
        concept: loc(
            "Every file has an owner and a group; the middle three letters in `ls -l` are the group's rights. `groups` shows which groups you are in. `chgrp GROUP FILE` moves a file into another group: you may do that with your own files, into your own groups. Then set the rights, for example `chmod g+w,o= FILE`, where `o=` leaves others nothing.",
            "Jede Datei hat einen Besitzer und eine Gruppe; die mittleren drei Buchstaben in `ls -l` sind die Rechte der Gruppe. `groups` zeigt, in welchen Gruppen du bist. `chgrp GRUPPE DATEI` steckt eine Datei in eine andere Gruppe: Das darfst du mit deinen eigenen Dateien, in deine eigenen Gruppen. Dann setzt du die Rechte, zum Beispiel `chmod g+w,o= DATEI`, wobei `o=` den Anderen nichts lässt.",
        ),
        fs: { "plan.md": { content: "# Release plan\n- freeze on Friday\n", mode: 0o644 } },
        groups: ["devs"],
        goal: {
            kind: "state",
            check: s => owner(s, "plan.md") === "user" && group(s, "plan.md") === "devs" && mode(s, "plan.md") === 0o660,
            solution: ["chgrp devs plan.md", "chmod 660 plan.md"],
        },
        notes: [
            {
                when: s => group(s, "plan.md") === "devs" && mode(s, "plan.md") !== 0o660 && mode(s, "plan.md") !== 0o644,
                say: loc(
                    "The group is right. The rights should end up as `rw-rw----` (660). Check with `ls -l`.",
                    "Die Gruppe stimmt. Am Ende sollen die Rechte `rw-rw----` (660) sein. Prüfe mit `ls -l`.",
                ),
            },
            {
                when: s => group(s, "plan.md") !== "devs" && mode(s, "plan.md") !== 0o644,
                say: loc(
                    "`plan.md` still belongs to the group `user`, so the team gains nothing yet. `chgrp devs plan.md` hands it over.",
                    "`plan.md` gehört noch zur Gruppe `user`, das Team hat also noch nichts davon. `chgrp devs plan.md` übergibt die Datei.",
                ),
            },
        ],
        hints: [loc("First the group, then the rights.", "Erst die Gruppe, dann die Rechte."), loc("`chgrp devs plan.md`, then `chmod 660 plan.md`", "`chgrp devs plan.md`, dann `chmod 660 plan.md`")],
    },
    {
        id: "sudo-chown",
        kind: "challenge",
        title: loc("Act as root, just once", "Einmal als root handeln"),
        story: loc(
            "The web server runs as the user `www-data` and has to save pictures into `/var/www/site/uploads`. The folder belongs to root, so every upload fails.",
            "Der Webserver läuft als Benutzer `www-data` und soll Bilder in `/var/www/site/uploads` speichern. Der Ordner gehört root, deshalb scheitert jeder Upload.",
        ),
        task: loc(
            "Make `www-data` the owner and the group of `/var/www/site/uploads` and of everything in it. The rest of the site stays with root.",
            "Mache `www-data` zum Besitzer und zur Gruppe von `/var/www/site/uploads` und allem darin. Der Rest der Website bleibt bei root.",
        ),
        concept: loc(
            "Only root, the administrator account, may give files to another user. `sudo COMMAND` runs one command as root; a real system asks for your password first and shows nothing while you type it. `chown USER:GROUP FILE` sets owner and group, `-R` includes everything inside a folder. Use `sudo` only for the command that needs it.",
            "Nur root, das Administratorkonto, darf Dateien an andere Benutzer übergeben. `sudo BEFEHL` führt einen einzelnen Befehl als root aus; ein echtes System fragt vorher nach deinem Passwort und zeigt beim Tippen nichts an. `chown BENUTZER:GRUPPE DATEI` setzt Besitzer und Gruppe, `-R` nimmt alles in einem Ordner mit. Nutze `sudo` nur für den Befehl, der es braucht.",
        ),
        fs: {
            "/var/www/site/index.html": "<h1>Shop</h1>\n",
            "/var/www/site/uploads/logo.png": "PNG-DATA",
            "/var/www/site/uploads/old/banner.png": "PNG-DATA",
        },
        goal: {
            kind: "state",
            check: s =>
                UPLOADS.every(path => owner(s, path) === "www-data" && group(s, path) === "www-data") &&
                ["/var/www", "/var/www/site", "/var/www/site/index.html"].every(path => owner(s, path) === "root"),
            solution: ["sudo chown -R www-data:www-data /var/www/site/uploads"],
        },
        mustUse: ["sudo", "chown"],
        // Trying it without `sudo` is how one learns why it is needed.
        expectedErrors: [/^chown\b/],
        notes: [
            {
                when: s => ["/var/www", "/var/www/site", "/var/www/site/index.html"].some(path => owner(s, path) !== "root"),
                say: loc(
                    "More than `uploads` changed hands. The rest of the site should stay with root. Press “Reset the folder” and name only `uploads`.",
                    "Mehr als `uploads` hat den Besitzer gewechselt. Der Rest der Website soll bei root bleiben. Drücke „Ordner zurücksetzen“ und nenne nur `uploads`.",
                ),
            },
            {
                when: s => owner(s, "/var/www/site/uploads") === "www-data" && UPLOADS.some(path => owner(s, path) !== "www-data"),
                say: loc(
                    "The folder is done, but what lies inside still belongs to root. `-R` takes it along.",
                    "Der Ordner ist erledigt, aber sein Inhalt gehört noch root. `-R` nimmt ihn mit.",
                ),
            },
            {
                when: s => ((mode(s, "/var/www/site/uploads") ?? 0) & 0o002) !== 0,
                say: loc(
                    "Now every user on the machine may write into `uploads`. Change the owner instead of opening the folder to everyone.",
                    "Jetzt darf jeder Benutzer des Rechners in `uploads` schreiben. Ändere lieber den Besitzer, statt den Ordner für alle zu öffnen.",
                ),
            },
        ],
        hints: [
            loc("Try `chown` without `sudo` first and read what it says.", "Probiere `chown` erst ohne `sudo` und lies die Meldung."),
            loc("`sudo chown -R www-data:www-data /var/www/site/uploads`", "`sudo chown -R www-data:www-data /var/www/site/uploads`"),
        ],
    },
    {
        id: "advanced-quiz",
        kind: "quiz",
        title: loc("Pipes and search check", "Check: Pipes und Suche", "title of a short quiz"),
        story: loc("Make sure the tools are in the right place in your head.", "Prüfe, ob die Werkzeuge im Kopf am richtigen Platz liegen."),
        task: loc("Answer all questions.", "Beantworte alle Fragen."),
        fs: {},
        hints: [],
        quiz: [
            {
                prompt: loc("Why does `sort | uniq` work, but `uniq` alone often does not?", "Warum klappt `sort | uniq`, aber `uniq` allein oft nicht?"),
                choices: [
                    loc("`uniq` only merges neighbouring equal lines", "`uniq` fasst nur benachbarte gleiche Zeilen zusammen"),
                    loc("`uniq` needs root", "`uniq` braucht root"),
                    loc("`sort` deletes duplicates", "`sort` löscht Doppelte"),
                ],
                answer: 0,
                explain: loc("Sorting brings equal lines next to each other.", "Sortieren bringt gleiche Zeilen nebeneinander."),
            },
            {
                prompt: loc("Which command prints the number of lines in `a.txt` that do *not* contain `x`?", "Welcher Befehl gibt die Anzahl der Zeilen in `a.txt` aus, die `x` *nicht* enthalten?"),
                choices: [loc("`grep -vc x a.txt`", "`grep -vc x a.txt`"), loc("`grep -c x a.txt`", "`grep -c x a.txt`"), loc("`grep -l x a.txt`", "`grep -l x a.txt`")],
                answer: 0,
                explain: loc("`-v` inverts the match, `-c` counts.", "`-v` kehrt die Suche um, `-c` zählt."),
            },
            {
                prompt: loc("What does `cmd 2> /dev/null` do?", "Was macht `cmd 2> /dev/null`?"),
                choices: [
                    loc("Hides the error messages", "Versteckt die Fehlermeldungen"),
                    loc("Hides the normal output", "Versteckt die normale Ausgabe"),
                    loc("Runs cmd twice", "Führt cmd zweimal aus"),
                ],
                answer: 0,
                explain: loc("Stream 2 is errors; `/dev/null` swallows everything written to it.", "Kanal 2 sind Fehler; `/dev/null` verschluckt alles, was hineingeschrieben wird."),
            },
            {
                prompt: loc("What is the difference between `-name '*.log'` quoted and unquoted in `find`?", "Was ist der Unterschied zwischen `-name '*.log'` mit und ohne Anführungszeichen bei `find`?"),
                choices: [
                    loc("Unquoted, the shell may expand `*.log` before `find` sees it", "Ohne Anführungszeichen kann die Shell `*.log` ersetzen, bevor `find` es sieht"),
                    loc("None at all", "Gar keiner"),
                    loc("Quoted finds more files", "Mit Anführungszeichen findet es mehr Dateien"),
                ],
                answer: 0,
                explain: loc("Quotes protect the pattern so that `find` does the matching itself.", "Anführungszeichen schützen das Muster, damit `find` selbst vergleicht."),
            },
        ],
    },
];

/** Used by the exam tasks. */
export { names };
