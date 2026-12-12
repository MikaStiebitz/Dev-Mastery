import { describe, expect, it } from "vitest";

import { parseFrontmatter, skillPath, validateMcpJson, validateSkillMd } from "~/lib/builders";

/**
 * The validators against files a person would really write: valid ones in another key order, with
 * other whitespace and with optional fields must pass; broken ones must fail with a message that
 * points at the problem.
 */

const ids = (result: { issues: readonly { id: string }[] }) => result.issues.map(issue => issue.id);

describe("mcp.json: valid variants pass", () => {
    const VALID: Record<string, string> = {
        minified: '{"mcpServers":{"files":{"command":"npx","args":["-y","some-server","."]}}}',
        "args before command, tabs and blank lines":
            '{\n\t"mcpServers": {\n\n\t\t"files": {\n\t\t\t"args": ["-y", "some-server", "./src"],\n\t\t\t"command": "npx"\n\t\t}\n\t}\n}\n',
        "no args at all": '{ "mcpServers": { "files": { "command": "my-server" } } }',
        "windows line endings":
            '{\r\n  "mcpServers": {\r\n    "files": { "command": "npx", "args": [] }\r\n  }\r\n}\r\n',
        "a byte order mark in front": '﻿{"mcpServers":{"files":{"command":"npx"}}}',
        "env with a reference":
            '{"mcpServers":{"db":{"command":"npx","args":["db-server"],"env":{"DATABASE_URL":"${DATABASE_URL}"}}}}',
        "env with plain configuration":
            '{"mcpServers":{"db":{"command":"npx","env":{"LOG_LEVEL":"debug","NODE_ENV":"production","API_TOKEN":"${API_TOKEN}"}}}}',
        "env reference with a default": '{"mcpServers":{"db":{"command":"npx","env":{"API_KEY":"${API_KEY:-}"}}}}',
        "remote with type, url first":
            '{"mcpServers":{"tracker":{"url":"https://mcp.example.com/mcp","type":"http","headers":{"Authorization":"Bearer ${TRACKER_TOKEN}","Accept":"application/json"}}}}',
        "remote without headers": '{"mcpServers":{"docs":{"type":"http","url":"https://mcp.example.com/mcp"}}}',
        "localhost over http": '{"mcpServers":{"dev":{"url":"http://localhost:8787/mcp"}}}',
        "two servers and an unknown top-level key":
            '{"$schema":"https://example.com/schema.json","mcpServers":{"a":{"command":"uvx","args":["a-server"]},"b":{"url":"https://b.example.com/mcp"}}}',
        "optional fields a client may add":
            '{"mcpServers":{"files":{"command":"npx","args":["-y","x"],"cwd":".","timeout":30000,"disabled":false}}}',
    };
    for (const [name, text] of Object.entries(VALID)) {
        it(name, () => expect(validateMcpJson(text).issues).toEqual([]));
    }
});

