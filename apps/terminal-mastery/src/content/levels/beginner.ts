import { exists, inCwd, isDir, names, text, textIs } from "~/engine/checks";
import { loc, type Level } from "../types";

/** The folder most beginner levels start in: a small, friendly home directory. */
const HOME = {
    "notes.txt": "Buy milk\nCall Anna\nRead chapter 3\n",
    "todo.txt": "1. Learn the shell\n2. Write a script\n3. Celebrate\n",
    "projects/app/main.py": "print('hello')\n",
    "projects/app/README.md": "# My app\nA small project.\n",
    "projects/website/index.html": "<h1>Welcome</h1>\n",
    "photos/holiday.jpg": "JPEG-DATA",
    "photos/cat.jpg": "JPEG-DATA",
    ".secret": "the hidden file\n",
} as const;

/** A day of a server's log, with one line that says why it stopped. */
const CRASH_LOG =
    Array.from({ length: 180 }, (_, i) => {
        const time = `${String(8 + Math.floor(i / 60)).padStart(2, "0")}:${String(i % 60).padStart(2, "0")}`;
        if (i === 123) return `${time} CRASH worker stopped, code E417`;
        if (i % 37 === 11) return `${time} WARN  slow request (E102)`;
        return `${time} INFO  request ${1000 + i} served`;
    }).join("\n") + "\n";

/** Largest first. By name they come in another order. */
const BY_SIZE = ["clip.mp4", "song.mp3", "photo.jpg", "notes.txt"];

