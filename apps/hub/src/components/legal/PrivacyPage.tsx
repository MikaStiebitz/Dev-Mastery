"use client";

import { useI18n } from "~/contexts/LanguageContext";

import { Address, LEGAL_UPDATED, LegalShell, Mail } from "./LegalShell";

/**
 * devmastery.org/datenschutz: one privacy policy for every Dev Mastery app and domain. What it says
 * has to match what the code does; when an app adds a service (a new host, a tracker, an embed),
 * this page changes in the same pull request.
 */
export function PrivacyPage() {
    const { language } = useI18n();
    return language === "de" ? <PrivacyDe /> : <PrivacyEn />;
}

function PrivacyDe() {
    return (
        <LegalShell title="Datenschutzerklärung" updated={LEGAL_UPDATED.de}>
            <p>
                Diese Erklärung gilt für devmastery.org mit allen Apps darunter (zum Beispiel /git, /sql, /python), für
                gitmastery.me und für sqlmastery.app. Kurz gesagt: Du kannst alles ohne Konto nutzen, dein Fortschritt
                bleibt dann in deinem Browser, es gibt keine Werbung, keine Cookies und keine Tracker von Dritten.
            </p>

            <h2>1. Verantwortlicher</h2>
            <Address language="de" />
            <p>
                E-Mail: <Mail />
            </p>

            <h2>2. Aufrufen der Seiten</h2>
            <p>
                Die Seiten werden von Cloudflare (Cloudflare, Inc., USA, und Cloudflare Germany GmbH) ausgeliefert,
                gitmastery.me von GitHub Pages (GitHub, Inc., USA). Beim Aufruf verarbeiten diese Dienste technisch
                nötige Daten wie IP-Adresse, Zeitpunkt, aufgerufene Adresse und Browserkennung, um die Seite
                auszuliefern und vor Angriffen zu schützen. Rechtsgrundlage ist unser berechtigtes Interesse an einem
                sicheren, schnellen Angebot (Art. 6 Abs. 1 lit. f DSGVO). Beide Anbieter sind nach dem EU-US Data
                Privacy Framework zertifiziert; zusätzlich gelten die EU-Standardvertragsklauseln.
            </p>

            <h2>3. Speicher in deinem Browser</h2>
            <p>
                Fortschritt, Münzen, Spracheinstellung, gewählter Skin und, wenn du angemeldet bist, dein
                Anmeldeschlüssel werden im lokalen Speicher deines Browsers (localStorage) abgelegt. Das ist für die
                Funktion nötig, die du aufrufst (§ 25 Abs. 2 Nr. 2 TDDDG). Wir setzen keine Cookies. Du kannst die Daten
                jederzeit über die Einstellungen deines Browsers löschen.
            </p>

            <h2>4. Reichweitenmessung</h2>
            <p>
                Wir nutzen Cloudflare Web Analytics. Es setzt keine Cookies, speichert nichts in deinem Browser und
                bildet kein Profil. Wir sehen nur zusammengefasste Zahlen wie Seitenaufrufe und Herkunftsland. Dazu
                zählen die Apps anonym, wie viele Leute ein Level starten und abschließen, ohne Konto-, Sitzungs-, IP-
                oder Gerätekennung (Cloudflare Analytics Engine). Rechtsgrundlage ist unser berechtigtes Interesse, die
                Lernangebote zu verbessern (Art. 6 Abs. 1 lit. f DSGVO).
            </p>

            <h2>5. Konto (freiwillig)</h2>
            <p>
                Ein Konto brauchst du nur, wenn du deinen Fortschritt zwischen Geräten mitnehmen, in der Bestenliste
                erscheinen, einer Klasse beitreten oder Pro kaufen möchtest. Dann speichern wir in einer Datenbank bei
                Cloudflare (D1):
            </p>
            <ul>
                <li>Benutzername und eine gehashte Fassung deines Passworts (nie das Passwort selbst),</li>
                <li>Anmeldesitzungen (nur als Prüfsumme) mit Ablaufdatum,</li>
                <li>Fortschritt, Sterne, Münzen, Prüfungsergebnisse, Zertifikate und Käufe im Spiel,</li>
                <li>deine Rolle (Lernende oder Lehrkraft) und Klassenmitgliedschaften,</li>
                <li>optional deine E-Mail-Adresse, eine Google-Kennung und deine Stripe-Kundennummer (siehe unten).</li>
            </ul>
            <p>
                Du brauchst keinen echten Namen. Wähle am besten einen Benutzernamen, der nicht auf dich schließen
                lässt. Rechtsgrundlage ist die Erfüllung des Nutzungsvertrags (Art. 6 Abs. 1 lit. b DSGVO). Die Daten
                bleiben, bis du dein Konto löschst. Das geht jederzeit im Konto-Dialog und entfernt alles außer den
                Kaufbelegen, die wir aus Steuergründen aufbewahren müssen (siehe Abschnitt 10).
            </p>
            <h3>Bestenliste</h3>
            <p>
                Mit einem Konto erscheinen Benutzername und Punktestand in der öffentlichen Bestenliste der jeweiligen
                App. Möchtest du dort nicht erscheinen, schreib uns, dann blenden wir dich aus.
            </p>
            <h3>Klassen</h3>
            <p>
                Trittst du einer Klasse bei, sieht die Lehrkraft deinen Benutzernamen und deinen Fortschritt in den
                Leveln der Klasse. Nutzt eine Schule den Klassenmodus, ist sie für diese Verarbeitung verantwortlich und
                wir verarbeiten in ihrem Auftrag.
            </p>

            <h2>6. E-Mail (freiwillig)</h2>
            <p>
                Hinterlegst du eine E-Mail-Adresse, nutzen wir sie nur für Bestätigungslinks, das Zurücksetzen des
                Passworts, Sicherheitshinweise (Passwort oder Adresse geändert, Konto gelöscht) und die Bestätigung
                eines Pro-Kaufs. Kein Newsletter, keine Werbung. Versendet werden die Mails über Cloudflare Email
                Service. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO, bei Sicherheitshinweisen auch lit. f.
            </p>

            <h2>7. Anmeldung mit Google (freiwillig)</h2>
            <p>
                Wählst du „Weiter mit Google“, leitet dich die Seite zu Google (Google Ireland Limited) weiter. Google
                gibt uns nach deiner Zustimmung deine Google-Kennung, deine E-Mail-Adresse und deinen Namen
                (Berechtigungen openid, email, profile). Wir speichern die Kennung und die E-Mail-Adresse, um dich
                wiederzuerkennen, den Namen nicht. Was Google selbst verarbeitet, steht in der Datenschutzerklärung von
                Google. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO.
            </p>

            <h2>8. Kauf von Pro</h2>
            <p>
                Bezahlt wird über Stripe (Stripe Payments Europe, Ltd., Irland). Im Bezahlvorgang tritt Stripe als
                Verkäufer auf und verarbeitet Zahlungsdaten, Rechnungsadresse und E-Mail für den Beleg in eigener
                Verantwortung nach der Datenschutzerklärung von Stripe. Wir sehen keine Kartendaten. Wir speichern die
                Stripe-Kundennummer, Betrag, Währung, Datum und Status des Kaufs, damit Pro an deinem Konto
                freigeschaltet bleibt und Erstattungen zugeordnet werden können. Rechtsgrundlage ist Art. 6 Abs. 1 lit.
                b DSGVO, für die Aufbewahrung Art. 6 Abs. 1 lit. c DSGVO.
            </p>

            <h2>9. KI-Tutor (Pro)</h2>
            <p>
                Wer Pro hat, kann den KI-Tutor fragen. Dann gehen deine Frage, der bisherige Verlauf des Gesprächs, der
                sichtbare Text der Seite, auf der du gerade bist, und was du dort eingetippt hast (zum Beispiel deine
                Abfrage oder deinen Befehl) an unseren Server und von dort an Cloudflare Workers AI (Cloudflare, Inc.),
                wo ein Sprachmodell die Antwort erzeugt. Cloudflare verarbeitet das als unser Auftragsverarbeiter und
                nutzt es nicht zum Trainieren von Modellen. Wir speichern weder deine Fragen noch die Antworten, nur wie
                viele Fragen dein Konto an einem Tag gestellt hat. Erklärungen, die nicht von deiner Eingabe abhängen,
                speichern wir bis zu 30 Tage für alle, damit nicht jede dieselbe Erklärung neu erzeugt wird.
            </p>
            <p>
                Diktieren und Sprachchat nutzen die Spracherkennung deines Browsers. Je nach Browser schickt der Browser
                deine Aufnahme dafür an seinen Anbieter (zum Beispiel Google bei Chrome, Apple bei Safari); das
                geschieht nach dessen Datenschutzerklärung. Kann dein Browser das nicht (zum Beispiel Firefox), geht die
                Aufnahme an unseren Server und wird bei Cloudflare Workers AI in Text umgewandelt und danach verworfen.
                Vorlesen erledigt dein Browser auf dem Gerät. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO.
            </p>

            <h2>10. Speicherdauer</h2>
            <ul>
                <li>Kontodaten: bis zur Löschung des Kontos.</li>
                <li>Anmeldesitzungen: bis zur Abmeldung, längstens 90 Tage nach der letzten Nutzung.</li>
                <li>
                    Links zum Zurücksetzen des Passworts: eine Stunde, zum Bestätigen der E-Mail: 48 Stunden. Danach
                    sind sie ungültig.
                </li>
                <li>
                    Kaufdaten: so lange, wie steuer- und handelsrechtliche Pflichten es verlangen, in der Regel bis zu
                    zehn Jahre.
                </li>
                <li>KI-Tutor: Zähler der Fragen pro Tag bis zum nächsten Tag, gemeinsame Erklärungen 30 Tage.</li>
                <li>Server-Protokolle bei Cloudflare: wenige Tage.</li>
            </ul>

            <h2>11. Deine Rechte</h2>
            <p>
                Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung,
                Datenübertragbarkeit und Widerspruch gegen Verarbeitungen auf Grundlage berechtigter Interessen (Art. 15
                bis 21 DSGVO). Schreib dafür an <Mail />. Wir antworten innerhalb eines Monats.
            </p>
            <p>
                Du kannst dich außerdem bei einer Datenschutz-Aufsichtsbehörde beschweren, zum Beispiel beim Bayerischen
                Landesamt für Datenschutzaufsicht, Promenade 18, 91522 Ansbach.
            </p>

            <h2>12. Keine automatisierten Entscheidungen</h2>
            <p>Wir treffen keine automatisierten Entscheidungen und bilden keine Profile über dich.</p>

            <h2>13. Änderungen</h2>
            <p>
                Ändern sich die Apps oder die eingesetzten Dienste, passen wir diese Erklärung an. Es gilt die Fassung,
                die hier steht.
            </p>
        </LegalShell>
    );
}

