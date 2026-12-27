import { fillTemplate } from "@mastery/i18n/fillTemplate";

import { OAUTH_PROVIDER_NAMES, type OAuthProvider } from "./billing";
import { catalogString } from "@mastery/i18n/text";

/**
 * The account dialog's own strings. English and German are written here, the other languages come
 * from the shared catalogs (packages/i18n/src/locales, docs/translations.md). An app passes its active
 * language and can override any string with `messages`.
 *
 * The wording follows Git Mastery's account dialog, so the two games describe the same account in
 * the same words. What differs is what differs in fact: the account is shared by every Mastery app,
 * progress is saved per app, and deleting the account deletes all of it.
 */

export const accountStringsEn = {
    title: "Save your progress",
    description:
        "An account is optional. Everything you play is already saved on this device. With an account you can pick it up on another device, and the same account works in every Mastery app.",
    tabsLabel: "Sign in or create an account",
    tabSignIn: "Sign in",
    tabRegister: "Create account",
    sharedAccountNote: "Already have a Git Mastery account? Sign in with it here.",
    username: "Username",
    usernameHint: "3 to 20 characters: letters, numbers, hyphens and underscores.",
    usernameChecking: "Checking the name…",
    usernameAvailable: "This name is available.",
    password: "Password",
    passwordHint: "At least 8 characters.",
    noRecoveryWarning:
        "An email is optional. Without one there is no password reset, so add and confirm one later in your account, or write your password down.",
    signInAction: "Sign in",
    registerAction: "Create account",
    continueWithout: "Keep playing without an account",
    close: "Close",

    manageTitle: "Your account",
    manageDescription: "Your {app} progress is saved to your account automatically while you play.",
    syncNow: "Sync now",
    signOut: "Sign out",
    signOutHint: "Signing out leaves your progress on this device untouched.",
    save: "Save",
    cancel: "Cancel",

    changeUsername: "Change username",
    usernameChanged: "Username changed.",
    changePassword: "Change password",
    newPassword: "New password",
    passwordChanged: "Password changed.",
    passwordChangeHint: "Changing your password signs you out on every other device.",
    showPassword: "Show password",
    hidePassword: "Hide password",
    copyPassword: "Copy password",
    passwordCopied: "Password copied",

    dangerZone: "Careful from here",
    resetApp: "Reset {app} progress",
    resetAppHint: "Clears your {app} progress in your account and on this device. Your other Mastery apps keep theirs.",
    resetAppConfirm: "Reset all of your {app} progress? Every level starts again without stars. This cannot be undone.",
    resetAppAction: "Yes, reset",
    appReset: "{app} progress reset.",
    deleteAccount: "Delete account",
    deleteHint:
        "Deleting your account removes it from the server, together with the progress of every Mastery app saved to it. The progress on this device stays.",
    deleteWarningTitle: "This deletes your progress in every Mastery app.",
    deleteWarningBody:
        "Your account goes, and with it everything saved to it in Git Mastery, SQL Mastery and every other Mastery app. The progress on this device stays. This cannot be undone.",
    deletePasswordLabel: "Enter your password to confirm",
    deleteForever: "Delete permanently",
    deleted: "Account deleted.",

    "status.idle": "Not signed in",
    "status.syncing": "Saving to your account…",
    "status.synced": "Progress saved to your account",
    "status.offline": "Offline. Your progress will be saved when you are back online.",
    "status.paused": "Saving is paused. Try again later.",
    "status.pending": "{count} waiting",

    "error.invalid_credentials": "That username and password do not match.",
    "error.username_taken": "That username is already taken.",
    "error.weak_password": "Pick a longer or less common password (at least 8 characters).",
    "error.rate_limited": "Too many attempts. Wait a moment and try again.",
    "error.network_error": "Could not reach the server. Your progress is still saved on this device.",
    "error.storage_quota_exhausted": "Saving is paused for today. Your progress stays on this device.",
    "error.accounts_disabled": "Accounts are not available in this build.",
    "error.server_misconfigured": "The server is not set up correctly yet.",
    "error.unauthorized": "You are signed out. Sign in again to keep saving.",
    "error.unknown_app": "This app cannot save to accounts yet. Your progress is still saved on this device.",
    "error.unknown": "Something went wrong. Your progress is still saved on this device.",
    roleLabel: "What brings you here?",
    roleStudent: "I'm learning",
    roleStudentHint: "Play levels and join your teacher's class with a code.",
    roleTeacher: "I'm teaching",
    roleTeacherHint: "Build a class from any levels and follow every student's progress.",
    roleRequired: "Choose whether you are learning or teaching.",
    "error.username.required": "Enter a username.",
    "error.username.too_short": "That username is too short (at least 3 characters).",
    "error.username.too_long": "That username is too long (at most 20 characters).",
    "error.username.charset": "Use only letters, numbers, hyphens and underscores.",
    "error.username.inappropriate": "Please pick a different username.",
    "error.username.reserved": "That username is reserved.",
    "error.username.needs_letter_or_digit": "Usernames need at least one letter or number.",
    "error.password.required": "Enter your password.",
    "error.password.too_short": "Your password needs at least 8 characters.",
    "error.password.too_long": "That password is too long (at most 256 characters).",
    providerSignIn: "Continue with {provider}",
    providersLabel: "Sign in with another account",
    orDivider: "or with a username",
    forgotPassword: "Forgot your password?",
    resetTitle: "Reset your password",
    resetHint: "Enter the email you confirmed in your account. We send a link that works for one hour.",
    resetEmailLabel: "Email",
    resetSend: "Send link",
    resetSent: "If an account has this confirmed address, the link is on its way. Check your inbox.",
    back: "Back",
    emailSection: "Email",
    emailHint: "Optional. With a confirmed address you can reset a forgotten password.",
    emailVerified: "Confirmed",
    emailUnverified: "Not confirmed yet. Open the link in the mail we sent you.",
    emailResend: "Send the link again",
    emailSave: "Save email",
    emailRemove: "Remove email",
    emailSent: "We sent a confirmation link to {email}.",
    currentPassword: "Current password",
    providersSection: "Ways to sign in",
    providerLinked: "Linked",
    providerNotLinked: "Not linked",
    providerLink: "Link",
    providerUnlink: "Unlink",
    providerLinkLabel: "Link {provider}",
    providerUnlinkLabel: "Unlink {provider}",
    providerLinkedNotice: "{provider} is now linked to your account.",
    signInArtCaption: "One save, wherever you sign in.",
    purchasesSection: "Purchases",
    restorePurchases: "Restore purchases",
    restored: "Restored purchases: {count}.",
    nothingToRestore: "Everything you bought is already here.",
    manageBilling: "Receipts and invoices",
    proTitle: "This is a Pro level",
    proExamTitle: "This is a Pro exam",
    proExamLabel: "Pro exam",
    proBody:
        "Most of Dev Mastery is free and stays free. Pro is a one-time purchase that unlocks the pro levels in every app, plus skins and a supporter badge.",
    proPerkCourses: "The pro levels and their exams in every app",
    proPerkAi: "An AI tutor in every app, with practice rounds, mock interviews and a voice you can talk to",
    proPerkPresets: "Agent presets and the bundle generator in Agentic Mastery",
    proPerkSkins: "Five Pro skins for every app",
    proPerkBadge: "A supporter badge in the hub",
    proPerkSupport: "You help keep Dev Mastery ad-free and mostly free for everyone",
    proUnlock: "Get Pro",
    proPriceLine: "{price} once, no subscription. One purchase for every app.",
    proHaveIt: "Already have Pro? Sign in",
    proBadge: "Pro",
    proLevelLabel: "Pro level",
    proCourseHint: "The first {count} levels are free, the rest come with Pro.",
    proCourseOwned: "Unlocked with your Pro.",
    proSection: "Dev Mastery Pro",
    proActive: "Pro is active on this account. Thank you!",
    proInactive: "Pro unlocks the pro levels, skins and a supporter badge in every app.",
    supportProCosts: "The domains, servers and new levels cost money, and one developer pays for them.",
    supportProNudge:
        "{count} levels solved, nice! The domains, servers and new levels cost money, and one developer pays for them.",
    supportProText: "The best way to support this: you get something back for it.",
    supportOrDonate: "Or just donate",
    proSeeOffer: "See what Pro includes",
    proSkins: "Skins",
    proSkinDefault: "App look",
    proSkinLocked: "Skins come with Pro.",
    proPrice: "{price} once",
    inclVat: "incl. VAT",
    oneTime: "one-time, no subscription",
    signInToBuy: "Sign in to buy",
    signInToBuyHint: "Pro belongs to your account, so it works on every device and in every app.",
    toCheckout: "Buy Pro",
    toCheckoutHint: "You pay on Stripe's secure page.",
    purchaseDone: "Thank you! Pro is unlocked.",
    purchasePending: "Payment received. Unlocking can take a few seconds.",
    purchaseCancelled: "Payment cancelled. Nothing was charged.",
    owned: "You have Pro",
    billingOff: "Buying is not available yet.",
    proSkinPreview: "Tap a skin to try it on this page. With Pro it stays, in every app.",
    proSkinPreviewing: "Preview. Leave the page and it is gone.",
    ownedThanks: "Thank you for supporting Dev Mastery. You make this possible.",
    celebrateTitle: "Thank you! You're Pro now.",
    celebrateUnlocking: "One moment, unlocking Pro for you…",
    celebrateSlow:
        "This takes longer than usual. Your payment is safe: reload this page in a minute, or write to support@devmastery.org.",
    celebrateNote:
        "Honestly, this means a lot to me. I build Dev Mastery on my own, and your purchase pays for servers and domains and buys me time for new levels. That is what keeps almost everything here free for everyone. Thank you for making it possible.",
    celebrateSignature: "Mika, who builds Dev Mastery",
    celebrateUnlocked: "Unlocked for you",
    celebrateSkins: "Try on a skin right away",
    celebrateContinue: "Let's go",
    celebrateBack: "Back to my level",
    celebrateConfetti: "More confetti",
    celebrateTutor: "Your AI tutor",
    celebrateTutorText:
        "It sits at the bottom of every page. Ask for a hint in a level, practise with question rounds or talk to it.",
    celebrateTutorTry: "Try the tutor",
    wallAsk: "Want to be in the Hall of Fame?",
    wallText: "It is on devmastery.org and names people who back Dev Mastery. You are only on it if you say so.",
    wallName: "Name on the board",
    wallConsent: "Everyone can see this name. You can change or remove it there at any time.",
    wallEnter: "Add my name",
    wallNo: "No thanks",
    wallDone: "You're in the Hall of Fame.",
    wallSee: "See it",
    wallBadName: "Please choose another name.",
    wallFailed: "That didn't work. Try again later, or add your name on devmastery.org.",
    "error.email_in_use":
        "Another account already uses this address. Sign in to it the way you did before, then link this one there.",
    "error.provider_in_use": "This {provider} account already belongs to another Dev Mastery account.",
    "error.cancelled": "Sign-in was cancelled.",
    "error.provider_failed": "Sign-in with {provider} did not work. Please try again.",
    "error.provider_unavailable": "Sign-in with {provider} is not available yet.",
    "error.expired": "That sign-in took too long. Please try again.",
    "error.invalid_email": "That does not look like an email address.",
    "error.mail_limit": "Too many mails in one hour. Please try again later.",
    "error.email_unavailable": "Sending mail is not available yet.",
    "error.reauth_required": "For your safety, sign in again first, then try once more.",
    "error.needs_password": "Set a password first; otherwise you could not sign in any more.",
    "error.no_email": "Add an email address first.",
    "error.email_required": "Add and confirm an email address first.",
    "error.already_owned": "You already own this.",
    "error.billing_unavailable": "Buying is not available yet.",
    "error.checkout_failed": "The payment page could not be opened. Please try again.",
    "error.unknown_product": "This product does not exist.",
    "error.no_purchases": "There are no purchases on this account yet.",
    "error.portal_unavailable": "Receipts are not available right now.",
    "error.invalid_token": "This link has expired or was already used.",
} as const;

