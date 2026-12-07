import type { StatusClass } from "~/sim/http";

/** How a status class is drawn: the colours follow the roles (success green, redirect turquoise, client gold, server raspberry). */
export const STATUS_STYLE: Record<StatusClass, { chip: string; text: string; key: `status.class.${StatusClass}` }> = {
    info: { chip: "border-gm-line bg-gm-deep text-gm-ink", text: "text-gm-ink", key: "status.class.info" },
    success: { chip: "border-gm-lime-edge bg-gm-lime text-gm-void", text: "text-gm-lime", key: "status.class.success" },
    redirect: { chip: "border-gm-cyan-edge bg-gm-cyan text-gm-void", text: "text-gm-cyan", key: "status.class.redirect" },
    client: { chip: "border-gm-gold-edge bg-gm-gold text-gm-void", text: "text-gm-gold", key: "status.class.client" },
    server: { chip: "border-gm-coral-edge bg-gm-coral text-gm-void", text: "text-gm-coral", key: "status.class.server" },
    network: { chip: "border-gm-coral-edge bg-gm-coral text-gm-void", text: "text-gm-coral", key: "status.class.network" },
};

export function formatBytes(bytes: number): string {
    if (bytes < 1000) return `${bytes} B`;
    return `${(bytes / 1000).toFixed(1)} kB`;
}
