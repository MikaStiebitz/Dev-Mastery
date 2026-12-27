import type { Guide } from "@mastery/app/guide";

export const exitCodesGuide: Guide = {
    slug: "linux-exit-codes",
    title: "Linux exit codes: what $? means, and how to use them in scripts",
    description:
        "Exit codes explained: 0 means success, anything else means failure. How to read $?, common codes like 1, 126, 127 and 137, and use exit, && and || in scripts.",
    levelId: "script-exit-status",
    intro: [
        "**Every command ends with an exit code, a number between 0 and 255. 0 means success, any other number means something went wrong.** The shell keeps the code of the last command in the variable `$?`, so `echo $?` shows it right after the command ran.",
        "Scripts and other programs use exit codes to decide what to do next, so they matter as soon as you write more than one command. This guide shows how to read them, what the common numbers mean and how to set them yourself.",
    ],
    sections: [
        {
            id: "read",
            heading: "Reading the exit code with $?",
            blocks: [
                {
                    kind: "code",
                    lang: "bash",
                    code: `$ true
$ echo $?
0
$ false
$ echo $?
1
$ ls /nonexistent
ls: cannot access '/nonexistent': No such file or directory
$ echo $?
2`,
                },
                {
                    kind: "p",
                    text: "`$?` is overwritten by every command, including `echo` itself. If you need the value later, copy it first: `status=$?`.",
                },
            ],
        },
        {
            id: "common",
            heading: "Common exit codes",
            blocks: [
                {
                    kind: "code",
                    lang: "text",
                    code: `0     success
1     a general error (what most programs use for "failed")
2     misuse, such as a bad option (ls on a missing folder returns 2 with GNU ls)
126   the file exists but cannot be executed (no permission)
127   command not found
130   stopped with Ctrl+C (128 + signal 2)
137   killed with signal 9 (128 + 9), for example kill -9 or the out-of-memory killer
139   crashed with a segmentation fault (128 + signal 11)`,
                },
                {
                    kind: "p",
                    text: 'Codes above 128 mean the program was ended by a signal: the code is 128 plus the signal number. Each program is free to define its own codes below that, so check its manual page. `grep`, for example, returns 0 when it found a match, **1 when it found none** and 2 on an error, which is why "no match" is not an error message.',
                },
            ],
        },
        {
            id: "set",
            heading: "Setting an exit code in a script",
            blocks: [
                {
                    kind: "p",
                    text: "`exit N` ends a script with the code N. A script that finds a problem should print a message to the user and exit with a non-zero code, so whoever called it can tell it did not work. `$#` is the number of arguments.",
                },
                {
                    kind: "code",
                    lang: "bash",
                    caption: "need.sh",
                    code: `#!/bin/bash
if [ $# -eq 0 ]; then
    echo "usage: need.sh NAME"
    exit 1
fi
echo "ok $1"`,
                },
                {
                    kind: "code",
                    lang: "bash",
                    code: `$ ./need.sh
usage: need.sh NAME
$ echo $?
1
$ ./need.sh Ana
ok Ana
$ echo $?
0`,
                },
                {
                    kind: "p",
                    text: "If a script does not call `exit`, its code is the code of the last command it ran.",
                },
            ],
        },
        {
            id: "chain",
            heading: "Using exit codes: &&, || and if",
            blocks: [
                {
                    kind: "list",
                    items: [
                        "`a && b` runs `b` only if `a` succeeded (exit code 0).",
                        "`a || b` runs `b` only if `a` failed (non-zero).",
                        "`if command; then ... fi` takes the exit code of the command as the condition: 0 is true.",
                    ],
                },
                {
                    kind: "code",
                    lang: "bash",
                    code: `mkdir build && cd build && echo "ready"
cd /missing || echo "could not enter the folder"

if grep -q "error" app.log; then
    echo "found errors"
fi`,
                },
                {
                    kind: "p",
                    text: "With `set -e` at the top of a script, bash stops at the first command that fails, which prevents the script from running on after a broken step. Combine it with care: commands in `if` conditions and `||` chains do not trigger it.",
                },
            ],
        },
    ],
    faq: [
        {
            q: "What does exit code 0 mean?",
            a: "Success. The command did what it was asked to do. Every other number signals some kind of failure.",
        },
        {
            q: "How do I see the exit code of the last command?",
            a: "Run `echo $?` straight after the command. The value is replaced by the next command you run.",
        },
        {
            q: "What does exit code 127 mean?",
            a: "Command not found: the shell could not find a program with that name, usually a typo or a program that is not installed or not in the PATH.",
        },
        {
            q: "What does exit code 137 mean?",
            a: "The process was killed with signal 9 (128 + 9). It happens with `kill -9` and when the system kills a program that uses too much memory.",
        },
        {
            q: "Why does grep return 1?",
            a: 'Because it found no matching line. That is not a failure of grep itself, but with `set -e` it would end a script. Test it in a condition, `if grep -q "error" app.log; then`, where a 1 just means "no".',
        },
    ],
    related: ["where-am-i-in-the-terminal"],
    updated: "2026-12-27",
};
