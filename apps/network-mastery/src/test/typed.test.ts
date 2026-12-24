// @vitest-environment node
import { describe, expect, it } from "vitest";

import { l } from "~/content/l";
import type { VlsmExercise } from "~/content/types";
import { technicalRuns } from "~/lib/bidi";
import { binaryCorrect, checkVlsm, fillCorrect, subnetFieldCorrect } from "~/lib/exercises";
import { subnetFacts } from "~/lib/net/ip";
import { isHelpSign, typedAddress, typedText } from "~/lib/net/typed";

describe("typed signs from other keyboards", () => {
    it("reads Persian, Arabic and Hindi digits", () => {
        expect(typedText("ping ۱۹۲.۱۶۸.۱.۱")).toBe("ping 192.168.1.1");
        expect(typedText("ping ١٩٢.١٦٨.١.١")).toBe("ping 192.168.1.1");
        expect(typedText("vlan १०")).toBe("vlan 10");
    });

    it("reads the comma, the full stop and the slash of other layouts", () => {
        expect(typedText("switchport trunk allowed vlan 10،20")).toBe("switchport trunk allowed vlan 10,20");
        expect(typedText("10۔0।0．1")).toBe("10.0.0.1");
        expect(typedText("interface g0⁄0")).toBe("interface g0/0");
    });

    it("drops the invisible direction marks a copied address brings along", () => {
        expect(typedAddress("\u2066\u200e192.168.1.1\u2069")).toBe("192.168.1.1");
    });

    it("reads a comma as a dot in an address only", () => {
        expect(typedAddress(" 192,168,1,0 ")).toBe("192.168.1.0");
        expect(typedAddress("۱۹۲٫۱۶۸٫۱٫۰")).toBe("192.168.1.0");
        expect(typedText("vlan 10,20")).toBe("vlan 10,20");
    });

    it("leaves what a Latin keyboard types alone", () => {
        for (const line of [
            "show ip route",
            " ip address 10.0.0.1 255.255.255.0",
            "ip nat inside source list 1 pool P1",
            "fe80::1/64",
        ])
            expect(typedText(line)).toBe(line);
    });

    it("knows the question mark of both writing directions", () => {
        expect(isHelpSign("?")).toBe(true);
        expect(isHelpSign("؟")).toBe(true);
        expect(isHelpSign("Shift")).toBe(false);
        expect(isHelpSign("")).toBe(false);
    });
});

describe("answers from other keyboards", () => {
    const round = { ip: 0xc0a80149, prefix: 26, facts: subnetFacts(0xc0a80149, 26) };

    it("counts in the subnetting drills", () => {
        for (const typed of ["۱۹۲.۱۶۸.۱.۶۴", "۱۹۲٫۱۶۸٫۱٫۶۴", "१९२.१६८.१.६४", "192,168,1,64"])
            expect(subnetFieldCorrect("network", round, typed), typed).toBe(true);
        for (const typed of ["/۲۶", "۲۶", "/२६", "∕26", "26"])
            expect(subnetFieldCorrect("prefix", round, typed), typed).toBe(true);
        for (const typed of ["۶۲", "६२", "62"]) expect(subnetFieldCorrect("hosts", round, typed), typed).toBe(true);
        expect(subnetFieldCorrect("mask", round, "۲۵۵.۲۵۵.۲۵۵.۱۹۲")).toBe(true);
        expect(subnetFieldCorrect("network", round, "۱۹۲.۱۶۸.۱.۶۵")).toBe(false);
        expect(subnetFieldCorrect("prefix", round, "/۲۷")).toBe(false);
    });

    it("counts in the binary drills", () => {
        for (const typed of ["۱۱۰۰۰۰۰۰", "११०० ००००", "1100 0000"])
            expect(binaryCorrect({ value: 192, ask: "to-binary" }, typed), typed).toBe(true);
        for (const typed of ["۱۹۲", "१९२"])
            expect(binaryCorrect({ value: 192, ask: "to-decimal" }, typed), typed).toBe(true);
        expect(binaryCorrect({ value: 192, ask: "to-binary" }, "۱۱۰۰۰۰۰۱")).toBe(false);
    });

    it("counts in a gap, with the separators of the language", () => {
        for (const typed of ["۶۵۵۳۶", "۶۵٬۵۳۶", "۶۵،۵۳۶", "६५,५३६", "65.536", "65 536"])
            expect(fillCorrect("number", "65536", typed), typed).toBe(true);
        expect(fillCorrect("number", "2.5", "۲٫۵")).toBe(true);
        expect(fillCorrect("ip", "10.0.0.1", "۱۰٫۰٫۰٫۱")).toBe(true);
        expect(fillCorrect("cidr", "10.0.0.0/8", "۱۰.۰.۰.۰/۸")).toBe(true);
        expect(fillCorrect("ip", "10.0.0.1", "۱۰.۰.۰.۲")).toBe(false);
    });

    it("counts in a word typed on a Turkish keyboard", () => {
        for (const typed of ["DISCOVER", "DİSCOVER", "dıscover"])
            expect(fillCorrect("text", "discover", typed), typed).toBe(true);
    });

    it("counts in an address plan", () => {
        const name = l("Office", "Büro");
        const exercise: VlsmExercise = {
            kind: "vlsm",
            scenario: name,
            block: "192.168.1.0/24",
            needs: [
                { id: "a", name, hosts: 100 },
                { id: "b", name, hosts: 50 },
            ],
            explain: name,
        };
        const problems = (a: string, b: string) => checkVlsm(exercise, { a, b }).map(verdict => verdict.problem);
        expect(problems("۱۹۲.۱۶۸.۱.۰/۲۵", "۱۹۲٫۱۶۸٫۱٫۱۲۸/۲۶")).toEqual([undefined, undefined]);
        expect(problems("१९२.१६८.१.०/२५", "192,168,1,192∕27")).toEqual([undefined, "too-small"]);
    });
});

describe("technical words in a Persian sentence", () => {
    /** The pieces that stand in a left-to-right island. */
    const islands = (text: string) => {
        const runs = technicalRuns(text);
        expect(runs.map(run => run.text).join("")).toBe(text);
        return runs.filter(run => run.technical).map(run => run.text);
    };

    it("stand in one piece, without the marks of the sentence", () => {
        expect(islands("پیشوند /26 شصت و دو میزبان دارد.")).toEqual(["/26"]);
        expect(islands("بعد از R1(config)# بنویس.")).toEqual(["R1(config)#"]);
        expect(islands("از 10.0.0.0 – 10.255.255.255 استفاده کن.")).toEqual(["10.0.0.0 – 10.255.255.255"]);
        expect(islands("نشانی (192.168.1.1)، ماسک 255.255.255.0؟")).toEqual(["192.168.1.1", "255.255.255.0"]);
        expect(islands("پیشوند fe80:: محلی است.")).toEqual(["fe80::"]);
    });

    it("stay together where the catalog marks a calculation", () => {
        expect(islands("یعنی \u20662 · 3 = 6\u2069 است.")).toEqual(["\u20662 · 3 = 6\u2069"]);
        expect(islands("اگر \u2066> 3\u2069 باشد، /26 بنویس.")).toEqual(["\u2066> 3\u2069", "/26"]);
    });

    it("are not found in a sentence without any", () => {
        expect(islands("سوییچ قاب را می‌فرستد.")).toEqual([]);
    });
});
