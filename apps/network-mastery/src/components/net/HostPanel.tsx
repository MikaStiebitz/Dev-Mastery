"use client";

import { useState } from "react";

import { RichText } from "~/components/RichText";
import { useI18n } from "~/contexts/LanguageContext";
import { formatIp, maskToPrefix, parseIp, parseMask, prefixToMask } from "~/lib/net/ip";
import type { Network } from "~/lib/net/network";
import { analyze } from "~/lib/net/sim";
import { typedAddress } from "~/lib/net/typed";

/**
 * A PC's network settings, like the adapter dialog of a desktop OS: automatic (DHCP) or by hand
 * with address, mask, gateway and DNS server. Applying writes them to the simulated host.
 */
export function HostPanel({ network, device, onApplied }: { network: Network; device: string; onApplied: () => void }) {
    const { t } = useI18n();
    const host = network.host(device);
    const [dhcp, setDhcp] = useState(host.dhcp);
    const [ip, setIp] = useState(host.ip !== undefined ? formatIp(host.ip) : "");
    const [mask, setMask] = useState(host.mask !== undefined ? formatIp(host.mask) : "");
    const [gateway, setGateway] = useState(host.gateway !== undefined ? formatIp(host.gateway) : "");
    const [dns, setDns] = useState(host.dns !== undefined ? formatIp(host.dns) : "");
    const [error, setError] = useState("");
    const [saved, setSaved] = useState(false);

    const current = analyze(network).hostAddresses.get(device);
    const shown = current && `${formatIp(current.ip)}/${maskToPrefix(current.mask)}`;

    const apply = () => {
        setSaved(false);
        if (dhcp) {
            host.dhcp = true;
            network.touch();
            setError("");
            setSaved(true);
            onApplied();
            return;
        }
        const address = parseIp(typedAddress(ip));
        const typedMask = typedAddress(mask);
        const prefix = typedMask.replace(/^\//, "");
        const netmask = /^\d{1,2}$/.test(prefix) && Number(prefix) <= 32 ? prefixToMask(Number(prefix)) : parseMask(typedMask);
        const gw = gateway.trim() ? parseIp(typedAddress(gateway)) : undefined;
        const server = dns.trim() ? parseIp(typedAddress(dns)) : undefined;
        if (address === null) return setError(t("host.badIp"));
        if (netmask === null || maskToPrefix(netmask) === null) return setError(t("host.badMask"));
        if (gw === null) return setError(t("host.badGateway"));
        if (server === null) return setError(t("host.badDns"));
        host.dhcp = false;
        host.ip = address;
        host.mask = netmask;
        host.gateway = gw;
        host.dns = server;
        network.touch();
        setMask(formatIp(netmask));
        setError("");
        setSaved(true);
        onApplied();
    };

    const field = (id: string, label: string, value: string, set: (value: string) => void, placeholder: string) => (
        <label className="grid gap-1 text-sm">
            <span className="text-gm-ink-soft font-semibold">{label}</span>
            <input
                id={`${device}-${id}`}
                value={value}
                onChange={event => {
                    set(event.target.value);
                    setSaved(false);
                }}
                disabled={dhcp}
                placeholder={placeholder}
                inputMode="decimal"
                autoComplete="off"
                spellCheck={false}
                className="gm-field font-[family-name:var(--font-code)] disabled:opacity-45"
            />
        </label>
    );

    return (
        <form
            className="gm-inset grid gap-3 p-4"
            onSubmit={event => {
                event.preventDefault();
                apply();
            }}>
            <fieldset className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <legend className="text-gm-ink mb-2 font-bold">{t("host.title", { device: network.name(device) })}</legend>
                {[true, false].map(option => (
                    <label key={String(option)} className="text-gm-ink inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold">
                        <input
                            type="radio"
                            name={`${device}-mode`}
                            checked={dhcp === option}
                            onChange={() => {
                                setDhcp(option);
                                setSaved(false);
                            }}
                            className="accent-gm-cyan h-4 w-4"
                        />
                        {option ? t("host.dhcp") : t("host.static")}
                    </label>
                ))}
            </fieldset>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {field("ip", t("host.ip"), ip, setIp, "192.168.1.10")}
                {field("mask", t("host.mask"), mask, setMask, "255.255.255.0")}
                {field("gw", t("host.gateway"), gateway, setGateway, "192.168.1.1")}
                {field("dns", t("host.dns"), dns, setDns, "8.8.8.8")}
            </div>
            <div className="flex flex-wrap items-center gap-3">
                <button type="submit" className="btn-arcade btn-arcade-cyan btn-arcade-sm">
                    {t("host.apply")}
                </button>
                <p className="text-sm" role="status">
                    {error ? (
                        <span className="text-gm-coral font-semibold">
                            <RichText text={error} />
                        </span>
                    ) : saved ? (
                        <span className="text-gm-lime font-semibold">
                            <RichText text={shown ? t("host.saved", { ip: shown }) : t("host.savedNone")} />
                        </span>
                    ) : shown ? (
                        <span className="text-gm-ink-dim">
                            <RichText text={t(current.source === "apipa" ? "host.nowApipa" : "host.now", { ip: shown })} />
                        </span>
                    ) : (
                        <span className="text-gm-ink-dim">{t("host.none")}</span>
                    )}
                </p>
            </div>
        </form>
    );
}