export type AccountStringKey = keyof typeof accountStringsEn;
export type AccountStrings = Readonly<Record<AccountStringKey, string>>;

export const accountStringsDe: AccountStrings = {
    title: "Speichere deinen Fortschritt",
    description:
        "Ein Konto ist freiwillig. Alles, was du spielst, ist schon auf diesem Gerät gespeichert. Mit einem Konto machst du auf einem anderen Gerät weiter, und dasselbe Konto gilt in allen Mastery-Apps.",
    tabsLabel: "Anmelden oder Konto erstellen",
    tabSignIn: "Anmelden",
    tabRegister: "Konto erstellen",
    sharedAccountNote: "Du hast schon ein Konto bei Git Mastery? Melde dich hier einfach damit an.",
    username: "Benutzername",
    usernameHint: "3 bis 20 Zeichen: Buchstaben, Zahlen, Binde- und Unterstriche.",
    usernameChecking: "Der Name wird geprüft…",
    usernameAvailable: "Dieser Name ist noch frei.",
    password: "Passwort",
    passwordHint: "Mindestens 8 Zeichen.",
    noRecoveryWarning:
        "Eine E-Mail ist freiwillig. Ohne sie gibt es kein Zurücksetzen des Passworts. Füge also später in deinem Konto eine hinzu und bestätige sie, oder schreib dir dein Passwort auf.",
    signInAction: "Anmelden",
    registerAction: "Konto erstellen",
    continueWithout: "Ohne Konto weiterspielen",
    close: "Schließen",

    manageTitle: "Dein Konto",
    manageDescription: "Dein Fortschritt in {app} wird beim Spielen automatisch in deinem Konto gespeichert.",
    syncNow: "Jetzt synchronisieren",
    signOut: "Abmelden",
    signOutHint: "Beim Abmelden bleibt dein Fortschritt auf diesem Gerät erhalten.",
    save: "Speichern",
    cancel: "Abbrechen",

    changeUsername: "Benutzernamen ändern",
    usernameChanged: "Benutzername geändert.",
    changePassword: "Passwort ändern",
    newPassword: "Neues Passwort",
    passwordChanged: "Passwort geändert.",
    passwordChangeHint: "Wenn du dein Passwort änderst, wirst du auf allen anderen Geräten abgemeldet.",
    showPassword: "Passwort anzeigen",
    hidePassword: "Passwort verbergen",
    copyPassword: "Passwort kopieren",
    passwordCopied: "Passwort kopiert",

    dangerZone: "Ab hier bitte vorsichtig",
    resetApp: "Fortschritt in {app} zurücksetzen",
    resetAppHint:
        "Löscht deinen Fortschritt in {app} im Konto und auf diesem Gerät. Deine anderen Mastery-Apps behalten ihren.",
    resetAppConfirm:
        "Deinen gesamten Fortschritt in {app} zurücksetzen? Alle Level beginnen wieder ohne Sterne. Das lässt sich nicht rückgängig machen.",
    resetAppAction: "Ja, zurücksetzen",
    appReset: "Fortschritt in {app} zurückgesetzt.",
    deleteAccount: "Konto löschen",
    deleteHint:
        "Beim Löschen wird dein Konto vom Server entfernt, zusammen mit dem Fortschritt aller Mastery-Apps darin. Der Fortschritt auf diesem Gerät bleibt erhalten.",
    deleteWarningTitle: "Damit löschst du deinen Fortschritt in allen Mastery-Apps.",
    deleteWarningBody:
        "Dein Konto wird gelöscht und mit ihm alles, was darin gespeichert ist: in Git Mastery, in SQL Mastery und in jeder anderen Mastery-App. Der Fortschritt auf diesem Gerät bleibt erhalten. Das lässt sich nicht rückgängig machen.",
    deletePasswordLabel: "Gib zur Bestätigung dein Passwort ein",
    deleteForever: "Endgültig löschen",
    deleted: "Konto gelöscht.",

    "status.idle": "Nicht angemeldet",
    "status.syncing": "Wird im Konto gespeichert…",
    "status.synced": "Fortschritt im Konto gespeichert",
    "status.offline": "Offline. Dein Fortschritt wird gespeichert, sobald du wieder online bist.",
    "status.paused": "Speichern pausiert. Versuch es später nochmal.",
    "status.pending": "{count} ausstehend",

    "error.invalid_credentials": "Benutzername und Passwort passen nicht zusammen.",
    "error.username_taken": "Dieser Benutzername ist schon vergeben.",
    "error.weak_password": "Wähle ein längeres oder weniger verbreitetes Passwort (mindestens 8 Zeichen).",
    "error.rate_limited": "Zu viele Versuche. Warte einen Moment und versuch es nochmal.",
    "error.network_error":
        "Der Server war nicht erreichbar. Dein Fortschritt ist weiterhin auf diesem Gerät gespeichert.",
    "error.storage_quota_exhausted": "Das Speichern ist für heute pausiert. Dein Fortschritt bleibt auf diesem Gerät.",
    "error.accounts_disabled": "Konten sind in dieser Version nicht verfügbar.",
    "error.server_misconfigured": "Der Server ist noch nicht richtig eingerichtet.",
    "error.unauthorized": "Du bist abgemeldet. Melde dich wieder an, um weiter zu speichern.",
    "error.unknown_app":
        "Diese App kann noch nicht im Konto speichern. Dein Fortschritt ist weiterhin auf diesem Gerät gespeichert.",
    "error.unknown": "Da ist etwas schiefgelaufen. Dein Fortschritt ist weiterhin auf diesem Gerät gespeichert.",
    roleLabel: "Was führt dich her?",
    roleStudent: "Ich lerne",
    roleStudentHint: "Spiele Level und tritt der Klasse deiner Lehrkraft mit einem Code bei.",
    roleTeacher: "Ich unterrichte",
    roleTeacherHint: "Stelle aus beliebigen Levels eine Klasse zusammen und verfolge den Fortschritt aller Lernenden.",
    roleRequired: "Wähle, ob du lernst oder unterrichtest.",
    "error.username.required": "Gib einen Benutzernamen ein.",
    "error.username.too_short": "Dieser Benutzername ist zu kurz (mindestens 3 Zeichen).",
    "error.username.too_long": "Dieser Benutzername ist zu lang (höchstens 20 Zeichen).",
    "error.username.charset": "Verwende nur Buchstaben, Zahlen, Binde- und Unterstriche.",
    "error.username.inappropriate": "Bitte wähle einen anderen Benutzernamen.",
    "error.username.reserved": "Dieser Benutzername ist reserviert.",
    "error.username.needs_letter_or_digit": "Benutzernamen brauchen mindestens einen Buchstaben oder eine Zahl.",
    "error.password.required": "Gib dein Passwort ein.",
    "error.password.too_short": "Dein Passwort braucht mindestens 8 Zeichen.",
    "error.password.too_long": "Dieses Passwort ist zu lang (höchstens 256 Zeichen).",
    providerSignIn: "Weiter mit {provider}",
    providersLabel: "Mit einem anderen Konto anmelden",
    orDivider: "oder mit Benutzername",
    forgotPassword: "Passwort vergessen?",
    resetTitle: "Passwort zurücksetzen",
    resetHint:
        "Gib die E-Mail ein, die du in deinem Konto bestätigt hast. Wir schicken dir einen Link, der eine Stunde gilt.",
    resetEmailLabel: "E-Mail",
    resetSend: "Link schicken",
    resetSent: "Wenn ein Konto diese bestätigte Adresse hat, ist der Link unterwegs. Schau in dein Postfach.",
    back: "Zurück",
    emailSection: "E-Mail",
    emailHint: "Freiwillig. Mit einer bestätigten Adresse kannst du ein vergessenes Passwort zurücksetzen.",
    emailVerified: "Bestätigt",
    emailUnverified: "Noch nicht bestätigt. Öffne den Link in der Mail, die wir dir geschickt haben.",
    emailResend: "Link nochmal schicken",
    emailSave: "E-Mail speichern",
    emailRemove: "E-Mail entfernen",
    emailSent: "Wir haben einen Bestätigungslink an {email} geschickt.",
    currentPassword: "Aktuelles Passwort",
    providersSection: "Anmeldewege",
    providerLinked: "Verknüpft",
    providerNotLinked: "Nicht verknüpft",
    providerLink: "Verknüpfen",
    providerUnlink: "Trennen",
    providerLinkLabel: "{provider} verknüpfen",
    providerUnlinkLabel: "{provider} trennen",
    providerLinkedNotice: "{provider} ist jetzt mit deinem Konto verknüpft.",
    signInArtCaption: "Ein Spielstand, egal wie du dich anmeldest.",
    purchasesSection: "Käufe",
    restorePurchases: "Käufe wiederherstellen",
    restored: "Wiederhergestellte Käufe: {count}.",
    nothingToRestore: "Alles, was du gekauft hast, ist schon da.",
    manageBilling: "Belege und Rechnungen",
    proTitle: "Das ist ein Pro-Level",
    proExamTitle: "Das ist eine Pro-Prüfung",
    proExamLabel: "Pro-Prüfung",
    proBody:
        "Fast alles bei Dev Mastery ist kostenlos und bleibt es. Pro ist ein einmaliger Kauf und schaltet die Pro-Level in jeder App frei, dazu Skins und ein Supporter-Abzeichen.",
    proPerkCourses: "Die Pro-Level und ihre Prüfungen in jeder App",
    proPerkAi: "Ein KI-Tutor in jeder App, mit Übungsrunden, Vorstellungsgespräch und einer Stimme zum Unterhalten",
    proPerkPresets: "Agenten-Presets und Bündel-Generator in Agentic Mastery",
    proPerkSkins: "Fünf Pro-Skins für jede App",
    proPerkBadge: "Ein Supporter-Abzeichen im Hub",
    proPerkSupport: "Du hilfst, Dev Mastery werbefrei und fast ganz kostenlos zu halten",
    proUnlock: "Pro holen",
    proPriceLine: "Einmalig {price}, kein Abo. Ein Kauf für alle Apps.",
    proHaveIt: "Schon Pro? Anmelden",
    proBadge: "Pro",
    proLevelLabel: "Pro-Level",
    proCourseHint: "Die ersten {count} Level sind frei, der Rest gehört zu Pro.",
    proCourseOwned: "Mit deinem Pro freigeschaltet.",
    proSection: "Dev Mastery Pro",
    proActive: "Pro ist in diesem Konto aktiv. Danke dir!",
    proInactive: "Pro schaltet die Pro-Level, Skins und ein Supporter-Abzeichen in jeder App frei.",
    supportProCosts: "Domains, Server und neue Level kosten Geld, und ein einzelner Entwickler bezahlt sie.",
    supportProNudge:
        "{count} Level gelöst, stark! Domains, Server und neue Level kosten Geld, und ein einzelner Entwickler bezahlt sie.",
    supportProText: "So unterstützt du am besten: Du bekommst etwas dafür.",
    supportOrDonate: "Oder einfach spenden",
    proSeeOffer: "Ansehen, was Pro enthält",
    proSkins: "Skins",
    proSkinDefault: "App-Look",
    proSkinLocked: "Skins gibt es mit Pro.",
    proPrice: "{price} einmalig",
    inclVat: "inkl. MwSt.",
    oneTime: "einmalig, kein Abo",
    signInToBuy: "Zum Kaufen anmelden",
    signInToBuyHint: "Pro gehört zu deinem Konto und gilt damit auf jedem Gerät und in jeder App.",
    toCheckout: "Pro kaufen",
    toCheckoutHint: "Bezahlt wird auf der sicheren Seite von Stripe.",
    purchaseDone: "Danke! Pro ist freigeschaltet.",
    purchasePending: "Zahlung erhalten. Das Freischalten kann ein paar Sekunden dauern.",
    purchaseCancelled: "Zahlung abgebrochen. Es wurde nichts abgebucht.",
    owned: "Du hast Pro",
    billingOff: "Kaufen ist noch nicht verfügbar.",
    proSkinPreview: "Tipp einen Skin an und probier ihn hier aus. Mit Pro bleibt er, in jeder App.",
    proSkinPreviewing: "Vorschau. Verlässt du die Seite, ist sie weg.",
    ownedThanks: "Danke, dass du Dev Mastery unterstützt. Du machst das hier möglich.",
    celebrateTitle: "Danke! Du bist jetzt Pro.",
    celebrateUnlocking: "Einen Moment, Pro wird freigeschaltet …",
    celebrateSlow:
        "Das dauert länger als sonst. Deine Zahlung ist sicher: Lade die Seite in einer Minute neu oder schreib an support@devmastery.org.",
    celebrateNote:
        "Ehrlich, das bedeutet mir viel. Ich baue Dev Mastery allein, und dein Kauf bezahlt Server und Domains und gibt mir Zeit für neue Level. Genau das hält fast alles hier für alle kostenlos. Danke, dass du das möglich machst.",
    celebrateSignature: "Mika, der Dev Mastery baut",
    celebrateUnlocked: "Für dich freigeschaltet",
    celebrateSkins: "Probier gleich einen Skin aus",
    celebrateContinue: "Los geht's",
    celebrateBack: "Zurück zu meinem Level",
    celebrateConfetti: "Mehr Konfetti",
    celebrateTutor: "Dein KI-Tutor",
    celebrateTutorText:
        "Er sitzt unten auf jeder Seite. Frag im Level nach einem Tipp, üb mit Fragerunden oder sprich mit ihm.",
    celebrateTutorTry: "Tutor ausprobieren",
    wallAsk: "Willst du in die Hall of Fame?",
    wallText:
        "Sie steht auf devmastery.org und nennt Leute, die Dev Mastery unterstützen. Drauf kommst du nur, wenn du willst.",
    wallName: "Name in der Liste",
    wallConsent: "Den Namen können alle sehen. Du kannst ihn dort jederzeit ändern oder entfernen.",
    wallEnter: "Eintragen",
    wallNo: "Nein, danke",
    wallDone: "Du stehst in der Hall of Fame.",
    wallSee: "Ansehen",
    wallBadName: "Nimm bitte einen anderen Namen.",
    wallFailed: "Das hat nicht geklappt. Versuch es später noch mal oder trag dich auf devmastery.org ein.",
    "error.email_in_use":
        "Ein anderes Konto nutzt diese Adresse schon. Melde dich dort an wie bisher und verknüpfe diesen Weg dann.",
    "error.provider_in_use": "Dieses {provider}-Konto gehört schon zu einem anderen Dev-Mastery-Konto.",
    "error.cancelled": "Die Anmeldung wurde abgebrochen.",
    "error.provider_failed": "Die Anmeldung mit {provider} hat nicht geklappt. Bitte versuch es nochmal.",
    "error.provider_unavailable": "Die Anmeldung mit {provider} ist noch nicht verfügbar.",
    "error.expired": "Die Anmeldung hat zu lange gedauert. Bitte versuch es nochmal.",
    "error.invalid_email": "Das sieht nicht nach einer E-Mail-Adresse aus.",
    "error.mail_limit": "Zu viele Mails in einer Stunde. Bitte versuch es später nochmal.",
    "error.email_unavailable": "Mails verschicken ist noch nicht verfügbar.",
    "error.reauth_required": "Zu deiner Sicherheit: Melde dich zuerst neu an und versuch es dann nochmal.",
    "error.needs_password": "Lege zuerst ein Passwort fest, sonst könntest du dich nicht mehr anmelden.",
    "error.no_email": "Füge zuerst eine E-Mail-Adresse hinzu.",
    "error.email_required": "Füge zuerst eine E-Mail-Adresse hinzu und bestätige sie.",
    "error.already_owned": "Das gehört dir schon.",
    "error.billing_unavailable": "Kaufen ist noch nicht verfügbar.",
    "error.checkout_failed": "Die Zahlungsseite ließ sich nicht öffnen. Bitte versuch es nochmal.",
    "error.unknown_product": "Dieses Produkt gibt es nicht.",
    "error.no_purchases": "Auf diesem Konto gibt es noch keine Käufe.",
    "error.portal_unavailable": "Belege sind gerade nicht verfügbar.",
    "error.invalid_token": "Dieser Link ist abgelaufen oder wurde schon benutzt.",
};

