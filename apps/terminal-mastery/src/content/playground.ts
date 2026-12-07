import type { SessionSpec } from "~/shell/shell";

import { homeFs, type HomeFs } from "./types";

/** The folder the playground starts with: small, but with enough in it to pipe and search through. */
const FILES: HomeFs = {
    "notes.txt": "buy milk\ncall Ada\nfix the build\ncall Ada\nread the man page\n",
    "todo.md": "# Todo\n- [x] install bash\n- [ ] learn pipes\n- [ ] write a script\n",
    "data/sales.csv": "region,item,qty,price\nnorth,pen,40,1.2\nsouth,book,12,9.5\nnorth,book,7,9.5\neast,pen,25,1.2\nsouth,pen,31,1.2\n",
    "data/log.txt": "INFO start\nWARN disk 91%\nERROR cannot open db\nINFO retry\nERROR cannot open db\nINFO done\n",
    "projects/site/index.html": "<!doctype html>\n<h1>Hello</h1>\n<!-- TODO: add footer -->\n",
    "projects/site/style.css": "body { margin: 0; }\n",
    "projects/tool/main.py": "import sys\n# TODO handle errors\nprint(sys.argv[1:])\n",
    "projects/tool/README.md": "# tool\nTODO: write docs\n",
    "bin/hello.sh": { content: '#!/bin/bash\nname="${1:-world}"\necho "Hello, $name!"\n', mode: 0o755 },
    ".bashrc": "# nothing to see here\n",
};

export const PLAYGROUND_SPEC: SessionSpec = {
    files: homeFs(FILES),
    cwd: "/home/user",
    procs: [
        { pid: 2210, cmd: "python3 server.py", cpu: 12.5 },
        { pid: 2244, cmd: "node watch.js", cpu: 3.1 },
    ],
};

export interface Example {
    line: string;
    label: { en: string; de: string };
}

export const PLAYGROUND_EXAMPLES: readonly Example[] = [
    { line: "ls -la", label: { en: "List everything", de: "Alles auflisten" } },
    { line: "tree projects", label: { en: "Folder tree", de: "Ordnerbaum" } },
    { line: "grep -rn TODO projects", label: { en: "Search for TODO", de: "Nach TODO suchen" } },
    { line: "sort data/log.txt | uniq -c | sort -rn", label: { en: "Count repeated lines", de: "Wiederholte Zeilen zählen" } },
    { line: "awk -F, 'NR>1 { t[$2] += $3 } END { for (k in t) print k, t[k] }' data/sales.csv", label: { en: "Sum a column with awk", de: "Spalte mit awk summieren" } },
    { line: "find . -name '*.md' | xargs wc -l", label: { en: "Count lines of every .md", de: "Zeilen jeder .md zählen" } },
    { line: "bin/hello.sh Ada", label: { en: "Run a script", de: "Skript ausführen" } },
    { line: "ps aux | grep python", label: { en: "Find a process", de: "Prozess finden" } },
];
