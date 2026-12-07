import { describe, expect, it } from "vitest";
import { Session } from "./session";
import { EXTERNAL_COMMANDS } from "./vfs";
import { NATIVE_COMMANDS } from "./commands";

const FILES = {
    "/home/user/notes.txt": "alpha\nbeta\ngamma\nbeta\n",
    "/home/user/data.csv": "name,qty,price\napple,3,1.5\npear,10,2\nfig,7,4\n",
    "/home/user/projects/app/main.py": "print('hi')\n# TODO fix\n",
    "/home/user/projects/app/README.md": "# App\nTODO: docs\n",
    "/home/user/projects/site/index.html": "<h1>hi</h1>\n",
    "/home/user/.hidden": "secret\n",
};

function run(lines: string | string[], files: Record<string, string> = FILES) {
    const session = new Session({ files });
    const list = Array.isArray(lines) ? lines : [lines];
    let last = session.exec("true");
    for (const line of list) last = session.exec(line);
    return { session, ...last };
}

const out = (line: string | string[]) => run(line).stdout;

describe("navigation and listing", () => {
    it("pwd and cd", () => {
        expect(out(["cd projects/app", "pwd"])).toBe("/home/user/projects/app\n");
        expect(out(["cd projects", "cd -"])).toBe("/home/user\n");
        expect(out("cd /usr/bin && pwd")).toBe("/usr/bin\n");
    });
    it("cd reports a missing directory", () => {
        const r = run("cd nowhere");
        expect(r.stderr).toBe("bash: cd: nowhere: No such file or directory\n");
        expect(r.status).toBe(1);
        expect(r.mistake).toBe(true);
    });
    it("ls hides dotfiles and sorts", () => {
        expect(out("ls -1")).toBe("data.csv\nnotes.txt\nprojects\n");
        expect(out("ls -1a")).toBe(".\n..\ndata.csv\n.hidden\nnotes.txt\nprojects\n");
    });
    it("ls long format", () => {
        const text = out("ls -l notes.txt");
        expect(text).toMatch(/^-rw-r--r-- 1 user user\s+22 Dec\s+\d+ \d\d:\d\d notes\.txt\n$/);
    });
    it("tilde and tree", () => {
        expect(out("cd /tmp && cd ~ && pwd")).toBe("/home/user\n");
        expect(out("tree projects")).toContain("├── app");
    });
});

describe("files", () => {
    it("mkdir -p, touch, cp, mv, rm", () => {
        const { session } = run(["mkdir -p a/b/c", "touch a/b/c/x.txt", "cp -r a z", "mv z/b zz", "rm -r a"]);
        expect(session.vfs.exists("/home/user/zz/c/x.txt")).toBe(true);
        expect(session.vfs.exists("/home/user/a")).toBe(false);
    });
    it("rm refuses directories without -r", () => {
        const r = run("rm projects");
        expect(r.stderr).toBe("rm: cannot remove 'projects': Is a directory\n");
    });
    it("cat concatenates, head and tail", () => {
        expect(out("cat notes.txt | head -n 2")).toBe("alpha\nbeta\n");
        expect(out("tail -n 1 notes.txt")).toBe("beta\n");
        expect(out("wc -l < notes.txt")).toBe("4\n");
    });
    it("redirects write and append", () => {
        const { session } = run(["echo one > f.txt", "echo two >> f.txt"]);
        expect(session.vfs.readFile("/home/user/f.txt")).toBe("one\ntwo\n");
    });
    it("stderr redirect", () => {
        const r = run("ls nothing 2> err.txt; cat err.txt");
        expect(r.stdout).toBe("ls: cannot access 'nothing': No such file or directory\n");
    });
    it("ln -s", () => {
        expect(out(["ln -s projects p", "ls p/app"])).toContain("main.py");
        expect(out(["ln -s projects p", "readlink p"])).toBe("projects\n");
    });
});