describe("mcp.json: broken files fail and say where", () => {
    const message = (text: string) => validateMcpJson(text).issues[0]!.message;

    it("a comment, with its line", () => {
        const text = '{\n  // my servers\n  "mcpServers": { "a": { "command": "npx" } }\n}';
        expect(ids(validateMcpJson(text))).toEqual(["json-syntax"]);
        expect(message(text).en).toMatch(/Line 2 has a comment/);
        expect(message(text).de).toMatch(/Zeile 2 enthält einen Kommentar/);
        expect(message('{ "mcpServers": { /* x */ "a": { "command": "npx" } } }').en).toMatch(/comment/);
    });

    it("a trailing comma, with its line", () => {
        const text = '{\n  "mcpServers": {\n    "a": { "command": "npx", "args": ["x",] }\n  }\n}';
        expect(message(text).en).toMatch(/Line 3 .* comma/);
        expect(message(text).de).toMatch(/Zeile 3 .* Komma/);
    });

    it("single quotes", () => {
        expect(message("{'mcpServers': {'a': {'command': 'npx'}}}").en).toMatch(/single quotes/);
    });

    it("does not mistake a // or a comma inside a string for a mistake", () => {
        expect(
            validateMcpJson('{"mcpServers":{"a":{"url":"https://a.example.com/mcp","note":"a, b ,] it\'s fine"}}}').ok,
        ).toBe(true);
        // Broken for another reason: the general hint, not a wrong diagnosis.
        expect(message('{"mcpServers":{"a":{"url":"https://a.example.com/mcp"}}').en).toMatch(
            /commas, quotes and brackets/,
        );
    });

    it("names the server and the field", () => {
        const cases: [string, string, RegExp][] = [
            ['{"mcpServers":{}}', "servers-key", /mcpServers/],
            ['{"servers":{"a":{"command":"npx"}}}', "servers-key", /mcpServers/],
            ['{"mcpServers":{"files":"npx"}}', "server-shape", /"files"/],
            ['{"mcpServers":{"files":{}}}', "transport", /"files"/],
            ['{"mcpServers":{"files":{"command":""}}}', "transport", /"files"/],
            [
                '{"mcpServers":{"files":{"command":"npx","url":"https://x.example.com/mcp"}}}',
                "transport",
                /exactly one/,
            ],
            ['{"mcpServers":{"files":{"command":"npx -y server"}}}', "command-args", /`args`/],
            ['{"mcpServers":{"files":{"command":"npx","args":"-y server"}}}', "args-shape", /array of strings/],
            ['{"mcpServers":{"files":{"command":"npx","args":["-y","fs","~"]}}}', "broad-path", /"files"/],
            ['{"mcpServers":{"t":{"url":"http://mcp.example.com/mcp"}}}', "url-https", /https/],
            ['{"mcpServers":{"t":{"url":"https://mcp.example.com/mcp?api_key=abc"}}}', "url-secret", /query/],
            ['{"mcpServers":{"t":{"type":"sse","url":"https://mcp.example.com/sse"}}}', "transport-sse", /Deprecated/],
            ['{"mcpServers":{"t":{"command":"npx","env":["A=1"]}}}', "section-shape", /`env`/],
            ['{"mcpServers":{"t":{"command":"npx","env":{"PORT":8080}}}}', "section-shape", /`PORT`/],
            [
                '{"mcpServers":{"t":{"command":"npx","env":{"GITHUB_TOKEN":"abc123"}}}}',
                "secret-literal",
                /`GITHUB_TOKEN`/,
            ],
            [
                '{"mcpServers":{"t":{"url":"https://m.example.com/mcp","headers":{"Authorization":"Bearer abc123"}}}}',
                "secret-literal",
                /`Authorization`/,
            ],
            [
                '{"mcpServers":{"t":{"url":"https://m.example.com/mcp","headers":{"X-Api-Key":"abc123"}}}}',
                "secret-literal",
                /`X-Api-Key`/,
            ],
        ];
        for (const [text, id, pattern] of cases) {
            const result = validateMcpJson(text);
            expect(ids(result), text).toContain(id);
            expect(result.issues.find(issue => issue.id === id)!.message.en, text).toMatch(pattern);
            expect(result.issues.find(issue => issue.id === id)!.message.de.trim(), text).not.toBe("");
        }
    });

    it("catches a key that looks real even under a harmless name", () => {
        // Built at runtime so no secret scanner mistakes this test for a leak.
        const fake = ["sk", "-", "x".repeat(24)].join("");
        expect(ids(validateMcpJson(`{"mcpServers":{"t":{"command":"npx","env":{"SETTING":"${fake}"}}}}`))).toContain(
            "secret-literal",
        );
        expect(ids(validateMcpJson(`{"mcpServers":{"t":{"command":"npx","args":["--key","${fake}"]}}}`))).toContain(
            "secret-literal",
        );
    });
});

describe("SKILL.md: valid variants pass", () => {
    const body = "# Review\n1. Read the diff.\n2. List the risks, one bullet each.\n";
    const description = "Reviews a diff for risks. Use when the user asks for a review.";
    const VALID: Record<string, string> = {
        "description before name": `---\ndescription: ${description}\nname: review-diff\n---\n\n${body}`,
        "quoted values": `---\nname: "review-diff"\ndescription: '${description}'\n---\n${body}`,
        "windows line endings and a byte order mark": `﻿---\r\nname: review-diff\r\ndescription: ${description}\r\n---\r\n\r\n${body}`,
        "spaces after the fences": `--- \nname: review-diff\ndescription: ${description}\n---  \n\n${body}`,
        "a folded description": `---\nname: review-diff\ndescription: >\n  Reviews a diff for risks.\n  Use when the user asks for a review.\n---\n\n${body}`,
        "a literal block description": `---\nname: review-diff\ndescription: |-\n  Reviews a diff for risks.\n  Use when the user asks for a review.\n---\n\n${body}`,
        "a description wrapped onto the next line": `---\nname: review-diff\ndescription: Reviews a diff for risks.\n  Use when the user asks for a review.\n---\n\n${body}`,
        "optional fields": `---\nname: review-diff\ndescription: ${description}\nlicense: MIT\ncompatibility: Needs git.\nmetadata:\n  author: example-team\n  version: "1.0"\nallowed-tools: Read Bash(git diff *)\n---\n\n${body}`,
        "comments and blank lines in the frontmatter": `---\n# what the skill is called\nname: review-diff # same as the folder\n\ndescription: ${description}\n---\n\n${body}`,
        "narrow tools as a YAML list": `---\nname: review-diff\ndescription: ${description}\nallowed-tools:\n  - Read\n  - Bash(git diff *)\n---\n\n${body}`,
        "a body with a horizontal rule": `---\nname: review-diff\ndescription: ${description}\n---\n\n${body}\n---\n\nMore notes for the agent.\n`,
        "other ways to say when": `---\nname: review-diff\ndescription: Reviews a diff for risks. Use whenever someone asks for a code review.\n---\n\n${body}`,
        "a German description": `---\nname: review-diff\ndescription: Prüft einen Diff auf Risiken. Nutze ihn, wenn jemand ein Review möchte.\n---\n\n${body}`,
        "digits in the name": `---\nname: pdf2text-v2\ndescription: ${description}\n---\n\n${body}`,
    };
    for (const [name, text] of Object.entries(VALID)) {
        it(name, () => expect(validateSkillMd(text).issues).toEqual([]));
    }

    it("reads a folded description as one line of text", () => {
        const parsed = parseFrontmatter(VALID["a folded description"]!);
        expect(parsed?.fields.description).toBe("Reviews a diff for risks. Use when the user asks for a review.");
        expect(parsed?.body.startsWith("# Review")).toBe(true);
        expect(parseFrontmatter(VALID["comments and blank lines in the frontmatter"]!)?.fields.name).toBe(
            "review-diff",
        );
    });
});

