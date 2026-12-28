"use client";

import { useI18n } from "~/contexts/LanguageContext";

import { Address, LEGAL_UPDATED_DE, LEGAL_UPDATED_EN, LegalShell, Mail, OPERATOR, Phone } from "./LegalShell";

/**
 * devmastery.org/pro/bedingungen: what a Pro purchase is, and the withdrawal notice. Sold with Stripe
 * Managed Payments: Sold through Link, LLC collects the payment as merchant of record, but its terms
 * say it is NOT the seller of record ("User, as Seller"). Mikkon Studios is the buyer's contract
 * partner, so the statutory right of withdrawal is ours to explain and to honour (§§ 355, 356a BGB),
 * and the Widerrufsbelehrung below follows the statutory sample (Anlage 1 zu Art. 246a EGBGB): keep
 * its wording (the thank-you mail repeats it: CONTRACT in worker/src/mail.ts). No waiver for digital
 * content is collected at checkout, so buyers keep all 14 days.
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
                Du kaufst Pro bei uns: Verkäufer ist {OPERATOR.business}. Bezahlt wird über Stripe Managed Payments. Die
                Sold through Link, LLC („Link“), ein Unternehmen der Stripe-Gruppe, wickelt den Kauf als Merchant of
                Record in unserem Auftrag ab: Sie zieht den Preis ein, führt die Umsatzsteuer ab, schickt den Beleg und
                hilft bei Fragen zur Zahlung. Dafür gelten zusätzlich die Bedingungen von Stripe und Link, die du im
                Bezahlvorgang siehst. Auf dem Kontoauszug steht die Buchung als „LINK.COM*“ mit unserem Namen. Der Preis
                steht auf der <a href="/pro/">Pro-Seite</a> und enthält die Umsatzsteuer. Es ist kein Abo: Es fällt nur
                der eine Betrag an.
            </p>

            <h2>3. Was Pro enthält</h2>
            <ul>
                <li>
                    die als Pro markierten Kurse, Level und Prüfungen in den Apps unter devmastery.org (Umfang siehe
                    unten),
                </li>
                <li>den KI-Tutor in allen Apps, mit einem Tageskontingent an Fragen (siehe unten),</li>
                <li>die Agenten-Presets und den Bündel-Generator in Agentic Mastery,</li>
                <li>die Pro-Skins für alle Apps,</li>
                <li>öffentliche Seiten für deine Zertifikate, zum Verschicken oder für LinkedIn,</li>
                <li>ein eigenes öffentliches Profil mit deinen Links,</li>
                <li>ein Supporter-Abzeichen an deinem Konto,</li>
                <li>kleine Extras in Git Mastery und SQL Mastery (zum Beispiel Looks und Befehle).</li>
            </ul>
            <p>
                <strong>Käufe ab dem 1. Januar 2027:</strong> Enthalten sind alle Pro-Kurse, die es beim Kauf gibt, samt
                späteren Updates dieser Kurse. Neue Pro-Kurse, die danach dazukommen, können extra kosten oder Teil
                eines Abos sein.
            </p>
            <p>
                <strong>Käufe vor dem 1. Januar 2027:</strong> Auch alle Pro-Kurse, die später dazukommen, sind ohne
                Aufpreis enthalten.
            </p>
            <p>
                Preis und Modell (zum Beispiel Einmalkauf oder Abo) können wir für künftige Käufe ändern. An dem, was du
                schon gekauft hast, ändert das nichts: Aus deinem Einmalkauf wird kein Abo. Inhalte können wir
                überarbeiten, verbessern oder ersetzen, solange Pro als Ganzes gleichwertig bleibt.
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
                Ihr Ton trägt ein maschinenlesbares Wasserzeichen, das ihn als KI-erzeugt kennzeichnet. Für sie gelten
                zusätzlich die Nutzungsbeschränkungen ihrer <a href="/voice/v1/licenses/MODEL-LICENSE.txt">Lizenz</a>{" "}
                (Anhang A): Du darfst sie zum Beispiel nicht nutzen, um Gesetze zu brechen, anderen zu schaden oder
                jemanden darüber zu täuschen, dass eine Maschine spricht.
            </p>

            <p>
                Was du auf deinem Profil oder in der Hall of Fame veröffentlichst, verantwortest du selbst. Nicht
                erlaubt sind rechtswidrige, beleidigende oder irreführende Inhalte, Werbung für Dritte, Links auf
                Schadsoftware oder Betrug und das Auftreten als eine andere Person. Solche Inhalte können wir offline
                nehmen; auf deinem Profil steht dann ein Hinweis, und du kannst uns unter <Mail /> widersprechen. Melden
                kann sie jeder an dieselbe Adresse.
            </p>

            <h2>4. Konto, Dauer und Nutzung</h2>
            <p>
                Pro gehört zu dem Konto, mit dem du kaufst, und gilt auf jedem Gerät, auf dem du angemeldet bist. Es ist
                nicht übertragbar. Pro gilt ohne zeitliche Begrenzung, solange Dev Mastery betrieben wird. Sollten wir
                Dev Mastery einstellen, kündigen wir das mindestens drei Monate vorher auf dieser Seite und, wenn du
                eine E-Mail-Adresse hinterlegt hast, per E-Mail an.
            </p>
            <p>
                Pro ist für dich persönlich, gib deinen Zugang nicht an andere weiter. Kurse, Aufgaben, Musterlösungen,
                Prüfungen, Texte und Bilder darfst du zum eigenen Lernen nutzen, aber nicht weitergeben, veröffentlichen
                oder verkaufen, auch nicht verändert und auch nicht kostenlos. Deine Zertifikate, deine eigenen Lösungen
                und die Teilen-Karten aus den Apps darfst du natürlich zeigen und teilen. Was das Gesetz ohnehin
                erlaubt, bleibt erlaubt.
            </p>
            <p>
                Löschst du dein Konto, endet auch Pro. Die Kaufbelege bewahren wir aus Steuergründen auf, siehe{" "}
                <a href="/datenschutz/">Datenschutz</a>.
            </p>

            <h2>5. Widerruf und Erstattung</h2>
            <h3>Widerrufsbelehrung</h3>
            <p>
                <strong>Widerrufsrecht.</strong> Sie haben das Recht, binnen vierzehn Tagen ohne Angabe von Gründen
                diesen Vertrag zu widerrufen. Die Widerrufsfrist beträgt vierzehn Tage ab dem Tag des
                Vertragsabschlusses. Um Ihr Widerrufsrecht auszuüben, müssen Sie uns ({OPERATOR.business}, Inhaber{" "}
                {OPERATOR.name}, {OPERATOR.street}, {OPERATOR.city}, Telefon <Phone />, E-Mail <Mail />) mittels einer
                eindeutigen Erklärung (z. B. ein mit der Post versandter Brief oder E-Mail) über Ihren Entschluss,
                diesen Vertrag zu widerrufen, informieren. Sie können dafür das unten stehende Muster-Widerrufsformular
                verwenden, das jedoch nicht vorgeschrieben ist. Sie können Ihr Widerrufsrecht auch online unter{" "}
                <a href="/widerruf/">devmastery.org/widerruf</a> ausüben. Wenn Sie diese Online-Funktion nutzen, so
                übermitteln wir Ihnen unverzüglich auf einem dauerhaften Datenträger (z. B. durch eine E-Mail) eine
                Eingangsbestätigung mit Informationen zu dem Inhalt der Widerrufserklärung sowie dem Datum und der
                Uhrzeit ihres Eingangs. Zur Wahrung der Widerrufsfrist reicht es aus, dass Sie die Mitteilung über die
                Ausübung des Widerrufsrechts vor Ablauf der Widerrufsfrist absenden.
            </p>
            <p>
                <strong>Folgen des Widerrufs.</strong> Wenn Sie diesen Vertrag widerrufen, haben wir Ihnen alle
                Zahlungen, die wir von Ihnen erhalten haben, unverzüglich und spätestens binnen vierzehn Tagen ab dem
                Tag zurückzuzahlen, an dem die Mitteilung über Ihren Widerruf dieses Vertrags bei uns eingegangen ist.
                Für diese Rückzahlung verwenden wir dasselbe Zahlungsmittel, das Sie bei der ursprünglichen Transaktion
                eingesetzt haben, es sei denn, mit Ihnen wurde ausdrücklich etwas anderes vereinbart; in keinem Fall
                werden Ihnen wegen dieser Rückzahlung Entgelte berechnet.
            </p>
            <h3>Muster-Widerrufsformular</h3>
            <p>
                (Wenn Sie den Vertrag widerrufen wollen, dann füllen Sie bitte dieses Formular aus und senden Sie es
                zurück.)
            </p>
            <ul>
                <li>
                    An {OPERATOR.business}, {OPERATOR.street}, {OPERATOR.city}, E-Mail <Mail />
                </li>
                <li>
                    Hiermit widerrufe(n) ich/wir (*) den von mir/uns (*) abgeschlossenen Vertrag über den Kauf der
                    folgenden Waren (*)/die Erbringung der folgenden Dienstleistung (*)
                </li>
                <li>Bestellt am (*)/erhalten am (*)</li>
                <li>Name des/der Verbraucher(s)</li>
                <li>Anschrift des/der Verbraucher(s)</li>
                <li>Unterschrift des/der Verbraucher(s) (nur bei Mitteilung auf Papier)</li>
                <li>Datum</li>
            </ul>
            <p>(*) Unzutreffendes streichen.</p>
            <h3>Zusätzlich</h3>
            <p>
                Du kannst dich auch an den Support von Link wenden (link.com). Mit einer vollen Erstattung oder einer
                Rückbuchung endet Pro am Konto.
            </p>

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
                You buy Pro from us: {OPERATOR.business} is the seller. Payment is handled by Stripe Managed Payments.
                Sold through Link, LLC (“Link”), a company of the Stripe group, processes the purchase on our behalf as
                merchant of record: it collects the price, remits the VAT, sends the receipt and helps with questions
                about the payment. The terms of Stripe and Link, shown in the checkout, apply to that as well. On your
                bank statement the charge appears as “LINK.COM*” followed by our name. The price is on the{" "}
                <a href="/pro/">Pro page</a> and includes VAT. It is not a subscription: you pay the one amount only.
            </p>

            <h2>3. What Pro includes</h2>
            <ul>
                <li>
                    the courses, levels and exams marked Pro in the apps under devmastery.org (for the scope see below),
                </li>
                <li>the AI tutor in every app, with a daily allowance of questions (see below),</li>
                <li>the agent presets and the bundle generator in Agentic Mastery,</li>
                <li>the Pro skins for every app,</li>
                <li>public pages for your certificates, to send around or add to LinkedIn,</li>
                <li>a public profile of your own with your links,</li>
                <li>a supporter badge on your account,</li>
                <li>small extras in Git Mastery and SQL Mastery (such as looks and commands).</li>
            </ul>
            <p>
                <strong>Purchases from 1 January 2027:</strong> included are all Pro courses that exist when you buy,
                with later updates to those courses. New Pro courses added after that may cost extra or be part of a
                subscription.
            </p>
            <p>
                <strong>Purchases before 1 January 2027:</strong> all Pro courses added later are included at no extra
                cost as well.
            </p>
            <p>
                We may change the price and the model (one-time purchase or subscription, for example) for future
                purchases. It changes nothing about what you have already bought: your one-time purchase does not turn
                into a subscription. We may revise, improve or replace content as long as Pro as a whole stays of equal
                value.
            </p>
            <p>
                The AI tutor answers up to 30 questions per day and at most 300 per calendar month and account. The
                monthly limit does not apply to Pro bought before 1 January 2027. A practice round counts as three
                questions, your own code as two. It is a learning aid: a language model's answers can be wrong. We may
                adjust the allowance and the model behind it, and on some days the tutor may pause under heavy load.
            </p>
            <p>
                The tutor's natural voice is an AI voice (the Supertonic 3 model) that runs on your computer. It needs a
                reasonably fast computer and does not speak every language of the apps. Its audio carries a
                machine-readable watermark saying that it was generated by AI. The use restrictions of its{" "}
                <a href="/voice/v1/licenses/MODEL-LICENSE.txt">licence</a> (Attachment A) apply to it as well: you may
                not use it to break the law, to harm others or to deceive anyone about a machine speaking, for example.
            </p>

            <p>
                You are responsible for what you publish on your profile or in the Hall of Fame. Unlawful, insulting or
                misleading content, advertising for third parties, links to malware or fraud and posing as someone else
                are not allowed. We may take such content offline; your profile then says so, and you can object at{" "}
                <Mail />. Anyone can report it to the same address.
            </p>

            <h2>4. Account, duration and use</h2>
            <p>
                Pro belongs to the account you buy it with and works on every device where you are signed in. It cannot
                be transferred. Pro has no time limit and lasts as long as Dev Mastery runs. Should we shut Dev Mastery
                down, we announce it at least three months ahead on this page and, if you added an email address, by
                email.
            </p>
            <p>
                Pro is for you personally; do not pass your access on to others. You may use courses, exercises, model
                solutions, exams, texts and images for your own learning, but you may not pass them on, publish or sell
                them, not changed and not for free either. You are of course welcome to show and share your
                certificates, your own solutions and the share cards from the apps. Whatever the law allows anyway stays
                allowed.
            </p>
            <p>
                Deleting your account ends Pro too. We keep the purchase records for tax reasons, see{" "}
                <a href="/datenschutz/">privacy</a>.
            </p>

            <h2>5. Withdrawal and refunds</h2>
            <h3>Right of withdrawal</h3>
            <p>
                You have the right to withdraw from this contract within fourteen days without giving a reason. The
                period ends fourteen days after the day the contract was concluded. To withdraw, tell us with a clear
                statement, for example by letter or email:
            </p>
            <Address language="en" />
            <p>
                Phone: <Phone />, email: <Mail />
            </p>
            <p>
                You can also withdraw online at <a href="/widerruf/">devmastery.org/widerruf</a>. If you do, we send you
                a confirmation right away, by email, with what you declared and the date and time we received it. It is
                enough to send your statement before the period ends.
            </p>
            <h3>What happens then</h3>
            <p>
                We refund everything you paid us, without undue delay and at the latest within fourteen days of
                receiving your withdrawal, with the same means of payment you used, unless we expressly agree otherwise,
                and without any fee.
            </p>
            <h3>Model withdrawal form</h3>
            <p>(Complete and return this form only if you wish to withdraw from the contract.)</p>
            <ul>
                <li>
                    To {OPERATOR.business}, {OPERATOR.street}, {OPERATOR.city}, email <Mail />
                </li>
                <li>
                    I/We (*) hereby give notice that I/We (*) withdraw from my/our (*) contract of sale of the following
                    goods (*)/for the provision of the following service (*)
                </li>
                <li>Ordered on (*)/received on (*)</li>
                <li>Name of consumer(s)</li>
                <li>Address of consumer(s)</li>
                <li>Signature of consumer(s) (only if this form is notified on paper)</li>
                <li>Date</li>
            </ul>
            <p>(*) Delete as appropriate.</p>
            <p>
                You can also contact Link's support (link.com). A full refund or a chargeback ends Pro on the account.
            </p>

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
