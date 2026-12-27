"use client";

import { useI18n } from "~/contexts/LanguageContext";

import { LEGAL_UPDATED_DE, LEGAL_UPDATED_EN, LegalShell, Mail, OPERATOR } from "./LegalShell";

/**
 * devmastery.org/pro/bedingungen: what a Pro purchase is. Written for Stripe Managed Payments, where
 * Stripe sells to the buyer (merchant of record) and Dev Mastery provides Pro. If the Worker is
 * switched to plain Stripe (STRIPE_MANAGED_PAYMENTS=false), these terms need a full withdrawal
 * notice and a consent step before checkout; see docs/pricing.md.
 */
export function ProTermsPage() {
    const { language } = useI18n();
    return language === "de" ? <TermsDe /> : <TermsEn />;
}

function TermsDe() {
    return (
        <LegalShell title="Bedingungen für Dev Mastery Pro" updated={LEGAL_UPDATED_DE}>
            <h2>1. Worum es geht</h2>
            <p>
                Dev Mastery Pro ist ein einmaliger Kauf für dein Dev-Mastery-Konto. Angeboten wird Pro von{" "}
                {OPERATOR.business} (Inhaber: {OPERATOR.name}), siehe <a href="/impressum/">Impressum</a>. Die Apps
                selbst bleiben ohne Pro nutzbar: SQL Mastery komplett, Git Mastery und die anderen Apps bis auf die als
                Pro markierten Kurse und Lektionen.
            </p>

            <h2>2. Kauf und Bezahlung</h2>
            <p>
                Bezahlt wird über Stripe Managed Payments. Im Bezahlvorgang tritt Link, ein Dienst von Stripe, als
                Verkäufer auf, berechnet den Preis einschließlich Umsatzsteuer, stellt den Beleg aus und informiert dich
                dort über Widerrufs- und Erstattungsrechte. Dafür gelten zusätzlich die Bedingungen von Stripe und Link,
                die du im Bezahlvorgang siehst. Auf dem Kontoauszug steht die Buchung als „LINK.COM*“ mit unserem Namen.
                Der Preis steht auf der <a href="/pro/">Pro-Seite</a> und enthält die Umsatzsteuer. Es ist kein Abo: Es
                fällt nur der eine Betrag an.
            </p>

            <h2>3. Was Pro enthält</h2>
            <ul>
                <li>die als Pro markierten Kurse, Level und Prüfungen in den Apps unter devmastery.org,</li>
                <li>den KI-Tutor in allen Apps, mit einem Tageskontingent an Fragen (siehe unten),</li>
                <li>die Agenten-Presets und den Bündel-Generator in Agentic Mastery,</li>
                <li>die Pro-Skins für alle Apps,</li>
                <li>öffentliche Seiten für deine Zertifikate, zum Verschicken oder für LinkedIn,</li>
                <li>ein Supporter-Abzeichen an deinem Konto,</li>
                <li>kleine Extras in Git Mastery und SQL Mastery (zum Beispiel Looks und Befehle).</li>
            </ul>
            <p>
                Neue Pro-Kurse, die später dazukommen, sind ohne Aufpreis enthalten. Inhalte können wir überarbeiten,
                verbessern oder ersetzen, solange Pro als Ganzes gleichwertig bleibt.
            </p>
            <p>
                Der KI-Tutor beantwortet bis zu 30 Fragen pro Tag und höchstens 300 pro Kalendermonat und Konto. Wer Pro
                vor dem 1. Januar 2027 gekauft hat, für den gilt das Monatslimit nicht. Eine Übungsrunde zählt als drei
                Fragen, eigener Code als zwei. Er ist eine Lernhilfe: Antworten eines Sprachmodells können falsch sein.
                Das Kontingent und das Modell dahinter können wir anpassen, und an einzelnen Tagen kann der Tutor wegen
                hoher Last pausieren.
            </p>
            <p>
                Die natürliche Stimme des Tutors ist eine KI-Stimme (Modell Supertonic 3), die auf deinem Computer
                läuft. Sie braucht einen Computer mit ausreichender Leistung und spricht nicht jede Sprache der Apps.
                Für sie gelten zusätzlich die Nutzungsbeschränkungen ihrer{" "}
                <a href="/voice/v1/licenses/MODEL-LICENSE.txt">Lizenz</a> (Anhang A): Du darfst sie zum Beispiel nicht
                nutzen, um Gesetze zu brechen, anderen zu schaden oder jemanden darüber zu täuschen, dass eine Maschine
                spricht.
            </p>

            <h2>4. Konto und Dauer</h2>
            <p>
                Pro gehört zu dem Konto, mit dem du kaufst, und gilt auf jedem Gerät, auf dem du angemeldet bist. Es ist
                nicht übertragbar. Pro gilt ohne zeitliche Begrenzung, solange Dev Mastery betrieben wird. Sollten wir
                Dev Mastery einstellen, kündigen wir das mindestens drei Monate vorher auf dieser Seite und, wenn du
                eine E-Mail-Adresse hinterlegt hast, per E-Mail an.
            </p>
            <p>
                Löschst du dein Konto, endet auch Pro. Die Kaufbelege bewahren wir aus Steuergründen auf, siehe{" "}
                <a href="/datenschutz/">Datenschutz</a>.
            </p>

            <h2>5. Widerruf und Erstattung</h2>
            <p>
                Dein gesetzliches Widerrufsrecht und wann es bei digitalen Inhalten erlischt, erklärt dir Link im
                Bezahlvorgang und auf dem Beleg. Unabhängig davon: Passt Pro nicht für dich, schreib uns innerhalb von
                14 Tagen nach dem Kauf an <Mail />, und du bekommst den vollen Preis zurück, ohne Begründung. Du kannst
                dich auch an den Support von Link wenden (link.com).
            </p>
            <p>Mit einer vollen Erstattung oder einer Rückbuchung endet Pro am Konto.</p>

            <h2>6. Minderjährige</h2>
            <p>
                Kaufen dürfen Volljährige. Bist du jünger als 18, frag bitte vorher deine Eltern oder
                Erziehungsberechtigten. Sie müssen dem Kauf zustimmen.
            </p>

            <h2>7. Verfügbarkeit</h2>
            <p>
                Wir halten die Apps so gut es geht erreichbar, können aber keine ununterbrochene Verfügbarkeit
                versprechen, etwa bei Wartung oder Störungen bei unseren Dienstleistern. Gesetzliche Rechte bei Mängeln
                bleiben unberührt.
            </p>

            <h2>8. Kontakt</h2>
            <p>
                Fragen zu Pro, zu einem Kauf oder einer Erstattung: <Mail /> ({OPERATOR.business}).
            </p>
        </LegalShell>
    );
}

