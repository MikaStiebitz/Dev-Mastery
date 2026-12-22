import { PRESETS, type McpServer, type Preset, type PresetTool } from "~/content/presets";
import { parseFrontmatter } from "~/lib/builders";

/**
 * Turns presets into the files a tool actually reads. Presets that end up in the same file
 * (permissions and hooks in settings.json, several MCP servers in one config) are merged.
 */

export interface PresetFile {
    path: string;
    content: string;
}

const CLAUDE_ONLY = new Set(["subagent", "hook", "permissions"]);

export const appliesTo = (preset: Preset, tool: PresetTool) => tool === "claude-code" || !CLAUDE_ONLY.has(preset.kind);

export const presetsFor = (tool: PresetTool) => PRESETS.filter(preset => appliesTo(preset, tool));

const json = (value: unknown) => `${JSON.stringify(value, null, 4)}\n`;
const unique = (values: readonly string[]) => [...new Set(values)];

const MCP_PATHS: Record<PresetTool, string> = {
    "claude-code": ".mcp.json",
    codex: ".codex/config.toml",
    cursor: ".cursor/mcp.json",
    copilot: ".vscode/mcp.json",
};

const inputId = (env: string) => env.toLowerCase().replace(/_/g, "-");

function mcpEntry(server: McpServer, tool: "claude-code" | "cursor" | "copilot") {
    if ("command" in server) return { command: server.command, args: server.args };
    const reference = !server.tokenEnv
        ? null
        : tool === "claude-code"
          ? `\${${server.tokenEnv}}`
          : tool === "cursor"
            ? `\${env:${server.tokenEnv}}`
            : `\${input:${inputId(server.tokenEnv)}}`;
    return {
        ...(tool === "cursor" ? {} : { type: "http" }),
        url: server.url,
        ...(reference ? { headers: { Authorization: `Bearer ${reference}` } } : {}),
    };
}

/** TOML basic strings share JSON's escaping for everything these values contain. */
const toml = (value: string) => JSON.stringify(value);

function codexEntry(server: McpServer): string {
    const rows = [`[mcp_servers.${server.name}]`];
    if ("command" in server) {
        rows.push(`command = ${toml(server.command)}`, `args = [${server.args.map(toml).join(", ")}]`);
    } else {
        rows.push(`url = ${toml(server.url)}`);
        if (server.tokenEnv) rows.push(`bearer_token_env_var = ${toml(server.tokenEnv)}`);
    }
    return `${rows.join("\n")}\n`;
}

function mcpFile(servers: readonly McpServer[], tool: PresetTool): PresetFile {
    const path = MCP_PATHS[tool];
    if (tool === "codex") return { path, content: servers.map(codexEntry).join("\n") };
    const entries = Object.fromEntries(servers.map(server => [server.name, mcpEntry(server, tool)]));
    if (tool !== "copilot") return { path, content: json({ mcpServers: entries }) };
    const inputs = unique(
        servers.flatMap(server => ("tokenEnv" in server && server.tokenEnv ? [server.tokenEnv] : [])),
    );
    return {
        path,
        content: json({
            ...(inputs.length
                ? {
                      inputs: inputs.map(env => ({
                          type: "promptString",
                          id: inputId(env),
                          description: env,
                          password: true,
                      })),
                  }
                : {}),
            servers: entries,
        }),
    };
}

function settingsFile(presets: readonly Preset[]): PresetFile | null {
    const permissions: Record<"allow" | "ask" | "deny", string[]> = { allow: [], ask: [], deny: [] };
    const hooks: Record<string, unknown[]> = {};
    let used = false;
    for (const preset of presets) {
        if (preset.kind === "permissions") {
            used = true;
            for (const key of ["allow", "ask", "deny"] as const) permissions[key].push(...(preset[key] ?? []));
        } else if (preset.kind === "hook") {
            used = true;
            (hooks[preset.event] ??= []).push(preset.group);
        }
    }
    if (!used) return null;
    const rules = Object.fromEntries(
        Object.entries(permissions)
            .filter(([, list]) => list.length)
            .map(([key, list]) => [key, unique(list)]),
    );
    return {
        path: ".claude/settings.json",
        content: json({
            ...(Object.keys(rules).length ? { permissions: rules } : {}),
            ...(Object.keys(hooks).length ? { hooks } : {}),
        }),
    };
}

function plainFile(preset: Preset, tool: PresetTool): PresetFile | null {
    if (preset.kind === "instructions") {
        return { path: tool === "claude-code" ? "CLAUDE.md" : "AGENTS.md", content: preset.content };
    }
    if (preset.kind !== "skill" && preset.kind !== "subagent") return null;
    const name = parseFrontmatter(preset.content)?.fields.name ?? preset.id;
    if (preset.kind === "subagent") return { path: `.claude/agents/${name}.md`, content: preset.content };
    const root = tool === "claude-code" ? ".claude" : ".agents";
    return { path: `${root}/skills/${name}/SKILL.md`, content: preset.content };
}

/** Every file for a set of presets, for one tool. Presets the tool cannot use are left out. */
export function buildBundle(presets: readonly Preset[], tool: PresetTool): PresetFile[] {
    const usable = presets.filter(preset => appliesTo(preset, tool));
    const files = usable.flatMap(preset => plainFile(preset, tool) ?? []);
    const settings = settingsFile(usable);
    if (settings) files.push(settings);
    const servers = usable.flatMap(preset => (preset.kind === "mcp" ? [preset.server] : []));
    if (servers.length) files.push(mcpFile(servers, tool));
    return files;
}

export const filesFor = (preset: Preset, tool: PresetTool) => buildBundle([preset], tool);
