"use client";

import { useI18n } from "~/contexts/LanguageContext";

import { Address, LEGAL_UPDATED_DE, LEGAL_UPDATED_EN, LegalShell, Mail, OPERATOR, Phone } from "./LegalShell";

/** devmastery.org/impressum: the legal notice for every Dev Mastery app (§ 5 DDG). */
export function ImprintPage() {
    const { language } = useI18n();
    if (language !== "de") {
        return (
            <LegalShell
                title="Legal notice"
                updated={LEGAL_UPDATED_EN}
                note="A translation of the German Impressum; the German text is the binding one.">
                <h2>Information according to § 5 DDG</h2>
                <Address language="en" />
                <h3>Contact</h3>
                <p>
                    Email: <Mail />
                    <br />
                    Phone: <Phone />
                </p>
                <p>This notice covers devmastery.org with every app under it, gitmastery.me and sqlmastery.app.</p>
                <h3>Responsible for the content according to § 18 (2) MStV</h3>
                <p>
                    {OPERATOR.name} ({OPERATOR.business}), address as above.
                </p>

                <h2>Consumer dispute resolution</h2>
                <p>
                    We are neither willing nor obliged to take part in dispute resolution before a consumer arbitration
                    board.
                </p>

                <h2>Liability for content</h2>
                <p>
                    We write the content of these apps with care, but cannot guarantee that it is correct, complete and
                    up to date. As a service provider we are responsible for our own content under the general laws (§ 7
                    (1) DDG). We are not obliged to monitor third-party information that is transmitted or stored, or to
                    look for circumstances that point to illegal activity (§§ 8 to 10 DDG). Obligations to remove or
                    block information under the general laws remain unaffected; we act as soon as we learn of a specific
                    infringement.
                </p>

                <h2>Liability for links</h2>
                <p>
                    The apps link to websites of third parties whose content we do not control. Their providers are
                    responsible for it. We checked the linked pages when we linked them; if we learn of an infringement
                    we remove the link.
                </p>

                <h2>Copyright and source code</h2>
                <p>
                    The texts, levels and graphics of Dev Mastery are protected by copyright. The source code is
                    published on GitHub under the licence in the repository; it is source-available, not open source.
                    Anything beyond that licence needs written permission.
                </p>

                <h2>Names and certificates</h2>
                <p>
                    Product and brand names such as Git, Python, Rust or SQLite belong to their owners. Dev Mastery is
                    not affiliated with them. The certificates in the apps confirm that a course in Dev Mastery was
                    completed; they are not a certification recognised by a state or a vendor.
                </p>
            </LegalShell>
        );
    }

    return (
        <LegalShell title="Impressum" updated={LEGAL_UPDATED_DE}>
            <h2>Angaben gemäß § 5 DDG</h2>
            <Address language="de" />
            <h3>Kontakt</h3>
            <p>
                E-Mail: <Mail />
                <br />
                Telefon: <Phone />
            </p>
            <p>
                Dieses Impressum gilt für devmastery.org mit allen Apps darunter, für gitmastery.me und sqlmastery.app.
            </p>
            <h3>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h3>
            <p>
                {OPERATOR.name} ({OPERATOR.business}), Anschrift wie oben.
            </p>

            <h2>Verbraucherstreitbeilegung</h2>
            <p>
                Wir sind nicht bereit oder verpflichtet, an Streitbeilegungsverfahren vor einer
                Verbraucherschlichtungsstelle teilzunehmen.
            </p>

            <h2>Haftung für Inhalte</h2>
            <p>
                Die Inhalte dieser Apps erstellen wir mit Sorgfalt. Für Richtigkeit, Vollständigkeit und Aktualität
                können wir jedoch keine Gewähr übernehmen. Als Diensteanbieter sind wir für eigene Inhalte nach den
                allgemeinen Gesetzen verantwortlich (§ 7 Abs. 1 DDG). Nach §§ 8 bis 10 DDG sind wir nicht verpflichtet,
                übermittelte oder gespeicherte fremde Informationen zu überwachen oder nach Umständen zu forschen, die
                auf eine rechtswidrige Tätigkeit hinweisen. Verpflichtungen zur Entfernung oder Sperrung von
                Informationen nach den allgemeinen Gesetzen bleiben unberührt. Sobald wir von einer konkreten
                Rechtsverletzung erfahren, entfernen wir den Inhalt.
            </p>

            <h2>Haftung für Links</h2>
            <p>
                Die Apps verlinken auf Webseiten Dritter, auf deren Inhalte wir keinen Einfluss haben. Für diese Inhalte
                ist der jeweilige Anbieter verantwortlich. Die verlinkten Seiten wurden beim Verlinken auf mögliche
                Rechtsverstöße geprüft. Erfahren wir von einer Rechtsverletzung, entfernen wir den Link.
            </p>

            <h2>Urheberrecht und Quellcode</h2>
            <p>
                Texte, Level und Grafiken von Dev Mastery sind urheberrechtlich geschützt. Der Quellcode liegt unter der
                Lizenz im Repository auf GitHub. Er ist quelloffen einsehbar, aber keine Open-Source-Software. Jede
                Nutzung über diese Lizenz hinaus braucht eine schriftliche Zustimmung.
            </p>

            <h2>Namen und Zertifikate</h2>
            <p>
                Produkt- und Markennamen wie Git, Python, Rust oder SQLite gehören ihren Inhabern. Dev Mastery steht in
                keiner Verbindung zu ihnen. Die Zertifikate in den Apps bestätigen den Abschluss eines Kurses in Dev
                Mastery. Sie sind keine staatlich oder von einem Hersteller anerkannte Zertifizierung.
            </p>
        </LegalShell>
    );
}