describe("SKILL.md: broken files fail and say why", () => {
    const body = "# Review\n1. Read the diff.\n2. List the risks, one bullet each.\n";
    const good = "description: Reviews a diff for risks. Use when the user asks for a review.";
    const skill = (front: string, text = body) => `---\n${front}\n---\n\n${text}`;

    it("names the field", () => {
        const cases: [string, string][] = [
            [body, "frontmatter"],
            [`---\nname: review-diff\n${good}\n\n${body}`, "frontmatter"],
            [skill(good), "name-missing"],
            [skill(`name:\n${good}`), "name-missing"],
            [skill(`name: Review-Diff\n${good}`), "name-format"],
            [skill(`name: review_diff\n${good}`), "name-format"],
            [skill(`name: review--diff\n${good}`), "name-format"],
            [skill(`name: -review\n${good}`), "name-format"],
            [skill(`name: ${"a".repeat(65)}\n${good}`), "name-format"],
            [skill(`name: anthropic-review\n${good}`), "name-reserved"],
            [skill("name: review-diff\ndescription:"), "description-missing"],
            [skill(`name: review-diff\ndescription: ${"Use when asked. ".repeat(70)}`), "description-long"],
            [
                skill("name: review-diff\ndescription: Reviews <diff> files. Use when the user asks."),
                "description-tags",
            ],
            [skill("name: review-diff\ndescription: I review diffs when you ask me."), "description-person"],
            [skill("name: review-diff\ndescription: Ich prüfe Diffs, wenn du fragst."), "description-person"],
            [skill("name: review-diff\ndescription: Reviews diffs."), "description-when"],
            [skill(`name: review-diff\n${good}\ncompatibility: ${"x".repeat(501)}`), "compatibility-long"],
            [skill(`name: review-diff\n${good}\nallowed-tools: Bash`), "tools-broad"],
            [skill(`name: review-diff\n${good}\nallowed-tools: Read, Bash, Grep`), "tools-broad"],
            [skill(`name: review-diff\n${good}\nallowed-tools: Read Bash(*)`), "tools-broad"],
            [skill(`name: review-diff\n${good}\nallowed-tools:\n  - Read\n  - Bash`), "tools-broad"],
            [skill(`name: review-diff\n${good}`, "Do it."), "body-empty"],
        ];
        for (const [text, id] of cases) {
            const result = validateSkillMd(text);
            expect(ids(result), `${id}: ${text.slice(0, 80)}`).toContain(id);
            const found = result.issues.find(issue => issue.id === id)!;
            expect(found.message.en.trim()).not.toBe("");
            expect(found.message.de.trim()).not.toBe("");
        }
    });

    it("an empty frontmatter is a frontmatter: it reports the missing fields, not a missing fence", () => {
        expect(ids(validateSkillMd(`---\n---\n\n${body}`))).toEqual(["name-missing", "description-missing"]);
    });
});

describe("the path shown above a SKILL.md", () => {
    it("is the picked name's folder, because the folder has to equal the name", () => {
        const file = (name: string) => `---\nname: ${name}\ndescription: x\n---\n\nbody`;
        expect(skillPath(file("writing-commit-messages"), "commit-messages/SKILL.md")).toBe(
            "writing-commit-messages/SKILL.md",
        );
        expect(skillPath(file("commit-messages"), "commit-messages/SKILL.md")).toBe("commit-messages/SKILL.md");
        // Nothing picked yet: the exercise's own path.
        expect(skillPath(file("⟨name⟩"), "commit-messages/SKILL.md")).toBe("commit-messages/SKILL.md");
        expect(skillPath("no frontmatter", "commit-messages/SKILL.md")).toBe("commit-messages/SKILL.md");
    });
});
