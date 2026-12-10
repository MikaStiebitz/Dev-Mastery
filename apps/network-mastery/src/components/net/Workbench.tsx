"use client";

import { useRef, useState } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { isHostKind } from "~/lib/net/model";
import type { Network } from "~/lib/net/network";

import { HostPanel } from "./HostPanel";
import { newConsole, Terminal, type ConsoleState } from "./Terminal";
import { DeviceGlyph, TopologyDiagram } from "./TopologyDiagram";

/**
 * The network on the desk: the diagram on top, a tab per device, and that device's console
 * (PCs also get their address settings). The console of every device keeps its screen while you
 * switch tabs. `onChange` fires after every command so the page can re-check goals.
 */
export function Workbench({
    network,
    version,
    onChange,
    focus,
}: {
    network: Network;
    version: number;
    onChange: () => void;
    focus?: string;
}) {
    const { t } = useI18n();
    const devices = network.topology.devices.filter(device => device.kind !== "cloud");
    const [selected, setSelected] = useState(focus ?? devices[0]?.id ?? "");
    const [interacted, setInteracted] = useState(false);
    const consoles = useRef<{ network: Network; map: Map<string, ConsoleState> } | null>(null);
    if (consoles.current?.network !== network) consoles.current = { network, map: new Map() };

    const consoleOf = (device: string) => {
        const map = consoles.current!.map;
        let state = map.get(device);
        if (!state) {
            const kind = network.spec(device).kind;
            state = newConsole(network, device, isHostKind(kind) ? t("term.greetHost", { device: network.name(device) }) : t("term.greet", { device: network.name(device) }));
            map.set(device, state);
        }
        return state;
    };

    const current = devices.some(device => device.id === selected) ? selected : (devices[0]?.id ?? "");
    const kind = current ? network.spec(current).kind : "pc";

    const pick = (device: string) => {
        setSelected(device);
        setInteracted(true);
    };

    return (
        <div className="grid gap-4">
            <div className="gm-inset p-2 sm:p-3">
                <TopologyDiagram network={network} version={version} selected={current} onSelect={pick} />
                <p className="text-gm-ink-dim px-2 pb-1 text-xs">{t("topo.legend")}</p>
            </div>
            <div role="tablist" aria-label={t("bench.devices")} className="flex flex-wrap gap-2">
                {devices.map(device => (
                    <button
                        key={device.id}
                        type="button"
                        role="tab"
                        aria-selected={device.id === current}
                        onClick={() => pick(device.id)}
                        className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-2 px-3.5 text-sm font-bold transition-colors ${
                            device.id === current
                                ? "border-gm-cyan bg-gm-deep text-gm-ink"
                                : "border-gm-line text-gm-ink-soft hover:border-gm-grape-hi hover:text-gm-ink"
                        }`}>
                        <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" aria-hidden="true">
                            <DeviceGlyph kind={device.kind} />
                        </svg>
                        <span className="font-[family-name:var(--font-code)]">{network.name(device.id)}</span>
                    </button>
                ))}
            </div>
            {current && (
                <div role="tabpanel" className="grid gap-3" key={current}>
                    {isHostKind(kind) && <HostPanel network={network} device={current} onApplied={onChange} />}
                    <Terminal network={network} console={consoleOf(current)} onRan={onChange} autoFocus={interacted} />
                </div>
            )}
        </div>
    );
}