describe("text tools", () => {
    it("grep variants", () => {
        expect(out("grep -n beta notes.txt")).toBe("2:beta\n4:beta\n");
        expect(out("grep -c beta notes.txt")).toBe("2\n");
        expect(out("grep -rl TODO projects").split("\n").sort()).toEqual(["", "projects/app/README.md", "projects/app/main.py"]);
        expect(out("grep -v a notes.txt").trim()).toBe("");
        expect(out("grep -E 'al|ga' notes.txt")).toBe("alpha\ngamma\n");
        expect(run("grep zzz notes.txt").status).toBe(1);
    });
    it("sort | uniq -c", () => {
        expect(out("sort notes.txt | uniq -c")).toBe("      1 alpha\n      2 beta\n      1 gamma\n");
        expect(out("sort -u notes.txt")).toBe("alpha\nbeta\ngamma\n");
    });
    it("cut and awk", () => {
        expect(out("cut -d, -f1 data.csv")).toBe("name\napple\npear\nfig\n");
        expect(out("awk -F, 'NR>1 { s += $2 } END { print s }' data.csv")).toBe("20\n");
        expect(out("awk -F, 'NR>1 && $3>1.8 {print $1}' data.csv")).toBe("pear\nfig\n");
        expect(out("awk -F, '{ printf \"%-6s|%3d\\n\", $1, $2 }' data.csv | head -n 2")).toBe("name  |  0\napple |  3\n");
    });
    it("sed", () => {
        expect(out("sed 's/beta/BETA/g' notes.txt")).toBe("alpha\nBETA\ngamma\nBETA\n");
        expect(out("sed -n '2p' notes.txt")).toBe("beta\n");
        expect(out("sed '/beta/d' notes.txt")).toBe("alpha\ngamma\n");
    });
    it("tr and sort -n", () => {
        expect(out("echo hello | tr a-z A-Z")).toBe("HELLO\n");
        expect(out("printf '10\\n9\\n100\\n' | sort -n")).toBe("9\n10\n100\n");
    });
    it("diff", () => {
        const r = run(["printf 'a\\nb\\n' > x", "printf 'a\\nc\\n' > y", "diff x y"]);
        expect(r.stdout).toBe("2c2\n< b\n---\n> c\n");
        expect(r.status).toBe(1);
    });
});

describe("find and xargs", () => {
    it("find by name and type", () => {
        expect(out("find projects -name '*.py'")).toBe("projects/app/main.py\n");
        expect(out("find projects -type d")).toBe("projects\nprojects/app\nprojects/site\n");
    });
    it("find | xargs grep", () => {
        expect(out("find projects -name '*.md' | xargs grep -l TODO")).toBe("projects/app/README.md\n");
    });
    it("find -exec", () => {
        expect(out("find projects -name '*.html' -exec wc -l {} \\;")).toBe("1 projects/site/index.html\n");
    });
});

describe("shell language", () => {
    it("variables and quoting", () => {
        expect(out(["x=world", 'echo "hello $x" '+"'$x'"])).toBe("hello world $x\n");
        expect(out('echo "${HOME}" ~')).toBe("/home/user /home/user\n");
    });
    it("command substitution and arithmetic", () => {
        expect(out('echo "files: $(ls | wc -l)"')).toBe("files: 3\n");
        expect(out("echo $((2 + 3 * 4)) $((10 % 3))")).toBe("14 1\n");
    });
    it("for, while, if", () => {
        expect(out("for i in 1 2 3; do echo -n $i; done; echo")).toBe("123\n");
        expect(out("i=0; while [ $i -lt 3 ]; do i=$((i+1)); done; echo $i")).toBe("3\n");
        expect(out("if [ -f notes.txt ]; then echo yes; else echo no; fi")).toBe("yes\n");
        expect(out("for f in *.txt; do echo $f; done")).toBe("notes.txt\n");
    });
    it("&& || ;", () => {
        expect(out("false || echo b && echo c")).toBe("b\nc\n");
        expect(out("true && echo ok; false && echo no")).toBe("ok\n");
    });
    it("functions and case", () => {
        expect(out("greet() { echo \"hi $1\"; }; greet Ada")).toBe("hi Ada\n");
        expect(out('case abc in a*) echo A;; *) echo other;; esac')).toBe("A\n");
    });
    it("brace expansion and globbing", () => {
        expect(out("echo {a,b}{1,2} {1..3}")).toBe("a1 a2 b1 b2 1 2 3\n");
        expect(out("echo *.csv")).toBe("data.csv\n");
    });
    it("$? and exit status", () => {
        expect(out("false; echo $?")).toBe("1\n");
        expect(out("nosuch; echo $?")).toBe("0\n".replace("0", "127"));
        expect(run("nosuch").stderr).toBe("bash: nosuch: command not found\n");
    });
    it("here-string and read", () => {
        expect(out("read a b <<< 'x y'; echo $b-$a")).toBe("y-x\n");
        expect(out("echo 'a b' | while read -r x y; do echo $y; done")).toBe("b\n");
    });
    it("alias at the prompt", () => {
        expect(out(["alias ll='ls -1'", "ll"])).toBe("data.csv\nnotes.txt\nprojects\n");
    });
    it("endless loops stop", () => {
        const r = run("while true; do :; done");
        expect(r.stderr).toMatch(/too many steps/);
    });
});