export const accountStrings: Readonly<Record<string, AccountStrings>> = {
    en: accountStringsEn,
    de: accountStringsDe,
};

export type AccountTranslate = (key: AccountStringKey, values?: Readonly<Record<string, string | number>>) => string;

/**
 * A `t` for the account UI in one language. `messages` wins over the built-in strings, so an app
 * can adjust a sentence or supply a language this package does not have yet.
 */
export function createAccountTranslator(
    language: string,
    messages?: Partial<Record<AccountStringKey, string>>,
): AccountTranslate {
    const own = accountStrings[language];
    return (key, values) => {
        const template =
            messages?.[key] ?? own?.[key] ?? catalogString(language, `account:${key}`) ?? accountStringsEn[key];
        return fillTemplate(template, values ?? {}, language);
    };
}

function isKey(key: string): key is AccountStringKey {
    return Object.hasOwn(accountStringsEn, key);
}

/** Turns an API error code (and the reason some carry) into something a person can act on. */
export function describeAccountError(t: AccountTranslate, code: string, reason?: string): string {
    // "github_in_use", "apple_failed", …: one sentence per problem, with the provider's name in it.
    const oauth = /^(google|github|apple)_(in_use|failed|unavailable)$/.exec(code);
    if (oauth) {
        const provider = OAUTH_PROVIDER_NAMES[oauth[1] as OAuthProvider];
        return t(`error.provider_${oauth[2]}` as AccountStringKey, { provider });
    }
    if (code === "invalid_username" && reason) {
        const key = `error.username.${reason}`;
        if (isKey(key)) return t(key);
    }
    if (code === "invalid_username") return t("usernameHint");
    // A Worker without this app's routes answers a plain 404; it means the same to the person.
    if (code === "not_found") return t("error.unknown_app");
    const key = `error.${code}`;
    return isKey(key) ? t(key) : t("error.unknown");
}
