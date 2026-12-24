import { describe, expect, it } from "vitest";

import { isSupporterCode, SUPPORTER_PUBLIC_KEY as WORKER_KEY } from "../../../worker/src/supporterCode";
import { encodeSupporterCode, verifySupporterCode } from "../src/code";
import { SUPPORTER_PUBLIC_KEY } from "../src/publicKey";

/** The Worker checks supporter codes with its own copy; a code must mean the same in both places. */
describe("supporter codes in the apps and on the Worker", () => {
    it("are checked against the same key", () => {
        expect(WORKER_KEY).toBe(SUPPORTER_PUBLIC_KEY);
    });

    it("get the same answer", async () => {
        const forged = encodeSupporterCode({ v: 1, n: "Ada" }, new Uint8Array(64));
        for (const code of [forged, "", "GM1.a.b", "not a code"]) {
            expect(await isSupporterCode(code), code).toBe((await verifySupporterCode(code)).ok);
        }
    });
});