describe("scripts and permissions", () => {
    it("a script needs the x bit", () => {
        const files = { ...FILES, "/home/user/run.sh": { content: "#!/bin/bash\necho ran $1\n", mode: 0o644 } };
        const session = new Session({ files });
        expect(session.exec("./run.sh").stderr).toBe("bash: ./run.sh: Permission denied\n");
        session.exec("chmod +x run.sh");
        expect(session.exec("./run.sh now").stdout).toBe("ran now\n");
        expect(session.exec("bash run.sh a").stdout).toBe("ran a\n");
    });
    it("chmod octal and ls -l", () => {
        const text = out(["chmod 600 notes.txt", "ls -l notes.txt"]);
        expect(text.startsWith("-rw-------")).toBe(true);
    });
    it("cannot read other people's files", () => {
        expect(run("cat /etc/shadow").stderr).toBe("cat: /etc/shadow: Permission denied\n");
        expect(run("cat /root/.bashrc").stderr).toBe("cat: /root/.bashrc: Permission denied\n");
    });
    it("sudo is explained, not performed", () => {
        expect(run("sudo ls").status).not.toBe(0);
    });
});

describe("processes", () => {
    const procs = [{ pid: 2210, cmd: "python3 server.py", cpu: 12.5 }];
    it("ps, pgrep, kill", () => {
        const s = new Session({ files: FILES, procs });
        expect(s.exec("ps aux | grep server").stdout).toContain("python3 server.py");
        expect(s.exec("pgrep -f server").stdout).toBe("2210\n");
        expect(s.exec("kill 2210").status).toBe(0);
        expect(s.exec("pgrep -f server").status).toBe(1);
        expect(s.exec("kill 99999").stderr).toBe("bash: kill: (99999) - No such process\n");
    });
    it("background jobs", () => {
        const s = new Session({ files: FILES });
        s.exec("sleep 100 &");
        expect(s.exec("jobs").stdout).toContain("sleep 100");
        s.exec("kill %1");
        expect(s.exec("jobs").stdout).toBe("");
    });
});

describe("misc", () => {
    it("history expansion", () => {
        const s = new Session({ files: FILES });
        s.exec("echo hi");
        expect(s.exec("!!").stdout).toBe("hi\n");
    });
    it("tab completion", () => {
        const s = new Session({ files: FILES });
        expect(s.complete("cat no").line).toBe("cat notes.txt ");
        expect(s.complete("cd pro").line).toBe("cd projects/");
        expect(s.complete("gre").line).toBe("grep ");
    });
    it("man and --help", () => {
        expect(out("man grep")).toContain("print lines that match a pattern");
        expect(out("grep --help")).toContain("Usage: grep");
    });
    it("every native command has a program in /usr/bin", () => {
        const missing = Object.keys(NATIVE_COMMANDS).filter(name => !EXTERNAL_COMMANDS.includes(name));
        expect(missing).toEqual([]);
    });
    it("nano asks the page for the editor", () => {
        const r = run("nano new.sh");
        expect(r.editor).toBe("/home/user/new.sh");
    });
});
