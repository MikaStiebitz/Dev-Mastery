import type { QuizQuestion } from "@mastery/app/quiz";

import { QUIZ_TRANSLATIONS } from "./placementQuizTexts";

/**
 * The one-minute placement quiz (`@mastery/app/quiz`): spot checks across the three difficulties.
 * Beginner = Intro, Files, Branches, Remote; advanced = Merge, Workflow, TeamWork, Reset, Stash;
 * pro = Rebase, Advanced, Archaeology, Mastery. The right option comes first here; the quiz shuffles.
 * Every answer was checked against real Git (2.4x). The other five languages are in `placementQuizTexts`.
 */

const L = (en: string, de: string) => ({ en, de, ...QUIZ_TRANSLATIONS[en] });

export const GIT_PLACEMENT_QUIZ: readonly QuizQuestion[] = [
    {
        id: "add",
        tier: "beginner",
        topic: L("Staging", "Staging"),
        prompt: L(
            "Which command puts a changed file into the staging area?",
            "Welcher Befehl legt eine geänderte Datei in die Staging-Area?",
        ),
        options: [
            L("git add notes.txt", "git add notes.txt"),
            L("git commit notes.txt", "git commit notes.txt"),
            L("git push notes.txt", "git push notes.txt"),
            L("git save notes.txt", "git save notes.txt"),
        ],
        answer: 0,
    },
    {
        id: "status",
        tier: "beginner",
        topic: L("Status", "Status"),
        prompt: L(
            "Which command shows which files are changed and which are staged?",
            "Welcher Befehl zeigt, welche Dateien geändert und welche vorgemerkt sind?",
        ),
        options: [
            L("git status", "git status"),
            L("git log", "git log"),
            L("git branch", "git branch"),
            L("git init", "git init"),
        ],
        answer: 0,
    },
    {
        id: "switch-create",
        tier: "beginner",
        topic: L("Branches", "Branches"),
        prompt: L(
            "Which command creates the branch feature and switches to it?",
            "Welcher Befehl legt den Branch feature an und wechselt hinein?",
        ),
        options: [
            L("git switch -c feature", "git switch -c feature"),
            L("git branch feature", "git branch feature"),
            L("git merge feature", "git merge feature"),
            L("git commit -b feature", "git commit -b feature"),
        ],
        answer: 0,
    },
    {
        id: "pull",
        tier: "beginner",
        topic: L("Remotes", "Remotes"),
        prompt: L("What does git pull do?", "Was macht git pull?"),
        options: [
            L(
                "Fetches from the remote and brings the changes into your branch",
                "Holt vom Remote und bringt die Änderungen in deinen Branch",
            ),
            L("Uploads your commits to the remote", "Lädt deine Commits auf das Remote hoch"),
            L("Only downloads, your branch stays as it is", "Lädt nur herunter, dein Branch bleibt, wie er ist"),
            L("Throws away your local changes", "Verwirft deine lokalen Änderungen"),
        ],
        answer: 0,
    },
    {
        id: "commit-m",
        tier: "beginner",
        topic: L("Commits", "Commits"),
        prompt: L("What does -m set in this command?", "Was legt -m in diesem Befehl fest?"),
        code: 'git commit -m "Fix typo"',
        options: [
            L("The commit message", "Die Commit-Nachricht"),
            L("The merge strategy", "Die Merge-Strategie"),
            L("The main branch", "Den Haupt-Branch"),
            L("The file mode", "Die Dateirechte"),
        ],
        answer: 0,
    },
    {
        id: "conflict",
        tier: "advanced",
        topic: L("Merge conflicts", "Merge-Konflikte"),
        prompt: L(
            "A merge stopped with a conflict. You fixed the file. What next?",
            "Ein Merge ist mit einem Konflikt stehen geblieben. Du hast die Datei repariert. Was nun?",
        ),
        options: [
            L("git add the file, then git commit", "Datei mit git add vormerken, dann git commit"),
            L("git push --force", "git push --force"),
            L("git reset --hard", "git reset --hard"),
            L("git stash", "git stash"),
        ],
        answer: 0,
    },
    {
        id: "stash",
        tier: "advanced",
        topic: L("Stash", "Stash"),
        prompt: L(
            "You need a clean working tree for a quick fix but your half-done work is not ready to commit. Which command?",
            "Du brauchst kurz einen sauberen Stand für einen Fix, deine halbe Arbeit soll aber noch nicht in einen Commit. Welcher Befehl?",
        ),
        options: [
            L("git stash", "git stash"),
            L("git reset --hard", "git reset --hard"),
            L("git clean -f", "git clean -f"),
            L("git revert HEAD", "git revert HEAD"),
        ],
        answer: 0,
    },
    {
        id: "reset-soft",
        tier: "advanced",
        topic: L("Reset", "Reset"),
        prompt: L("What does this do?", "Was passiert hier?"),
        code: "git reset --soft HEAD~1",
        options: [
            L(
                "Undoes the last commit, its changes stay staged",
                "Macht den letzten Commit rückgängig, die Änderungen bleiben vorgemerkt",
            ),
            L("Deletes the last commit and its changes", "Löscht den letzten Commit samt Änderungen"),
            L(
                "Undoes the last commit, its changes become unstaged",
                "Macht den letzten Commit rückgängig, die Änderungen sind nicht mehr vorgemerkt",
            ),
            L("Adds a new commit that reverses the last one", "Fügt einen neuen Commit hinzu, der den letzten umkehrt"),
        ],
        answer: 0,
    },
    {
        id: "revert-shared",
        tier: "advanced",
        topic: L("Undo shared commits", "Geteilte Commits rückgängig"),
        prompt: L(
            "A bad commit is already pushed and your team has pulled it. Safest way to undo it?",
            "Ein fehlerhafter Commit ist gepusht und dein Team hat ihn schon. Wie machst du ihn am sichersten rückgängig?",
        ),
        options: [
            L("git revert <commit>", "git revert <commit>"),
            L("git reset --hard HEAD~1, then git push --force", "git reset --hard HEAD~1, dann git push --force"),
            L("git commit --amend", "git commit --amend"),
            L("git checkout <commit>", "git checkout <commit>"),
        ],
        answer: 0,
    },
    {
        id: "fast-forward",
        tier: "advanced",
        topic: L("Fast-forward", "Fast-Forward"),
        prompt: L("When can git merge do a fast-forward?", "Wann kann git merge einfach vorspulen (Fast-Forward)?"),
        options: [
            L(
                "When your branch has no commits of its own since the other one branched off",
                "Wenn dein Branch seit der Abzweigung keine eigenen Commits hat",
            ),
            L("When both branches changed the same file", "Wenn beide Branches dieselbe Datei geändert haben"),
            L("Only with --squash", "Nur mit --squash"),
            L("When there is a conflict", "Wenn es einen Konflikt gibt"),
        ],
        answer: 0,
    },
    {
        id: "squash",
        tier: "pro",
        topic: L("Interactive rebase", "Interaktives Rebase"),
        prompt: L(
            "In git rebase -i, which word folds a commit into the one before it and keeps both messages?",
            "Welches Wort in git rebase -i schmilzt einen Commit in den davor und behält beide Nachrichten?",
        ),
        options: [L("squash", "squash"), L("fixup", "fixup"), L("drop", "drop"), L("edit", "edit")],
        answer: 0,
    },
    {
        id: "reflog",
        tier: "pro",
        topic: L("Reflog", "Reflog"),
        prompt: L(
            "After git reset --hard a commit seems lost. Where do you find its hash?",
            "Nach git reset --hard scheint ein Commit weg. Wo findest du seinen Hash?",
        ),
        options: [
            L("git reflog", "git reflog"),
            L("git log --all", "git log --all"),
            L("git stash list", "git stash list"),
            L("git blame", "git blame"),
        ],
        answer: 0,
    },
    {
        id: "bisect",
        tier: "pro",
        topic: L("Bisect", "Bisect"),
        prompt: L(
            "Which command finds the commit that introduced a bug by halving the history?",
            "Welcher Befehl findet den Commit, der einen Bug eingebaut hat, indem er die Historie halbiert?",
        ),
        options: [
            L("git bisect", "git bisect"),
            L("git blame", "git blame"),
            L("git grep", "git grep"),
            L("git cherry", "git cherry"),
        ],
        answer: 0,
    },
    {
        id: "cherry-pick",
        tier: "pro",
        topic: L("Cherry-pick", "Cherry-Pick"),
        prompt: L(
            "How do you copy one single commit from another branch onto yours?",
            "Wie kopierst du genau einen Commit aus einem anderen Branch auf deinen?",
        ),
        options: [
            L("git cherry-pick <hash>", "git cherry-pick <hash>"),
            L("git merge <hash>", "git merge <hash>"),
            L("git rebase <hash>", "git rebase <hash>"),
            L("git apply <hash>", "git apply <hash>"),
        ],
        answer: 0,
    },
    {
        id: "rewrite-shared",
        tier: "pro",
        topic: L("Rewriting history", "Historie umschreiben"),
        prompt: L(
            "Why not rebase commits that are already on a shared branch?",
            "Warum solltest du Commits, die schon auf einem geteilten Branch liegen, nicht rebasen?",
        ),
        options: [
            L(
                "It gives them new hashes, so the others' history no longer matches",
                "Sie bekommen neue Hashes, die Historie der anderen passt dann nicht mehr",
            ),
            L("Rebase deletes the commits for good", "Rebase löscht die Commits endgültig"),
            L("Git refuses to rebase pushed commits", "Git verweigert das Rebase gepushter Commits"),
            L("It always squashes everything into one commit", "Es fasst immer alles zu einem Commit zusammen"),
        ],
        answer: 0,
    },
];
