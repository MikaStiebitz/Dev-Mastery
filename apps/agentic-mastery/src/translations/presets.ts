/** The preset library and generator (/presets/). Preset texts live in `content/presets.ts`. */

export const presetsEn = {
    "nav.presets": "Presets",
    "presets.kicker": "Presets",
    "presets.title": "Ready-made files for your coding agent",
    "presets.lead":
        "Project rules, skills, subagents, hooks, permissions and MCP servers, each with the reason it looks that way. Five starters are free.",
    "presets.checked":
        "File formats and paths checked against each tool's documentation on {date}. Read a file before you use it: it runs with your rights.",
    "presets.tool": "Your tool",
    "presets.library": "Library",
    "presets.kind.instructions": "Project rules",
    "presets.kind.skill": "Skills",
    "presets.kind.subagent": "Subagents",
    "presets.kind.hook": "Hooks",
    "presets.kind.permissions": "Permissions",
    "presets.kind.mcp": "MCP servers",
    "presets.free": "Free",
    "presets.show": "Show file",
    "presets.copy": "Copy",
    "presets.copied": "Copied",
    "presets.locked": "Unlock with Pro",
    "presets.lock.title": "The bundle generator is part of Pro",
    "presets.claudeOnly": "Subagents, hooks and permission presets exist for Claude Code only.",
    "presets.generator": "Bundle generator",
    "presets.generator.lead":
        "Pick your stack and what you want. You get all files at their right paths, as a zip or one by one.",
    "presets.stack": "Stack",
    "presets.extras": "Add",
    "presets.files": "Your files ({count})",
    "presets.download": "Download zip",
    "presets.overwrite":
        "Unpack in your project folder. If a file already exists, compare and merge instead of overwriting.",
} as const;

export const presetsDe: Record<keyof typeof presetsEn, string> = {
    "nav.presets": "Presets",
    "presets.kicker": "Presets",
    "presets.title": "Fertige Dateien für deinen Coding-Agenten",
    "presets.lead":
        "Projektregeln, Skills, Subagents, Hooks, Berechtigungen und MCP-Server, jeweils mit dem Grund, warum sie so aussehen. Fünf Starter sind gratis.",
    "presets.checked":
        "Dateiformate und Pfade am {date} mit der Doku des jeweiligen Werkzeugs abgeglichen. Lies eine Datei, bevor du sie nutzt: Sie läuft mit deinen Rechten.",
    "presets.tool": "Dein Werkzeug",
    "presets.library": "Bibliothek",
    "presets.kind.instructions": "Projektregeln",
    "presets.kind.skill": "Skills",
    "presets.kind.subagent": "Subagents",
    "presets.kind.hook": "Hooks",
    "presets.kind.permissions": "Berechtigungen",
    "presets.kind.mcp": "MCP-Server",
    "presets.free": "Gratis",
    "presets.show": "Datei ansehen",
    "presets.copy": "Kopieren",
    "presets.copied": "Kopiert",
    "presets.locked": "Mit Pro freischalten",
    "presets.lock.title": "Der Bündel-Generator gehört zu Pro",
    "presets.claudeOnly": "Subagents, Hooks und Berechtigungs-Presets gibt es nur für Claude Code.",
    "presets.generator": "Bündel-Generator",
    "presets.generator.lead":
        "Wähle deinen Stack und was du willst. Du bekommst alle Dateien am richtigen Pfad, als Zip oder einzeln.",
    "presets.stack": "Stack",
    "presets.extras": "Dazu",
    "presets.files": "Deine Dateien ({count})",
    "presets.download": "Zip herunterladen",
    "presets.overwrite":
        "Entpacke im Projektordner. Gibt es eine Datei schon, vergleiche und füge zusammen, statt zu überschreiben.",
};
