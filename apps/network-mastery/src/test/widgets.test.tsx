import { SHARED_LANGUAGE_EXPLICIT_KEY, SHARED_LANGUAGE_KEY } from "@mastery/i18n/createI18n";
import { loadCatalogs } from "@mastery/i18n/testing";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState, type ReactNode } from "react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import { HostPanel } from "~/components/net/HostPanel";
import { newConsole, Terminal } from "~/components/net/Terminal";
import { TopologyDiagram } from "~/components/net/TopologyDiagram";
import { RichText } from "~/components/RichText";
import { SANDBOXES } from "~/content/sandboxes";
import { LanguageProvider } from "~/contexts/LanguageContext";
import type { Language } from "~/lib/languages";
import { parseIp } from "~/lib/net/ip";
import type { Network } from "~/lib/net/network";
import { buildNetwork, pc, router } from "~/lib/net/scenario";
import { catalogs } from "~/locales";

import { CODES, ownDigits, plain, shown, ui } from "./speak";

beforeAll(() => loadCatalogs(catalogs));
afterEach(cleanup);

function show(language: Language, node: ReactNode) {
    localStorage.setItem(SHARED_LANGUAGE_KEY, language);
    localStorage.setItem(SHARED_LANGUAGE_EXPLICIT_KEY, "1");
    return render(<LanguageProvider>{node}</LanguageProvider>);
}

const network = () => buildNetwork({ topology: { devices: [router("R1", 0, 0), pc("PC1", 40, 0)], links: [] } });

function Console({ of }: { of: Network }) {
    const [state] = useState(() => newConsole(of, "R1"));
    return <Terminal network={of} console={state} onRan={() => {}} />;
}

describe.each(CODES)("the console in %s", language => {
    const input = () => screen.getByRole("log").querySelector("input")!;
    const enter = (line: string) => {
        fireEvent.change(input(), { target: { value: line } });
        fireEvent.keyDown(input(), { key: "Enter" });
    };
    const log = () => screen.getByRole("log").textContent ?? "";

    it("prints English device output and takes the digits of the keyboard", () => {
        const net = network();
        show(language, <Console of={net} />);
        for (const line of ["enable", "configure terminal", "interface g0/0", "ip address 192.168.1.1 255.255.255.0"])
            enter(ownDigits(line, language));
        expect(log()).toContain("R1(config-if)#ip address 192.168.1.1 255.255.255.0");
        expect(net.config("R1").interfaces["GigabitEthernet0/0"]?.ip?.address).toBe(parseIp("192.168.1.1"));
        expect(screen.getByRole("log")).toHaveAttribute("dir", "ltr");
    });

    it("opens the help on ? and on ؟, from a keyboard and from a touch keyboard", () => {
        show(language, <Console of={network()} />);
        for (const sign of ["?", "؟"]) {
            const before = log();
            fireEvent.keyDown(input(), { key: sign });
            expect(log().split("enable").length, sign).toBeGreaterThan(before.split("enable").length);
            // A touch keyboard sends no key name, only the new text.
            const middle = log();
            fireEvent.change(input(), { target: { value: "en" } });
            fireEvent.change(input(), { target: { value: `en${sign}` } });
            expect(log().split("enable").length, sign).toBeGreaterThan(middle.split("enable").length);
            expect(input().value, sign).toBe("en");
            fireEvent.change(input(), { target: { value: "" } });
        }
    });

    it("leaves configuration mode on Ctrl+Z, whatever letter the key writes", () => {
        show(language, <Console of={network()} />);
        for (const key of [
            { key: "z", code: "KeyZ" },
            { key: "z", code: "KeyY" },
            { key: "ظ", code: "KeyZ" },
        ]) {
            for (const line of ["enable", "configure terminal"]) enter(line);
            expect(input().closest("label")).toHaveTextContent("R1(config)#");
            fireEvent.keyDown(input(), { ...key, ctrlKey: true });
            expect(input().closest("label"), key.key).toHaveTextContent("R1#");
        }
    });
});

describe.each(CODES)("a host's settings in %s", language => {
    const field = (id: string) => document.getElementById(`PC1-${id}`) as HTMLInputElement;
    const type = (id: string, value: string) => fireEvent.change(field(id), { target: { value } });
    const status = () => plain(screen.getByRole("status").textContent ?? "");
    const say = (key: Parameters<typeof ui>[0], values?: Record<string, string>) => plain(ui(key, language, values));
    const apply = () => fireEvent.click(screen.getByRole("button", { name: ui("host.apply", language) }));

    it("take the digits and signs of the keyboard and say in one sentence what is set", () => {
        const net = network();
        show(language, <HostPanel network={net} device="PC1" onApplied={() => {}} />);
        fireEvent.click(screen.getByRole("radio", { name: ui("host.static", language) }));
        type("ip", ownDigits("192.168.1.10", language).replace(/\./g, language === "fa" ? "٫" : ","));
        type("mask", ownDigits("/24", language));
        type("gw", ownDigits("192.168.1.1", language));
        type("dns", "");
        apply();
        expect(net.host("PC1").ip).toBe(parseIp("192.168.1.10"));
        expect(net.host("PC1").gateway).toBe(parseIp("192.168.1.1"));
        expect(field("mask").value).toBe("255.255.255.0");
        expect(status()).toContain("192.168.1.10/24");
        expect(status()).toBe(say("host.saved", { ip: "192.168.1.10/24" }));
        type("ip", "192.168.1.400");
        apply();
        expect(status()).toBe(say("host.badIp"));
    });
});

describe.each(CODES)("a diagram in %s", language => {
    it("names every device and what it stands for", () => {
        for (const sandbox of SANDBOXES) {
            const net = buildNetwork(sandbox.network);
            show(language, <TopologyDiagram network={net} />);
            const words = document.querySelector("svg")!.textContent ?? "";
            for (const device of net.topology.devices) {
                expect(words).toContain(net.name(device.id));
                if (device.label === undefined) continue;
                expect(words, device.id).toContain(
                    typeof device.label === "string" ? device.label : shown(device.label, language),
                );
            }
            cleanup();
        }
    });
});

describe("a rich text", () => {
    const html = () => document.querySelector("[data-testid=text] > span")!;
    const text = (language: Language, words: string) =>
        show(
            language,
            <p data-testid="text">
                <RichText text={words} />
            </p>,
        );

    it("keeps technical words of a Persian sentence left to right", () => {
        text("fa", "پیشوند /26 با `show ip route` و **۶۲** میزبان.");
        expect([...html().querySelectorAll("bdi")].map(island => [island.dir, island.textContent])).toEqual([
            ["ltr", "/26"],
        ]);
        expect(html().querySelector("code")).toHaveTextContent("show ip route");
        expect(html().querySelector("strong")).toHaveTextContent("۶۲");
        expect(html()).toHaveTextContent("پیشوند /26 با show ip route و ۶۲ میزبان.");
    });

    it("keeps a word whole when only its first letter is bold", () => {
        text("fa", "حرف **C**onnected یعنی وصل.");
        expect(html().querySelector("bdi")).toHaveTextContent("Connected");
        expect(html().querySelector("bdi strong")).toHaveTextContent("C");
    });

    it("shows a text without Persian letters left to right as a whole", () => {
        text("fa", "10.0.0.0 – 10.255.255.255");
        expect(html()).toHaveAttribute("dir", "ltr");
    });

    it("adds nothing in a language written left to right", () => {
        text("de", "Der Präfix /26 und `ping`");
        expect(html().innerHTML).toMatch(/^Der Präfix \/26 und <code/);
        expect(html()).not.toHaveAttribute("dir");
    });
});
