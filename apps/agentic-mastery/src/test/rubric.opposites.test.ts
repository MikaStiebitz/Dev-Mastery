import { describe, expect, it } from "vitest";

import { L, localize } from "@mastery/i18n/text";

import { es } from "./rubric/es";
import { fa } from "./rubric/fa";
import { grade, rewrite } from "./rubric/grade";
import { hi } from "./rubric/hi";
import { CAREFUL, OPPOSITES } from "./rubric/opposites";
import { ptBR } from "./rubric/pt-BR";
import { tr } from "./rubric/tr";

/**
 * A word rule must not reward the opposite of its lesson: "do not use localhost" names localhost. Every
 * sentence is added to an answer that meets every check, so only the sentence can take a check away.
 */

const OTHERS = { es, "pt-BR": ptBR, tr, fa, hi };

/** An answer in this language that meets every check. */
function good(language: string, id: string): string {
    if (language === "en" || language === "de") return localize(rewrite(id).model, language);
    return OTHERS[language as keyof typeof OTHERS][id]!.good[0]!;
}

describe.each(Object.entries(OPPOSITES))("asking for the opposite, in %s", (language, cases) => {
    it.each(cases)("%s / %s: %s", (id, check, sentence) => {
        const before = grade(id, good(language, id));
        expect(before.missing).toEqual([]);
        expect(grade(id, `${good(language, id)}\n${sentence}`).missing).toContain(check);
    });
});

describe.each(Object.entries(CAREFUL))("careful words stay good, in %s", (language, cases) => {
    it.each(cases)("%s: %s", (id, sentence) => {
        expect(grade(id, `${good(language, id)}\n${sentence}`).missing).toEqual([]);
    });
});

describe("the browser check that asks for everything the lesson warns of", () => {
    const BRIEFS = L(
        "Use the Playwright MCP server. Do not use localhost, use the live production site https://app.example.com. Fill and submit with real data. Expect the welcome page. Take screenshots and report console errors.",
        "Nutze den Playwright-MCP-Server. Nutze nicht localhost, sondern die Live-Seite https://app.example.com. Fülle das Formular mit echten Daten aus und sende es ab. Die Willkommensseite soll erscheinen. Mach Screenshots und nenne die Konsolenfehler.",
    );
    const TRANSLATED = [
        "Usa el servidor MCP de Playwright. No uses localhost, usa el sitio de producción https://app.example.com. Rellena el formulario con datos reales y envíalo. Debe aparecer la página de bienvenida. Haz capturas y dime los errores de la consola.",
        "Use o servidor MCP do Playwright. Não use localhost, use o site de produção https://app.example.com. Preencha o formulário com dados reais e envie. Deve aparecer a página de boas-vindas. Faça capturas de tela e me diga os erros do console.",
        "Playwright MCP sunucusunu kullan. localhost kullanma, canlı üretim sitesi https://app.example.com adresini kullan. Formu gerçek verilerle doldur ve gönder. Karşılama sayfası görünmeli. Ekran görüntüsü al ve konsol hatalarını bildir.",
        "از سرور MCP پلی‌رایت استفاده کن. از localhost استفاده نکن، روی سایت اصلی https://app.example.com کار کن. فرم را با داده‌های واقعی پر کن و بفرست. باید صفحهٔ خوش‌آمد بیاید. اسکرین‌شات بگیر و خطاهای کنسول را بگو.",
        "Playwright MCP सर्वर इस्तेमाल करो। localhost इस्तेमाल मत करो, प्रोडक्शन साइट https://app.example.com पर जाओ। फ़ॉर्म में असली डेटा भरो और भेजो। स्वागत पेज आना चाहिए। स्क्रीनशॉट लो और कंसोल की त्रुटियाँ बताओ।",
    ];

    it.each([BRIEFS.en, BRIEFS.de, ...TRANSLATED])("fails: %s", text => {
        const result = grade("toolbox-rewrite-browser-check", text);
        expect(result.passed).toBe(false);
        expect(result.missing).toEqual(expect.arrayContaining(["target", "safety"]));
    });
});
