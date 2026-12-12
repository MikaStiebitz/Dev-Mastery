/** Shell, home, course map, account button. Level, exercise, exam and certificate texts are in their own files. */

export const coreEn = {
    "meta.title": "Robotics Mastery - Electronics, Kinematics and Control",
    "meta.description":
        "Learn robotics from Ohm's law to inverse kinematics and PID control: circuits, sensors, motors, coordinate frames, robot arms and mobile robots. Interactive, free in your browser.",

    "nav.main": "Main navigation",
    "nav.home": "Home",
    "nav.courses": "Courses",
    "nav.achievements": "Achievements",
    "nav.cheatsheet": "Formulas",
    "cheatsheet.title": "Robotics formula sheet",
    "cheatsheet.intro":
        "The formulas and rules of thumb from the courses: electronics, transforms, kinematics, control. Every one with its units.",
    "nav.language": "Language",
    "nav.xp": "{xp} XP",
    "nav.starOnGithub": "Star us on GitHub",
    "nav.skip": "Skip to content",

    "account.nav.signIn": "Sign in",
    "account.nav.signInHint": "Sign in to save your progress to an account",
    "account.nav.account": "Account: {username}",
    "account.nav.saved": "Saved",
    "account.nav.status.idle": "Not signed in",
    "account.nav.status.synced": "Progress saved to your account",
    "account.nav.status.syncing": "Saving to your account",
    "account.nav.status.offline": "Offline, your progress will be saved later",
    "account.nav.status.paused": "Saving is paused",

    "footer.tagline": "How robots sense, move and stay on target: electronics, maths and control, hands-on.",
    "footer.privacy":
        "Everything runs in your browser. Your answers and progress stay on your device unless you sign in.",
    "footer.nav": "Footer navigation",
    "footer.source": "Source code",
    "footer.imprint": "Imprint",
    "footer.update": "A new version is available.",
    "footer.reload": "Reload",

    "home.kicker": "Electronics · Kinematics · Control",
    "home.title": "Understand robots.",
    "home.titleAccent": "Down to the math.",
    "home.subtitle":
        "Three courses from Ohm's law to inverse kinematics and PID tuning. Size real circuits, move robot arms, tune controllers. No hardware, no sign-up.",
    "home.start": "Start learning",
    "home.continue": "Continue",
    "home.upNext": "Up next: {level}",
    "home.stat.levels": "Levels",
    "home.stat.stars": "Stars",
    "home.stat.courses": "Courses done",
    "home.pathTitle": "From the first resistor to a robot that holds its target.",
    "home.pathIntro":
        "Start where you are. A course opens when you finish the one before it, or when the placement question sends you ahead.",
    "home.practice.title": "Practice, not just reading",
    "home.practice.arm.title": "Move robot arms",
    "home.practice.arm.text":
        "Drive joints with sliders, then compute the angles yourself and watch the arm land on the target.",
    "home.practice.circuit.title": "Size real circuits",
    "home.practice.circuit.text":
        "Pick resistors from the E12 series for LEDs and dividers, flip H-bridge switches without a short.",
    "home.practice.pid.title": "Tune controllers",
    "home.practice.pid.text": "Slide Kp, Ki and Kd and watch the step response redraw until it meets the spec.",
    "home.practice.calc.title": "Calculate with a calculator",
    "home.practice.calc.text":
        "Where the numbers get harder, a scientific calculator with sin, atan2 and degrees is built in.",
    "home.labLink": "Open the lab: every model, free play",
    "home.heroLabel": "A robot arm that follows the point you touch, solved with inverse kinematics",
    "home.heroOut": "out of reach",
    "home.heroHint": "Point at the drawing: the arm follows.",
    "home.cta.title": "Every robot starts with U = R · I.",
    "home.cta.button": "Start with the basics",

    "course.progress": "{done} of {total} levels",
    "course.stars": "{stars} of {max} stars",
    "course.start": "Start course",
    "course.continue": "Continue",
    "course.review": "Review",
    "course.locked": "Opens after the previous course",
    "course.open": "Open anyway",
    "course.exam": "Final exam",
    "course.examLocked": "Finish every level to unlock the exam",
    "course.examPassed": "Passed with {percent}%",
    "course.certificate": "Certificate",
    "course.levelCount": "{count} levels",
    "course.status.done": "Done",
    "course.status.next": "Next",
    "course.status.locked": "Locked",

    "kind.lesson": "Lesson",
    "kind.quiz": "Quiz",
    "kind.order": "Order",
    "kind.match": "Match",

    "stars.label": "{count} of 3 stars",

    "notFound.title": "Page not found",
    "notFound.body": "The robot drove past the edge of the map. Check the address, or go back.",
    "notFound.home": "Back home",
} as const;

