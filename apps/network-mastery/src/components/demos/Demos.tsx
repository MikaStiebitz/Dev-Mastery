"use client";

import { L, same } from "@mastery/i18n/text";
import { RotateCcw } from "lucide-react";
import { useMemo, useState, type ComponentType } from "react";

import { BinaryBits } from "~/components/demos/BinaryBits";
import { Workbench } from "~/components/net/Workbench";
import { RichText } from "~/components/RichText";
import { CLI_DEMO } from "~/content/sandboxes";
import type { DemoId, Localized } from "~/content/types";
import { useI18n } from "~/contexts/LanguageContext";
import { addressClass, formatIp, isPrivate, parseIp, parseMask, maskToPrefix, subnetFacts, toBinaryOctet } from "~/lib/net/ip";
import { buildNetwork } from "~/lib/net/scenario";
import { typedAddress } from "~/lib/net/typed";

/* ── Subnet calculator ───────────────────────────────────────────────────────────────────────── */

function readAddress(text: string): { ip: number; prefix: number } | null {
    const parts = typedAddress(text).split(/\s*\/\s*|\s+/);
    const ip = parseIp(parts[0] ?? "");
    if (ip === null) return null;
    const rest = parts[1] ?? "";
    if (/^\d{1,2}$/.test(rest) && Number(rest) <= 32) return { ip, prefix: Number(rest) };
    const mask = parseMask(rest);
    const prefix = mask === null ? null : maskToPrefix(mask);
    return prefix === null ? null : { ip, prefix };
}

export function SubnetCalculator() {
    const { t, language } = useI18n();
    const [text, setText] = useState("192.168.10.77/26");
    const parsed = readAddress(text);
    const facts = parsed ? subnetFacts(parsed.ip, parsed.prefix) : null;

    const rows: [string, string][] = facts
        ? [
              [t("subnet.network"), `${formatIp(facts.network)}/${facts.prefix}`],
              [t("subnet.mask"), formatIp(facts.mask)],
              [t("subnet.wildcard"), formatIp(facts.wildcard)],
              [t("subnet.first"), formatIp(facts.first)],
              [t("subnet.last"), formatIp(facts.last)],
              [t("subnet.broadcast"), formatIp(facts.broadcast)],
              [t("subnet.hosts"), facts.hosts.toLocaleString(language, { numberingSystem: "latn" })],
              [t("calc.kind"), `${t("calc.class", { cls: addressClass(parsed!.ip) })} · ${isPrivate(parsed!.ip) ? t("calc.private") : t("calc.public")}`],
          ]
        : [];

    return (
        <div className="grid gap-4">
            <label className="grid gap-1">
                <span className="text-gm-ink-soft text-sm font-semibold">{t("calc.input")}</span>
                <input
                    value={text}
                    onChange={event => setText(event.target.value)}
                    spellCheck={false}
                    autoComplete="off"
                    // No "decimal": the number pad of an iPhone has no slash
                    inputMode="text"
                    aria-invalid={!facts || undefined}
                    className={`gm-field font-[family-name:var(--font-code)] text-lg ${facts ? "" : "!border-gm-coral"}`}
                />
                {!facts && (
                    <span className="text-gm-coral text-sm">
                        <RichText text={t("calc.invalid")} />
                    </span>
                )}
            </label>
            {facts && parsed && (
                <>
                    <dl className="grid gap-x-6 sm:grid-cols-2">
                        {rows.map(([label, value]) => (
                            <div key={label} className="border-gm-line flex items-baseline justify-between gap-3 border-b border-dashed py-1.5">
                                <dt className="text-gm-ink-soft text-sm">{label}</dt>
                                <dd className="text-gm-ink font-[family-name:var(--font-code)] text-sm font-bold">{value}</dd>
                            </div>
                        ))}
                    </dl>
                    <div dir="ltr" className="gm-scroll overflow-x-auto font-[family-name:var(--font-code)] text-[0.82rem] leading-relaxed">
                        {[
                            [t("drill.address"), parsed.ip],
                            [t("drill.mask"), facts.mask],
                        ].map(([label, value]) => (
                            <p key={label as string} className="flex flex-col items-start whitespace-nowrap sm:flex-row sm:gap-3">
                                <span dir="auto" className="text-gm-ink-dim shrink-0 sm:min-w-24">
                                    {label}
                                </span>
                                <span>
                                    {[0, 1, 2, 3]
                                        .map(octet => toBinaryOctet(((value as number) >>> (24 - octet * 8)) & 255))
                                        .join("")
                                        .split("")
                                        .map((bit, position) => (
                                            <span key={position} className={position < parsed.prefix ? "text-gm-cyan" : "text-gm-ink-dim"}>
                                                {bit}
                                                {position % 8 === 7 && position < 31 ? "." : ""}
                                            </span>
                                        ))}
                                </span>
                            </p>
                        ))}
                        <p dir="auto" className="text-gm-ink-dim mt-1 text-xs">
                            {t("calc.bitsLegend", { prefix: String(parsed.prefix), host: String(32 - parsed.prefix) })}
                        </p>
                    </div>
                </>
            )}
        </div>
    );
}