/** Does the text name those files in this order, however the list was laid out (`ls -S`, `ls -lS`)? */
const listsBySize = (list: string) =>
    list
        .split(/\s+/)
        .map(word => word.replace(/^.*\//, ""))
        .filter(word => BY_SIZE.includes(word))
        .join() === BY_SIZE.join();

export const BEGINNER: readonly Level[] = [
    {
        id: "where-am-i",
        kind: "challenge",
        title: loc("Where am I?", "Wo bin ich?"),
        story: loc(
            "You just opened a terminal. It shows a prompt, but no map. Before anything else, find out where you are.",
            "Du hast gerade ein Terminal geöffnet. Es zeigt eine Eingabezeile, aber keine Karte. Finde zuerst heraus, wo du bist.",
        ),
        task: loc(
            "Print the full path of the folder you are in with `pwd` (print working directory).",
            "Gib den vollständigen Pfad des aktuellen Ordners mit `pwd` aus (print working directory).",
        ),
        concept: loc(
            "The shell is always *in* a folder, the current directory. Paths start at the root `/`. Your home folder is `/home/user`, also written `~`.",
            "Die Shell befindet sich immer *in* einem Ordner, dem aktuellen Verzeichnis. Pfade beginnen an der Wurzel `/`. Dein Home-Ordner ist `/home/user`, kurz `~`.",
        ),
        fs: HOME,
        goal: { kind: "output", solution: "pwd" },
        mustUse: ["pwd"],
        hints: [
            loc("The command is only three letters long.", "Der Befehl hat nur drei Buchstaben."),
            loc("It stands for “print working directory”.", "Er steht für „print working directory“."),
            loc("Type `pwd` and press Enter.", "Tippe `pwd` und drücke Enter."),
        ],
        after: loc(
            "`pwd` is your compass. Whenever you are lost, ask it first.",
            "`pwd` ist dein Kompass. Wenn du dich verirrst, frag zuerst ihn.",
        ),
    },
    {
        id: "list-files",
        kind: "challenge",
        title: loc("What is in here?", "Was liegt hier?"),
        story: loc(
            "Now you know where you are. Time to look around the room.",
            "Jetzt weißt du, wo du bist. Zeit, sich im Raum umzusehen.",
        ),
        task: loc(
            "List the files and folders in the current directory with `ls`.",
            "Liste die Dateien und Ordner im aktuellen Verzeichnis mit `ls` auf.",
        ),
        concept: loc(
            "`ls` lists a folder. Without an argument it lists the current one. Hidden files (names starting with a dot) stay out of sight.",
            "`ls` listet einen Ordner auf. Ohne Argument ist es der aktuelle. Versteckte Dateien (Name beginnt mit Punkt) bleiben unsichtbar.",
        ),
        fs: HOME,
        goal: { kind: "output", solution: "ls", alternatives: ["ls -1", "ls -F"] },
        mustUse: ["ls"],
        hints: [
            loc("Two letters: list.", "Zwei Buchstaben: list."),
            loc("Just `ls`, no options needed.", "Einfach `ls`, ohne Optionen."),
        ],
    },
    {
        id: "change-dir",
        kind: "challenge",
        title: loc("Step inside", "Hinein ins Verzeichnis"),
        story: loc(
            "There is a folder called `projects` in your home. That is where you want to work.",
            "In deinem Home liegt ein Ordner `projects`. Dort willst du arbeiten.",
        ),
        task: loc("Go into the `projects` folder with `cd`.", "Wechsle mit `cd` in den Ordner `projects`."),
        concept: loc(
            "`cd NAME` (change directory) moves you into a folder. The prompt shows the new place.",
            "`cd NAME` (change directory) bringt dich in einen Ordner. Die Eingabezeile zeigt den neuen Ort.",
        ),
        fs: HOME,
        goal: { kind: "state", check: s => inCwd(s, "projects"), solution: ["cd projects"] },
        mustUse: ["cd"],
        hints: [
            loc("`cd` needs to know where to go.", "`cd` muss wissen, wohin."),
            loc("`cd projects`", "`cd projects`"),
        ],
    },
    {
        id: "up-and-around",
        kind: "challenge",
        title: loc("Back up", "Wieder nach oben", "going up to the parent folder, not a backup copy"),
        story: loc(
            "You wandered deep into `projects/app/src` and want to get back out to `projects`.",
            "Du bist tief in `projects/app/src` gelandet und willst zurück nach `projects`.",
        ),
        task: loc(
            "Go up two levels to land in `projects`. `..` means “the parent folder”.",
            "Gehe zwei Ebenen nach oben, bis du in `projects` bist. `..` bedeutet „der übergeordnete Ordner“.",
        ),
        concept: loc(
            "`.` is the current folder and `..` its parent. They chain: `../..` is the grandparent. Paths without a leading `/` are relative to where you are.",
            "`.` ist der aktuelle Ordner, `..` sein Elternordner. Man kann sie verketten: `../..` ist der Großelternordner. Pfade ohne führendes `/` gelten ab deinem Standort.",
        ),
        fs: { ...HOME, "projects/app/src/util.py": "def f(): pass\n" },
        cwd: "/home/user/projects/app/src",
        goal: { kind: "state", check: s => inCwd(s, "projects"), solution: ["cd ../.."] },
        mustUse: ["cd"],
        hints: [
            loc("`..` is the parent folder.", "`..` ist der übergeordnete Ordner."),
            loc("You can write `../..` in one go.", "Du kannst `../..` in einem Zug schreiben."),
        ],
    },
    {
        id: "absolute-paths",
        kind: "challenge",
        title: loc("Anywhere in one jump", "Überall in einem Sprung"),
        story: loc(
            "The system keeps its logs in `/var/log`. You want to read them.",
            "Das System legt seine Protokolle in `/var/log` ab. Du willst sie lesen.",
        ),
        task: loc(
            "Go to `/var/log` with a single `cd`, no matter where you are.",
            "Gehe mit einem einzigen `cd` nach `/var/log`, egal wo du gerade bist.",
        ),
        concept: loc(
            "A path that starts with `/` is absolute: it begins at the root and works from anywhere.",
            "Ein Pfad mit `/` am Anfang ist absolut: Er beginnt an der Wurzel und funktioniert von überall.",
        ),
        fs: HOME,
        goal: { kind: "state", check: s => s.cwd === "/var/log", solution: ["cd /var/log"] },
        mustUse: ["cd"],
        hints: [
            loc("Start the path with a slash.", "Beginne den Pfad mit einem Schrägstrich."),
            loc("`cd /var/log`", "`cd /var/log`"),
        ],
    },
    {
        id: "go-home",
        kind: "challenge",
        title: loc("Home sweet home", "Zurück nach Hause"),
        story: loc(
            "You are deep in the system folders again. One short command takes you home.",
            "Du steckst wieder tief in den Systemordnern. Ein kurzer Befehl bringt dich heim.",
        ),
        task: loc(
            "Return to your home directory. There are at least two ways: `cd` alone, or `cd ~`.",
            "Kehre in dein Home-Verzeichnis zurück. Es gibt mindestens zwei Wege: `cd` allein oder `cd ~`.",
        ),
        concept: loc(
            "`~` is a shortcut for your home folder, and `cd` without an argument goes there too. `cd -` jumps back to where you just were.",
            "`~` ist die Abkürzung für deinen Home-Ordner, und `cd` ohne Argument führt auch dorthin. `cd -` springt zurück zum vorherigen Ort.",
        ),
        fs: HOME,
        cwd: "/usr/share",
        goal: { kind: "state", check: s => s.cwd === "/home/user", solution: ["cd"] },
        mustUse: ["cd"],
        hints: [
            loc("What if `cd` gets no argument?", "Was passiert, wenn `cd` kein Argument bekommt?"),
            loc("Type `cd` or `cd ~`.", "Tippe `cd` oder `cd ~`."),
        ],
    },
    {
        id: "hidden-files",
        kind: "challenge",
        title: loc("What are you hiding?", "Was versteckst du?"),
        story: loc(
            "A colleague says there is a hidden file in your home directory. `ls` does not show it.",
            "Ein Kollege sagt, in deinem Home liegt eine versteckte Datei. `ls` zeigt sie nicht.",
        ),
        task: loc(
            "List all entries, including hidden ones, with `ls -a`.",
            "Liste alle Einträge inklusive der versteckten mit `ls -a` auf.",
        ),
        concept: loc(
            "Names that start with a dot are hidden. Options change what a command does: the `-a` in `ls -a` means “all”. Options start with `-`.",
            "Namen mit einem Punkt am Anfang sind versteckt. Optionen ändern das Verhalten eines Befehls: Das `-a` in `ls -a` heißt „all“. Optionen beginnen mit `-`.",
        ),
        fs: HOME,
        goal: { kind: "output", solution: "ls -a", alternatives: ["ls -1a", "ls -la", "ls -A", "ls -lA", "ls -lah", "ls -aF"] },
        mustUse: ["ls"],
        hints: [
            loc("Options come after the command name.", "Optionen stehen hinter dem Befehlsnamen."),
            loc("`-a` stands for “all”.", "`-a` steht für „all“."),
        ],
    },
    {
        id: "long-listing",
        kind: "challenge",
        title: loc("The full picture", "Das ganze Bild"),
        story: loc(
            "Names alone are not enough. You need sizes, owners and dates.",
            "Namen allein reichen nicht. Du brauchst Größen, Besitzer und Datum.",
        ),
        task: loc("Show the long format of the folder with `ls -l`.", "Zeige das Langformat des Ordners mit `ls -l`."),
        concept: loc(
            "`ls -l` prints one line per entry: permissions, links, owner, group, size in bytes, date and name. Options can be combined: `ls -la`.",
            "`ls -l` gibt pro Eintrag eine Zeile aus: Rechte, Links, Besitzer, Gruppe, Größe in Bytes, Datum und Name. Optionen lassen sich kombinieren: `ls -la`.",
        ),
        fs: HOME,
        goal: { kind: "output", solution: "ls -l", alternatives: ["ls -la", "ls -lh", "ls -lah"] },
        mustUse: ["ls"],
        hints: [
            loc("`l` as in “long”.", "`l` wie „long“."),
            loc("`ls -l`", "`ls -l`"),
        ],
    },
    {
        id: "read-a-file",
        kind: "challenge",
        title: loc("Read it out loud", "Laut vorlesen"),
        story: loc(
            "There is a note in your home directory called `notes.txt`. What does it say?",
            "In deinem Home liegt eine Notiz `notes.txt`. Was steht drin?",
        ),
        task: loc("Print the content of `notes.txt` with `cat`.", "Gib den Inhalt von `notes.txt` mit `cat` aus."),
        concept: loc(
            "`cat FILE` prints a whole file to the screen. The name comes from “concatenate”: with several files it joins them.",
            "`cat DATEI` gibt eine ganze Datei auf dem Bildschirm aus. Der Name kommt von „concatenate“: Bei mehreren Dateien hängt es sie aneinander.",
        ),
        fs: HOME,
        goal: { kind: "output", solution: "cat notes.txt" },
        mustUse: ["cat"],
        hints: [
            loc("Think of a cat reading to you.", "Denk an eine vorlesende Katze."),
            loc("`cat notes.txt`", "`cat notes.txt`"),
        ],
    },
    {
        id: "make-dir",
        kind: "challenge",
        title: loc("A new folder", "Ein neuer Ordner"),
        story: loc(
            "You start a new project and want a folder for it.",
            "Du startest ein neues Projekt und willst einen Ordner dafür.",
        ),
        task: loc("Create a folder called `archive` with `mkdir`.", "Lege mit `mkdir` einen Ordner namens `archive` an."),
        concept: loc(
            "`mkdir NAME` (make directory) creates a folder. `mkdir -p a/b/c` creates the whole chain at once.",
            "`mkdir NAME` (make directory) legt einen Ordner an. `mkdir -p a/b/c` legt die ganze Kette auf einmal an.",
        ),
        fs: HOME,
        goal: { kind: "state", check: s => isDir(s, "archive"), solution: ["mkdir archive"] },
        mustUse: ["mkdir"],
        hints: [
            loc("“make directory”", "„make directory“"),
            loc("`mkdir archive`", "`mkdir archive`"),
        ],
    },
    {
        id: "nested-dirs",
        kind: "challenge",
        title: loc("A whole path", "Ein ganzer Pfad"),
        story: loc(
            "You want `work/2026/reports` to exist, but neither `work` nor `2026` do yet.",
            "Du willst `work/2026/reports` haben, aber weder `work` noch `2026` gibt es bisher.",
        ),
        task: loc(
            "Create `work/2026/reports` in one command.",
            "Lege `work/2026/reports` mit einem einzigen Befehl an.",
        ),
        concept: loc(
            "Without `-p`, `mkdir` refuses when the parent is missing. With `-p` (parents) it builds the chain.",
            "Ohne `-p` weigert sich `mkdir`, wenn der Elternordner fehlt. Mit `-p` (parents) baut es die ganze Kette.",
        ),
        fs: HOME,
        goal: { kind: "state", check: s => isDir(s, "work/2026/reports"), solution: ["mkdir -p work/2026/reports"] },
        mustUse: ["mkdir"],
        expectedErrors: [/^mkdir\s+(\.\/)?work\/2026\/reports\/?$/],
        hints: [
            loc("Try plain `mkdir work/2026/reports` and read the error.", "Probiere `mkdir work/2026/reports` und lies den Fehler."),
            loc("Add `-p`.", "Füge `-p` hinzu."),
        ],
    },
    {
        id: "make-file",
        kind: "challenge",
        title: loc("An empty page", "Eine leere Seite"),
        story: loc("You need a blank file to fill in later.", "Du brauchst eine leere Datei, die du später füllst."),
        task: loc("Create an empty file called `ideas.txt` with `touch`.", "Lege mit `touch` eine leere Datei `ideas.txt` an."),
        concept: loc(
            "`touch FILE` creates an empty file, or just refreshes the time of an existing one.",
            "`touch DATEI` legt eine leere Datei an oder setzt bei einer vorhandenen nur die Zeit neu.",
        ),
        fs: HOME,
        goal: { kind: "state", check: s => text(s, "ideas.txt") === "", solution: ["touch ideas.txt"] },
        mustUse: ["touch"],
        hints: [loc("`touch ideas.txt`", "`touch ideas.txt`")],
    },
    {
        id: "copy-file",
        kind: "challenge",
        title: loc("Make a backup", "Eine Sicherung anlegen"),
        story: loc(
            "Before you change `todo.txt`, keep a copy of it.",
            "Bevor du `todo.txt` änderst, behalte eine Kopie.",
        ),
        task: loc("Copy `todo.txt` to `todo.bak` with `cp`.", "Kopiere `todo.txt` mit `cp` nach `todo.bak`."),
        concept: loc(
            "`cp SOURCE TARGET` copies a file. Folders need `cp -r` (recursive).",
            "`cp QUELLE ZIEL` kopiert eine Datei. Ordner brauchen `cp -r` (rekursiv).",
        ),
        fs: HOME,
        goal: {
            kind: "state",
            check: s => exists(s, "todo.txt") && text(s, "todo.bak") === text(s, "todo.txt"),
            solution: ["cp todo.txt todo.bak"],
        },
        mustUse: ["cp"],
        hints: [loc("Source first, then target.", "Erst die Quelle, dann das Ziel."), loc("`cp todo.txt todo.bak`", "`cp todo.txt todo.bak`")],
    },
    {
        id: "move-rename",
        kind: "challenge",
        title: loc("A better name", "Ein besserer Name"),
        story: loc(
            "`notes.txt` should really be called `shopping.txt`.",
            "`notes.txt` sollte eigentlich `shopping.txt` heißen.",
        ),
        task: loc("Rename `notes.txt` to `shopping.txt` with `mv`.", "Benenne `notes.txt` mit `mv` in `shopping.txt` um."),
        concept: loc(
            "`mv` moves files. Moving to another name inside the same folder *is* renaming. Moving into a folder: `mv file folder/`.",
            "`mv` verschiebt Dateien. Verschieben auf einen anderen Namen im selben Ordner *ist* Umbenennen. In einen Ordner: `mv datei ordner/`.",
        ),
        fs: HOME,
        goal: {
            kind: "state",
            check: s => !exists(s, "notes.txt") && textIs(s, "shopping.txt", "Buy milk\nCall Anna\nRead chapter 3"),
            solution: ["mv notes.txt shopping.txt"],
        },
        mustUse: ["mv"],
        hints: [loc("“move” also renames.", "„move“ benennt auch um."), loc("`mv notes.txt shopping.txt`", "`mv notes.txt shopping.txt`")],
    },
    {
        id: "move-into-folder",
        kind: "challenge",
        title: loc("Tidy the photos", "Fotos aufräumen"),
        story: loc(
            "Two stray pictures lie in your home: `a.png` and `b.png`. They belong in `photos`.",
            "Zwei Bilder liegen lose in deinem Home: `a.png` und `b.png`. Sie gehören nach `photos`.",
        ),
        task: loc(
            "Move both pictures into the `photos` folder with one `mv` command.",
            "Verschiebe beide Bilder mit einem einzigen `mv`-Befehl in den Ordner `photos`.",
        ),
        concept: loc(
            "`mv` accepts many sources: `mv a b c folder/`. The last argument is always the destination.",
            "`mv` nimmt viele Quellen: `mv a b c ordner/`. Das letzte Argument ist immer das Ziel.",
        ),
        fs: { ...HOME, "a.png": "PNG", "b.png": "PNG" },
        goal: {
            kind: "state",
            check: s => exists(s, "photos/a.png") && exists(s, "photos/b.png") && !exists(s, "a.png") && !exists(s, "b.png") && exists(s, "photos/cat.jpg"),
            solution: ["mv a.png b.png photos/"],
        },
        mustUse: ["mv"],
        hints: [loc("The destination comes last.", "Das Ziel steht zuletzt."), loc("`mv a.png b.png photos/`", "`mv a.png b.png photos/`")],
    },
    {
        id: "remove-file",
        kind: "challenge",
        title: loc("Delete with care", "Vorsichtig löschen"),
        story: loc(
            "`old.txt` is outdated. There is no trash can in the terminal: gone is gone.",
            "`old.txt` ist veraltet. Im Terminal gibt es keinen Papierkorb: Weg ist weg.",
        ),
        task: loc("Delete only `old.txt` with `rm`.", "Lösche nur `old.txt` mit `rm`."),
        concept: loc(
            "`rm FILE` deletes for good, without asking. Double-check the name before you press Enter.",
            "`rm DATEI` löscht endgültig und ohne Nachfrage. Prüfe den Namen, bevor du Enter drückst.",
        ),
        fs: { ...HOME, "old.txt": "outdated\n", "keep.txt": "keep me\n" },
        goal: {
            kind: "state",
            check: s => !exists(s, "old.txt") && exists(s, "keep.txt") && exists(s, "notes.txt") && exists(s, "todo.txt"),
            solution: ["rm old.txt"],
        },
        mustUse: ["rm"],
        notes: [
            {
                when: s => !exists(s, "keep.txt") || !exists(s, "notes.txt") || !exists(s, "todo.txt"),
                say: loc(
                    "A file that should stay is gone. `rm` has no undo: press “Reset the folder” and delete only `old.txt`.",
                    "Eine Datei, die bleiben sollte, ist weg. `rm` kennt kein Rückgängig: Drücke „Ordner zurücksetzen“ und lösche nur `old.txt`.",
                ),
            },
        ],
        hints: [loc("Name exactly one file.", "Nenne genau eine Datei."), loc("`rm old.txt`", "`rm old.txt`")],
    },
    {
        id: "remove-dir",
        kind: "challenge",
        title: loc("Remove a whole folder", "Einen ganzen Ordner entfernen"),
        story: loc(
            "The folder `build` is full of generated files you no longer need.",
            "Der Ordner `build` steckt voller erzeugter Dateien, die du nicht mehr brauchst.",
        ),
        task: loc("Delete `build` and everything in it, but nothing else.", "Lösche `build` samt Inhalt, aber sonst nichts."),
        concept: loc(
            "`rm` refuses folders. `rm -r` (recursive) deletes the folder and everything inside. `rmdir` only removes empty folders.",
            "`rm` weigert sich, Ordner zu löschen. `rm -r` (rekursiv) löscht den Ordner und alles darin. `rmdir` entfernt nur leere Ordner.",
        ),
        fs: { ...HOME, "build/out.js": "js\n", "build/maps/out.map": "map\n", "src/app.js": "js\n" },
        goal: {
            kind: "state",
            check: s => !exists(s, "build") && exists(s, "src/app.js") && exists(s, "notes.txt"),
            solution: ["rm -r build"],
        },
        mustUse: ["rm"],
        expectedErrors: [/^rm\s+(\.\/)?build\/?$/, /^rmdir\s+(\.\/)?build\/?$/],
        notes: [
            {
                when: s => !exists(s, "src/app.js") || !exists(s, "notes.txt"),
                say: loc(
                    "Something that should stay is gone. `rm` has no undo: press “Reset the folder” and delete only `build`.",
                    "Etwas, das bleiben sollte, ist weg. `rm` kennt kein Rückgängig: Drücke „Ordner zurücksetzen“ und lösche nur `build`.",
                ),
            },
        ],
        hints: [
            loc("Plain `rm build` complains. Read why.", "Ein einfaches `rm build` beschwert sich. Lies, warum."),
            loc("Add `-r`.", "Füge `-r` hinzu."),
        ],
    },
    {
        id: "echo-redirect",
        kind: "challenge",
        title: loc("Write without an editor", "Schreiben ohne Editor"),
        story: loc(
            "You want a file `hello.txt` that contains the line `Hello, Shell!`.",
            "Du willst eine Datei `hello.txt` mit der Zeile `Hello, Shell!`.",
        ),
        task: loc(
            "Create `hello.txt` containing exactly `Hello, Shell!` using `echo` and `>`.",
            "Erzeuge mit `echo` und `>` die Datei `hello.txt`, die genau `Hello, Shell!` enthält.",
        ),
        concept: loc(
            "`echo TEXT` prints text. `>` redirects what a command prints into a file (and replaces the file). Quotes keep text together.",
            "`echo TEXT` gibt Text aus. `>` leitet die Ausgabe eines Befehls in eine Datei um (und ersetzt sie). Anführungszeichen halten Text zusammen.",
        ),
        fs: HOME,
        goal: {
            kind: "state",
            // The line break at the end may be missing, as after `echo -n`.
            check: s => /^Hello, Shell!\n?$/.test(text(s, "hello.txt") ?? ""),
            solution: ['echo "Hello, Shell!" > hello.txt'],
        },
        mustUse: ["echo"],
        notes: [
            {
                when: s => text(s, "hello.txt") !== null && text(s, "hello.txt") !== "Hello, Shell!\n",
                say: loc(
                    "`hello.txt` exists, but its content is not exactly `Hello, Shell!`. Check capitals, the comma and the exclamation mark, then run the command again.",
                    "`hello.txt` gibt es, aber der Inhalt ist nicht genau `Hello, Shell!`. Prüfe Großbuchstaben, Komma und Ausrufezeichen und führe den Befehl noch einmal aus.",
                ),
            },
        ],
        hints: [
            loc("`echo \"...\"` prints, `> file` saves.", "`echo \"...\"` gibt aus, `> datei` speichert."),
            loc("`echo \"Hello, Shell!\" > hello.txt`", "`echo \"Hello, Shell!\" > hello.txt`"),
        ],
    },
    {
        id: "append",
        kind: "challenge",
        title: loc("Add a line", "Eine Zeile anhängen"),
        story: loc(
            "`todo.txt` needs one more item without losing the old ones.",
            "`todo.txt` braucht noch einen Punkt, ohne dass die alten verloren gehen.",
        ),
        task: loc(
            "Add the line `4. Relax` to the end of `todo.txt`.",
            "Hänge die Zeile `4. Relax` ans Ende von `todo.txt` an.",
        ),
        concept: loc(
            "`>>` appends instead of replacing. `>` would wipe the old content first.",
            "`>>` hängt an, statt zu ersetzen. `>` würde den alten Inhalt zuerst löschen.",
        ),
        fs: HOME,
        goal: {
            kind: "state",
            // The line break at the end may be missing, as after `echo -n` or in the editor.
            check: s => /^1\. Learn the shell\n2\. Write a script\n3\. Celebrate\n4\. Relax\n?$/.test(text(s, "todo.txt") ?? ""),
            solution: ['echo "4. Relax" >> todo.txt'],
        },
        notes: [
            {
                when: s => !(text(s, "todo.txt") ?? "").startsWith("1. Learn the shell\n2. Write a script\n3. Celebrate\n"),
                say: loc(
                    "The first three lines of `todo.txt` are gone: a single `>` overwrites the file. Press “Reset the folder” and use `>>`.",
                    "Die ersten drei Zeilen von `todo.txt` sind weg: Ein einzelnes `>` überschreibt die Datei. Drücke „Ordner zurücksetzen“ und nimm `>>`.",
                ),
            },
            {
                when: s => text(s, "todo.txt") !== HOME["todo.txt"],
                say: loc(
                    "Something was added, but the only new line must be exactly `4. Relax`. Press “Reset the folder” and try again.",
                    "Es wurde etwas angehängt, aber die einzige neue Zeile muss genau `4. Relax` sein. Drücke „Ordner zurücksetzen“ und versuche es noch einmal.",
                ),
            },
        ],
        hints: [loc("Two arrows append.", "Zwei Pfeile hängen an."), loc("`echo \"4. Relax\" >> todo.txt`", "`echo \"4. Relax\" >> todo.txt`")],
    },
    {
        id: "head-tail",
        kind: "challenge",
        title: loc("Just the end", "Nur das Ende"),
        story: loc(
            "`server.log` keeps growing. You only care about the newest lines at the end.",
            "`server.log` wird immer länger. Dich interessieren nur die neuesten Zeilen am Ende.",
        ),
        task: loc(
            "Print only the last 3 lines of `server.log` with `tail`.",
            "Gib nur die letzten 3 Zeilen von `server.log` mit `tail` aus.",
        ),
        concept: loc(
            "`head` shows the first lines, `tail` the last ones. `-n 3` picks how many (default 10).",
            "`head` zeigt die ersten Zeilen, `tail` die letzten. `-n 3` wählt die Anzahl (Standard 10).",
        ),
        fs: {
            ...HOME,
            "server.log": Array.from({ length: 40 }, (_, i) => `line ${i + 1}: ${i % 7 === 0 ? "WARN" : "ok"}`).join("\n") + "\n",
        },
        goal: {
            kind: "output",
            solution: "tail -n 3 server.log",
            variants: [{ "server.log": "a\nb\nc\nd\ne\nf\n" }],
        },
        mustUse: ["tail"],
        hints: [loc("`tail` shows the end.", "`tail` zeigt das Ende."), loc("`tail -n 3 server.log`", "`tail -n 3 server.log`")],
    },
    {
        id: "less-pager",
        kind: "challenge",
        title: loc("Page through it", "Seite für Seite"),
        story: loc(
            "`server.log` has far more lines than fit on your screen. Somewhere in it, the server wrote down why it stopped.",
            "`server.log` hat weit mehr Zeilen, als auf deinen Bildschirm passen. Irgendwo darin hat der Server aufgeschrieben, warum er stehen blieb.",
        ),
        task: loc(
            "Open `server.log` with `less`, find the line with `CRASH` and write the error code at its end into `code.txt`.",
            "Öffne `server.log` mit `less`, suche die Zeile mit `CRASH` und schreibe den Fehlercode an ihrem Ende in `code.txt`.",
        ),
        concept: loc(
            "`less FILE` shows a long file one screen at a time without changing it. Space goes a page down, `b` a page back. Type `/`, a word and Enter to search; `n` jumps to the next hit. `q` quits. On a phone, use the buttons under the text.",
            "`less DATEI` zeigt eine lange Datei Bildschirm für Bildschirm, ohne sie zu ändern. Die Leertaste blättert eine Seite vor, `b` eine zurück. Zum Suchen tippst du `/`, ein Wort und Enter; `n` springt zum nächsten Treffer. `q` beendet. Auf dem Handy nimmst du die Knöpfe unter dem Text.",
        ),
        fs: { "server.log": CRASH_LOG },
        goal: {
            kind: "state",
            check: s => (text(s, "code.txt") ?? "").trim().toUpperCase() === "E417",
            solution: ["less server.log", "echo E417 > code.txt"],
        },
        mustUse: ["less"],
        notes: [
            {
                when: s => text(s, "code.txt") !== null && (text(s, "code.txt") ?? "").trim().toUpperCase() !== "E417",
                say: loc(
                    "That is not the code of the crash. `code.txt` should hold only the code from the line with `CRASH`, nothing else.",
                    "Das ist nicht der Code des Absturzes. In `code.txt` soll nur der Code aus der Zeile mit `CRASH` stehen, sonst nichts.",
                ),
            },
        ],
        hints: [
            loc("Inside `less`, search with `/CRASH`.", "Suche in `less` mit `/CRASH`."),
            loc("`less server.log`, `/CRASH`, `q`, then `echo E417 > code.txt`", "`less server.log`, `/CRASH`, `q`, dann `echo E417 > code.txt`"),
        ],
    },
    {
        id: "count-lines",
        kind: "challenge",
        title: loc("How long is it?", "Wie lang ist das?"),
        story: loc("How many lines does `server.log` have?", "Wie viele Zeilen hat `server.log`?"),
        task: loc(
            "Print only the number of lines in `server.log` using `wc`.",
            "Gib nur die Anzahl der Zeilen in `server.log` mit `wc` aus.",
        ),
        concept: loc(
            "`wc` (word count) counts lines, words and bytes. `-l` counts only the lines. With a file name it prints the name too; read from a pipe or `<` to get the bare number.",
            "`wc` (word count) zählt Zeilen, Wörter und Bytes. `-l` zählt nur die Zeilen. Mit Dateiname gibt es auch den Namen aus; lies aus einer Pipe oder per `<`, um nur die Zahl zu bekommen.",
        ),
        fs: {
            ...HOME,
            "server.log": Array.from({ length: 23 }, (_, i) => `entry ${i + 1}`).join("\n") + "\n",
        },
        goal: {
            kind: "output",
            solution: "wc -l < server.log",
            variants: [{ "server.log": "x\ny\n" }],
        },
        mustUse: ["wc"],
        notes: [
            {
                when: (_s, line, stdout) => /\bwc\b/.test(line) && /^\s*\d+\s+\S*server\.log\s*$/.test(stdout),
                say: loc(
                    "Close: the number is right, but the file name is printed too. Let `wc` read the file through `<` or a pipe.",
                    "Fast: Die Zahl stimmt, aber der Dateiname steht auch da. Lass `wc` die Datei über `<` oder eine Pipe lesen.",
                ),
            },
        ],
        hints: [
            loc("`wc -l server.log` prints the name too.", "`wc -l server.log` gibt auch den Namen aus."),
            loc("Feed the file in with `<`.", "Gib die Datei mit `<` hinein."),
            loc("`wc -l < server.log`", "`wc -l < server.log`"),
        ],
    },
    {
        id: "wildcards",
        kind: "challenge",
        title: loc("One pattern, many files", "Ein Muster, viele Dateien"),
        story: loc(
            "A folder is littered with `.log` files. You want them all gone, but not the `.txt` files.",
            "Ein Ordner ist voller `.log`-Dateien. Du willst sie alle loswerden, aber nicht die `.txt`-Dateien.",
        ),
        task: loc(
            "Delete every `.log` file in the current folder with a single `rm`.",
            "Lösche alle `.log`-Dateien im aktuellen Ordner mit einem einzigen `rm`.",
        ),
        concept: loc(
            "`*` stands for “anything”. `*.log` expands to every name ending in `.log` before the command runs. `?` matches exactly one character.",
            "`*` steht für „irgendetwas“. `*.log` wird vor dem Ausführen durch alle Namen ersetzt, die auf `.log` enden. `?` passt auf genau ein Zeichen.",
        ),
        fs: {
            "a.log": "1\n",
            "b.log": "2\n",
            "c.log": "3\n",
            "report.txt": "keep\n",
            "notes.txt": "keep\n",
        },
        goal: {
            kind: "state",
            check: s => names(s, ".").filter(n => n.endsWith(".log")).length === 0 && exists(s, "report.txt") && exists(s, "notes.txt"),
            solution: ["rm *.log"],
        },
        mustUse: ["rm"],
        notes: [
            {
                when: s => !exists(s, "report.txt") || !exists(s, "notes.txt"),
                say: loc(
                    "That pattern matched too much: a file that should stay is gone. Press “Reset the folder” and match only names ending in `.log`.",
                    "Das Muster hat zu viel getroffen: Eine Datei, die bleiben sollte, ist weg. Drücke „Ordner zurücksetzen“ und triff nur Namen, die auf `.log` enden.",
                ),
            },
        ],
        hints: [loc("`*` matches anything.", "`*` passt auf alles."), loc("`rm *.log`", "`rm *.log`")],
    },
    {
        id: "man-pages",
        kind: "challenge",
        title: loc("Read the manual", "Lies das Handbuch"),
        story: loc(
            "Which files in `downloads` take up the most room? Nobody remembers every option, so the system brings its manual along.",
            "Welche Dateien in `downloads` brauchen am meisten Platz? Niemand merkt sich jede Option, deshalb bringt das System sein Handbuch mit.",
        ),
        task: loc(
            "Look up in `man ls` how to sort by file size. Then save the list of `downloads`, largest first, into `sizes.txt`.",
            "Schlage in `man ls` nach, wie man nach Dateigröße sortiert. Speichere dann die Liste von `downloads`, die größte Datei zuerst, in `sizes.txt`.",
        ),
        concept: loc(
            "`man COMMAND` opens the manual page of a command: what it does, its options and examples. It opens in `less`, so `/word` searches and `q` quits. In a usage line, `[OPTION]` in square brackets may be left out, and `...` means there can be several.",
            "`man BEFEHL` öffnet die Handbuchseite eines Befehls: was er tut, seine Optionen und Beispiele. Sie öffnet sich in `less`, also sucht `/wort` und `q` beendet. In der Aufrufzeile darf `[OPTION]` in eckigen Klammern wegbleiben, und `...` heißt, dass es mehrere sein können.",
        ),
        fs: {
            "downloads/clip.mp4": "x".repeat(5200),
            "downloads/notes.txt": "x".repeat(40),
            "downloads/photo.jpg": "x".repeat(1800),
            "downloads/song.mp3": "x".repeat(3400),
        },
        goal: {
            kind: "state",
            check: s => listsBySize(text(s, "sizes.txt") ?? ""),
            solution: ["man ls", "ls -S downloads > sizes.txt"],
        },
        mustUse: ["man"],
        notes: [
            {
                when: s => text(s, "sizes.txt") !== null && !listsBySize(text(s, "sizes.txt") ?? ""),
                say: loc(
                    "`sizes.txt` does not list the files from largest to smallest yet. `man ls` names an option that sorts by size.",
                    "`sizes.txt` zählt die Dateien noch nicht von der größten zur kleinsten auf. `man ls` nennt eine Option, die nach Größe sortiert.",
                ),
            },
        ],
        hints: [
            loc("The option is a capital letter.", "Die Option ist ein Großbuchstabe."),
            loc("`ls -S downloads > sizes.txt`", "`ls -S downloads > sizes.txt`"),
        ],
    },
    {
        id: "help-option",
        kind: "challenge",
        title: loc("Ask the command itself", "Frag den Befehl selbst"),
        story: loc(
            "You want to talk someone through `recipe.txt`, so every step needs a number.",
            "Du willst jemanden durch `recipe.txt` führen, also braucht jeder Schritt eine Nummer.",
        ),
        task: loc(
            "Print `recipe.txt` with a number in front of every line, using `cat`. `cat --help` shows which option does that.",
            "Gib `recipe.txt` mit `cat` so aus, dass vor jeder Zeile eine Nummer steht. `cat --help` zeigt, welche Option das macht.",
        ),
        concept: loc(
            "Almost every program explains itself with `--help`: a short list of its options, printed right in the terminal. It is quicker than `man` when you only need to check one option.",
            "Fast jedes Programm erklärt sich mit `--help` selbst: eine kurze Liste seiner Optionen, direkt im Terminal. Das geht schneller als `man`, wenn du nur eine Option nachsehen willst.",
        ),
        fs: { "recipe.txt": "Boil the water\nAdd the rice\nWait twelve minutes\nDrain and serve\n" },
        goal: { kind: "output", solution: "cat -n recipe.txt", variants: [{ "recipe.txt": "one\ntwo\n" }] },
        mustUse: ["cat"],
        hints: [loc("Type `cat --help` and look for “number”.", "Tippe `cat --help` und such nach „Nummer“ oder „number“."), loc("`cat -n recipe.txt`", "`cat -n recipe.txt`")],
    },
    {
        id: "shortcuts-quiz",
        kind: "quiz",
        title: loc("Keyboard shortcuts", "Tastenkürzel"),
        story: loc(
            "Real shells save you typing. A few keys make you much faster.",
            "Echte Shells sparen dir Tipparbeit. Ein paar Tasten machen dich deutlich schneller.",
        ),
        task: loc("Answer the questions about editing and recalling commands.", "Beantworte die Fragen zum Bearbeiten und Wiederholen von Befehlen."),
        concept: loc(
            "Tab completes a name you have started typing; press it twice to see all matches. The arrow keys ↑ and ↓ walk through earlier commands, and `!!` stands for the last one.",
            "Tab vervollständigt einen angefangenen Namen; zweimal gedrückt zeigt es alle Treffer. Die Pfeiltasten ↑ und ↓ blättern durch frühere Befehle, und `!!` steht für den letzten.",
        ),
        fs: HOME,
        hints: [],
        quiz: [
            {
                prompt: loc("What does pressing Tab do after typing `cd pro`?", "Was bewirkt Tab nach der Eingabe von `cd pro`?"),
                choices: [
                    loc("Completes the name, for example to `projects/`", "Ergänzt den Namen, zum Beispiel zu `projects/`"),
                    loc("Runs the command", "Führt den Befehl aus"),
                    loc("Deletes the line", "Löscht die Zeile"),
                ],
                answer: 0,
                explain: loc(
                    "Tab completes commands and file names. Press it twice to list all possibilities.",
                    "Tab vervollständigt Befehle und Dateinamen. Zweimal gedrückt zeigt es alle Möglichkeiten.",
                ),
            },
            {
                prompt: loc("Which key brings back your previous command?", "Mit welcher Taste holst du deinen vorherigen Befehl zurück?"),
                choices: [loc("Arrow up", "Pfeil nach oben"), loc("Escape", "Escape", "a key on the keyboard"), loc("Home", "Pos1", "a key on the keyboard")],
                answer: 0,
                explain: loc(
                    "The up arrow walks back through your history. `!!` repeats the last command too.",
                    "Der Pfeil nach oben läuft durch deinen Verlauf. `!!` wiederholt den letzten Befehl ebenfalls.",
                ),
            },
            {
                prompt: loc("What does `!!` do?", "Was macht `!!`?"),
                choices: [
                    loc("Repeats the last command", "Wiederholt den letzten Befehl"),
                    loc("Stops all commands", "Stoppt alle Befehle"),
                    loc("Clears the screen", "Löscht den Bildschirm"),
                ],
                answer: 0,
                explain: loc("It is replaced by the previous line before the shell runs it.", "Es wird vor dem Ausführen durch die vorherige Zeile ersetzt."),
            },
        ],
    },
    {
        id: "beginner-quiz",
        kind: "quiz",
        title: loc("Shell basics check", "Check: Shell-Grundlagen", "title of a short quiz"),
        story: loc(
            "A short test of the ideas behind the commands you just used.",
            "Ein kurzer Test der Ideen hinter den Befehlen, die du gerade benutzt hast.",
        ),
        task: loc("Answer all questions.", "Beantworte alle Fragen."),
        fs: HOME,
        hints: [],
        quiz: [
            {
                prompt: loc("You are in `/home/user/projects`. Which path is absolute?", "Du bist in `/home/user/projects`. Welcher Pfad ist absolut?"),
                choices: [loc("`app/src`", "`app/src`"), loc("`../photos`", "`../photos`"), loc("`/home/user/photos`", "`/home/user/photos`")],
                answer: 2,
                explain: loc("Absolute paths start with `/`.", "Absolute Pfade beginnen mit `/`."),
            },
            {
                prompt: loc("What does `ls -la` show?", "Was zeigt `ls -la`?"),
                choices: [
                    loc("Long format, including hidden files", "Langformat, auch versteckte Dateien"),
                    loc("Only hidden files", "Nur versteckte Dateien"),
                    loc("Only folders", "Nur Ordner"),
                ],
                answer: 0,
                explain: loc("`-l` is the long format, `-a` shows all, and the two can be combined.", "`-l` ist das Langformat, `-a` zeigt alles, beides lässt sich kombinieren."),
            },
            {
                prompt: loc("Which command deletes a folder with its content?", "Welcher Befehl löscht einen Ordner samt Inhalt?"),
                choices: [loc("`rm folder`", "`rm folder`"), loc("`rm -r folder`", "`rm -r folder`"), loc("`rmdir folder`", "`rmdir folder`")],
                answer: 1,
                explain: loc("`rmdir` only handles empty folders; `rm` alone refuses directories.", "`rmdir` löscht nur leere Ordner; `rm` allein weigert sich, Ordner zu löschen."),
            },
            {
                prompt: loc("What is the difference between `>` and `>>`?", "Was ist der Unterschied zwischen `>` und `>>`?"),
                choices: [
                    loc("`>` replaces the file, `>>` appends", "`>` ersetzt die Datei, `>>` hängt an"),
                    loc("No difference", "Kein Unterschied"),
                    loc("`>>` replaces, `>` appends", "`>>` ersetzt, `>` hängt an"),
                ],
                answer: 0,
                explain: loc("Use `>>` whenever you must keep what is already in the file.", "Nimm `>>`, wenn der bisherige Inhalt erhalten bleiben soll."),
            },
        ],
    },
];
