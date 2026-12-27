import type { Guide } from "@mastery/app/guide";

export const whereAmIGuide: Guide = {
    slug: "where-am-i-in-the-terminal",
    title: "Where am I in the terminal? pwd, ls and cd for Linux, macOS and bash",
    description:
        "Find out where you are in the terminal with pwd, list the folder with ls, move with cd, go up a folder and get back home. Works on Linux, macOS and bash.",
    levelId: "where-am-i",
    intro: [
        '**Type `pwd` and press Enter.** It prints the full path of the folder the terminal is working in, for example `/home/user/projects`. The name stands for "print working directory", and it works the same in bash and zsh on Linux and macOS.',
        "That one command is the start of finding your way around. This guide adds the three that go with it: `ls` to see what is in the folder, `cd` to move, and the shortcuts for going back up or home.",
    ],
    sections: [
        {
            id: "pwd",
            heading: "pwd: where am I?",
            blocks: [
                {
                    kind: "p",
                    text: "A terminal is always **inside** one folder, called the current or working directory. Every command that uses a relative file name looks there. `pwd` tells you which folder it is.",
                },
                {
                    kind: "code",
                    lang: "bash",
                    code: `$ pwd
/home/user/projects`,
                },
                {
                    kind: "p",
                    text: "A path starts at the root `/` and names every folder on the way down, separated by slashes. Your home folder is `/home/yourname` on Linux and `/Users/yourname` on macOS, and `~` is a short way to write it.",
                },
                {
                    kind: "tip",
                    text: "Many prompts show the folder already, often as `~` for home or only the last folder name. `pwd` always gives the full path, so use it when the prompt is not clear. `echo $PWD` prints the same thing.",
                },
            ],
        },
        {
            id: "ls",
            heading: "ls: what is in here?",
            blocks: [
                {
                    kind: "p",
                    text: "`ls` lists the files and folders in the current directory. Two options are worth knowing from the start:",
                },
                {
                    kind: "list",
                    items: [
                        "`ls -l` is the long format: one line per entry with permissions, owner, size and date.",
                        "`ls -a` also shows hidden entries. Names that start with a dot, such as `.git` or `.bashrc`, are hidden by default.",
                        "`ls -la` combines both, and `ls folder` lists another folder without going there.",
                    ],
                },
            ],
        },
        {
            id: "cd",
            heading: "cd: move to another folder",
            blocks: [
                {
                    kind: "p",
                    text: "`cd` (change directory) moves the terminal to another folder. With a name it goes into a folder inside the current one; with a path it can jump anywhere.",
                },
                {
                    kind: "code",
                    lang: "bash",
                    code: `$ cd projects          # into a folder of the current directory
$ pwd
/home/user/projects
$ cd /var/log          # an absolute path: starts at the root /
$ pwd
/var/log`,
                },
                {
                    kind: "p",
                    text: "A path that starts with `/` is **absolute**: it means the same from wherever you are. A path without a leading slash is **relative** to the current folder.",
                },
            ],
        },
        {
            id: "back",
            heading: "Going back up, home and to the last folder",
            blocks: [
                {
                    kind: "p",
                    text: "This is how you leave a folder. `..` stands for the parent folder, the one above the current one.",
                },
                {
                    kind: "code",
                    lang: "bash",
                    code: `cd ..        # one folder up
cd ../..     # two folders up
cd ~         # home (plain cd does the same)
cd -         # back to the folder you were in before`,
                },
                {
                    kind: "p",
                    text: "`cd -` also prints the folder it takes you to. If you are lost, `cd` on its own brings you home, and from there you can go forward again with a known path.",
                },
            ],
        },
        {
            id: "tips",
            heading: "Small things that save time",
            blocks: [
                {
                    kind: "list",
                    items: [
                        "**Tab completion:** type the first letters of a folder name and press Tab. The shell completes the name, and a second Tab lists the choices.",
                        '**Spaces in names:** put the name in quotes, `cd "My Documents"`, or write a backslash before each space.',
                        "**Case matters on Linux:** `Projects` and `projects` are two different folders. macOS is usually case-insensitive by default.",
                        "**Nothing happens after cd:** that is normal. A successful `cd` prints nothing, so run `pwd` to see where you are now.",
                    ],
                },
            ],
        },
    ],
    faq: [
        {
            q: "How do I see which folder I am in?",
            a: "Run `pwd`. It prints the full path of the current working directory.",
        },
        {
            q: "How do I exit a folder in the terminal?",
            a: "Use `cd ..` to go up to the parent folder. Use `cd ~` or just `cd` to go home, and `cd -` to return to the previous folder.",
        },
        {
            q: "What does the tilde ~ mean?",
            a: "It is a short way to write your home folder. `cd ~/projects` means the projects folder inside your home folder.",
        },
        {
            q: "What is the difference between an absolute and a relative path?",
            a: "An absolute path starts at the root `/` and works from anywhere. A relative path starts from the current folder, so it depends on where you are.",
        },
        {
            q: "How do I know who I am logged in as?",
            a: "Run `whoami`. It prints your user name. `hostname` prints the name of the machine.",
        },
    ],
    related: ["linux-exit-codes"],
    updated: "2026-12-27",
};