/* ── Binary ──────────────────────────────────────────────────────────────────────────────────── */

function BinaryDemo() {
    const [value, setValue] = useState(192);
    return <BinaryBits value={value} onChange={setValue} />;
}

/* ── OSI model ───────────────────────────────────────────────────────────────────────────────── */

interface Layer {
    n: number;
    name: Localized;
    tcpip: Localized;
    pdu: Localized;
    examples: Localized;
    devices: Localized;
    job: Localized;
}

/** The four layers of the TCP/IP model. */
const TCPIP = {
    application: L("Application", "Anwendung", "layer of the OSI and TCP/IP model"),
    transport: L("Transport", "Transport", "layer of the OSI and TCP/IP model"),
    internet: L("Internet", "Internet", "layer of the TCP/IP model"),
    link: L("Link", "Netzzugang", "lowest layer of the TCP/IP model"),
};

const LAYERS: readonly Layer[] = [
    {
        n: 7,
        name: TCPIP.application,
        tcpip: TCPIP.application,
        pdu: { en: "Data", de: "Daten" },
        examples: same("HTTP, DNS, DHCP, SSH, SMTP"),
        devices: { en: "Hosts, servers, proxies", de: "Hosts, Server, Proxys" },
        job: { en: "The protocols programs speak: a browser asking for a page, a PC asking for an address.", de: "Die Protokolle, die Programme sprechen: ein Browser will eine Seite, ein PC will eine Adresse." },
    },
    {
        n: 6,
        name: L("Presentation", "Darstellung", "layer of the OSI model"),
        tcpip: TCPIP.application,
        pdu: { en: "Data", de: "Daten" },
        examples: same("TLS, UTF-8, JPEG"),
        devices: { en: "Hosts", de: "Hosts" },
        job: { en: "Formats and encryption: how the bytes are encoded so both sides read the same thing.", de: "Formate und Verschlüsselung: wie die Bytes kodiert sind, damit beide Seiten dasselbe lesen." },
    },
    {
        n: 5,
        name: L("Session", "Sitzung", "layer of the OSI model"),
        tcpip: TCPIP.application,
        pdu: { en: "Data", de: "Daten" },
        examples: L("RPC, sockets", "RPC, Sockets"),
        devices: { en: "Hosts", de: "Hosts" },
        job: { en: "Opening, keeping and closing a conversation. In TCP/IP this lives inside the application.", de: "Ein Gespräch öffnen, halten und schließen. Bei TCP/IP steckt das in der Anwendung." },
    },
    {
        n: 4,
        name: TCPIP.transport,
        tcpip: TCPIP.transport,
        pdu: { en: "Segment (TCP) / datagram (UDP)", de: "Segment (TCP) / Datagramm (UDP)" },
        examples: L("TCP, UDP, ports 22, 53, 80, 443", "TCP, UDP, Ports 22, 53, 80, 443"),
        devices: { en: "Hosts, firewalls", de: "Hosts, Firewalls" },
        job: { en: "Ports pick the program on the host; TCP adds order and retransmission, UDP keeps it light.", de: "Ports wählen das Programm auf dem Host; TCP sorgt für Reihenfolge und Wiederholung, UDP bleibt schlank." },
    },
    {
        n: 3,
        name: L("Network", "Vermittlung", "layer of the OSI model"),
        tcpip: TCPIP.internet,
        pdu: L("Packet", "Paket", "data unit of layer 3"),
        examples: same("IPv4, IPv6, ICMP, OSPF"),
        devices: { en: "Routers, layer-3 switches", de: "Router, Layer-3-Switches" },
        job: { en: "Logical addresses and routing: getting a packet from one network to another.", de: "Logische Adressen und Routing: ein Paket von einem Netz ins andere bringen." },
    },
    {
        n: 2,
        name: L("Data link", "Sicherung", "layer of the OSI model"),
        tcpip: TCPIP.link,
        pdu: L("Frame", "Frame (Rahmen)", "data unit of layer 2"),
        examples: same("Ethernet, 802.1Q, Wi-Fi (802.11), ARP"),
        devices: { en: "Switches, access points, NICs", de: "Switches, Access Points, Netzwerkkarten" },
        job: { en: "MAC addresses and frames on one local segment; switches forward by MAC.", de: "MAC-Adressen und Frames im lokalen Segment; Switches leiten nach MAC weiter." },
    },
    {
        n: 1,
        name: L("Physical", "Bitübertragung", "layer of the OSI model"),
        tcpip: TCPIP.link,
        pdu: { en: "Bits", de: "Bits" },
        examples: L("Copper (RJ45), fibre, radio", "Kupfer (RJ45), Glasfaser, Funk"),
        devices: { en: "Cables, hubs, transceivers", de: "Kabel, Hubs, Transceiver" },
        job: { en: "Signals on a medium: voltage, light or radio waves that carry the ones and zeros.", de: "Signale auf einem Medium: Spannung, Licht oder Funk, die Einsen und Nullen tragen." },
    },
];

