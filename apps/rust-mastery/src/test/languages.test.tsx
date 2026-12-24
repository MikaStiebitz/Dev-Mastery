import { localize, L, registerCatalog, textId } from "@mastery/i18n/text";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { CodeBlock } from "~/components/code/CodeBlock";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { program } from "~/content/build";
import { codeText } from "~/content/codeText";
import { programText } from "~/content/program";
import { isolateCode, rightToLeftComment } from "~/lib/bidi";
import { CERTIFICATE_ISSUER, certificateSvg, type CertificateText } from "~/lib/certificate";

afterEach(cleanup);

describe("a program with comments in it", () => {
    const example = program`
fn main() {
    let t = s; // ${L("moved: `s` is gone", "verschoben: `s` ist weg")}
    print!("\n"); // ${L("a new line", "eine neue Zeile")}
}`;

    it("puts the words of the language into fixed code", () => {
        expect(programText(example, "en")).toBe(
            'fn main() {\n    let t = s; // moved: `s` is gone\n    print!("\\n"); // a new line\n}',
        );
        expect(programText(example, "de")).toContain("// verschoben: `s` ist weg\n");
        expect(programText("fn main() {}", "de")).toBe("fn main() {}");
    });

    it("cannot be broken by a translation with a line break in it", () => {
        registerCatalog("tr", { ui: {}, text: { [textId("a new line")]: "yeni\nsatır" } });
        expect(programText(example, "tr")).toContain("// yeni satır\n}");
    });
});

describe("right-to-left text around code", () => {
    it("finds the words of a Persian comment, after the slashes and an error code", () => {
        expect(rightToLeftComment("// منتقل شد")).toEqual({ code: "// ", words: "منتقل شد" });
        expect(rightToLeftComment('// println!("{s}"); // error[E0382]: منتقل شد')).toEqual({
            code: '// println!("{s}"); // error[E0382]: ',
            words: "منتقل شد",
        });
        expect(rightToLeftComment("// moved")).toBeNull();
    });

    it("shows those words from the right, and the code from the left", () => {
        render(
            <LanguageProvider>
                <CodeBlock code="let t = s; // منتقل شد" label="Code" />
            </LanguageProvider>,
        );
        expect(screen.getByText("منتقل شد")).toHaveAttribute("dir", "rtl");
        expect(screen.getByRole("group", { name: "Code" })).toHaveAttribute("dir", "ltr");
    });

    it("keeps code in its own order only where the sentence runs the other way", () => {
        expect(isolateCode("No: `a` was moved", "es")).toBe("No: `a` was moved");
        expect(isolateCode("خیر: `a.clone()` لازم است", "fa")).toBe("خیر: \u2066`a.clone()`\u2069 لازم است");
        expect(localize(codeText("v.get(10)"), "pt-BR")).toBe("v.get(10)");
        expect(localize(codeText("v.get(10)"), "fa")).toBe("\u2066v.get(10)\u2069");
    });
});

describe("the certificate's image", () => {
    const text: CertificateText = {
        title: "Certificate of Completion",
        awarded: "is awarded to",
        name: "Ada Lovelace",
        forCompleting: "for completing the course",
        course: "Rust basics",
        detail: "24 of 24 stars",
        date: "December 24, 2026",
        id: "RM-BEG-0ABC12",
        footer: `Issued by ${CERTIFICATE_ISSUER}`,
        language: "en",
    };
    const sizeOf = (svg: string, line: string) => Number(new RegExp(`font-size="(\\d+)"[^>]*>${line}<`).exec(svg)?.[1]);

    it("reads in the direction of its language", () => {
        expect(certificateSvg(text)).toContain('direction="ltr"');
        const persian = certificateSvg({ ...text, language: "fa" });
        expect(persian).toContain('lang="fa"');
        expect(persian).not.toContain('direction="ltr"');
    });

    it("sets a line smaller that would run into the frame, and no other", () => {
        const long = "Maximiliane Alexandrina von und zu Habsburg-Lothringen";
        expect(sizeOf(certificateSvg(text), text.name)).toBe(112);
        expect(sizeOf(certificateSvg(text), text.course)).toBe(92);
        expect(sizeOf(certificateSvg({ ...text, name: long }), long)).toBeLessThan(70);
    });
});