function TermsEn() {
    return (
        <LegalShell
            title="Dev Mastery Pro terms"
            updated={LEGAL_UPDATED_EN}
            note="A translation of the German terms; the German text is the binding one.">
            <h2>1. What this is about</h2>
            <p>
                Dev Mastery Pro is a one-time purchase for your Dev Mastery account. Pro is offered by{" "}
                {OPERATOR.business} ( owner: {OPERATOR.name}), see the <a href="/impressum/">legal notice</a>. The apps
                stay usable without Pro: SQL Mastery completely, Git Mastery and the other apps except for the courses
                and lessons marked Pro.
            </p>

            <h2>2. Buying and paying</h2>
            <p>
                Payment is handled by Stripe Managed Payments. In the checkout, Link, a Stripe service, acts as the
                seller, charges the price including VAT, issues the receipt and tells you there about your rights of
                withdrawal and refunds. The terms of Stripe and Link, shown in the checkout, apply to that as well. On
                your bank statement the charge appears as “LINK.COM*” followed by our name. The price is on the{" "}
                <a href="/pro/">Pro page</a> and includes VAT. It is not a subscription: you pay the one amount only.
            </p>

            <h2>3. What Pro includes</h2>
            <ul>
                <li>the courses, levels and exams marked Pro in the apps under devmastery.org,</li>
                <li>the AI tutor in every app, with a daily allowance of questions (see below),</li>
                <li>the agent presets and the bundle generator in Agentic Mastery,</li>
                <li>the Pro skins for every app,</li>
                <li>public pages for your certificates, to send around or add to LinkedIn,</li>
                <li>a supporter badge on your account,</li>
                <li>small extras in Git Mastery and SQL Mastery (such as looks and commands).</li>
            </ul>
            <p>
                New Pro courses added later are included at no extra cost. We may revise, improve or replace content as
                long as Pro as a whole stays of equal value.
            </p>
            <p>
                The AI tutor answers up to 30 questions per day and at most 300 per calendar month and account. The
                monthly limit does not apply to Pro bought before 1 January 2027. A practice round counts as three
                questions, your own code as two. It is a learning aid: a language model's answers can be wrong. We may
                adjust the allowance and the model behind it, and on some days the tutor may pause under heavy load.
            </p>
            <p>
                The tutor's natural voice is an AI voice (the Supertonic 3 model) that runs on your computer. It needs a
                reasonably fast computer and does not speak every language of the apps. The use restrictions of its{" "}
                <a href="/voice/v1/licenses/MODEL-LICENSE.txt">licence</a> (Attachment A) apply to it as well: you may
                not use it to break the law, to harm others or to deceive anyone about a machine speaking, for example.
            </p>

            <h2>4. Account and duration</h2>
            <p>
                Pro belongs to the account you buy it with and works on every device where you are signed in. It cannot
                be transferred. Pro has no time limit and lasts as long as Dev Mastery runs. Should we shut Dev Mastery
                down, we announce it at least three months ahead on this page and, if you added an email address, by
                email.
            </p>
            <p>
                Deleting your account ends Pro too. We keep the purchase records for tax reasons, see{" "}
                <a href="/datenschutz/">privacy</a>.
            </p>

            <h2>5. Withdrawal and refunds</h2>
            <p>
                Link explains your statutory right of withdrawal, and when it ends for digital content, in the checkout
                and on the receipt. Apart from that: if Pro is not right for you, write to <Mail /> within 14 days of
                the purchase and you get the full price back, no reason needed. You can also contact Link's support
                (link.com).
            </p>
            <p>A full refund or a chargeback ends Pro on the account.</p>

            <h2>6. Minors</h2>
            <p>
                Adults may buy Pro. If you are under 18, please ask your parents or guardians first; they have to agree
                to the purchase.
            </p>

            <h2>7. Availability</h2>
            <p>
                We keep the apps available as well as we can, but cannot promise uninterrupted service, for example
                during maintenance or outages at our providers. Statutory rights in case of defects remain unaffected.
            </p>

            <h2>8. Contact</h2>
            <p>
                Questions about Pro, a purchase or a refund: <Mail /> ({OPERATOR.business}).
            </p>
        </LegalShell>
    );
}
