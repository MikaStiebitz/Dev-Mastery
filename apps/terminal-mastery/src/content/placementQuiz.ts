import type { QuizQuestion } from "@mastery/app/quiz";

/**
 * The one-minute placement quiz (`@mastery/app/quiz`): spot checks across the three courses. The
 * right option comes first here; the quiz shuffles. Every answer was checked in a real bash.
 */

const L = (en: string, de: string) => ({ en, de });
const same = (text: string) => ({ en: text, de: text });

export const TERMINAL_PLACEMENT_QUIZ: readonly QuizQuestion[] = [
    {
        id: "pwd",
        tier: "beginner",
        topic: L("Where am I", "Wo bin ich"),
        prompt: L(
            "Which command prints the folder you are in?",
            "Welcher Befehl zeigt den Ordner, in dem du gerade bist?",
        ),
        options: [same("pwd"), same("ls"), same("cd"), same("whoami")],
        answer: 0,
    },
    {
        id: "ls-a",
        tier: "beginner",
        topic: L("Hidden files", "Versteckte Dateien"),
        prompt: L(
            "Which command also lists hidden files such as .bashrc?",
            "Welcher Befehl zeigt auch versteckte Dateien wie .bashrc?",
        ),
        options: [same("ls -a"), same("ls -h"), same("ls -r"), same("ls -1")],
        answer: 0,
    },
    {
        id: "append",
        tier: "beginner",
        topic: L("Redirection", "Umleitung"),
        prompt: L("What does this do?", "Was passiert hier?"),
        code: "echo hi >> notes.txt",
        options: [
            L("Adds the line hi at the end of notes.txt", "Hängt die Zeile hi an notes.txt an"),
            L("Replaces everything in notes.txt with hi", "Ersetzt den ganzen Inhalt von notes.txt durch hi"),
            L("Prints notes.txt", "Gibt notes.txt aus"),
            L("Reads hi from notes.txt", "Liest hi aus notes.txt"),
        ],
        answer: 0,
    },
    {
        id: "rm-r",
        tier: "beginner",
        topic: L("Deleting", "Löschen"),
        prompt: L(
            "Which command removes the folder old with everything in it?",
            "Welcher Befehl löscht den Ordner old samt Inhalt?",
        ),
        options: [same("rm -r old"), same("rm old"), same("rmdir old"), same("del old")],
        answer: 0,
    },
    {
        id: "cd-up",
        tier: "beginner",
        topic: L("Navigation", "Navigation"),
        prompt: L("Where does cd .. take you?", "Wohin bringt dich cd ..?"),
        options: [
            L("One folder up", "Einen Ordner nach oben"),
            L("To your home folder", "In deinen Home-Ordner"),
            L("To the root folder /", "In den Wurzelordner /"),
            L("Back to the folder you were in before", "Zurück in den Ordner, in dem du vorher warst"),
        ],
        answer: 0,
    },
    {
        id: "grep-wc",
        tier: "advanced",
        topic: L("Pipes", "Pipes"),
        prompt: L("What does this print?", "Was gibt das aus?"),
        code: "grep error log.txt | wc -l",
        options: [
            L("How many lines contain error", "Wie viele Zeilen error enthalten"),
            L("How many words log.txt has", "Wie viele Wörter log.txt hat"),
            L("The lines that contain error", "Die Zeilen, die error enthalten"),
            L("The line numbers of the errors", "Die Zeilennummern der Fehler"),
        ],
        answer: 0,
    },
    {
        id: "sort-uniq",
        tier: "advanced",
        topic: L("sort and uniq", "sort und uniq"),
        prompt: L("Why do you sort before uniq?", "Warum sortierst du vor uniq?"),
        options: [
            L(
                "uniq only drops duplicates that sit next to each other",
                "uniq entfernt nur Duplikate, die direkt untereinander stehen",
            ),
            L("uniq only works on numbers", "uniq funktioniert nur mit Zahlen"),
            L("sort already removes the duplicates", "sort entfernt die Duplikate schon"),
            L("Without sort, uniq stops with an error", "Ohne sort bricht uniq mit einem Fehler ab"),
        ],
        answer: 0,
    },
    {
        id: "stderr",
        tier: "advanced",
        topic: L("Error output", "Fehlerausgabe"),
        prompt: L("What ends up in err.txt?", "Was landet in err.txt?"),
        code: "ls /nope 2> err.txt",
        options: [
            L("The error message", "Die Fehlermeldung"),
            L("The normal output and the errors", "Die normale Ausgabe und die Fehler"),
            L("The second line of the output", "Die zweite Zeile der Ausgabe"),
            L("The exit code", "Der Exit-Code"),
        ],
        answer: 0,
    },
    {
        id: "chmod-x",
        tier: "advanced",
        topic: L("Permissions", "Rechte"),
        prompt: L(
            "Which command makes deploy.sh executable for you?",
            "Welcher Befehl macht deploy.sh für dich ausführbar?",
        ),
        options: [
            same("chmod u+x deploy.sh"),
            same("chmod 644 deploy.sh"),
            same("chown deploy.sh"),
            same("exec deploy.sh"),
        ],
        answer: 0,
    },
    {
        id: "read-perms",
        tier: "advanced",
        topic: L("Reading permissions", "Rechte lesen"),
        prompt: L("Who may read a file with these permissions?", "Wer darf eine Datei mit diesen Rechten lesen?"),
        code: "-rw-r-----",
        options: [
            L("The owner and the group", "Besitzer und Gruppe"),
            L("Only the owner", "Nur der Besitzer"),
            L("Everyone", "Alle"),
            L("Nobody", "Niemand"),
        ],
        answer: 0,
    },
    {
        id: "exit-code",
        tier: "pro",
        topic: L("Exit codes", "Exit-Codes"),
        prompt: L("What does $? hold right after a command?", "Was steht direkt nach einem Befehl in $?"),
        options: [
            L("Its exit code", "Sein Exit-Code"),
            L("Its process id", "Seine Prozess-ID"),
            L("Its last line of output", "Seine letzte Ausgabezeile"),
            L("The number of arguments", "Die Anzahl der Argumente"),
        ],
        answer: 0,
    },
    {
        id: "script-args",
        tier: "pro",
        topic: L("Script arguments", "Skript-Argumente"),
        prompt: L(
            "The script is run like this. What is $2 inside it?",
            "Das Skript wird so gestartet. Was ist $2 darin?",
        ),
        code: "./backup.sh photos 7",
        options: [same("7"), same("photos"), same("./backup.sh"), same("2")],
        answer: 0,
    },
    {
        id: "background",
        tier: "pro",
        topic: L("Jobs", "Jobs"),
        prompt: L(
            "Which ending runs a command in the background?",
            "Welches Zeichen am Ende startet einen Befehl im Hintergrund?",
        ),
        options: [same("&"), same("&&"), same("|"), same(";")],
        answer: 0,
    },
    {
        id: "substitution",
        tier: "pro",
        topic: L("Command substitution", "Befehlsersetzung"),
        prompt: L("What does this print?", "Was gibt das aus?"),
        code: 'echo "Today: $(date +%A)"',
        options: [
            L("Today: and the name of the weekday", "Today: und den Namen des Wochentags"),
            same("Today: $(date +%A)"),
            same("Today: date +%A"),
            L("An error", "Einen Fehler"),
        ],
        answer: 0,
    },
    {
        id: "kill-default",
        tier: "pro",
        topic: L("Signals", "Signale"),
        prompt: L("Which signal does kill 1234 send by default?", "Welches Signal schickt kill 1234 standardmäßig?"),
        options: [same("SIGTERM"), same("SIGKILL"), same("SIGINT"), same("SIGHUP")],
        answer: 0,
    },
];
