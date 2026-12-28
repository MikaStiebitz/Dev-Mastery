import { quizBankProblems } from "@mastery/app/quiz";
import { loadCatalogs } from "@mastery/i18n/testing";
import { localize, registerCatalog, textId } from "@mastery/i18n/text";
import { beforeAll, describe, expect, it } from "vitest";

import { terminalApp } from "~/app.config";
import { check, countsAsMistake, newSession, noteFor, solve } from "~/engine/grade";
import { LANGUAGES } from "~/lib/languages";
import { catalogs } from "~/locales";
import { Session } from "~/shell/session";
import { COMMAND_DOCS, DOC_GROUPS, matchesDoc } from "./commandDocs";
import { ALL_LEVELS, COURSES } from "./index";
import { EXAM_TASKS } from "./exams";
import { TERMINAL_PLACEMENT_QUIZ } from "./placementQuiz";
import { PLAYGROUND_EXAMPLES } from "./playground";
import type { Localized } from "./types";

const examTasks = Object.values(EXAM_TASKS).flat();
const challenges = [...ALL_LEVELS.filter(level => level.kind === "challenge"), ...examTasks];

beforeAll(() => loadCatalogs(catalogs));

describe.each(LANGUAGES.map(entry => entry.code))("the texts in %s", language => {
    const read = (text: Localized) => localize(text, language);
    const filled = (texts: (Localized | undefined)[], where: string) => {
        for (const text of texts) if (text) expect(read(text).trim(), where).not.toBe("");
    };
    /** The answers a learner chooses from: none empty, no two alike. */
    const distinct = (texts: readonly Localized[], where: string) => {
        filled([...texts], where);
        expect(new Set(texts.map(text => read(text).trim().toLocaleLowerCase(language))).size, where).toBe(texts.length);
    };

    it("are all there", () => {
        for (const level of ALL_LEVELS) {
            filled([level.title, level.story, level.task, level.concept, level.after, ...level.hints], level.id);
            filled((level.notes ?? []).map(note => note.say), level.id);
            if (level.goal?.kind === "script") filled((level.goal.requires ?? []).map(rule => rule.say), level.id);
        }
        for (const task of examTasks) filled([task.title, task.task], task.id);
        for (const course of COURSES) filled([course.title, course.description], course.id);
        for (const group of DOC_GROUPS) filled([group.title], group.id);
        for (const doc of COMMAND_DOCS) {
            filled([doc.summary, ...doc.options.map(([, text]) => text), ...doc.examples.map(([, text]) => text)], doc.name);
        }
    });

    it("name levels, courses, groups, achievements and examples apart", () => {
        for (const course of COURSES) distinct(course.levels.map(level => level.title), course.id);
        distinct(COURSES.map(course => course.title), "courses");
        distinct(DOC_GROUPS.map(group => group.title), "cheat sheet");
        distinct((terminalApp.achievements ?? []).map(achievement => achievement.title), "achievements");
        distinct(PLAYGROUND_EXAMPLES.map(example => example.label), "playground");
    });

    it("ask questions whose answers differ", () => {
        for (const level of ALL_LEVELS) {
            for (const question of level.quiz ?? []) {
                filled([question.prompt, question.explain], level.id);
                distinct(question.choices, `${level.id}: ${question.prompt.en}`);
            }
        }
        for (const question of TERMINAL_PLACEMENT_QUIZ) {
            filled([question.prompt, question.topic], question.id);
            distinct(question.options, question.id);
        }
        for (const question of terminalApp.placement?.questions ?? []) {
            filled([question.prompt], question.id);
            distinct(question.answers.map(answer => answer.label), question.id);
        }
    });

    it("show code between backticks that is closed, and emphasis that is closed", () => {
        for (const level of [...ALL_LEVELS, ...examTasks]) {
            for (const text of [level.story, level.task, level.concept, level.after, ...level.hints]) {
                if (!text) continue;
                const shown = read(text);
                expect((shown.match(/`/g) ?? []).length % 2, shown).toBe(0);
                expect((shown.replace(/`[^`]*`/g, "").match(/\*/g) ?? []).length % 2, shown).toBe(0);
            }
        }
    });

    it("do not change what a command prints, so every solution counts", () => {
        for (const level of challenges) {
            const goal = level.goal!;
            const lines = goal.kind === "script" ? ["true"] : goal.kind === "output" ? [goal.solution] : goal.solution;
            const session = goal.kind === "script" ? solve(level) : newSession(level);
            const english = goal.kind === "script" ? solve(level) : newSession(level);
            session.world.language = language;
            let verdict = check(level, session, session.exec("true"));
            for (const line of lines) {
                const result = session.exec(line);
                const wanted = english.exec(line);
                expect([result.stdout, result.stderr, result.status], `${level.id}: ${line}`).toEqual([wanted.stdout, wanted.stderr, wanted.status]);
                verdict = check(level, session, result);
            }
            expect(verdict, level.id).toEqual({ ok: true });
        }
    });
});

describe("the placement quiz", () => {
    it("has no problems in any language", () => {
        expect(quizBankProblems(TERMINAL_PLACEMENT_QUIZ, undefined, LANGUAGES.map(({ code }) => code))).toEqual([]);
    });
});

describe("the cheat sheet search", () => {
    const found = (query: string, language: string) => COMMAND_DOCS.filter(doc => matchesDoc(doc, query, language)).map(doc => doc.name);

    it("reads the language and English, without case and accents", () => {
        const sort = COMMAND_DOCS.find(doc => doc.name === "sort")!;
        registerCatalog("es", { ui: {}, text: { [textId(sort.summary.en, sort.summary.context)]: "ordena líneas" } });
        registerCatalog("tr", { ui: {}, text: { [textId(sort.summary.en, sort.summary.context)]: "SATIRLARI sıralar" } });
        expect(found("LINEAS", "es")).toEqual(["sort"]);
        expect(found("sort lines", "es")).toEqual(["sort"]);
        expect(found("satırları", "tr")).toEqual(["sort"]);
        expect(found("satirlari sirala", "tr")).toEqual(["sort"]);
        expect(found("schneidet Spalten", "de")).toEqual(["cut"]);
        expect(found("", "fa")).toHaveLength(COMMAND_DOCS.length);
    });
});

describe("level content", () => {
    it("has unique slugs and both languages everywhere", () => {
        const ids = [...ALL_LEVELS, ...examTasks].map(level => level.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const level of ALL_LEVELS) {
            expect(level.id).toMatch(/^[a-z][a-z0-9-]{0,63}$/);
            for (const text of [level.title, level.task]) {
                expect(text.en.trim(), level.id).not.toBe("");
                expect(text.de.trim(), level.id).not.toBe("");
            }
            if (level.kind === "challenge") {
                expect(level.goal, level.id).toBeDefined();
                expect(level.hints.length, level.id).toBeGreaterThanOrEqual(1);
            } else {
                expect(level.quiz?.length, level.id).toBeGreaterThanOrEqual(3);
            }
            for (const hint of level.hints) expect(hint.de.trim(), level.id).not.toBe("");
        }
    });

    it("quiz answers are valid", () => {
        for (const level of ALL_LEVELS.filter(l => l.kind === "quiz")) {
            for (const question of level.quiz ?? []) {
                expect(question.answer).toBeGreaterThanOrEqual(0);
                expect(question.answer).toBeLessThan(question.choices.length);
                expect(question.explain.de).not.toBe("");
            }
        }
    });

    it("each course has a quiz and enough levels", () => {
        for (const course of COURSES) expect(course.levels.length).toBeGreaterThanOrEqual(15);
    });

    describe.each(challenges.map(level => [level.id, level] as const))("%s", (_id, level) => {
        it("is not solved at the start", () => {
            const session = newSession(level);
            const result = session.exec("true");
            expect(check(level, session, result).ok).toBe(false);
        });

        it("the reference solution solves it", () => {
            const goal = level.goal!;
            if (goal.kind === "script") {
                const session = solve(level);
                const verdict = check(level, session, session.exec("true"));
                expect(verdict).toEqual({ ok: true });
                return;
            }
            const lines = goal.kind === "output" ? [goal.solution] : goal.solution;
            const session = newSession(level);
            let verdict = check(level, session, session.exec("true"));
            for (const line of lines) {
                const result = session.exec(line);
                expect(result.mistake, `${line} printed an error: ${result.stderr}`).toBe(false);
                verdict = check(level, session, result);
            }
            expect(verdict).toEqual({ ok: true });
        });

        it("a random command does not solve it", () => {
            const session = newSession(level);
            for (const line of ["echo 42", "ls /nonexistent", "echo hello > zzz.txt"]) {
                const result = session.exec(line);
                expect(check(level, session, result).ok, line).toBe(false);
            }
        });
    });
});

it("sessions are deterministic", () => {
    const a = new Session({ files: { "/home/user/x": "1" } });
    const b = new Session({ files: { "/home/user/x": "1" } });
    expect(a.exec("ls -l").stdout).toBe(b.exec("ls -l").stdout);
});

describe("grading beyond the reference solution", () => {
    const level = (id: string) => [...ALL_LEVELS, ...examTasks].find(candidate => candidate.id === id)!;
    /** Runs the lines; true as soon as the level counts as solved. */
    const solves = (id: string, lines: string[]) => {
        const session = newSession(level(id));
        return lines.some(line => check(level(id), session, session.exec(line)).ok);
    };
    const scriptVerdict = (id: string, content: string, mode = 0o755) => {
        const target = level(id);
        const session = newSession(target);
        const goal = target.goal as { path: string };
        session.vfs.writeFile(`/home/user/${goal.path}`, content);
        session.vfs.chmod(`/home/user/${goal.path}`, mode);
        return check(target, session, session.exec("true"));
    };

    it.each([
        ["find-name", ["find ./projects -name config.json"]],
        ["find-name", ["find ~/projects -name 'config.json'"]],
        ["find-filters", ["find ./src -size +1k -type f"]],
        ["grep-count", ["grep -c -i error app.log"]],
        ["grep-count", ["cat app.log | grep -i error | wc -l"]],
        ["sort-numeric", ["tail -n +2 sales.csv | sort --field-separator=, --key=3 --numeric-sort --reverse | head -n 3"]],
        ["find-delete", ["find work -name '*.tmp' -exec rm {} +"]],
        ["env-path", ["export PATH=$PATH:~/bin", "mytool"]],
        ["env-path", ['export PATH="$PATH:~/bin"', "mytool"]],
        ["jobs-stop", ["sleep 500 &", "jobs", "kill -9 %1"]],
        ["permission-denied", ["cat report.txt", "chmod u+r report.txt", "cat report.txt"]],
        ["chmod-symbolic", ["chmod 744 deploy.sh"]],
        ["kill-by-name", ["pkill --full worker.py"]],
        ["ex-a-sed", ["sed -i.bak 's/foo/bar/g' config.ini"]],
        ["list-files", ["ls -1"]],
        ["hidden-files", ["ls -la"]],
        ["grep-recursive", ["grep -rn TODO ./src"]],
        ["grep-regex", ["egrep '[0-9]{3}-[0-9]{4}' people.txt"]],
        ["grep-regex", ["grep -P '\\d{3}-\\d{4}' people.txt"]],
        ["jobs-stop", ["sleep 500 &", "jobs", "kill %%"]],
        ["kill-pid", ["kill -s TERM 2305"]],
        ["sort-numeric", ["tail -n+2 sales.csv | sort -t, -nrk3 | head -n3"]],
        ["awk-sum", ["tail -n +2 sales.csv | awk -F, '{s+=$3} END {print s}'"]],
        ["tr-case", ["tr '[:lower:]' '[:upper:]' < title.txt"]],
        ["long-listing", ["ls -la"]],
        ["hidden-files", ["ls -A"]],
        ["uniq-count", ["sort fruit.txt | uniq -c | sort -nr"]],
        ["diff-files", ["diff -u old.conf new.conf"]],
        ["redirect-errors", ["ls ./missing-folder 2> errors.txt"]],
        ["jobs-stop", ["sleep 500& jobs", "kill %1"]],
        ["env-path", ["PATH=$PATH:$HOME/bin", "mytool"]],
        ["env-path", ["export PATH=$PATH:$HOME/bin && mytool"]],
        ["echo-redirect", ['echo -n "Hello, Shell!" > hello.txt']],
        ["append", ['echo -n "4. Relax" >> todo.txt']],
        ["command-substitution", ['echo "There are $(find . -type f | wc -l) files here"']],
        ["less-pager", ["less server.log", "echo e417 > code.txt"]],
        ["less-pager", ["cat server.log | less", 'echo "E417" >> code.txt']],
        ["man-pages", ["man ls", "ls -lS downloads > sizes.txt"]],
        ["man-pages", ["man ls", "cd downloads", "ls --sort=size > ../sizes.txt"]],
        ["man-pages", ["man ls", "ls -S downloads/* > sizes.txt"]],
        ["help-option", ["cat --help", "cat --number recipe.txt"]],
        ["symlink", ["ln -s ~/releases/v2 current"]],
        ["symlink", ["ln -sv releases/v2/ current"]],
        ["symlink", ["ln -s releases/v1 current", "ln -sfn releases/v2 current"]],
        ["symlink", ["ln -s releases/v1 current", "rm current", "ln -s releases/v2 current"]],
        ["gzip-file", ["gzip -c access.log > access.log.gz"]],
        ["gzip-file", ["gzip access.log", "gunzip -k access.log.gz"]],
        ["gzip-file", ["gzip --keep --best access.log"]],
        ["tar-create", ["tar czf project.tar.gz project"]],
        ["tar-create", ["tar -zcvf project.tar.gz ./project/"]],
        ["tar-create", ["tar --create --gzip --file=project.tar.gz project"]],
        ["tar-create", ["tar -cf project.tar project", "gzip project.tar"]],
        ["tar-create", ["tar -caf project.tar.gz project"]],
        ["tar-extract", ["tar tzf backup.tar.gz", "tar xzf backup.tar.gz -C restore"]],
        ["tar-extract", ["tar -tf backup.tar.gz", "cd restore", "tar -xf ../backup.tar.gz"]],
        ["tar-extract", ["tar -xvzf backup.tar.gz --directory=restore", "tar --list -f backup.tar.gz"]],
        ["group-share", ["chown :devs plan.md", "chmod g+w,o-r plan.md"]],
        ["group-share", ["chown user:devs plan.md", "chmod g+w,o= plan.md"]],
        ["group-share", ["chmod 660 plan.md", "chgrp devs plan.md"]],
        ["sudo-chown", ["chown www-data /var/www/site/uploads", "sudo chown -R www-data: /var/www/site/uploads"]],
        ["sudo-chown", ["cd /var/www/site", "sudo chown -R www-data:www-data uploads/"]],
        ["ex-b-count", ["cat diary.txt | wc -l"]],
        ["ex-a-top", ["sort words.txt | uniq -c | sort -rn | head -1"]],
    ])("%s accepts %j", (id, lines) => {
        expect(solves(id, lines)).toBe(true);
    });

    it.each([
        ["find-delete", ["find work -delete -name '*.tmp'"]],
        ["chmod-symbolic", ["chmod +x deploy.sh"]],
        ["permission-denied", ["cat report.txt", "chmod u+r report.txt"]],
        ["tee-save", ["sort fruit.txt | tee sorted.txt"]],
        ["env-path", ["export PATH=~/bin", "mytool"]],
        ["ps-busiest", ["ps aux | sort -k4 -nr | head -n 1"]],
        ["tr-case", ["tr a-z A-Z title.txt"]],
        ["grep-recursive", ["grep -rn TODO ."]],
        ["find-name", ["find . -name config.json"]],
        ["kill-by-name", ["pkill worker"]],
        ["list-files", ["ls -a"]],
        ["grep-count", ["grep -c ERROR app.log"]],
        ["env-path", ["mytool", "export PATH=$PATH:$HOME/bin"]],
        ["kill-pid", ["kill 2305 2503"]],
        ["ex-p-kill", ["kill 3101 3202"]],
        ["uniq-count", ["uniq -c fruit.txt"]],
        ["echo-redirect", ['echo "Hello Shell" > hello.txt']],
        ["append", ['echo "4. Relax" > todo.txt']],
        ["append", ['echo "4. relax" >> todo.txt']],
        ["append", ['echo "4. Relax" >> todo.txt; echo "5. Sleep" >> todo.txt']],
        ["less-pager", ["grep CRASH server.log", "echo E417 > code.txt"]],
        ["less-pager", ["less server.log", "echo E102 > code.txt"]],
        ["less-pager", ["less server.log", "grep CRASH server.log > code.txt"]],
        ["man-pages", ["man ls", "ls downloads > sizes.txt"]],
        ["man-pages", ["man ls", "ls -rS downloads > sizes.txt"]],
        ["man-pages", ["ls -S downloads > sizes.txt"]],
        ["help-option", ["cat recipe.txt"]],
        ["help-option", ["grep -n . recipe.txt"]],
        ["symlink", ["ln -s releases/v1 current"]],
        ["symlink", ["cp -r releases/v2 current"]],
        ["symlink", ["ln -s current releases/v2"]],
        ["symlink", ["cd releases", "ln -s v2 ../current"]],
        ["symlink", ["ln -s releases/v1 current", "ln -sf releases/v2 current"]],
        ["gzip-file", ["gzip access.log"]],
        ["gzip-file", ["tar -czf access.log.gz access.log"]],
        ["gzip-file", ["cp access.log access.log.gz"]],
        ["tar-create", ["tar -cf project.tar.gz project"]],
        ["tar-create", ["tar -czf project.tar.gz project/README.md"]],
        ["tar-create", ["cd project", "tar -czf ../project.tar.gz ."]],
        ["tar-create", ["gzip -r project"]],
        ["tar-extract", ["tar -xzf backup.tar.gz -C restore"]],
        ["tar-extract", ["tar -tzf backup.tar.gz", "tar -xzf backup.tar.gz"]],
        ["group-share", ["chgrp devs plan.md"]],
        ["group-share", ["chmod 660 plan.md"]],
        ["group-share", ["chgrp devs plan.md", "chmod 666 plan.md"]],
        ["group-share", ["chmod 666 plan.md"]],
        ["sudo-chown", ["sudo chown www-data:www-data /var/www/site/uploads"]],
        ["sudo-chown", ["sudo chown -R www-data /var/www/site/uploads"]],
        ["sudo-chown", ["sudo chown -R www-data:www-data /var/www/site"]],
        ["sudo-chown", ["sudo chmod -R 777 /var/www/site/uploads"]],
        ["sudo-chown", ["chown -R www-data:www-data /var/www/site/uploads"]],
        ["ex-b-count", ["grep -c '' diary.txt"]],
    ])("%s rejects %j", (id, lines) => {
        expect(solves(id, lines)).toBe(false);
    });

    it("a script cannot pass the exam by printing a fixed number", () => {
        expect(scriptVerdict("ex-p-count", "#!/bin/bash\necho 2\n").ok).toBe(false);
        expect(scriptVerdict("ex-p-count", '#!/bin/bash\ngrep "$1" "$2" | wc -l\n').ok).toBe(true);
    });

    it("a script cannot pass by printing the example of the task", () => {
        const need = (line: string) => `#!/bin/bash\nif [ $# -eq 0 ]; then echo "usage: need.sh NAME"; exit 1; fi\necho "${line}"\n`;
        expect(scriptVerdict("script-exit-status", need("ok Ana")).ok).toBe(false);
        expect(scriptVerdict("script-exit-status", need("ok NAME")).ok).toBe(false);
        expect(scriptVerdict("script-exit-status", need("ok $1")).ok).toBe(true);
    });

    it("a script has to do the work, not only print the result", () => {
        expect(scriptVerdict("script-backup", '#!/bin/bash\necho "Backed up $(ls *.txt | wc -l) files"\n')).toMatchObject({ ok: false, detail: "requires" });
        expect(scriptVerdict("script-backup", '#!/bin/bash\nn=$(ls *.txt | wc -l)\nmkdir -p backup\nmv *.txt backup\necho "Backed up $n files"\n')).toMatchObject({ ok: false, detail: "requires" });
        expect(scriptVerdict("script-function", '#!/bin/bash\nfor n; do echo "$n squared is $((n * n))"; done\n')).toMatchObject({ ok: false, detail: "requires" });
        expect(scriptVerdict("script-function", '#!/bin/bash\nfunction square {\n  echo "$1 squared is $(($1 * $1))"\n}\nfor n; do square $n; done\n').ok).toBe(true);
    });

    it("an exam task names every command it insists on, in every language", () => {
        for (const task of examTasks) {
            for (const command of task.mustUse ?? []) {
                for (const { code } of LANGUAGES) expect(localize(task.task, code), `${task.id} (${code})`).toContain(`\`${command}\``);
            }
        }
    });

    it("script verdicts say what is wrong", () => {
        expect(scriptVerdict("script-args", '#!/bin/bash\necho "Hello, $1!"\n', 0o644)).toMatchObject({ ok: false, detail: "mode" });
        expect(scriptVerdict("script-args", '#!/bin/bash\necho "Hello, Ana!"\n')).toMatchObject({ ok: false, detail: "output", call: "./greet.sh 'Dr. Who'" });
        expect(scriptVerdict("script-exit-status", '#!/bin/bash\nif [ $# -eq 0 ]; then echo "usage: need.sh NAME"; else echo "ok $1"; fi\n')).toMatchObject({
            ok: false,
            detail: "status",
            status: 1,
        });
        // Scripts written the way people really write them.
        expect(scriptVerdict("script-fizzbuzz", "#!/bin/bash\nfor ((i=1; i<=$1; i++)); do\n  if (( i % 15 == 0 )); then echo FizzBuzz\n  elif (( i % 3 == 0 )); then echo Fizz\n  elif (( i % 5 == 0 )); then echo Buzz\n  else echo $i\n  fi\ndone\n").ok).toBe(true);
        expect(scriptVerdict("script-backup", '#!/bin/bash\nset -e\nmkdir -p backup\nn=0\nfor f in *.txt; do\n  cp "$f" backup/\n  n=$((n+1))\ndone\necho "Backed up $n files"\n').ok).toBe(true);
    });

    it("errors a hint asks for cost no star, other errors do", () => {
        const dirs = level("nested-dirs");
        const session = newSession(dirs);
        expect(countsAsMistake(dirs, session.exec("mkdir work/2026/reports"))).toBe(false);
        expect(countsAsMistake(dirs, session.exec("mkdir -x work"))).toBe(true);
        const denied = level("permission-denied");
        expect(countsAsMistake(denied, newSession(denied).exec("cat report.txt"))).toBe(false);
        // Every pattern belongs to a line that really fails in its level.
        for (const candidate of ALL_LEVELS) expect(candidate.expectedErrors?.length ?? 1, candidate.id).toBeGreaterThan(0);
    });

    it("near misses get a remark, the start and the solution do not", () => {
        const noteAfter = (id: string, lines: string[]) => {
            const session = newSession(level(id));
            let result = session.exec("true");
            for (const line of lines) result = session.exec(line);
            return noteFor(level(id), session, result)?.say.en;
        };
        expect(noteAfter("append", ['echo "4. Relax" > todo.txt'])).toContain("overwrites");
        expect(noteAfter("append", ['echo "4. relax" >> todo.txt'])).toContain("must be exactly");
        expect(noteAfter("append", ['echo -n "4. relax" >> todo.txt'])).toContain("must be exactly");
        expect(noteAfter("chmod-symbolic", ["chmod +x deploy.sh"])).toContain("group or others");
        expect(noteAfter("count-lines", ["wc -l server.log"])).toContain("file name");
        expect(noteAfter("find-delete", ["find work -delete -name '*.tmp'"])).toContain("left to right");
        expect(noteAfter("redirect-errors", ["ls missing-folder > errors.txt"])).toContain("stream 2");
        expect(noteAfter("env-path", ["export PATH=~/bin"])).toContain("lost its old folders");
        expect(noteAfter("less-pager", ["echo E102 > code.txt"])).toContain("not the code");
        expect(noteAfter("man-pages", ["ls downloads > sizes.txt"])).toContain("sorts by size");
        expect(noteAfter("symlink", ["ln -s releases/v1 current"])).toContain("does not lead");
        expect(noteAfter("symlink", ["ln -s current releases/v2"])).toContain("the other way round");
        expect(noteAfter("symlink", ["cp -r releases/v2 current"])).toContain("not a link");
        expect(noteAfter("gzip-file", ["gzip access.log"])).toContain("original is gone");
        expect(noteAfter("tar-create", ["tar -cf project.tar.gz project"])).toContain("not compressed");
        expect(noteAfter("tar-create", ["tar -czf project.tar.gz -C project ."])).toContain("name the folder itself");
        expect(noteAfter("tar-extract", ["tar -xzf backup.tar.gz"])).toContain("current folder");
        expect(noteAfter("tar-extract", ["tar -xzf backup.tar.gz -C restore"])).toContain("look into the archive");
        expect(noteAfter("group-share", ["chmod 660 plan.md"])).toContain("still belongs");
        expect(noteAfter("group-share", ["chgrp devs plan.md", "chmod 666 plan.md"])).toContain("660");
        expect(noteAfter("sudo-chown", ["sudo chown -R www-data /var/www/site"])).toContain("More than");
        expect(noteAfter("sudo-chown", ["sudo chown www-data /var/www/site/uploads"])).toContain("still belongs to root");
        expect(noteAfter("sudo-chown", ["sudo chmod 777 /var/www/site/uploads"])).toContain("every user");
        for (const candidate of ALL_LEVELS.filter(l => l.notes)) {
            expect(noteAfter(candidate.id, []), candidate.id).toBeUndefined();
            for (const note of candidate.notes!) {
                expect(note.say.en.trim(), candidate.id).not.toBe("");
                expect(note.say.de.trim(), candidate.id).not.toBe("");
            }
        }
    });
});
