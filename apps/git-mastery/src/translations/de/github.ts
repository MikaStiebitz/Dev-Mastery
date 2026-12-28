/** Der Kurs GitHub und Actions (/github). Nur für diese Seiten, geladen von src/github/strings.ts. */
const github: Record<string, string> = {
    "gh.ui.title": "GitHub und Actions",
    "gh.ui.subtitle": "Pull Requests, Reviews und Pipelines, geübt auf einem simulierten GitHub mit echtem Terminal.",
    "gh.ui.note": "Alles läuft in deinem Browser. Nichts wird an GitHub geschickt.",
    "gh.ui.free": "Gratis",
    "gh.ui.part.github": "Arbeiten mit GitHub",
    "gh.ui.part.actions": "GitHub Actions",
    "gh.ui.lessonOf": "Lektion {n} von {total}",
    "gh.ui.progress": "{done} von {total} Lektionen gelöst",
    "gh.ui.solved": "Gelöst",
    "gh.ui.start": "Starten",
    "gh.ui.continue": "Weitermachen",
    "gh.ui.allLessons": "Alle Lektionen",
    "gh.ui.tab.task": "Aufgabe",
    "gh.ui.tab.files": "Dateien",
    "gh.ui.tab.graph": "Graph",
    "gh.ui.learn": "So funktioniert es",
    "gh.ui.goals": "Ziele",
    "gh.ui.goalDone": "Ziel erreicht",
    "gh.ui.hint": "Tipp zeigen",
    "gh.ui.hintNext": "Nächster Tipp",
    "gh.ui.restart": "Neu anfangen",
    "gh.ui.restartTitle": "Lektion neu anfangen?",
    "gh.ui.restartBody": "Repository und GitHub-Seite werden auf den Anfang zurückgesetzt.",
    "gh.ui.cancel": "Abbrechen",
    "gh.ui.solvedTitle": "Lektion gelöst",
    "gh.ui.next": "Nächste Lektion",
    "gh.ui.failedTitle": "Das ging schief",
    "gh.ui.tryAgain": "Nochmal versuchen",
    "gh.ui.noNext": "Zur nächsten Lektion geht es über den Button über der Aufgabe.",
    "gh.ui.files.hint": "Öffne eine Datei, um sie zu bearbeiten. Workflows liegen in `.github/workflows/`.",
    "gh.ui.pulls": "Pull Requests",
    "gh.ui.actions": "Actions",
    "gh.ui.issues": "Issues",
    "gh.ui.releases": "Releases",
    "gh.ui.secrets": "Secrets",
    "gh.ui.noPulls": "Noch kein Pull Request. Pushe einen Branch und führe `gh pr create` aus.",
    "gh.ui.noRuns": "Noch kein Workflow gelaufen.",
    "gh.ui.noIssues": "Keine Issues.",
    "gh.ui.noReleases": "Noch kein Release.",
    "gh.ui.noSecrets": "Noch kein Secret. Lege eins mit `gh secret set` an.",
    "gh.ui.open": "Offen",
    "gh.ui.merged": "Gemergt",
    "gh.ui.closed": "Geschlossen",
    "gh.ui.wantsToMerge": "{author} möchte {head} in {base} mergen",
    "gh.ui.changes": "Geänderte Dateien",
    "gh.ui.approved": "hat die Änderungen genehmigt",
    "gh.ui.requestedChanges": "bittet um Änderungen",
    "gh.ui.commented": "hat kommentiert",
    "gh.ui.checksNone": "Keine Checks",
    "gh.ui.success": "bestanden",
    "gh.ui.failure": "fehlgeschlagen",
    "gh.ui.skipped": "übersprungen",
    "gh.ui.readyToMerge": "Bereit zum Mergen",
    "gh.ui.blocked.review": "Wartet auf eine Genehmigung",
    "gh.ui.blocked.checks": "Die Pflicht-Checks sind nicht grün",
    "gh.ui.blocked.conflicts": "Dieser Branch hat Konflikte",
    "gh.release.generated": "Aus den Commits in {tag} erzeugte Notizen.",

    "gh.first-pull-request.title": "Dein erster Pull Request",
    "gh.first-pull-request.story":
        "Lena will, dass der Versand ab 30 statt ab 50 Euro frei ist. In diesem Team pusht niemand direkt auf `main`: Jede Änderung läuft über einen Pull Request.",
    "gh.first-pull-request.learn":
        "Ein Pull Request bittet darum, einen Branch in einen anderen zu mergen. Du pushst deinen Branch, öffnest den Request, das Team liest den Diff, und dann wird auf GitHub gemergt. `gh` ist GitHubs eigenes Kommandozeilenwerkzeug. `gh pr create` öffnet einen, `gh pr merge` mergt ihn.",
    "gh.first-pull-request.goal.change":
        "Setze die Grenze in `src/shipping.js` auf einem neuen Branch auf 30 und pushe ihn",
    "gh.first-pull-request.goal.open": "Öffne einen Pull Request in `main`",
    "gh.first-pull-request.goal.merge": "Merge den Pull Request",
    "gh.first-pull-request.hint1": "Fang mit einem eigenen Branch an.",
    "gh.first-pull-request.hint2": "Mach aus 50 eine 30 und speichere.",
    "gh.first-pull-request.hint3": "Committe und pushe den Branch zu GitHub.",
    "gh.first-pull-request.hint4": "Öffne den Pull Request mit Titel und kurzer Beschreibung.",
    "gh.first-pull-request.hint5": "Lena ist einverstanden. Merge ihn.",
    "gh.first-pull-request.done":
        "In diesem Kreislauf arbeiten die meisten Teams: Branch, Commit, Push, Pull Request, Merge.",
    "gh.first-pull-request.fail.direct-push":
        "Du hast direkt auf `main` gepusht. In diesem Team läuft jede Änderung über einen Pull Request.",

    "gh.review-feedback.title": "Ein Review einarbeiten",
    "gh.review-feedback.story":
        "Du hast Pull Request #1 für Rabattcodes geöffnet. Lena hat ihn geprüft und bittet um eine Änderung. Ohne ihre Genehmigung kann nicht gemergt werden.",
    "gh.review-feedback.learn":
        "Nach einem Review öffnest du keinen neuen Pull Request. Committe auf demselben Branch und pushe: Der offene Pull Request aktualisiert sich, und die Person schaut noch einmal. `gh pr view 1` zeigt, was gesagt wurde.",
    "gh.review-feedback.goal.fix": "Setze Lenas Wunsch um und pushe auf denselben Branch",
    "gh.review-feedback.goal.approval": "Hol dir Lenas Genehmigung",
    "gh.review-feedback.goal.merge": "Merge den Pull Request",
    "gh.review-feedback.hint1": "Lies zuerst das Review.",
    "gh.review-feedback.hint2": "Wechsle auf den Branch des Pull Requests und vergleiche den Code in Großbuchstaben.",
    "gh.review-feedback.hint3": "Committe und pushe. Der Pull Request übernimmt es.",
    "gh.review-feedback.hint4": "Nach der Genehmigung mergst du.",
    "gh.review-feedback.done":
        "Review, Fix, Push, Genehmigung, Merge. Der Verlauf des Pull Requests zeigt das ganze Gespräch.",
    "gh.review-feedback.fail.direct-push": "Du hast direkt auf `main` gepusht und das Review übergangen.",
    "gh.review-feedback.msg.request": "Kunden tippen `welcome` klein. Bitte vergleiche mit `code.toUpperCase()`.",
    "gh.review-feedback.msg.approve": "Perfekt, danke! Genehmigt.",
    "gh.review-feedback.msg.notYet": "Ich kann `welcome` immer noch nicht einlösen. Schau dir `toUpperCase()` an.",

    "gh.issues.title": "Vom Issue zum Merge",
    "gh.issues.story":
        "Tom hat gemeldet, dass die Summe im Warenkorb falsch ist. Der Fehler steht im Issue-Tracker, also soll der Fix das Issue schließen.",
    "gh.issues.learn":
        "Schreibe `Closes #12` in einen Pull Request oder eine Commit-Nachricht. Sobald das in `main` landet, schließt GitHub das Issue und verlinkt beides. So sieht jeder, warum sich der Code geändert hat.",
    "gh.issues.goal.read": "Lies das Issue mit `gh issue view`",
    "gh.issues.goal.fix": "Behebe den Fehler und merge ihn über einen Pull Request",
    "gh.issues.goal.closed": "Lass den Pull Request Issue #12 schließen",
    "gh.issues.hint1": "Such das Issue und lies es.",
    "gh.issues.hint2": "Arbeite auf einem Branch.",
    "gh.issues.hint3": "Die Summe muss den Preis mit der Menge multiplizieren.",
    "gh.issues.hint4": "Öffne den Pull Request mit `Closes #12` in der Beschreibung und merge.",
    "gh.issues.done": "Das Issue hat sich selbst geschlossen und zeigt jetzt auf den Fix.",
    "gh.issues.fail.direct-push": "Du hast direkt auf `main` gepusht, statt einen Pull Request zu öffnen.",
    "gh.issues.fail.closed-by-hand": "Das Issue wurde geschlossen, aber der Fehler ist noch in `main`.",
    "gh.issues.fail.merged-unlinked":
        "Der Fix ist in `main`, aber Issue #12 ist noch offen, weil nichts darauf verweist. Nutze `Closes #12`.",
    "gh.issues.msg.title": "Warenkorbsumme ignoriert die Menge",
    "gh.issues.msg.body":
        "Drei Shirts zu 10 Euro ergeben eine Summe von 10. Richtig wäre 30. Jeder Artikel hat `price` und `quantity`.",

    "gh.review-teammate.title": "Ein Review geben",
    "gh.review-teammate.story":
        "Tom hat Pull Request #7 geöffnet und bittet dich um ein Review. Die Checks sind grün. Das heißt noch nicht, dass der Code stimmt.",
    "gh.review-teammate.learn":
        'Beim Review liest du den Diff und genehmigst oder bittest um Änderungen. Tests prüfen nur, woran jemand gedacht hat, also lies die Zeilen selbst. Mit `gh pr review` gibst du dein Urteil ab: `--approve` oder `--request-changes --body "..."`.',
    "gh.review-teammate.goal.read": "Lies den Diff mit `gh pr diff`",
    "gh.review-teammate.goal.request": "Bitte um Änderungen und sag, was falsch ist",
    "gh.review-teammate.goal.approve": "Genehmige, sobald Tom es behoben hat",
    "gh.review-teammate.goal.merge": "Merge ihn",
    "gh.review-teammate.hint1": "Sieh dir an, was der Pull Request ändert.",
    "gh.review-teammate.hint2": "10% Rabatt heißt, der Kunde zahlt 90%. Was berechnet diese Zeile?",
    "gh.review-teammate.hint3": "Bitte um Änderungen und begründe es.",
    "gh.review-teammate.hint4": "Lies den neuen Diff, dann genehmige und merge.",
    "gh.review-teammate.done": "Du hast gerade verhindert, dass jede große Bestellung für ein Zehntel verkauft wird.",
    "gh.review-teammate.fail.approved-bug":
        "Du hast den Fehler genehmigt: Jede Bestellung ab zehn Stück würde nur 10% des Preises kosten.",
    "gh.review-teammate.msg.body": "Bestellungen ab 10 Stück bekommen 10% Rabatt. Schaust du drüber?",
    "gh.review-teammate.msg.fixed": "Gut gesehen! Jetzt werden 90% berechnet. Schau bitte noch mal.",

    "gh.protected-main.title": "Geschützter main-Branch",
    "gh.protected-main.story":
        "Du hast einen Tippfehler behoben und auf `main` committet. Seit heute Morgen ist `main` geschützt.",
    "gh.protected-main.learn":
        "Branch Protection verhindert direkte Pushes und kann grüne Checks verlangen. Der Commit ist nicht verloren: Pack ihn auf einen Branch, öffne einen Pull Request und bring danach dein lokales `main` wieder auf Stand.",
    "gh.protected-main.goal.try": "Versuche, `main` zu pushen",
    "gh.protected-main.goal.merge": "Bring den Fix über einen Pull Request in `main`",
    "gh.protected-main.goal.sync": "Sorge dafür, dass dein lokales `main` wieder `origin/main` entspricht",
    "gh.protected-main.hint1": "Schau, was GitHub sagt.",
    "gh.protected-main.hint2": "Ein neuer Branch beginnt da, wo du stehst, dein Commit kommt also mit.",
    "gh.protected-main.hint3": "Pull Request öffnen, Checks abwarten, mergen.",
    "gh.protected-main.hint4":
        "Ein Squash-Merge erzeugt einen neuen Commit, setze dein lokales `main` also auf den von GitHub zurück.",
    "gh.protected-main.done":
        "Geschützte Branches sind in Teams der Normalfall. Jetzt kennst du den Weg an der Ablehnung vorbei, ohne Force.",

    "gh.first-workflow.title": "Dein erster Workflow",
    "gh.first-workflow.story": "Niemand führt vor dem Pushen die Tests aus. Lass GitHub das bei jedem Push erledigen.",
    "gh.first-workflow.learn":
        "Ein Workflow ist eine YAML-Datei in `.github/workflows/`. `on` legt fest, wann er läuft. Jeder Job läuft auf einer frischen Maschine, und seine Schritte nacheinander. Die Maschine ist leer, deshalb holt der erste Schritt deinen Code.",
    "gh.first-workflow.goal.file": "Füge einen Workflow hinzu, der bei Push läuft, und bring ihn nach `main`",
    "gh.first-workflow.goal.green": "Erreiche einen grünen Lauf, der `npm test` ausführt",
    "gh.first-workflow.goal.view": "Sieh dir den Lauf mit `gh run view` an",
    "gh.first-workflow.hint1": "Lege die Datei im Editor an. Rücke mit Leerzeichen ein, nie mit Tabs.",
    "gh.first-workflow.hint2": "Code holen, installieren, testen.",
    "gh.first-workflow.hint3": "Committe und pushe sie wie jede andere Datei.",
    "gh.first-workflow.hint4": "Jeder Push hat einen Lauf gestartet.",
    "gh.first-workflow.done": "Ab jetzt wird jeder Push getestet, ohne dass jemand daran denken muss.",

    "gh.red-build.title": "Roten Build reparieren",
    "gh.red-build.story":
        "Dein Pull Request „Show prices with tax“ hat einen roten Check, und `main` nimmt nur grüne an.",
    "gh.red-build.learn":
        "Lies das Log, bevor du rätst. `gh run view --log-failed` zeigt nur die fehlgeschlagenen Schritte. Pushe den Fix auf denselben Branch, dann laufen die Checks erneut.",
    "gh.red-build.goal.log": "Lies das Log des fehlgeschlagenen Schritts mit `gh run view --log-failed`",
    "gh.red-build.goal.green": "Mach die Checks grün",
    "gh.red-build.goal.merge": "Merge den Pull Request",
    "gh.red-build.hint1": "Welcher Check ist rot?",
    "gh.red-build.hint2": "Lies, was der Test erwartet hat.",
    "gh.red-build.hint3": "Der Steuersatz ist 19%.",
    "gh.red-build.hint4": "Alles grün? Dann merge.",
    "gh.red-build.done": "Der Check hat 90% Steuer gefunden, bevor es ein Kunde tat.",

    "gh.triggers.title": "Zur richtigen Zeit laufen",
    "gh.triggers.story":
        "Der Workflow läuft bei jedem Push auf jeden Branch, sogar für ein Komma in der README. Das kostet Minuten und Wartezeit.",
    "gh.triggers.learn":
        "`on` kann nach Branch und Pfad filtern. Üblich ist: bei Pull Requests in `main` und bei Pushes auf `main` laufen, und reine Doku-Änderungen überspringen.",
    "gh.triggers.goal.scope": "Nur bei Pull Requests in `main` und Pushes auf `main` laufen",
    "gh.triggers.goal.docs": "Pushes überspringen, die nur Markdown-Dateien ändern",
    "gh.triggers.goal.pr": "Öffne einen Pull Request, auf dem der neue Workflow grün durchläuft",
    "gh.triggers.hint1": "Öffne den Workflow.",
    "gh.triggers.hint2": "Ersetze `on: push` durch das hier.",
    "gh.triggers.hint3": "Committe und pushe auf `main`.",
    "gh.triggers.hint4": "Probiere es jetzt mit einem kleinen Branch.",
    "gh.triggers.done": "Der Workflow läuft jetzt nur noch, wenn er dir etwas sagen kann.",

    "gh.matrix.title": "Mehrere Versionen testen",
    "gh.matrix.story":
        "Manche Kunden laufen noch auf Node 22, die neuesten Server auf Node 26. Die Tests sollen überall grün sein.",
    "gh.matrix.learn":
        "Eine Matrix startet für jeden Wert eine eigene Kopie des Jobs. Den Wert bekommst du mit `${{ matrix.node }}`.",
    "gh.matrix.goal.matrix": "Gib dem Test-Job eine Matrix",
    "gh.matrix.goal.green": "Mach die Tests auf Node 22, 24 und 26 grün",
    "gh.matrix.hint1": "Füge das im Job über `steps` ein.",
    "gh.matrix.hint2": "Richte die Version der jeweiligen Kopie ein.",
    "gh.matrix.hint3": "Pushe und sieh dir die Jobs an.",
    "gh.matrix.done": "Eine Job-Beschreibung, drei Maschinen.",

    "gh.jobs.title": "Erst bauen, dann ausliefern",
    "gh.jobs.story":
        "Die Tests sind grün. Jetzt soll der Shop automatisch gebaut und ausgeliefert werden, aber nur von `main` und nur nach den Tests. Gebaut wird der Shop mit `npm run build` nach `dist/`, ausgeliefert mit `./scripts/deploy.sh`.",
    "gh.jobs.learn":
        "Jobs laufen parallel, außer `needs` ordnet sie. Jeder Job hat seine eigene Maschine, deshalb wird der Build als Artefakt weitergereicht. `if` hält das Deployment von Pull Requests fern. `actions/upload-artifact` speichert es, `actions/download-artifact` holt es.",
    "gh.jobs.goal.build": "Füge einen Build-Job hinzu, der nach den Tests läuft",
    "gh.jobs.goal.guard": "Füge nach dem Build einen Deploy-Job hinzu, der nur auf `main` läuft",
    "gh.jobs.goal.green": "Liefere erfolgreich von `main` aus",
    "gh.jobs.hint1": "Der Build-Job lädt `dist` hoch.",
    "gh.jobs.hint2": "Der Deploy-Job lädt es herunter und startet das Deploy-Skript.",
    "gh.jobs.hint3": "Pushe und beobachte die drei Jobs.",
    "gh.jobs.done": "Testen, bauen, ausliefern: Das ist eine Delivery-Pipeline.",

    "gh.secrets.title": "Geheimnisse geheim halten",
    "gh.secrets.story":
        "Jemand hat das Deploy-Token direkt in den Workflow geschrieben. Das Team hat es gesperrt, deshalb schlägt das Deployment fehl. Das neue Token ist `shp_live_q7m4x9`. Es darf nie im Repository auftauchen.",
    "gh.secrets.learn":
        'Speichere es als Repository-Secret und lies es mit `${{ secrets.NAME }}`. GitHub maskiert es in Logs. Gib dem Job nur die Rechte, die er braucht. Ein einmal committetes Token muss gesperrt werden: Die Zeile zu löschen reicht nicht. Im Terminal: `gh secret set NAME --body "..."`.',
    "gh.secrets.goal.secret": "Speichere das neue Token als Secret `DEPLOY_TOKEN`",
    "gh.secrets.goal.clean": "Lass den Workflow das Secret statt des alten Tokens lesen",
    "gh.secrets.goal.green": "Liefere erfolgreich von `main` aus",
    "gh.secrets.hint1": "Secrets liegen in den Repository-Einstellungen, nicht in Dateien.",
    "gh.secrets.hint2": "Ersetze das Token im Workflow.",
    "gh.secrets.hint3": "Freiwillig und gute Praxis: Der Job muss nur lesen.",
    "gh.secrets.hint4": "Pushe und prüfe den Lauf.",
    "gh.secrets.done": "Das Token liegt an einem sicheren Ort, und im Log steht `***`, falls etwas es ausgibt.",
    "gh.secrets.fail.committed":
        "Das neue Token steht jetzt in der Git-Historie. Es müsste schon wieder gesperrt werden.",

    "gh.release.title": "Ein Release veröffentlichen",
    "gh.release.story": "Version 1.0 ist fertig. Ein gepushter Tag soll das Release von allein erstellen.",
    "gh.release.learn":
        'Ein Workflow kann bei Tags starten. Für ein Release braucht er `contents: write`, und `gh` braucht ein Token in `GH_TOKEN`. `github.token` wird für jeden Lauf neu erzeugt. Der Schritt ist `gh release create "$GITHUB_REF_NAME" --generate-notes`: Die Variable enthält den Tag.',
    "gh.release.goal.file": "Füge einen Workflow hinzu, der bei Tags wie `v1.0.0` läuft, nicht bei normalen Pushes",
    "gh.release.goal.tag": "Erstelle den Tag `v1.0.0` und pushe ihn",
    "gh.release.goal.release": "Lass den Workflow das Release veröffentlichen",
    "gh.release.hint1": "Leg dafür eine eigene Datei an.",
    "gh.release.hint2": "Das ist der ganze Workflow.",
    "gh.release.hint3": "Pushe zuerst den Workflow: Der Tag muss ihn enthalten.",
    "gh.release.hint4": "Dann taggen und den Tag pushen.",
    "gh.release.done": "Du hast v1.0.0 mit einem `git push` ausgeliefert.",
    "gh.release.fail.by-hand": "Du hast das Release von Hand veröffentlicht. Der Workflow soll das tun.",
    "gh.ui.part.start": "Zum Einstieg",
    "gh.ui.wantsToMergeYou": "Du möchtest {head} in {base} mergen",
    "gh.ui.approvedYou": "Du hast diese Änderungen genehmigt",
    "gh.ui.requestedChangesYou": "Du hast Änderungen angefordert",
    "gh.ui.commentedYou": "Du hast kommentiert",
    "gh.ui.yourFork": "Dein Fork",
    "gh.ui.assets": "Dateien",
    "gh.merge-conflict.title": "Einen Merge-Konflikt lösen",
    "gh.merge-conflict.story":
        "Dein Pull Request #1 senkt die Grenze für kostenlosen Versand auf 30. Bevor er gemergt wurde, hat Tom in der Zeile direkt daneben die Versandkosten geändert, und das ist in `main` gelandet. Jetzt meldet GitHub, dass dein Branch Konflikte hat.",
    "gh.merge-conflict.learn":
        "GitHub kann nicht zwischen zwei Änderungen an derselben Stelle wählen, das machst du auf deinem Branch: `git fetch`, dann `git merge origin/main`. Git schreibt beide Fassungen zwischen `<<<<<<<` und `>>>>>>>` in die Datei. Bearbeite die Datei, bis sie stimmt, und entferne die Markierungszeilen, dann `git add`, `git commit` und `git push`. Solange ein Pull Request Konflikte hat, laufen seine Workflows nicht. Danach zeigt `gh pr checks` die Checks, und `gh pr merge` mergt.",
    "gh.merge-conflict.goal.resolve":
        "Merge `main` in deinen Branch und behalte deine Grenze von 30 und Toms Kosten von 5.9",
    "gh.merge-conflict.goal.checks": "Pushe das Ergebnis und bekomme grüne Checks",
    "gh.merge-conflict.goal.merge": "Merge den Pull Request",
    "gh.merge-conflict.hint1": "Hol das neueste `main` in deinen Branch.",
    "gh.merge-conflict.hint2": "Das soll in `src/shipping.js` stehen: beide Änderungen und keine Markierungszeilen.",
    "gh.merge-conflict.hint3": "Sag Git, dass die Datei gelöst ist, schließe den Merge ab und pushe.",
    "gh.merge-conflict.hint4": "Die Checks sind erneut gelaufen. Merge.",
    "gh.merge-conflict.done":
        "Beide Änderungen sind in `main`. Ein Konflikt ist kein Fehler: Git fragt dich, welche Zeilen richtig sind.",
    "gh.merge-conflict.fail.direct-push": "Du hast direkt auf `main` gepusht, statt den Pull Request zu mergen.",
    "gh.merge-conflict.fail.lost-change":
        "In `main` fehlt eine der beiden Änderungen. Die Grenze muss 30 sein und die Kosten 5.9.",
    "gh.fork.title": "Mit einem Fork beitragen",
    "gh.fork.story":
        "Diesmal gehörst du nicht zum Team. Der Lumo-Shop ist öffentlich, und du hast in `src/greeting.js` einen Tippfehler gefunden: `Welcom`. Du darfst das Repository lesen, aber nicht darauf pushen.",
    "gh.fork.learn":
        "Ein Fork ist deine eigene Kopie eines Repositorys auf GitHub. `gh repo fork --remote` legt ihn an, macht ihn zu deinem `origin` und benennt das Original in `upstream` um. Pushe einen Branch in deinen Fork, dann öffnet `gh pr create` von dort einen Pull Request ins Original, wo ein Maintainer entscheidet. Workflows für einen Pull Request aus einem Fork bekommen keine Secrets. Nach dem Merge hängt dein Fork hinterher: `gh repo sync you/shop` bringt sein `main` auf den neuesten Stand.",
    "gh.fork.goal.fork": "Forke das Repository",
    "gh.fork.goal.open": "Öffne aus deinem Fork einen Pull Request, der den Tippfehler behebt",
    "gh.fork.goal.sync": "Bringe nach dem Merge das `main` deines Forks auf den neuesten Stand",
    "gh.fork.hint1": "Lege deine eigene Kopie an und richte deinen Klon darauf aus.",
    "gh.fork.hint2": "Behebe den Tippfehler auf einem Branch und pushe ihn in deinen Fork.",
    "gh.fork.hint3": "Öffne den Pull Request. `gh` schickt ihn an das Original.",
    "gh.fork.hint4": "Lena hat ihn gemergt. Dein Fork weiß davon noch nichts.",
    "gh.fork.done": "Fork, Branch, Pull Request, Sync: So trägst du zu Open-Source-Projekten bei.",
    "gh.fork.msg.merged": "Gut gesehen, danke! Ist gemergt.",
    "gh.fork.msg.notYet": "Danke! Aber da steht noch nicht `Welcome`. Schaust du noch mal in `src/greeting.js`?",
    "gh.cache.title": "Abhängigkeiten cachen",
    "gh.cache.story":
        "Jeder Lauf lädt alle 214 Pakete neu herunter. Heb den Download auf, damit der nächste Lauf ihn nutzen kann.",
    "gh.cache.learn":
        "Jeder Job startet auf einer leeren Maschine. Ein Cache bewahrt Dateien unter einem Schlüssel zwischen den Läufen auf. `actions/setup-node` macht das für npm mit `cache: npm`: Gespeichert wird der Download-Ordner von npm, nicht `node_modules`, das `npm ci` ohnehin löscht. Der Schlüssel enthält einen Hash von `package-lock.json`, eine neue Abhängigkeit ergibt also einen neuen Cache. Der erste Lauf findet nichts und speichert einen Cache, wenn der Job erfolgreich ist, der nächste stellt ihn wieder her. `gh run rerun` mit einer ID aus `gh run list` startet den Lauf erneut, und `gh run view` mit dieser ID und `--log` zeigt, was passiert ist.",
    "gh.cache.goal.cache": "Richte einen Cache für npm ein und bekomme einen grünen Lauf auf `main`",
    "gh.cache.goal.hit": "Starte ihn erneut und lass diesen Lauf den Cache wiederherstellen",
    "gh.cache.goal.log": "Finde den wiederhergestellten Cache im Log mit `gh run view` und `--log`",
    "gh.cache.hint1": "`actions/setup-node` kann das Cachen übernehmen. Ergänze dort eine Zeile.",
    "gh.cache.hint2": "Pushe. Dieser Lauf findet keinen Cache und speichert am Ende einen.",
    "gh.cache.hint3": "Lass denselben Commit noch einmal laufen. Die ID steht in der Liste.",
    "gh.cache.hint4": "Lies das Log dieses Laufs.",
    "gh.cache.done":
        "Der zweite Lauf hat die Pakete aus dem Cache genommen. In einem echten Projekt spart das bei jedem Lauf Zeit.",
    "gh.manual-run.title": "Von Hand deployen",
    "gh.manual-run.story":
        "Nicht jeder Push soll live gehen. Du willst deployen, wenn du es sagst, und wählen, wohin: `staging` zum Anschauen, `production` für die Kunden. Gebaut wird der Shop mit `npm run build`, ausgeliefert mit `./scripts/deploy.sh staging` oder `./scripts/deploy.sh production`.",
    "gh.manual-run.learn":
        "Mit `on: workflow_dispatch` startest du einen Workflow selbst, mit `gh workflow run` oder über einen Button auf GitHub. Seine `inputs` werden beim Start ausgefüllt, und Schritte lesen sie mit `${{ inputs.environment }}`. Reiche sie über `env` weiter, statt sie in einen Befehl einzusetzen. Die Datei muss auf dem Standard-Branch liegen, bevor man sie starten kann. Zum Starten: `gh workflow run deploy.yml -f environment=staging`.",
    "gh.manual-run.goal.file":
        "Bring einen Workflow nach `main`, den du von Hand startest, mit einem Input `environment`, und der bei einem Push nicht deployt",
    "gh.manual-run.goal.staging": "Starte ihn für `staging` und liefere aus",
    "gh.manual-run.goal.production": "Starte ihn auch für `production`",
    "gh.manual-run.hint1": "Lege eine neue Datei für das Deployment an.",
    "gh.manual-run.hint2": "Das ist der ganze Workflow.",
    "gh.manual-run.hint3": "Er muss auf `main` liegen, bevor GitHub ihn ausführen kann.",
    "gh.manual-run.hint4": "Starte ihn für Staging und sieh dir den Lauf an.",
    "gh.manual-run.hint5": "Staging sieht gut aus. Jetzt Production.",
    "gh.manual-run.done": "Ein Workflow, zwei Ziele, und nichts geht live, ohne dass es jemand will.",
    "gh.manual-run.fail.wrong-target":
        "Der Lauf hat woandershin ausgeliefert, als der Input sagte. Das Skript muss den Wert von `inputs.environment` bekommen.",
    "gh.release-files.title": "Dateien an ein Release hängen",
    "gh.release-files.story":
        "Der Release-Workflow läuft, aber die Kunden wollen den gebauten Shop herunterladen. Version 1.1 soll die Dateien aus `dist/` mitbringen.",
    "gh.release-files.learn":
        'Ein Release kann Dateien mitbringen, sogenannte Assets. Baue sie zuerst, im selben Job, und lass dann `softprops/action-gh-release` das Release erstellen und alles hochladen, was auf `files` passt. `generate_release_notes: true` schreibt die Notizen. Die Action braucht `contents: write` und nutzt `github.token` von selbst. Sie stammt nicht von GitHub: Bei fremden Actions ist ein voller Commit-SHA sicherer als `@v3`. Ohne Action heißt es `gh release create "$GITHUB_REF_NAME" dist/* --generate-notes`. Tagge mit `git tag v1.1.0` und pushe den Tag.',
    "gh.release-files.goal.workflow":
        "Lass den Release-Workflow den Shop bauen und die Dateien in `dist/` anhängen, mit erzeugten Notizen",
    "gh.release-files.goal.tag": "Erstelle den Tag `v1.1.0` und pushe ihn",
    "gh.release-files.goal.release": "Lass den Workflow das Release mit beiden Dateien veröffentlichen",
    "gh.release-files.hint1": "Der Workflow von Version 1.0 ist schon da.",
    "gh.release-files.hint2": "Erst bauen, dann die Dateien an die Action geben.",
    "gh.release-files.hint3": "Pushe die Änderung vor dem Tag: Der Tag muss sie enthalten.",
    "gh.release-files.hint4": "Taggen, pushen und das Release ansehen. Ging ein Tag zu früh raus, nimm `v1.1.1`.",
    "gh.release-files.done":
        "Kunden können v1.1.0 direkt von der Release-Seite herunterladen. Das war die letzte Lektion des Kurses.",
    "gh.release-files.fail.by-hand":
        "Du hast das Release von Hand veröffentlicht. Der Workflow soll die Dateien bauen und anhängen.",
};

export default github;
