import { expect, it } from "vitest";

import { codeParts, codeText } from "~/lib/code";

it("copies code without the marks around the values in its comments", () => {
    const comment = { en: "5 V supply", de: "5-V-Versorgung", fa: "منبع 5 V" };
    const parts = codeParts("read(); // 5 V supply\n", [comment], "fa");
    expect(parts[1]!.text).toBe("منبع \u20665 V\u2069");
    expect(codeText(parts)).toBe("read(); // منبع 5 V\n");
});
