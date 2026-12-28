import { registerCatalog, textId } from "@mastery/i18n/text";
import { describe, expect, it } from "vitest";

import { findDoc } from "~/content/commandDocs";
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
        // On a screen `man` opens the pager, into a pipe it prints.
        expect(run("man grep").pager).toMatchObject({ title: "Manual page grep(1)" });
        expect(run("man grep").stdout).toBe("");
        expect(out("man grep | cat")).toContain("print lines that match a pattern");
        expect(out("grep --help")).toContain("Usage: grep");
    });
    it("man, --help and the simulator's own notes speak the learner's language, the rest is a real Linux", () => {
        const inLanguage = (language: string, line: string) => {
            const session = new Session({ files: FILES });
            session.world.language = language;
            return session.exec(line);
        };
        expect(inLanguage("de", "man grep").pager?.text).toContain("       grep - gibt Zeilen aus, die auf ein Muster passen\n\nSYNOPSIS\n");
        expect(inLanguage("de", "grep --help").stdout).toMatch(/^Usage: grep .*\ngibt Zeilen aus/);
        expect(inLanguage("de", "ls -Q").stderr).toBe("ls: Das echte ls kennt -Q, diese Übungs-Shell aber nicht. 'ls --help' zeigt, was hier geht.\n");
        expect(inLanguage("de", "cat nothing.txt").stderr).toBe("cat: nothing.txt: No such file or directory\n");
        expect(inLanguage("de", "date").stdout).toMatch(/^\w{3} Dec /);

        // A Persian sentence is marked as one piece that runs from right to left, code in it as left to right
        const summary = findDoc("grep")!.summary;
        const flag = "the real ⟦0⟧ has ⟦1⟧, but this practice shell does not. '⟦2⟧ --help' lists what works here.";
        registerCatalog("fa", { ui: {}, text: { [textId(summary.en)]: "سطرها را چاپ می‌کند", [textId(flag)]: "⟦1⟧ در ⟦0⟧ هست" } });
        expect(inLanguage("fa", "grep --help").stdout).toContain("\n\u2067سطرها را چاپ می‌کند\u2069\n");
        expect(inLanguage("fa", "ls -Q").stderr).toBe("ls: \u2067\u2066-Q\u2069 در ls هست\u2069\n");
        // Without a translation the English words stay unmarked
        expect(inLanguage("fa", "cut --help").stdout).toContain("\ncut out columns\n");
        expect(inLanguage("fa", "arr=(a b)").stderr).toMatch(/^bash: arr=\(\.\.\.\): arrays are not part/);
        expect(inLanguage("fa", "while true; do :; done").stderr).toContain("stopped: ");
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

describe("matches a real bash and coreutils", () => {
    const script = (content: string, line = "./s.sh") => run(["chmod +x s.sh", line], { ...FILES, "/home/user/s.sh": content });

    it("(( )) and [[ ]] work as conditions", () => {
        expect(out("n=7; if (( n > 5 )); then echo big; fi")).toBe("big\n");
        expect(out("i=0; while (( i < 3 )); do i=$((i + 1)); done; echo $i")).toBe("3\n");
        expect(out("[[ 10 -gt 9 ]]; echo $?")).toBe("0\n");
        expect(out("if [[ -f notes.txt && 1 -lt 2 ]]; then echo yes; fi")).toBe("yes\n");
        expect(out("for ((i = 1; i <= 3; i++)); do echo $i; done")).toBe("1\n2\n3\n");
        const r = run("if (( 3 > 5 )); then echo x; fi");
        expect(r.session.vfs.exists("/home/user/5")).toBe(false);
    });
    it("set -e stops a script at the first failing command", () => {
        expect(script("set -e\necho one\nfalse\necho two\n").stdout).toBe("one\n");
        expect(script("echo one\nfalse\necho two\n").stdout).toBe("one\ntwo\n");
        // A failure that is tested does not stop the script.
        expect(script("set -e\nif false; then echo a; fi\nfalse || echo caught\necho end\n").stdout).toBe("caught\nend\n");
        expect(script("set -u\necho $nope\necho after\n").stderr).toContain("nope: unbound variable");
    });
    it("a script sees exported variables only", () => {
        const child = "echo \"[$A][$B]\"\n";
        expect(script(child, "A=1; export B=2; ./s.sh").stdout).toBe("[][2]\n");
        expect(out(["A=1", "export B=2", "bash -c 'echo \"[$A][$B]\"'"])).toBe("[][2]\n");
        expect(out("A=1 bash -c 'echo $A'")).toBe("1\n");
    });
    it("here-documents work in scripts and are explained at the prompt", () => {
        expect(script("name=Ana\ncat <<EOF\nHello $name\nEOF\ncat <<'EOF'\n$name\nEOF\n").stdout).toBe("Hello Ana\n$name\n");
        expect(run("cat <<EOF").stderr).toContain("here-document");
    });
    it("tilde counts after = and : in assignments", () => {
        expect(out("export P=$HOME/a:~/bin; echo $P")).toBe("/home/user/a:/home/user/bin\n");
        expect(out("P=/x:~/bin:~; echo $P")).toBe("/x:/home/user/bin:/home/user\n");
        expect(out('P="/x:~/bin"; echo $P')).toBe("/x:~/bin\n");
        expect(out("echo a:~/b")).toBe("a:~/b\n");
    });
    it("a literal ~ in PATH still finds the command", () => {
        const files = { ...FILES, "/home/user/bin/tool": { content: "echo hi from tool\n", mode: 0o755 } };
        const session = new Session({ files });
        session.exec('export PATH="$PATH:~/bin"');
        expect(session.exec("tool").stdout).toBe("hi from tool\n");
    });
    it("quotes inside $(( )) are dropped, those of an inner $( ) are kept", () => {
        expect(out('echo $(( "3" + 1 ))')).toBe("4\n");
        expect(out('echo "$(( $(grep -c "beta" notes.txt) * 2 ))"')).toBe("4\n");
    });
    it("string and arithmetic details", () => {
        expect(out("x=$(false); echo $?")).toBe("1\n");
        expect(out("exit 3 | cat; echo after")).toBe("after\n");
        expect(out("s=hello; echo ${s^^} ${s^}")).toBe("HELLO Hello\n");
        expect(out("echo $'a\\tb'")).toBe("a\tb\n");
        expect(out("mkdir d1 d2; echo */")).toBe("d1/ d2/ projects/\n");
        expect(out("printf -- '- %s\\n' a b")).toBe("- a\n- b\n");
        expect(run("arr=(a b c)").stderr).toContain("arrays are not part of this practice shell");
    });
    it("test reports its errors like bash", () => {
        expect(run("[ $nothing = x ]").stderr).toBe("bash: [: =: unary operator expected\n");
        expect(run("[ abc -gt 1 ]").stderr).toBe("bash: [: abc: integer expression expected\n");
        expect(run("echo a ; ; echo b").stderr).toBe("bash: syntax error near unexpected token `;'\n");
    });

    it("cp and mv refuse a target folder that does not exist", () => {
        const copy = run("cp notes.txt nope/");
        expect(copy.stderr).toBe("cp: cannot create regular file 'nope/': Not a directory\n");
        expect(copy.session.vfs.exists("/home/user/nope")).toBe(false);
        expect(run("mv notes.txt nope/").stderr).toBe("mv: cannot move 'notes.txt' to 'nope/': Not a directory\n");
        expect(run("cp notes.txt data.csv nope").stderr).toBe("cp: target 'nope': No such file or directory\n");
    });
    it("diff -u lists removed lines before added ones", () => {
        const files = { "/home/user/a": "one\ntwo\nthree\n", "/home/user/b": "one\n2\nthree\n" };
        expect(run("diff -u a b", files).stdout.split("\n").slice(2).join("\n")).toBe("@@ -1,3 +1,3 @@\n one\n-two\n+2\n three\n");
        expect(run("diff a b", files).stdout).toBe("2c2\n< two\n---\n> 2\n");
        expect(run("diff -s a a", files).stdout).toBe("Files a and a are identical\n");
    });
    it("find runs its actions from left to right", () => {
        const files = { "/home/user/w/a.txt": "a", "/home/user/w/a.tmp": "t", "/home/user/w/sub/b.tmp": "t" };
        const careful = run("find w -name '*.tmp' -delete", files).session;
        expect(careful.vfs.exists("/home/user/w/a.txt")).toBe(true);
        expect(careful.vfs.exists("/home/user/w/sub/b.tmp")).toBe(false);
        // The classic accident: -delete first removes everything.
        expect(run("find w -delete -name '*.tmp'", files).session.vfs.exists("/home/user/w")).toBe(false);
        expect(run("find w/ -name a.txt", files).stdout).toBe("w/a.txt\n");
        expect(run("find w -type x", files).stderr).toBe("find: Unknown argument to -type: x\n");
    });
    it("grep: Perl syntax, --include and errors", () => {
        expect(out("grep -P 'a\\w+a' notes.txt")).toBe("alpha\ngamma\n");
        expect(out("grep -rl --include='*.py' TODO projects")).toBe("projects/app/main.py\n");
        const bad = run("grep -E '(' notes.txt");
        expect(bad.stderr).toBe("grep: Unmatched ( or \\(\n");
        expect(bad.status).toBe(2);
    });
    it("tr takes no file names", () => {
        const r = run("tr a-z A-Z notes.txt");
        expect(r.stderr).toBe("tr: extra operand ‘notes.txt’\nTry 'tr --help' for more information.\n");
        expect(r.status).toBe(1);
        expect(run("tr a-z").stderr).toContain("tr: missing operand after ‘a-z’\nTwo strings must be given when translating.");
        expect(out("tr a-z A-Z < notes.txt")).toBe("ALPHA\nBETA\nGAMMA\nBETA\n");
    });
    it("sed: unterminated s, the Nth match, a backup suffix", () => {
        const r = run("sed 's/a/b' notes.txt");
        expect(r.stderr).toBe("sed: -e expression #1, char 5: unterminated `s' command\n");
        expect(r.status).toBe(1);
        expect(out("echo aaa | sed 's/a/X/2'")).toBe("aXa\n");
        const edited = run("sed -i.bak 's/beta/B/' notes.txt").session;
        expect(edited.vfs.readFile("/home/user/notes.txt")).toBe("alpha\nB\ngamma\nB\n");
        expect(edited.vfs.readFile("/home/user/notes.txt.bak")).toBe("alpha\nbeta\ngamma\nbeta\n");
        expect(run("sed p nope.txt").stderr).toBe("sed: can't read nope.txt: No such file or directory\n");
    });
    it("sort: long options, -o and -c", () => {
        expect(out("tail -n +2 data.csv | sort --field-separator=, --key=2 --numeric-sort --reverse | head -n 1")).toBe("pear,10,2\n");
        expect(run("sort -o sorted.txt notes.txt").session.vfs.readFile("/home/user/sorted.txt")).toBe("alpha\nbeta\nbeta\ngamma\n");
        const unsorted = run("sort -c notes.txt");
        expect(unsorted.status).toBe(1);
        expect(unsorted.stderr).toBe("sort: notes.txt:4: disorder: beta\n");
    });
    it("wc pads like GNU wc", () => {
        expect(out("wc notes.txt")).toBe(" 4  4 22 notes.txt\n");
        // The width is that of the total byte count (here 2 digits), as `wc -l notes.txt data.csv` prints it.
        expect(out("wc -l notes.txt data.csv")).toBe(" 4 notes.txt\n 4 data.csv\n 8 total\n");
        expect(out("wc -l < notes.txt")).toBe("4\n");
        expect(out("cat notes.txt | wc")).toBe("      4       4      22\n");
    });
    it("small tools: seq, expr, cut, xargs, id", () => {
        expect(out("seq 0")).toBe("");
        expect(out("expr 1+2")).toBe("1+2\n");
        expect(out("expr abc = abc")).toBe("1\n");
        expect(run("cut -d, -f0 data.csv").stderr).toContain("cut: fields are numbered from 1");
        const r = run("echo a | xargs nosuch");
        expect(r.stderr).toBe("xargs: nosuch: No such file or directory\n");
        expect(r.status).toBe(127);
        expect(out("id -un")).toBe("user\n");
        expect(out("id -u")).toBe("1000\n");
    });
    it("awk: keywords without a space, ranges, files and variables", () => {
        // The header's "qty" is a string, so `$2>5` compares text there ("qty" > "5"), as in a real awk.
        expect(out("awk -F, '{if($2>5) print $1}' data.csv")).toBe("name\npear\nfig\n");
        expect(out("awk -F, 'NR>1 && $2>5 {print $1}' data.csv")).toBe("pear\nfig\n");
        expect(out("awk 'BEGIN{while(i<3){i++; printf \"%d \", i}; print \"\"}'")).toBe("1 2 3 \n");
        expect(out("awk 'NR==2,NR==3' notes.txt")).toBe("beta\ngamma\n");
        expect(out("awk '{print length}' notes.txt")).toBe("5\n4\n5\n4\n");
        expect(out("awk -F, '{print $1, $2}' OFS=- data.csv | head -n 1")).toBe("name-qty\n");
        expect(out("awk '{print FNR > \"n.txt\"}' notes.txt; cat n.txt")).toBe("1\n2\n3\n4\n");
        expect(out("awk '$1 > \"b\"' notes.txt")).toBe("beta\ngamma\nbeta\n");
        expect(run("awk '{print}' nope.txt").stderr).toBe('awk: cannot open "nope.txt" (No such file or directory)\n');
    });
    it("less opens a pager and more prints the file, ps can sort", () => {
        expect(run("less notes.txt").pager).toEqual({ title: "notes.txt", text: "alpha\nbeta\ngamma\nbeta\n", numbers: false });
        expect(run("less -N notes.txt").pager?.numbers).toBe(true);
        expect(out("more notes.txt")).toBe("alpha\nbeta\ngamma\nbeta\n");
        const s = new Session({ files: FILES, procs: [{ pid: 2210, cmd: "python3 server.py", cpu: 3.2 }, { pid: 2305, cmd: "node worker.js", cpu: 41.7 }] });
        expect(s.exec("ps aux --sort=-%cpu | sed -n 2p").stdout).toContain("node worker.js");
    });
    it("chown explains itself", () => {
        expect(run("chown root notes.txt").stderr).toBe("chown: changing ownership of 'notes.txt': Operation not permitted\n");
        expect(run("chown user notes.txt").status).toBe(0);
        expect(run("chgrp nope notes.txt").stderr).toBe("chgrp: invalid group: ‘nope’\n");
    });
});

describe("real options this shell does not have", () => {
    it("are named as such and cost no star", () => {
        const r = run("ls -Q");
        expect(r.stderr).toBe("ls: the real ls has -Q, but this practice shell does not. 'ls --help' lists what works here.\n");
        expect(r.status).toBe(2);
        expect(r.mistake).toBe(false);
        expect(run("cut --nonsense data.csv").mistake).toBe(true);
        expect(run("ls -j").stderr).toBe("ls: invalid option -- 'j'\nTry 'ls --help' for more information.\n");
    });
    it("tail -f prints the end and explains why it stops", () => {
        const r = run("tail -f notes.txt");
        expect(r.stdout).toBe("alpha\nbeta\ngamma\nbeta\n");
        expect(r.stderr).toContain("Ctrl+C");
        expect(r.status).toBe(0);
        expect(r.mistake).toBe(false);
    });
    it("cat -e, cut --complement and sort -k with ties", () => {
        expect(out("cat -e notes.txt")).toBe("alpha$\nbeta$\ngamma$\nbeta$\n");
        expect(out("cut -d, -f1 --complement data.csv")).toBe("qty,price\n3,1.5\n10,2\n7,4\n");
        expect(out("sort -k2 notes.txt")).toBe("alpha\nbeta\nbeta\ngamma\n");
        expect(out("printf 'b 1\\na 1\\nc 0\\n' | sort -k2")).toBe("c 0\na 1\nb 1\n");
        expect(out("printf 'b 1\\na 1\\n' | sort -s -k2")).toBe("b 1\na 1\n");
    });
});

describe("tab completion", () => {
    const session = () => new Session({ files: { ...FILES, "/home/user/my file.txt": "spaced\n" } });
    it("escapes blanks like bash, so the completed line runs", () => {
        const s = session();
        const line = s.complete("cat my").line;
        expect(line).toBe("cat my\\ file.txt ");
        expect(s.exec(line).stdout).toBe("spaced\n");
        expect(s.complete("cat my\\ f").line).toBe("cat my\\ file.txt ");
    });
    it("marks folders below ~ with a slash", () => {
        expect(session().complete("cd ~/proj").line).toBe("cd ~/projects/");
        expect(session().complete("ls projects/a").line).toBe("ls projects/app/");
    });
});

/** What the real tools print (GNU coreutils 9.4, tar 1.35, gzip 1.12, sudo 1.9.15), line by line. */
describe("less, links, archives, owners and sudo", () => {
    const WORLD = {
        "/home/user/project/a.txt": "aaaaaaaaaa\naaaaaaaaaa\n",
        "/home/user/project/src/b.txt": "b\n",
        "/home/user/log": "hello hello hello hello\n".repeat(5),
    };
    const session = () => new Session({ files: WORLD, groups: ["devs"] });
    /** Runs the lines and returns the result of the last one. */
    const after = (...lines: string[]) => {
        const s = session();
        let last = s.exec("true");
        for (const line of lines) last = s.exec(line);
        return { s, ...last };
    };

    it("less: a pager on the screen, plain text in a pipe", () => {
        expect(after("less log | wc -l").stdout).toBe("5\n");
        expect(after("cat log | less").pager?.title).toBe("(standard input)");
        expect(after("less nofile").stderr).toBe("nofile: No such file or directory\n");
        expect(after("less project").stderr).toBe("project is a directory\n");
        expect(after("less").status).toBe(1);
        expect(after("less log", "true").pager).toBeNull();
    });

    it("ln -s", () => {
        const made = after("ln -s project p", "ls -l p");
        expect(made.stdout).toMatch(/^lrwxrwxrwx 1 user user 7 .* p -> project\n$/);
        expect(after("ln -s project p", "ls p").stdout).toBe("a.txt  src\n");
        expect(after("ln -s project p", "ls -F").stdout).toContain("p@");
        expect(after("ln -s project p", "ln -s log p", "ls -1 project").stdout).toBe("a.txt\nlog\nsrc\n");
        expect(after("ln -s project p", "ln -sfnv log p", "readlink p").stdout).toBe("log\n");
        expect(after("ln -s log l", "ln -s log l").stderr).toBe("ln: failed to create symbolic link 'l': File exists\n");
        expect(after("ln -s nowhere d", "file d").stdout).toBe("d: broken symbolic link to nowhere\n");
        expect(after("ln -s nowhere d", "cat d").stderr).toBe("cat: d: No such file or directory\n");
        expect(after("ln project p").stderr).toBe("ln: project: hard link not allowed for directory\n");
        // A hard link is the same file under a second name.
        expect(after("ln log hard", "echo more >> hard", "tail -n 1 log").stdout).toBe("more\n");
        expect(after("ln log hard", "ls -l log").stdout).toMatch(/^-rw-r--r-- 2 /);
        expect(after("ln -s log l", "rm l", "ls log").stdout).toBe("log\n");
        expect(after("ln -s project p", "rm -r p/").stderr).toBe("rm: cannot remove 'p/': Not a directory\n");
    });

    it("tar creates, lists and extracts", () => {
        expect(after("tar -czf p.tar.gz project", "tar -tf p.tar.gz").stdout).toBe("project/\nproject/a.txt\nproject/src/\nproject/src/b.txt\n");
        expect(after("tar czf p.tar.gz project", "tar tzf p.tar.gz project/src").stdout).toBe("project/src/\nproject/src/b.txt\n");
        expect(after("tar -cvf p.tar project").stdout).toBe("project/\nproject/a.txt\nproject/src/\nproject/src/b.txt\n");
        expect(after("tar -cf p.tar project", "tar -tvf p.tar").stdout.split("\n")[1]).toMatch(/^-rw-r--r-- user\/user {8}22 \d{4}-\d\d-\d\d \d\d:\d\d project\/a\.txt$/);
        expect(after("tar -cf p.tar project", "ls -l p.tar").stdout).toMatch(/ 10240 /);
        expect(after("tar -cf p.tar project", "file p.tar").stdout).toBe("p.tar: POSIX tar archive (GNU)\n");
        expect(after("tar -czf p.tar.gz project", "rm -r project", "tar -xzf p.tar.gz", "cat project/src/b.txt").stdout).toBe("b\n");
        expect(after("tar -czf p.tar.gz project", "mkdir out", "tar -xf p.tar.gz -C out", "ls out/project").stdout).toBe("a.txt  src\n");
        expect(after("tar -cf s.tar -C project .", "tar -tf s.tar").stdout).toBe("./\n./a.txt\n./src/\n./src/b.txt\n");
        expect(after("tar -czf - project | tar -tzf -").stdout).toContain("project/a.txt");
    });

    it.each([
        ["tar p.tar", "tar: invalid option -- '.'\n", 64],
        ["tar -f p.tar", "tar: You must specify one of the '-Acdtrux', '--delete' or '--test-label' options\n", 2],
        ["tar -cf e.tar", "tar: Cowardly refusing to create an empty archive\n", 2],
        ["tar -c project", "tar: Refusing to write archive contents to terminal (missing -f option?)\n", 2],
        ["tar -cf x.tar nofile", "tar: nofile: Cannot stat: No such file or directory\ntar: Exiting with failure status due to previous errors\n", 2],
        ["tar -tf missing.tar", "tar: missing.tar: Cannot open: No such file or directory\ntar: Error is not recoverable: exiting now\n", 2],
        ["tar -tf log", "tar: This does not look like a tar archive\ntar: Exiting with failure status due to previous errors\n", 2],
        ["tar -cf p.tar project; tar -xf p.tar -C nodir", "tar: nodir: Cannot open: No such file or directory\ntar: Error is not recoverable: exiting now\n", 2],
        ["tar -cf p.tar project; tar -xf p.tar nothing", "tar: nothing: Not found in archive\ntar: Exiting with failure status due to previous errors\n", 2],
        ["tar -cfz p.tar.gz project", "tar: p.tar.gz: Cannot stat: No such file or directory\ntar: Exiting with failure status due to previous errors\n", 2],
    ])("%s complains like GNU tar", (line, message, status) => {
        const result = after(line);
        expect(result.stderr.startsWith(message), result.stderr).toBe(true);
        expect(result.status).toBe(status);
    });

    it("gzip, gunzip and zcat", () => {
        expect(after("gzip log", "ls -1").stdout).toBe("log.gz\nproject\n");
        expect(after("gzip -k log", "ls -1").stdout).toBe("log\nlog.gz\nproject\n");
        expect(after("gzip -c log > copy.gz", "zcat copy.gz | head -n 1").stdout).toBe("hello hello hello hello\n");
        expect(after("gzip log", "gunzip log.gz", "cat log").stdout).toBe("hello hello hello hello\n".repeat(5));
        expect(after("gzip log", "gzip -d log", "ls -1").stdout).toBe("log\nproject\n");
        // The real gzip makes 38 bytes of these 120.
        const size = Number(after("gzip -k log", "wc -c < log.gz").stdout);
        expect(size).toBeGreaterThan(25);
        expect(size).toBeLessThan(60);
        expect(after("gzip -k log", "file log.gz").stdout).toBe('log.gz: gzip compressed data, was "log", from Unix, original size modulo 2^32 120\n');
        expect(after("gzip -k log", "gzip -l log.gz").stdout).toMatch(/^ {9}compressed {8}uncompressed {2}ratio uncompressed_name\n {17}\d\d {17}120 {2}\d\d\.\d% log\n$/);
        expect(after("gzip -v log").stderr).toMatch(/^log:\t \d\d\.\d% -- replaced with log\.gz\n$/);
    });

    it.each([
        ["gzip -k log; gzip -k log", "gzip: log.gz already exists;\tnot overwritten\n", 2],
        ["gzip -k log; gunzip log.gz", "gzip: log already exists;\tnot overwritten\n", 2],
        ["gzip project", "gzip: project is a directory -- ignored\n", 2],
        ["gzip nofile", "gzip: nofile: No such file or directory\n", 1],
        ["gunzip log", "gzip: log: unknown suffix -- ignored\n", 2],
        ["cp log fake.gz; gunzip fake.gz", "\ngzip: fake.gz: not in gzip format\n", 1],
        ["gzip -c log", "gzip: compressed data not written to a terminal. Use -f to force compression.\nFor help, type: gzip -h\n", 1],
    ])("%s complains like GNU gzip", (line, message, status) => {
        const result = after(line);
        expect(result.stderr).toBe(message);
        expect(result.status).toBe(status);
    });

    it("says who and in which groups", () => {
        expect(after("groups").stdout).toBe("user sudo devs\n");
        expect(after("id").stdout).toBe("uid=1000(user) gid=1000(user) groups=1000(user),27(sudo),1001(devs)\n");
        expect(after("grep devs /etc/group").stdout).toBe("devs:x:1001:user\n");
        expect(after("sudo whoami").stdout).toBe("root\n");
        expect(after("sudo id").stdout).toBe("uid=0(root) gid=0(root) groups=0(root)\n");
        expect(after("sudo -u www-data id").stdout).toBe("uid=33(www-data) gid=33(www-data) groups=33(www-data)\n");
        expect(after("sudo whoami", "whoami").stdout).toBe("user\n");
    });

    it("chown and chgrp: an owner may pick an own group, only root gives files away", () => {
        const group = after("chgrp devs log", "ls -l log");
        expect(group.stdout).toMatch(/^-rw-r--r-- 1 user devs /);
        expect(after("chown :devs log", "stat -c %G log").stdout).toBe("devs\n");
        expect(after("chown user:devs log").status).toBe(0);
        expect(after("chown root log").stderr).toBe("chown: changing ownership of 'log': Operation not permitted\n");
        expect(after("chgrp root log").stderr).toBe("chgrp: changing group of 'log': Operation not permitted\n");
        expect(after("chown bob log").stderr).toBe("chown: invalid user: ‘bob’\n");
        expect(after("chgrp nogrp log").stderr).toBe("chgrp: invalid group: ‘nogrp’\n");
        expect(after("chown nobody nofile").status).toBe(1);
        expect(after("chown root nofile").stderr).toBe("chown: cannot access 'nofile': No such file or directory\n");
        expect(after("chown root").stderr).toContain("chown: missing operand after ‘root’");
        expect(after("sudo chown -R www-data:www-data project", "stat -c '%U:%G' project/src/b.txt").stdout).toBe("www-data:www-data\n");
        expect(after("sudo chown -R www-data: project", "stat -c %G project").stdout).toBe("www-data\n");
        expect(after("sudo chown -v root log").stdout).toBe("changed ownership of 'log' from user to root\n");
        expect(after("sudo chown root log", "chmod 600 log").stderr).toBe("chmod: changing permissions of 'log': Operation not permitted\n");
    });

    it("group rights count for the groups the learner is in", () => {
        const files = { "/home/user/x": { content: "x\n", mode: 0o040, owner: "root", group: "devs" } };
        expect(new Session({ files, groups: ["devs"] }).exec("cat x").stdout).toBe("x\n");
        expect(new Session({ files }).exec("cat x").status).toBe(1);
    });

    it("sudo runs one command as root", () => {
        expect(after("cat /etc/shadow").status).toBe(1);
        expect(after("sudo cat /etc/shadow").status).toBe(0);
        // The shell opens the file of a redirection, as the normal user.
        expect(after("sudo echo x > /etc/x").stderr).toBe("bash: /etc/x: Permission denied\n");
        expect(after("sudo cd /root").stderr).toContain("sudo: cd: command not found\n");
        expect(after("sudo nocmd").stderr).toBe("sudo: nocmd: command not found\n");
        expect(after("sudo -u bob id").stderr).toBe("sudo: unknown user bob\n");
        expect(after("sudo mkdir /var/www/new", "stat -c %U /var/www/new").stdout).toBe("root\n");
        expect(after("sudo -i").stderr).toContain("root shell");
        expect(after("sudo").status).toBe(1);
        expect(after("which sudo", "type sudo").stdout).toBe("sudo is /usr/bin/sudo\n");
    });
});