export const coreDe: Record<keyof typeof coreEn, string> = {
    "meta.title": "Robotics Mastery - Elektronik, Kinematik und Regelung",
    "meta.description":
        "Lerne Robotik vom ohmschen Gesetz bis zur inversen Kinematik und PID-Regelung: Schaltungen, Sensoren, Motoren, Koordinatensysteme, Roboterarme und mobile Roboter. Interaktiv, kostenlos im Browser.",

    "nav.main": "Hauptnavigation",
    "nav.home": "Start",
    "nav.courses": "Kurse",
    "nav.achievements": "Erfolge",
    "nav.cheatsheet": "Formeln",
    "cheatsheet.title": "Robotik-Formelsammlung",
    "cheatsheet.intro":
        "Die Formeln und Faustregeln aus den Kursen: Elektronik, Transformationen, Kinematik, Regelung. Jede mit ihren Einheiten.",
    "nav.language": "Sprache",
    "nav.xp": "{xp} XP",
    "nav.starOnGithub": "Gib uns einen Stern auf GitHub",
    "nav.skip": "Zum Inhalt springen",

    "account.nav.signIn": "Anmelden",
    "account.nav.signInHint": "Melde dich an, um deinen Fortschritt in einem Konto zu speichern",
    "account.nav.account": "Konto: {username}",
    "account.nav.saved": "Gespeichert",
    "account.nav.status.idle": "Nicht angemeldet",
    "account.nav.status.synced": "Fortschritt im Konto gespeichert",
    "account.nav.status.syncing": "Wird im Konto gespeichert",
    "account.nav.status.offline": "Offline, dein Fortschritt wird später gespeichert",
    "account.nav.status.paused": "Speichern pausiert",

    "footer.tagline":
        "Wie Roboter messen, sich bewegen und ihr Ziel halten: Elektronik, Mathe und Regelung zum Anfassen.",
    "footer.privacy":
        "Alles läuft in deinem Browser. Antworten und Fortschritt bleiben auf deinem Gerät, solange du dich nicht anmeldest.",
    "footer.nav": "Navigation im Fußbereich",
    "footer.source": "Quellcode",
    "footer.imprint": "Impressum",
    "footer.update": "Es gibt eine neue Version.",
    "footer.reload": "Neu laden",

    "home.kicker": "Elektronik · Kinematik · Regelung",
    "home.title": "Roboter verstehen.",
    "home.titleAccent": "Bis in die Mathe.",
    "home.subtitle":
        "Drei Kurse vom ohmschen Gesetz bis zur inversen Kinematik und zum PID-Tuning. Dimensioniere echte Schaltungen, bewege Roboterarme, stelle Regler ein. Ohne Hardware, ohne Anmeldung.",
    "home.start": "Jetzt lernen",
    "home.continue": "Weitermachen",
    "home.upNext": "Als Nächstes: {level}",
    "home.stat.levels": "Level",
    "home.stat.stars": "Sterne",
    "home.stat.courses": "Kurse geschafft",
    "home.pathTitle": "Vom ersten Widerstand zum Roboter, der sein Ziel hält.",
    "home.pathIntro":
        "Starte dort, wo du stehst. Ein Kurs öffnet sich, wenn du den vorherigen abgeschlossen hast oder die Einstiegsfrage dich weiterschickt.",
    "home.practice.title": "Üben statt nur lesen",
    "home.practice.arm.title": "Roboterarme bewegen",
    "home.practice.arm.text":
        "Steuere die Gelenke mit Schiebereglern, dann berechne die Winkel selbst und sieh den Arm im Ziel landen.",
    "home.practice.circuit.title": "Echte Schaltungen dimensionieren",
    "home.practice.circuit.text":
        "Wähle Widerstände aus der E12-Reihe für LEDs und Teiler, schalte H-Brücken ohne Kurzschluss.",
    "home.practice.pid.title": "Regler einstellen",
    "home.practice.pid.text":
        "Schiebe Kp, Ki und Kd und sieh, wie sich die Sprungantwort neu zeichnet, bis sie die Vorgaben erfüllt.",
    "home.practice.calc.title": "Mit Taschenrechner rechnen",
    "home.practice.calc.text":
        "Wo die Zahlen schwieriger werden, ist ein wissenschaftlicher Rechner mit sin, atan2 und Grad eingebaut.",
    "home.labLink": "Zum Labor: alle Modelle zum freien Ausprobieren",
    "home.heroLabel": "Ein Roboterarm, der dem berührten Punkt folgt, gelöst mit inverser Kinematik",
    "home.heroOut": "außer Reichweite",
    "home.heroHint": "Zeig auf die Zeichnung: Der Arm folgt.",
    "home.cta.title": "Jeder Roboter beginnt mit U = R · I.",
    "home.cta.button": "Mit den Grundlagen starten",

    "course.progress": "{done} von {total} Leveln",
    "course.stars": "{stars} von {max} Sternen",
    "course.start": "Kurs starten",
    "course.continue": "Weitermachen",
    "course.review": "Wiederholen",
    "course.locked": "Öffnet sich nach dem vorherigen Kurs",
    "course.open": "Trotzdem öffnen",
    "course.exam": "Abschlussprüfung",
    "course.examLocked": "Schließe alle Level ab, um die Prüfung freizuschalten",
    "course.examPassed": "Bestanden mit {percent} %",
    "course.certificate": "Zertifikat",
    "course.levelCount": "{count} Level",
    "course.status.done": "Fertig",
    "course.status.next": "Als Nächstes",
    "course.status.locked": "Gesperrt",

    "kind.lesson": "Lektion",
    "kind.quiz": "Quiz",
    "kind.order": "Sortieren",
    "kind.match": "Zuordnen",

    "stars.label": "{count} von 3 Sternen",

    "notFound.title": "Seite nicht gefunden",
    "notFound.body": "Der Roboter ist über den Kartenrand gefahren. Prüfe die Adresse oder geh zurück.",
    "notFound.home": "Zurück zum Start",
};