function OsiDemo() {
    const { t, pick, language } = useI18n();
    const [open, setOpen] = useState(3);
    const layer = LAYERS.find(item => item.n === open)!;
    return (
        <div className="grid gap-4 md:grid-cols-[minmax(0,15rem)_1fr]">
            <ol className="grid gap-1.5" aria-label={t("osi.layers")}>
                {LAYERS.map(item => (
                    <li key={item.n}>
                        <button
                            type="button"
                            aria-pressed={item.n === open}
                            onClick={() => setOpen(item.n)}
                            className={`flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-[0.8rem] border-2 px-3 text-start text-sm font-bold transition-colors ${
                                item.n === open ? "border-gm-cyan bg-gm-deep text-gm-ink" : "border-gm-line bg-gm-night text-gm-ink-soft hover:border-gm-grape-hi"
                            }`}>
                            <span className="text-gm-cyan w-5 font-[family-name:var(--font-code)]">{item.n.toLocaleString(language)}</span>
                            {pick(item.name)}
                        </button>
                    </li>
                ))}
            </ol>
            <div className="gm-inset grid content-start gap-3 p-4" aria-live="polite">
                <p className="font-display text-gm-ink text-lg">
                    {t("osi.layer", { n: layer.n })}: {pick(layer.name)}
                </p>
                <p className="text-gm-ink-soft leading-relaxed">{pick(layer.job)}</p>
                <dl className="grid gap-2 text-sm">
                    {[
                        [t("osi.tcpip"), pick(layer.tcpip)],
                        [t("osi.pdu"), pick(layer.pdu)],
                        [t("osi.examples"), pick(layer.examples)],
                        [t("osi.devices"), pick(layer.devices)],
                    ].map(([label, value]) => (
                        <div key={label} className="grid gap-0.5 sm:grid-cols-[9rem_1fr]">
                            <dt className="text-gm-ink-dim font-semibold">{label}</dt>
                            <dd className="text-gm-ink">
                                <RichText text={value!} />
                            </dd>
                        </div>
                    ))}
                </dl>
            </div>
        </div>
    );
}

/* ── Console sandbox ─────────────────────────────────────────────────────────────────────────── */

function CliDemo() {
    const { t } = useI18n();
    const [run, setRun] = useState(0);
    const network = useMemo(() => buildNetwork(CLI_DEMO), [run]);
    const [version, setVersion] = useState(0);
    return (
        <div className="grid gap-3">
            <Workbench key={run} network={network} version={version} onChange={() => setVersion(value => value + 1)} />
            <button
                type="button"
                onClick={() => {
                    setRun(value => value + 1);
                    setVersion(0);
                }}
                className="btn-arcade btn-arcade-night btn-arcade-sm justify-self-start">
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                {t("lab.reset")}
            </button>
        </div>
    );
}

export const DEMOS: Record<DemoId, ComponentType> = {
    "subnet-calc": SubnetCalculator,
    binary: BinaryDemo,
    osi: OsiDemo,
    cli: CliDemo,
};

/** A live widget inside a lesson, framed with "Try it" and an optional caption. */
export function Demo({ demo, caption }: { demo: DemoId; caption?: Localized }) {
    const { t, pick } = useI18n();
    const Widget = DEMOS[demo];
    return (
        <figure className="border-gm-grape-edge bg-gm-night grid gap-3 rounded-[1rem] border-2 p-4 sm:p-5">
            <p className="text-gm-grape-hi text-xs font-bold tracking-wider uppercase">{t("demo.tryIt")}</p>
            <Widget />
            {caption && (
                <figcaption className="text-gm-ink-dim text-sm leading-snug">
                    <RichText text={pick(caption)} />
                </figcaption>
            )}
        </figure>
    );
}
