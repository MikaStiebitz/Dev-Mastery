import { describe, expect, it } from "vitest";

import { passwordChangedMail, proThanksMail, resetMail, verificationMail } from "../src/mail";

describe("mails name the operator", () => {
    const mails = [
        verificationMail("de", "ada", "https://devmastery.org/x", 48),
        resetMail("en", "ada", "https://devmastery.org/x", 1),
        passwordChangedMail("de", "ada"),
        proThanksMail("en", "ada", "https://devmastery.org/"),
    ];

    it("puts Mikkon Studios and the legal notice in the text and the HTML of every mail", () => {
        for (const mail of mails) {
            for (const body of [mail.text, mail.html]) {
                expect(body).toContain("Mikkon Studios");
                expect(body).toContain("https://devmastery.org/impressum/");
            }
        }
    });

    it("says the receipt comes from Link, not from Dev Mastery", () => {
        expect(mails[3]!.text).toContain("Link");
    });
});
