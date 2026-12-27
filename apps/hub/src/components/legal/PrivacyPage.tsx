"use client";

import { useI18n } from "~/contexts/LanguageContext";

import { Address, LEGAL_UPDATED_DE, LEGAL_UPDATED_EN, LegalShell, Mail } from "./LegalShell";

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
        <LegalShell title={"Datenschutz\u00ADerklärung"} updated={LEGAL_UPDATED_DE}>
            <p>
                Diese Erklärung gilt für devmastery.org mit allen Apps darunter (zum Beispiel /git, /sql, /python), für
                gitmastery.me und für sqlmastery.app. Kurz gesagt: Du kannst alles ohne Konto nutzen, dein Fortschritt
                bleibt dann in deinem Browser, es gibt keine Werbung, keine Cookies und keine Tracker von Dritten.
                Anbieter aller Apps ist Mikkon Studios.
            </p>

            <h2>1. Verantwortlicher</h2>
            <p>
                Verantwortlich ist Mika Stiebitz, der Dev Mastery als Kleingewerbe unter dem Namen Mikkon Studios
                betreibt.
            </p>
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
            <p>
                Gegen Missbrauch begrenzen wir, wie oft von einer IP-Adresse aus Konten angelegt oder Anmeldungen
                versucht werden. Das erledigt Cloudflare im Moment der Anfrage, die IP-Adresse wird dafür nicht bei uns
                gespeichert. Gespeichert wird nur ein Zähler fehlgeschlagener Anmeldungen je Benutzername, ohne
                IP-Adresse, bis eine erfolgreiche Anmeldung ihn löscht.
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
                <li>
                    optional deine E-Mail-Adresse, die Kennung deines Kontos bei Google, Apple oder GitHub und deine
                    Stripe-Kundennummer (siehe unten).
                </li>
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
            <h3>Öffentliche Zertifikatsseiten (Pro)</h3>
            <p>
                Du kannst für ein Zertifikat eine öffentliche Seite erstellen. Wer den Link kennt, sieht den Kurs, das
                Datum und, nur wenn du einen Namen dafür eingibst, diesen Namen. Deinen Benutzernamen zeigt die Seite
                nicht. Wir bitten Suchmaschinen, sie nicht aufzunehmen. Du kannst die Seite jederzeit löschen; sie
                verschwindet auch mit deinem Konto. Rechtsgrundlage ist deine Anfrage (Art. 6 Abs. 1 lit. b DSGVO).
            </p>
            <h3>Hall of Fame (Pro und Supporter)</h3>
            <p>
                Mit Pro oder einem Supporter-Code kannst du dich auf der Startseite in die Hall of Fame eintragen. Dort
                steht dann für alle sichtbar der Name, den du selbst eingibst, und ob du Pro oder Supporter bist. Wir
                speichern dazu den Namen, dein Konto und den Zeitpunkt, den Code selbst nicht. Ohne deinen Eintrag
                erscheint nichts von dir. Du kannst den Namen jederzeit auf derselben Seite ändern oder entfernen; er
                verschwindet auch mit deinem Konto. Rechtsgrundlage ist deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO),
                die du durch das Entfernen für die Zukunft widerrufst. Hast du in deinem Profil Links hinterlegt (siehe
                unten), stehen sie neben deinem Namen.
            </p>
            <h3>Öffentliches Profil (Pro) und eigene Links</h3>
            <p>
                Mit Pro kannst du auf devmastery.org/profile eine eigene Seite einrichten und veröffentlichen. Darauf
                steht für alle sichtbar dein Benutzername, was du selbst einträgst (Name, kurzer Text, Links zu GitHub,
                zu deiner Website und zu anderen Diensten, Farbe) und, nur wenn du es einschaltest, wie viele Level du
                in den Apps gelöst hast und welche Zertifikate du hast. Die kleine Pixelfigur wird aus deinem
                Benutzernamen berechnet; Bilder lädst du nicht hoch. Wer mit Supporter-Code in der Hall of Fame steht,
                kann dort Links hinterlegen, ohne eigene Seite. Wir speichern, was du einträgst, und den Zeitpunkt der
                letzten Änderung. Wir bitten Suchmaschinen, Profile nicht aufzunehmen. Folgst du einem Link auf einem
                Profil, verlässt du unser Angebot, und es gilt die Datenschutzerklärung des Ziels. Du kannst alles
                jederzeit ändern, die Veröffentlichung abschalten oder das Profil löschen; es verschwindet auch mit
                deinem Konto. Profile mit rechtswidrigem oder anstößigem Inhalt können wir offline nehmen.
                Rechtsgrundlage ist deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO), die du durch Abschalten oder
                Löschen für die Zukunft widerrufst.
            </p>

            <h2>6. E-Mail (freiwillig)</h2>
            <p>
                Hinterlegst du eine E-Mail-Adresse, nutzen wir sie nur für Bestätigungslinks, das Zurücksetzen des
                Passworts, Sicherheitshinweise (Passwort oder Adresse geändert, Konto gelöscht) und die Bestätigung
                eines Pro-Kaufs. Kein Newsletter, keine Werbung. Versendet werden die Mails über Cloudflare Email
                Service. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO, bei Sicherheitshinweisen auch lit. f.
            </p>
            <h3>Schreibst du uns</h3>
            <p>
                Mails an <Mail /> leitet Cloudflare Email Routing an ein Postfach bei Google (Google Ireland Limited,
                Gmail) weiter, das Mikkon Studios gehört. Wir nutzen deine Adresse und deine Nachricht nur, um zu
                antworten, und löschen den Verlauf, wenn die Sache erledigt ist und keine Aufbewahrungspflicht besteht.
                Rechtsgrundlage ist Art. 6 Abs. 1 lit. b und f DSGVO.
            </p>

            <h2>7. Anmeldung mit Google, Apple oder GitHub (freiwillig)</h2>
            <p>
                Wählst du „Weiter mit Google“, „Weiter mit Apple“ oder „Weiter mit GitHub“, leitet dich die Seite zu
                diesem Anbieter weiter. Nach deiner Zustimmung bekommen wir von dort:
            </p>
            <ul>
                <li>
                    Google (Google Ireland Limited): deine Google-Kennung, deine E-Mail-Adresse und deinen Namen
                    (Berechtigungen openid, email, profile).
                </li>
                <li>
                    Apple (für Nutzer in der EU: Apple Distribution International Ltd., Irland): deine Apple-Kennung
                    und deine E-Mail-Adresse (Berechtigung email). Verbirgst du deine Adresse bei Apple, ist es eine
                    Weiterleitungsadresse von Apple.
                </li>
                <li>
                    GitHub (GitHub, Inc., USA): deine GitHub-Kennung und deine bestätigte primäre E-Mail-Adresse
                    (Berechtigung user:email). Auf deine Repositories haben wir keinen Zugriff.
                </li>
            </ul>
            <p>
                Wir speichern die Kennung und die E-Mail-Adresse, um dich wiederzuerkennen, Namen und Profilbild nicht.
                Dein Benutzername wird nicht aus diesen Angaben gebildet. Damit die Anmeldung nur in dem Browser
                abgeschlossen werden kann, in dem du sie begonnen hast, legt die Seite einen Zufallswert in dessen
                lokalem Speicher ab. Was die Anbieter selbst verarbeiten, steht in ihren Datenschutzerklärungen.
                Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO.
            </p>

            <h2>8. Kauf von Pro</h2>
            <p>
                Bezahlt wird über Stripe Managed Payments (Stripe Payments Europe, Ltd., Irland, und verbundene
                Unternehmen der Stripe-Gruppe, auch in den USA). Die Sold through Link, LLC („Link“) wickelt den Kauf
                als Merchant of Record in unserem Auftrag ab und verarbeitet Zahlungsdaten, Rechnungsadresse und E-Mail
                für Beleg und Support auch in eigener Verantwortung nach der Datenschutzerklärung von Stripe und Link.
                Wir sehen keine Kartendaten. Wir speichern die Stripe-Kundennummer, Betrag, Währung, Datum und Status
                des Kaufs, damit Pro an deinem Konto freigeschaltet bleibt und Erstattungen zugeordnet werden können.
                Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO, für die Aufbewahrung Art. 6 Abs. 1 lit. c DSGVO.
            </p>
            <p>
                Was Stripe und Link über dich speichern, kannst du dort einsehen und löschen lassen; wende dich dafür an
                Link (link.com) oder Stripe. Löschst du dein Dev-Mastery-Konto, bleibt von deinem Kauf bei uns nur eine
                Zeile ohne Bezug zu dir (Betrag, Datum, Status).
            </p>
            <h3>Widerruf online</h3>
            <p>
                Erklärst du auf <a href="/widerruf/">devmastery.org/widerruf</a> einen Widerruf, verarbeiten wir den
                Namen, die Angabe zum Kauf und die E-Mail-Adresse, die du dort einträgst. Daraus entstehen zwei Mails
                über Cloudflare Email Service: die Erklärung an unser Postfach (siehe Abschnitt 6) und die
                Eingangsbestätigung an dich. In der Datenbank speichern wir dafür nichts. Die Mails bewahren wir als
                Nachweis auf, so lange gesetzliche Pflichten es verlangen. Rechtsgrundlage ist Art. 6 Abs. 1 lit. c
                DSGVO.
            </p>

            <h2>9. KI-Tutor</h2>
            <p>
                Den KI-Tutor kann fragen, wer Pro hat; ein Konto ohne Pro kann ihn mit wenigen kostenlosen Fragen
                ausprobieren. Dann gehen deine Frage, der bisherige Verlauf des Gesprächs, der sichtbare Text der Seite,
                auf der du gerade bist, was du dort eingetippt hast (zum Beispiel deine Abfrage oder deinen Befehl) und
                eigener Code, den du dem Tutor zum Prüfen gibst, an unseren Server und von dort an Cloudflare Workers AI
                (Cloudflare, Inc.), wo ein Sprachmodell die Antwort erzeugt. Cloudflare verarbeitet das als unser
                Auftragsverarbeiter und nutzt es nicht zum Trainieren von Modellen. Gib bitte keine persönlichen Daten
                und keine Passwörter oder Schlüssel in den Chat ein. Wir speichern weder deine Fragen noch die
                Antworten, nur wie viele Fragen dein Konto an einem Tag gestellt hat und wie viele kostenlose Fragen es
                schon genutzt hat. Erklärungen und Übungsfragen zu einem Level, die nicht von deiner Eingabe abhängen,
                speichern wir bis zu 30 Tage für alle, damit nicht jedes Mal dasselbe neu erzeugt wird.
            </p>
            <p>
                Damit der Tutor weiß, wo du stehst, gehen außerdem mit: in welchem Kurs und Level du gerade bist, was
                die App dir zuletzt zurückgemeldet hat (etwa eine Fehlermeldung oder „noch nicht ganz“) und, wenn du im
                Chat fragst, um einen Übungsvorschlag, eine Quizfrage oder eine Übungsrunde bittest oder ein
                Vorstellungsgespräch übst, eine kurze Zusammenfassung deines Fortschritts in dieser App: wie viele Level
                du geschafft hast, welche dir schwergefallen sind (mit Sternen und Zahl der Fehlversuche) und welche als
                Nächstes offen sind. Das liest der Tutor aus dem Speicher deines Browsers; auch diese Angaben speichern
                wir nicht. Wie oft du in einem Level um einen Tipp gebeten hast und was ihr zuletzt besprochen habt,
                merkt sich nur dein Browser, bis du den Tab schließt. Übungsfragen, die du falsch beantwortet hast,
                bleiben im Speicher deines Browsers, damit sie später wiederkommen können.
            </p>
            <p>
                Diktieren und Sprechen nutzen die Spracherkennung deines Browsers. Je nach Browser schickt der Browser
                deine Aufnahme dafür an seinen Anbieter (zum Beispiel Google bei Chrome, Apple bei Safari); das
                geschieht nach dessen Datenschutzerklärung. Kann dein Browser das nicht (zum Beispiel Firefox), geht die
                Aufnahme an unseren Server und wird bei Cloudflare Workers AI in Text umgewandelt und danach verworfen.
            </p>
            <p>
                Zum Vorlesen nutzt der Tutor eine Stimme deines Browsers. Manche dieser Stimmen laufen online: Dann
                schickt der Browser den vorgelesenen Text an seinen Anbieter (zum Beispiel Microsoft bei Edge, Google
                bei Chrome). In den Einstellungen des Tutors sind sie mit „online“ markiert, und du kannst dort eine
                andere wählen. Die natürliche Stimme aus Pro läuft dagegen ganz auf deinem Computer. Du lädst sie einmal
                von unserem Server, sie bleibt im Speicher deines Browsers, bis du sie dort löschst, und der vorgelesene
                Text verlässt dein Gerät nicht. Rechtsgrundlage für den Tutor ist Art. 6 Abs. 1 lit. b DSGVO.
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
                <li>
                    KI-Tutor: Zähler der Fragen pro Tag bis zum Ende des Kalendermonats (für das Monatslimit), Zähler
                    der kostenlosen Fragen bis zur Löschung des Kontos, gemeinsame Erklärungen und Übungsfragen 30 Tage.
                </li>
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

            <h2>13. Links zu anderen Anbietern</h2>
            <p>
                Die Apps verlinken auf GitHub (Quellcode, GitHub Sponsors), Buy Me a Coffee und, im Rust-Kurs, auf den
                Rust Playground. Erst wenn du einen dieser Links öffnest, bekommt der Anbieter Daten von dir, und dann
                gilt dessen Datenschutzerklärung.
            </p>

            <h2>14. Änderungen</h2>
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
            updated={LEGAL_UPDATED_EN}
            note="A translation of the German Datenschutzerklärung; the German text is the binding one.">
            <p>
                This policy covers devmastery.org with every app under it (for example /git, /sql, /python),
                gitmastery.me and sqlmastery.app. In short: you can use everything without an account, your progress
                then stays in your browser, and there are no ads, no cookies and no third-party trackers. Every app is
                offered by Mikkon Studios.
            </p>

            <h2>1. Controller</h2>
            <p>
                The controller is Mika Stiebitz, who runs Dev Mastery as a small business under the name Mikkon Studios.
            </p>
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
            <p>
                To prevent abuse we limit how often accounts are created or sign-ins are tried from one IP address.
                Cloudflare does this at the moment of the request; we do not store the IP address for it. We only store
                a counter of failed sign-ins per username, without an IP address, until a successful sign-in clears it.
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
                <li>
                    optionally your email address, the identifier of your Google, Apple or GitHub account and your
                    Stripe customer number (see below).
                </li>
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
            <h3>Public certificate pages (Pro)</h3>
            <p>
                You can create a public page for a certificate. Whoever has the link sees the course, the date and, only
                if you enter a name for it, that name. The page does not show your username. We ask search engines not
                to index it. You can delete the page at any time, and it goes with your account. The legal basis is your
                request (Art. 6 (1) (b) GDPR).
            </p>
            <h3>Hall of Fame (Pro and supporters)</h3>
            <p>
                With Pro or a supporter code you can add yourself to the Hall of Fame on the home page. It then shows,
                visible to everyone, the name you enter yourself and whether you have Pro or are a supporter. For that
                we store the name, your account and the time, but not the code. Nothing of yours appears unless you add
                it. You can change or remove the name on the same page at any time, and it goes with your account. The
                legal basis is your consent (Art. 6 (1) (a) GDPR), which you withdraw for the future by removing the
                name. If you added links to your profile (see below), they show next to your name.
            </p>
            <h3>Public profile (Pro) and your links</h3>
            <p>
                With Pro you can set up and publish a page of your own at devmastery.org/profile. It shows, visible to
                everyone, your username, what you enter yourself (name, a short text, links to GitHub, your website and
                other services, a colour) and, only if you switch it on, how many levels you solved in the apps and
                which certificates you have. The small pixel figure is computed from your username; you upload no
                pictures. Someone on the Hall of Fame with a supporter code can save links there without a page of their
                own. We store what you enter and the time of the last change. We ask search engines not to index
                profiles. Following a link on a profile leaves our service, and the privacy policy of its destination
                applies. You can change everything, unpublish or delete the profile at any time, and it goes with your
                account. We may take a profile with unlawful or offensive content offline. The legal basis is your
                consent (Art. 6 (1) (a) GDPR), which you withdraw for the future by unpublishing or deleting.
            </p>

            <h2>6. Email (optional)</h2>
            <p>
                If you add an email address, we only use it for confirmation links, password resets, security notices
                (password or address changed, account deleted) and the confirmation of a Pro purchase. No newsletter, no
                advertising. The mails are sent with Cloudflare Email Service. The legal basis is Art. 6 (1) (b) GDPR,
                for security notices also (f).
            </p>
            <h3>When you write to us</h3>
            <p>
                Mails to <Mail /> are forwarded by Cloudflare Email Routing to a mailbox at Google (Google Ireland
                Limited, Gmail) that belongs to Mikkon Studios. We use your address and your message only to reply, and
                delete the conversation when the matter is settled and no retention duty applies. The legal basis is
                Art. 6 (1) (b) and (f) GDPR.
            </p>

            <h2>7. Sign in with Google, Apple or GitHub (optional)</h2>
            <p>
                If you choose “Continue with Google”, “Continue with Apple” or “Continue with GitHub”, the page sends
                you to that provider. With your consent, we receive from there:
            </p>
            <ul>
                <li>
                    Google (Google Ireland Limited): your Google identifier, email address and name (scopes openid,
                    email, profile).
                </li>
                <li>
                    Apple (for users in the EU: Apple Distribution International Ltd., Ireland): your Apple identifier
                    and email address (scope email). If you hide your address at Apple, it is a relay address from
                    Apple.
                </li>
                <li>
                    GitHub (GitHub, Inc., USA): your GitHub identifier and your verified primary email address (scope
                    user:email). We have no access to your repositories.
                </li>
            </ul>
            <p>
                We store the identifier and the email address to recognise you, not your name or picture. Your username
                is not made from any of this. So that the sign-in can only be completed in the browser you started it
                in, the page keeps a random value in that browser's local storage. What the providers process themselves
                is described in their privacy policies. The legal basis is Art. 6 (1) (b) GDPR.
            </p>

            <h2>8. Buying Pro</h2>
            <p>
                Payment is handled by Stripe Managed Payments (Stripe Payments Europe, Ltd., Ireland, and affiliated
                companies of the Stripe group, also in the USA). Sold through Link, LLC (“Link”) processes the purchase
                on our behalf as merchant of record and handles payment details, billing address and the email for
                receipt and support, partly under its own responsibility, as described in the privacy policy of Stripe
                and Link. We never see card details. We store the Stripe customer number and the amount, currency, date
                and status of the purchase, so Pro stays unlocked on your account and refunds can be matched. The legal
                basis is Art. 6 (1) (b) GDPR, for keeping the records Art. 6 (1) (c) GDPR.
            </p>
            <p>
                You can see and have deleted what Stripe and Link hold about you with them (link.com) or Stripe. If you
                delete your Dev Mastery account, all that stays of your purchase with us is one row with no link to you
                (amount, date, status).
            </p>
            <h3>Withdrawing online</h3>
            <p>
                If you declare a withdrawal at <a href="/widerruf/">devmastery.org/widerruf</a>, we process the name,
                the details of the purchase and the email address you enter there. They become two emails sent through
                Cloudflare Email Service: your statement to our mailbox (see section 6) and the confirmation to you. We
                store nothing about it in our database. We keep the emails as proof for as long as the law requires. The
                legal basis is Art. 6 (1) (c) GDPR.
            </p>

            <h2>9. AI tutor</h2>
            <p>
                With Pro you can ask the AI tutor; an account without Pro can try it with a few free questions. Your
                question, the conversation so far, the visible text of the page you are on, what you typed there (your
                query or command, for example) and code of your own that you give the tutor to look at then go to our
                server and on to Cloudflare Workers AI (Cloudflare, Inc.), where a language model writes the answer.
                Cloudflare processes this as our processor and does not use it to train models. Please do not type
                personal data, passwords or keys into the chat. We store neither your questions nor the answers, only
                how many questions your account asked on a day and how many of its free questions it has used.
                Explanations and practice questions on a level that do not depend on what you typed are kept for up to
                30 days for everyone, so the same thing is not generated again each time.
            </p>
            <p>
                So the tutor knows where you stand, it also gets: which course and level you are in, what the app last
                told you (an error message or "not quite", for example) and, when you ask in the chat, ask what to
                practise next, ask for a quiz question or a practice round, or practise a job interview, a short summary
                of your progress in that app: how many levels you finished, which ones were hard for you (with stars and
                the number of failed attempts) and which are open next. The tutor reads this from your browser's
                storage, and we do not store it either. How often you asked for a hint in a level and what you last
                talked about is kept only by your browser, until you close the tab. Practice questions you got wrong
                stay in your browser's storage, so they can come back later.
            </p>
            <p>
                Dictation and talking use your browser's speech recognition. Depending on the browser, it sends the
                recording to its maker for that (Google for Chrome, Apple for Safari, for example), under their privacy
                policy. If your browser cannot do it (Firefox, for example), the recording goes to our server, is turned
                into text at Cloudflare Workers AI and then discarded.
            </p>
            <p>
                To read answers aloud, the tutor uses a voice of your browser. Some of these voices run online: the
                browser then sends the text it reads to its maker (Microsoft for Edge, Google for Chrome, for example).
                The tutor's settings mark them as "online", and you can pick another one there. The natural voice that
                comes with Pro runs entirely on your computer. You download it once from our server, it stays in your
                browser's storage until you delete it there, and the text it reads does not leave your device. The legal
                basis for the tutor is Art. 6 (1) (b) GDPR.
            </p>

            <h2>10. How long we keep data</h2>
            <ul>
                <li>Account data: until the account is deleted.</li>
                <li>Sign-in sessions: until you sign out, at most 90 days after the last use.</li>
                <li>
                    Password reset links: one hour, email confirmation links: 48 hours. After that they no longer work.
                </li>
                <li>Purchase records: as long as tax and commercial law require, usually up to ten years.</li>
                <li>
                    AI tutor: the count of questions per day until the end of the calendar month (for the monthly
                    limit), the count of free questions until the account is deleted, shared explanations and practice
                    questions 30 days.
                </li>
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

            <h2>13. Links to other providers</h2>
            <p>
                The apps link to GitHub (source code, GitHub Sponsors), Buy Me a Coffee and, in the Rust course, the
                Rust Playground. Only when you open one of these links does that provider receive data from you, and its
                own privacy policy applies then.
            </p>

            <h2>14. Changes</h2>
            <p>
                When the apps or the services they use change, we update this policy. The version on this page applies.
            </p>
        </LegalShell>
    );
}