function PrivacyEn() {
    return (
        <LegalShell
            title="Privacy policy"
            updated={LEGAL_UPDATED.en}
            note="A translation of the German Datenschutzerklärung; the German text is the binding one.">
            <p>
                This policy covers devmastery.org with every app under it (for example /git, /sql, /python),
                gitmastery.me and sqlmastery.app. In short: you can use everything without an account, your progress
                then stays in your browser, and there are no ads, no cookies and no third-party trackers.
            </p>

            <h2>1. Controller</h2>
            <Address language="en" />
            <p>
                Email: <Mail />
            </p>

            <h2>2. Visiting the pages</h2>
            <p>
                The pages are served by Cloudflare (Cloudflare, Inc., USA, and Cloudflare Germany GmbH), gitmastery.me
                by GitHub Pages (GitHub, Inc., USA). To deliver a page and protect it from attacks, these services
                process technical data such as IP address, time, requested address and browser identification. The legal
                basis is our legitimate interest in a secure, fast service (Art. 6 (1) (f) GDPR). Both providers are
                certified under the EU-US Data Privacy Framework; the EU standard contractual clauses apply as well.
            </p>

            <h2>3. Storage in your browser</h2>
            <p>
                Progress, coins, language, the chosen skin and, when you are signed in, your sign-in key are kept in
                your browser's local storage. This is necessary for the service you asked for (§ 25 (2) no. 2 TDDDG). We
                set no cookies. You can delete the data at any time in your browser's settings.
            </p>

            <h2>4. Audience measurement</h2>
            <p>
                We use Cloudflare Web Analytics. It sets no cookies, stores nothing in your browser and builds no
                profile; we only see totals such as page views and country. The apps also count anonymously how many
                people start and finish a level, without any account, session, IP or device identifier (Cloudflare
                Analytics Engine). The legal basis is our legitimate interest in improving the courses (Art. 6 (1) (f)
                GDPR).
            </p>

            <h2>5. Account (optional)</h2>
            <p>
                You only need an account to take your progress to other devices, appear on a leaderboard, join a class
                or buy Pro. We then store in a database at Cloudflare (D1):
            </p>
            <ul>
                <li>your username and a hash of your password (never the password itself),</li>
                <li>sign-in sessions (only as a checksum) with an expiry date,</li>
                <li>progress, stars, coins, exam results, certificates and in-game purchases,</li>
                <li>your role (learner or teacher) and class memberships,</li>
                <li>optionally your email address, a Google identifier and your Stripe customer number (see below).</li>
            </ul>
            <p>
                You do not need a real name; best pick a username that does not identify you. The legal basis is the
                performance of the contract of use (Art. 6 (1) (b) GDPR). The data stays until you delete your account,
                which you can do at any time in the account dialog. That removes everything except the purchase records
                we have to keep for tax reasons (see section 10).
            </p>
            <h3>Leaderboards</h3>
            <p>
                With an account, your username and score appear on the app's public leaderboard. If you would rather not
                appear there, write to us and we hide you.
            </p>
            <h3>Classes</h3>
            <p>
                If you join a class, its teacher sees your username and your progress in the class's levels. When a
                school uses classes, the school is the controller for this processing and we process on its behalf.
            </p>

            <h2>6. Email (optional)</h2>
            <p>
                If you add an email address, we only use it for confirmation links, password resets, security notices
                (password or address changed, account deleted) and the confirmation of a Pro purchase. No newsletter, no
                advertising. The mails are sent with Cloudflare Email Service. The legal basis is Art. 6 (1) (b) GDPR,
                for security notices also (f).
            </p>

            <h2>7. Sign in with Google (optional)</h2>
            <p>
                If you choose “Continue with Google”, the page sends you to Google (Google Ireland Limited). With your
                consent, Google gives us your Google identifier, email address and name (scopes openid, email, profile).
                We store the identifier and the email address to recognise you, not the name. What Google processes
                itself is described in Google's privacy policy. The legal basis is Art. 6 (1) (b) GDPR.
            </p>

            <h2>8. Buying Pro</h2>
            <p>
                Payment is handled by Stripe (Stripe Payments Europe, Ltd., Ireland). In the checkout Stripe acts as the
                seller and processes payment details, billing address and the email for the receipt under its own
                responsibility, as described in Stripe's privacy policy. We never see card details. We store the Stripe
                customer number and the amount, currency, date and status of the purchase, so Pro stays unlocked on your
                account and refunds can be matched. The legal basis is Art. 6 (1) (b) GDPR, for keeping the records Art.
                6 (1) (c) GDPR.
            </p>

            <h2>9. AI tutor (Pro)</h2>
            <p>
                With Pro you can ask the AI tutor. Your question, the conversation so far, the visible text of the page
                you are on and what you typed there (your query or command, for example) then go to our server and on to
                Cloudflare Workers AI (Cloudflare, Inc.), where a language model writes the answer. Cloudflare processes
                this as our processor and does not use it to train models. We store neither your questions nor the
                answers, only how many questions your account asked on a day. Explanations that do not depend on what
                you typed are kept for up to 30 days for everyone, so the same explanation is not generated again for
                each person.
            </p>
            <p>
                Dictation and voice chat use your browser's speech recognition. Depending on the browser, it sends the
                recording to its maker for that (Google for Chrome, Apple for Safari, for example), under their privacy
                policy. If your browser cannot do it (Firefox, for example), the recording goes to our server, is turned
                into text at Cloudflare Workers AI and then discarded. Reading answers aloud happens in your browser on
                the device. The legal basis is Art. 6 (1) (b) GDPR.
            </p>

            <h2>10. How long we keep data</h2>
            <ul>
                <li>Account data: until the account is deleted.</li>
                <li>Sign-in sessions: until you sign out, at most 90 days after the last use.</li>
                <li>
                    Password reset links: one hour, email confirmation links: 48 hours. After that they no longer work.
                </li>
                <li>Purchase records: as long as tax and commercial law require, usually up to ten years.</li>
                <li>AI tutor: the count of questions per day until the next day, shared explanations 30 days.</li>
                <li>Server logs at Cloudflare: a few days.</li>
            </ul>

            <h2>11. Your rights</h2>
            <p>
                You have the right of access, rectification, erasure, restriction of processing, data portability and to
                object to processing based on legitimate interests (Art. 15 to 21 GDPR). Write to <Mail />; we answer
                within one month.
            </p>
            <p>
                You can also complain to a data protection authority, for example the Bavarian State Office for Data
                Protection Supervision (BayLDA), Promenade 18, 91522 Ansbach, Germany.
            </p>

            <h2>12. No automated decisions</h2>
            <p>We make no automated decisions and build no profiles about you.</p>

            <h2>13. Changes</h2>
            <p>
                When the apps or the services they use change, we update this policy. The version on this page applies.
            </p>
        </LegalShell>
    );
}
