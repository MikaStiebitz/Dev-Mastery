import { Atom, Bot, Cog, Cpu, Database, FileCode, GitBranch, House, Network, PanelsTopLeft, Plug, Sigma, Terminal, type LucideProps } from "lucide-react";

import type { AppIconName } from "../registry";

const ICONS = {
    "git-branch": GitBranch,
    database: Database,
    terminal: Terminal,
    plug: Plug,
    layout: PanelsTopLeft,
    python: FileCode,
    cog: Cog,
    bot: Bot,
    cpu: Cpu,
    network: Network,
    sigma: Sigma,
    atom: Atom,
    home: House,
} as const satisfies Record<AppIconName, unknown>;

/** An app's icon from the registry's name for it. */
export function AppIcon({ name, ...props }: { name: AppIconName } & LucideProps) {
    const Icon = ICONS[name];
    return <Icon aria-hidden="true" {...props} />;
}
