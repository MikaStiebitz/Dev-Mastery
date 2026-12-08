import { fillTemplate } from "@mastery/i18n/fillTemplate";

/**
 * The account dialog's own strings, in every language an app using it may need. An app passes its
 * active language; a language not listed here falls back to English, and an app can override any
 * string (or add a whole language) with `messages`.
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
    googleSignIn: "Continue with Google",
    orDivider: "or",
    forgotPassword: "Forgot your password?",
    resetTitle: "Reset your password",
    resetHint: "Enter the email you confirmed in your account. We send a link that works for one hour.",
    resetEmailLabel: "Email",
    resetSend: "Send link",
    resetSent: "If an account has this confirmed address, the link is on its way. Check your inbox.",
    back: "Back",
    emailSection: "Email",
    emailHint: "Optional. You need a confirmed address to reset your password and to buy something.",
    emailVerified: "Confirmed",
    emailUnverified: "Not confirmed yet. Open the link in the mail we sent you.",
    emailResend: "Send the link again",
    emailSave: "Save email",
    emailRemove: "Remove email",
    emailSent: "We sent a confirmation link to {email}.",
    currentPassword: "Current password",
    googleSection: "Google",
    googleLinked: "Linked. You can sign in with Google.",
    googleLink: "Link Google account",
    googleUnlink: "Unlink Google",
    googleLinkedNotice: "Google is now linked to your account.",
    purchasesSection: "Purchases",
    restorePurchases: "Restore purchases",
    restored: "Restored purchases: {count}.",
    nothingToRestore: "Everything you bought is already here.",
    manageBilling: "Receipts and invoices",
    paywallTitle: "Unlock the pro course",
    paywallCertTitle: "Get a verified certificate",
    paywallBody: "Beginner and advanced courses stay free. This is a one-time purchase, no subscription.",
    offerPro: "{app} pro course",
    offerProDetail: "This app's pro course and its exam, for good.",
    offerCert: "Verified certificate",
    offerCertDetail: "A certificate with a public link anyone can check.",
    offerHubPass: "Hub-Pass",
    offerHubPassDetail: "Every pro course and every verified certificate in every Dev Mastery app, for good.",
    earlyBird: "Early bird",
    oneTime: "one-time",
    choose: "Choose",
    signInToBuy: "Sign in to buy",
    signInToBuyHint: "A purchase belongs to your account, so it works on every device.",
    confirmTitle: "Confirm it is you",
    confirmBody: "Enter your password. You pay on Stripe's secure page.",
    confirmBodyGoogle: "You pay on Stripe's secure page.",
    toCheckout: "Continue to payment",
    needEmailTitle: "Add your email first",
    needEmailBody: "The receipt and restoring purchases need a confirmed address.",
    checkInbox: "Open the link we sent to {email}, then continue here.",
    iConfirmed: "I have confirmed it",
    stillUnconfirmed: "Not confirmed yet. Open the link in the mail first.",
    purchaseDone: "Thank you! Your purchase is unlocked.",
    purchasePending: "Payment received. Unlocking can take a few seconds.",
    purchaseCancelled: "Payment cancelled. Nothing was charged.",
    owned: "Unlocked",
    billingOff: "Buying is not available yet.",
    "error.email_in_use": "Another account already uses this address.",
    "error.google_in_use": "This Google account already belongs to another Dev Mastery account.",
    "error.cancelled": "Google sign-in was cancelled.",
    "error.google_failed": "Google sign-in did not work. Please try again.",
    "error.google_unavailable": "Google sign-in is not available yet.",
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
    googleSignIn: "Weiter mit Google",
    orDivider: "oder",
    forgotPassword: "Passwort vergessen?",
    resetTitle: "Passwort zurücksetzen",
    resetHint:
        "Gib die E-Mail ein, die du in deinem Konto bestätigt hast. Wir schicken dir einen Link, der eine Stunde gilt.",
    resetEmailLabel: "E-Mail",
    resetSend: "Link schicken",
    resetSent: "Wenn ein Konto diese bestätigte Adresse hat, ist der Link unterwegs. Schau in dein Postfach.",
    back: "Zurück",
    emailSection: "E-Mail",
    emailHint:
        "Freiwillig. Eine bestätigte Adresse brauchst du, um dein Passwort zurückzusetzen und um etwas zu kaufen.",
    emailVerified: "Bestätigt",
    emailUnverified: "Noch nicht bestätigt. Öffne den Link in der Mail, die wir dir geschickt haben.",
    emailResend: "Link nochmal schicken",
    emailSave: "E-Mail speichern",
    emailRemove: "E-Mail entfernen",
    emailSent: "Wir haben einen Bestätigungslink an {email} geschickt.",
    currentPassword: "Aktuelles Passwort",
    googleSection: "Google",
    googleLinked: "Verknüpft. Du kannst dich mit Google anmelden.",
    googleLink: "Google-Konto verknüpfen",
    googleUnlink: "Google trennen",
    googleLinkedNotice: "Google ist jetzt mit deinem Konto verknüpft.",
    purchasesSection: "Käufe",
    restorePurchases: "Käufe wiederherstellen",
    restored: "Wiederhergestellte Käufe: {count}.",
    nothingToRestore: "Alles, was du gekauft hast, ist schon da.",
    manageBilling: "Belege und Rechnungen",
    paywallTitle: "Schalte den Profi-Kurs frei",
    paywallCertTitle: "Hol dir ein verifiziertes Zertifikat",
    paywallBody:
        "Einsteiger- und Fortgeschrittenen-Kurse bleiben kostenlos. Das hier ist ein einmaliger Kauf, kein Abo.",
    offerPro: "{app} Profi-Kurs",
    offerProDetail: "Der Profi-Kurs dieser App mit Prüfung, für immer.",
    offerCert: "Verifiziertes Zertifikat",
    offerCertDetail: "Ein Zertifikat mit öffentlichem Link, den jeder prüfen kann.",
    offerHubPass: "Hub-Pass",
    offerHubPassDetail: "Jeder Profi-Kurs und jedes verifizierte Zertifikat in allen Dev-Mastery-Apps, für immer.",
    earlyBird: "Frühbucher",
    oneTime: "einmalig",
    choose: "Auswählen",
    signInToBuy: "Zum Kaufen anmelden",
    signInToBuyHint: "Ein Kauf gehört zu deinem Konto und gilt damit auf jedem Gerät.",
    confirmTitle: "Bestätige, dass du es bist",
    confirmBody: "Gib dein Passwort ein. Bezahlt wird auf der sicheren Seite von Stripe.",
    confirmBodyGoogle: "Bezahlt wird auf der sicheren Seite von Stripe.",
    toCheckout: "Weiter zur Zahlung",
    needEmailTitle: "Füge zuerst deine E-Mail hinzu",
    needEmailBody: "Für den Beleg und das Wiederherstellen von Käufen brauchst du eine bestätigte Adresse.",
    checkInbox: "Öffne den Link, den wir an {email} geschickt haben, und mach dann hier weiter.",
    iConfirmed: "Ich habe bestätigt",
    stillUnconfirmed: "Noch nicht bestätigt. Öffne zuerst den Link in der Mail.",
    purchaseDone: "Danke! Dein Kauf ist freigeschaltet.",
    purchasePending: "Zahlung erhalten. Das Freischalten kann ein paar Sekunden dauern.",
    purchaseCancelled: "Zahlung abgebrochen. Es wurde nichts abgebucht.",
    owned: "Freigeschaltet",
    billingOff: "Kaufen ist noch nicht verfügbar.",
    "error.email_in_use": "Ein anderes Konto nutzt diese Adresse schon.",
    "error.google_in_use": "Dieses Google-Konto gehört schon zu einem anderen Dev-Mastery-Konto.",
    "error.cancelled": "Die Anmeldung mit Google wurde abgebrochen.",
    "error.google_failed": "Die Anmeldung mit Google hat nicht geklappt. Bitte versuch es nochmal.",
    "error.google_unavailable": "Die Anmeldung mit Google ist noch nicht verfügbar.",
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
        const template = messages?.[key] ?? own?.[key] ?? accountStringsEn[key];
        return values ? fillTemplate(template, values, language) : template;
    };
}

function isKey(key: string): key is AccountStringKey {
    return Object.hasOwn(accountStringsEn, key);
}

/** Turns an API error code (and the reason some carry) into something a person can act on. */
export function describeAccountError(t: AccountTranslate, code: string, reason?: string): string {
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
