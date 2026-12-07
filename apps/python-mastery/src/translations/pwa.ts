/** Strings for installing the app and for working offline (src/components/pwa). */
export const pwaEn = {
    "pwa.install.action": "Install app",
    "pwa.ios.title": "Add to Home Screen",
    "pwa.ios.lead": "On iPhone and iPad, installing goes through the Share menu. Three taps:",
    "pwa.ios.step1": "Tap Share {icon} in the toolbar or next to the address bar. Not there? Check the ••• menu.",
    "pwa.ios.step2": "Scroll down and choose “Add to Home Screen”.",
    "pwa.ios.step3": "Tap “Add”. Python Mastery now lives on your Home Screen.",
    "pwa.ios.done": "Got it",
    "pwa.ios.close": "Close",
    "pwa.ready.title": "Ready for offline",
    "pwa.ready.body": "Python Mastery is now saved on this device. Once Python has loaded, you can keep coding without Wi-Fi.",
    "pwa.update.title": "Update available",
    "pwa.update.body": "A new version is ready. Reload to use it; your progress stays where it is.",
    "pwa.update.reload": "Reload",
    "pwa.toast.close": "Close notification",
    "pwa.toast.hotkey": "Press F8 to jump to this notice.",
} as const;

export const pwaDe: Record<keyof typeof pwaEn, string> = {
    "pwa.install.action": "App installieren",
    "pwa.ios.title": "Zum Home-Bildschirm",
    "pwa.ios.lead": "Auf iPhone und iPad läuft die Installation über das Teilen-Menü. Drei Schritte:",
    "pwa.ios.step1":
        "Tippe auf Teilen {icon} in der Leiste oder neben der Adresszeile. Nicht zu sehen? Schau im •••-Menü.",
    "pwa.ios.step2": "Scrolle nach unten und wähle „Zum Home-Bildschirm“.",
    "pwa.ios.step3": "Tippe auf „Hinzufügen“. Python Mastery liegt jetzt auf deinem Home-Bildschirm.",
    "pwa.ios.done": "Verstanden",
    "pwa.ios.close": "Schließen",
    "pwa.ready.title": "Bereit für offline",
    "pwa.ready.body":
        "Python Mastery ist jetzt auf diesem Gerät gespeichert. Sobald Python einmal geladen ist, programmierst du auch ohne WLAN weiter.",
    "pwa.update.title": "Update verfügbar",
    "pwa.update.body": "Eine neue Version ist bereit. Lade neu, um sie zu nutzen; dein Fortschritt bleibt erhalten.",
    "pwa.update.reload": "Neu laden",
    "pwa.toast.close": "Hinweis schließen",
    "pwa.toast.hotkey": "Drücke F8, um zu diesem Hinweis zu springen.",
};
