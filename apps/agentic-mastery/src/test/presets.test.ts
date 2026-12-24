import { describe, expect, it } from "vitest";

import { PRESETS, PRESETS_CHECKED, PRESET_STACKS, PRESET_TOOLS, type PresetTool } from "~/content/presets";
import { parseFrontmatter, validateMcpJson, validateSkillMd } from "~/lib/builders";
import { buildBundle, filesFor, presetsFor } from "~/lib/presets";
import { buildZip, crc32 } from "~/lib/zip";
import { presetsDe, presetsEn } from "~/translations/presets";

const byId = (id: string) => {
    const preset = PRESETS.find(entry => entry.id === id);
    if (!preset) throw new Error(`no preset ${id}`);
    return preset;
};
const paths = (ids: string[], tool: PresetTool) => buildBundle(ids.map(byId), tool).map(file => file.path);

describe("preset content", () => {
    it("has unique slug ids and a check date", () => {
        const ids = PRESETS.map(entry => entry.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
        expect(PRESETS_CHECKED).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });

    it("explains every preset in German and English", () => {
        for (const preset of PRESETS) {
            for (const text of [preset.title, preset.why]) {
                expect(text.en.trim(), preset.id).not.toBe("");
                expect(text.de.trim(), preset.id).not.toBe("");
            }
            expect(preset.why.de, `${preset.id}: German is not a copy`).not.toBe(preset.why.en);
        }
    });

    it("gives away exactly five starter presets", () => {
        expect(PRESETS.filter(preset => preset.free).map(preset => preset.id)).toEqual([
            "rules-next-ts",
            "rules-python",
            "skill-commit",
            "permissions-safe",
            "mcp-docs",
        ]);
    });

    it("has project rules for every stack", () => {
        for (const stack of PRESET_STACKS) {
            expect(
                PRESETS.filter(preset => preset.kind === "instructions" && preset.stack === stack),
                stack,
            ).toHaveLength(1);
        }
    });

    it("writes skills the validator accepts, in a folder named after the skill", () => {
        for (const preset of PRESETS) {
            if (preset.kind !== "skill") continue;
            expect(validateSkillMd(preset.content).issues, preset.id).toEqual([]);
            const name = parseFrontmatter(preset.content)?.fields.name;
            expect(filesFor(preset, "claude-code")[0]?.path).toBe(`.claude/skills/${name}/SKILL.md`);
        }
    });

    it("writes subagents with a name and a description", () => {
        for (const preset of PRESETS) {
            if (preset.kind !== "subagent") continue;
            const fields = parseFrontmatter(preset.content)?.fields;
            expect(fields?.name, preset.id).toMatch(/^[a-z0-9-]+$/);
            expect(fields?.description, preset.id).toBeTruthy();
        }
    });

    it("writes MCP files the validator accepts, without a literal secret", () => {
        for (const preset of PRESETS) {
            if (preset.kind !== "mcp") continue;
            for (const tool of ["claude-code", "cursor"] as const) {
                const [file] = filesFor(preset, tool);
                expect(validateMcpJson(file!.content).issues, `${preset.id} ${tool}`).toEqual([]);
            }
        }
    });

    it("offers subagents, hooks and permissions only for Claude Code", () => {
        for (const preset of PRESETS) {
            const tools = PRESET_TOOLS.filter(tool => filesFor(preset, tool).length > 0);
            const claudeOnly = ["subagent", "hook", "permissions"].includes(preset.kind);
            expect(tools, preset.id).toEqual(claudeOnly ? ["claude-code"] : [...PRESET_TOOLS]);
        }
        expect(presetsFor("codex").some(preset => preset.kind === "hook")).toBe(false);
    });
});

describe("files per tool", () => {
    it("names the rules file the tool reads", () => {
        expect(paths(["rules-rust"], "claude-code")).toEqual(["CLAUDE.md"]);
        for (const tool of ["codex", "cursor", "copilot"] as const) {
            expect(paths(["rules-rust"], tool)).toEqual(["AGENTS.md"]);
        }
    });

    it("puts a skill where the tool looks for it", () => {
        expect(paths(["skill-commit"], "claude-code")).toEqual([".claude/skills/commit-changes/SKILL.md"]);
        for (const tool of ["codex", "cursor", "copilot"] as const) {
            expect(paths(["skill-commit"], tool)).toEqual([".agents/skills/commit-changes/SKILL.md"]);
        }
    });

    it("merges hooks and permissions into one settings.json", () => {
        const files = buildBundle(
            ["permissions-safe", "permissions-node", "hook-format", "hook-protect-env"].map(byId),
            "claude-code",
        );
        expect(files.map(file => file.path)).toEqual([".claude/settings.json"]);
        const settings = JSON.parse(files[0]!.content);
        expect(settings.permissions.deny).toContain("Read(./.env)");
        expect(settings.permissions.allow).toContain("Bash(git diff *)");
        expect(settings.permissions.allow).toContain("Bash(npm run lint)");
        expect(new Set(settings.permissions.allow).size).toBe(settings.permissions.allow.length);
        expect(settings.hooks.PostToolUse).toHaveLength(1);
        expect(settings.hooks.PreToolUse).toHaveLength(1);
    });

    it("merges MCP servers into the file and key each tool expects", () => {
        const picked = ["mcp-docs", "mcp-repo", "mcp-browser"];
        const file = (tool: PresetTool) => buildBundle(picked.map(byId), tool);

        expect(file("claude-code").map(entry => entry.path)).toEqual([".mcp.json"]);
        const claude = JSON.parse(file("claude-code")[0]!.content).mcpServers;
        expect(Object.keys(claude)).toEqual(["context7", "github", "playwright"]);
        expect(claude.github).toEqual({
            type: "http",
            url: "https://api.githubcopilot.com/mcp/readonly",
            headers: { Authorization: "Bearer ${GITHUB_PAT}" },
        });
        expect(claude.playwright).toEqual({ command: "npx", args: ["@playwright/mcp@latest"] });

        expect(file("cursor")[0]!.path).toBe(".cursor/mcp.json");
        expect(JSON.parse(file("cursor")[0]!.content).mcpServers.github.headers.Authorization).toBe(
            "Bearer ${env:GITHUB_PAT}",
        );

        expect(file("copilot").map(entry => entry.path)).toEqual([".mcp.json"]);
        const copilot = JSON.parse(file("copilot")[0]!.content).mcpServers;
        expect(copilot.github).toEqual({
            type: "http",
            url: "https://api.githubcopilot.com/mcp/readonly",
            headers: { Authorization: "Bearer ${GITHUB_PAT}" },
            tools: ["*"],
        });
        expect(copilot.playwright).toEqual({
            type: "stdio",
            command: "npx",
            args: ["@playwright/mcp@latest"],
            tools: ["*"],
        });

        expect(file("codex")[0]!.path).toBe(".codex/config.toml");
        const toml = file("codex")[0]!.content;
        expect(toml).toContain('[mcp_servers.github]\nurl = "https://api.githubcopilot.com/mcp/readonly"\n');
        expect(toml).toContain('bearer_token_env_var = "GITHUB_PAT"');
        expect(toml).toContain('[mcp_servers.playwright]\ncommand = "npx"\nargs = ["@playwright/mcp@latest"]');
    });

    it("keeps a full bundle in a stable order without duplicate paths", () => {
        for (const tool of PRESET_TOOLS) {
            const all = buildBundle(
                presetsFor(tool).filter(preset => preset.kind !== "instructions" || preset.stack === "workers"),
                tool,
            ).map(file => file.path);
            expect(new Set(all).size).toBe(all.length);
        }
    });
});

describe("zip download", () => {
    const text = new TextDecoder();

    it("computes the standard CRC-32", () => {
        expect(crc32(new TextEncoder().encode("hello"))).toBe(0x3610a686);
    });

    it("stores every file with its path, content and checksum", () => {
        const zip = buildZip([
            { path: "AGENTS.md", content: "Grüße\n" },
            { path: ".claude/settings.json", content: "{}\n" },
        ]);
        const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
        const end = zip.byteLength - 22;
        expect(view.getUint32(end, true)).toBe(0x06054b50);
        expect(view.getUint16(end + 10, true)).toBe(2);

        let entry = view.getUint32(end + 16, true);
        const found: [string, string][] = [];
        for (let index = 0; index < 2; index += 1) {
            expect(view.getUint32(entry, true)).toBe(0x02014b50);
            expect(view.getUint16(entry + 8, true), "names are UTF-8").toBe(0x0800);
            const size = view.getUint32(entry + 24, true);
            const nameLength = view.getUint16(entry + 28, true);
            const local = view.getUint32(entry + 42, true);
            const name = text.decode(zip.subarray(entry + 46, entry + 46 + nameLength));
            expect(view.getUint32(local, true)).toBe(0x04034b50);
            const start = local + 30 + view.getUint16(local + 26, true);
            const data = zip.subarray(start, start + size);
            expect(view.getUint32(entry + 16, true)).toBe(crc32(data));
            found.push([name, text.decode(data)]);
            entry += 46 + nameLength;
        }
        expect(found).toEqual([
            ["AGENTS.md", "Grüße\n"],
            [".claude/settings.json", "{}\n"],
        ]);
    });
});

describe("preset page strings", () => {
    it("has the same keys in both languages", () => {
        expect(Object.keys(presetsDe).sort()).toEqual(Object.keys(presetsEn).sort());
    });
});
