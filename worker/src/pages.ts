/**
 * The two pages a mail links to, served by this Worker so one link works for every app:
 *
 *   GET /account/verify-email#token=...   a button that confirms the address
 *   GET /account/reset-password#token=... a form for the new password
 *
 * Neither acts on opening. Mail scanners (Outlook's Safe Links, corporate gateways) open every link
 * in a mail, so a link that confirmed on GET would confirm addresses for whoever typed them; here a
 * person has to press the button, which posts the token from the fragment to the JSON routes.
 *
 * Locked down: a strict CSP with a per-response nonce for the one inline script and style, no
 * framing, no referrer, nothing cached.
 */

import type { MailLanguage } from "./mail";

const COPY = {
    en: {
        verifyTitle: "Confirm your email",
        verifyIntro: "Press the button to confirm this address for your Dev Mastery account.",
        verifyButton: "Confirm email",
        verifyDone: "Done. Your address is confirmed; you can close this tab.",
        resetTitle: "Choose a new password",
        resetIntro: "At least 8 characters. Every device signed in to your account will be signed out.",
        resetLabel: "New password",
        resetButton: "Save password",
        resetDone: "Your password is changed. Sign in with it in any Dev Mastery app.",
        invalid: "This link has expired or was already used. Ask for a new one in the app.",
        taken: "Another account has already confirmed this address.",
        weak: "Please choose a longer, less common password.",
        failed: "That did not work. Please try again in a moment.",
        back: "To Dev Mastery",
    },
    de: {
        verifyTitle: "E-Mail bestätigen",
        verifyIntro: "Drück den Knopf, um diese Adresse für dein Dev-Mastery-Konto zu bestätigen.",
        verifyButton: "E-Mail bestätigen",
        verifyDone: "Erledigt. Deine Adresse ist bestätigt; du kannst diesen Tab schließen.",
        resetTitle: "Neues Passwort wählen",
        resetIntro: "Mindestens 8 Zeichen. Alle Geräte, die mit deinem Konto angemeldet sind, werden abgemeldet.",
        resetLabel: "Neues Passwort",
        resetButton: "Passwort speichern",
        resetDone: "Dein Passwort ist geändert. Melde dich damit in einer beliebigen Dev-Mastery-App an.",
        invalid: "Dieser Link ist abgelaufen oder wurde schon benutzt. Fordere in der App einen neuen an.",
        taken: "Ein anderes Konto hat diese Adresse schon bestätigt.",
        weak: "Bitte wähle ein längeres, weniger übliches Passwort.",
        failed: "Das hat nicht geklappt. Bitte versuch es gleich noch einmal.",
        back: "Zu Dev Mastery",
    },
} as const;

function pageLanguage(request: Request): MailLanguage {
    const header = (request.headers.get("Accept-Language") ?? "").toLowerCase();
    return header.startsWith("de") ? "de" : "en";
}

function nonce(): string {
    let binary = "";
    for (const byte of crypto.getRandomValues(new Uint8Array(16))) binary += String.fromCharCode(byte);
    return btoa(binary);
}

/** JSON for an inline script: no `<`, so nothing in it can close the script element. */
function scriptJson(value: unknown): string {
    return JSON.stringify(value).replace(/</g, "\\u003c");
}

function render(kind: "verify" | "reset", language: MailLanguage): Response {
    const n = nonce();
    // Both languages go to the page; its script picks the one the link asked for (`&lang=`), which
    // beats Accept-Language: the mail was written in the language the person used the app in.
    const config = { kind, fallback: language, copy: COPY };
    const copy = COPY[language];
    const html = `<!doctype html>
<html lang="${language}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Dev Mastery</title>
<style nonce="${n}">
body{font-family:system-ui,-apple-system,Segoe UI,sans-serif;background:#09090b;color:#fafafa;display:grid;place-items:center;min-height:100vh;margin:0;padding:16px;box-sizing:border-box}
main{max-width:420px;width:100%;background:#18181b;border:1px solid #27272a;border-radius:14px;padding:28px}
h1{font-size:20px;margin:0 0 10px}p{color:#a1a1aa;line-height:1.5;margin:0 0 18px}
label{display:block;font-size:14px;margin:0 0 6px}input{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:8px;border:1px solid #3f3f46;background:#09090b;color:#fafafa;font-size:15px;margin:0 0 16px}
button{width:100%;padding:11px;border:0;border-radius:8px;background:#fafafa;color:#09090b;font-weight:600;font-size:15px;cursor:pointer}button:disabled{opacity:.6;cursor:default}
#msg{margin:16px 0 0;color:#fafafa}#msg.err{color:#fca5a5}a{color:#a5b4fc}.brand{font-weight:600;color:#fafafa;margin:0 0 18px}
</style></head>
<body><main>
<p class="brand">Dev Mastery</p>
<h1 id="title">${kind === "verify" ? copy.verifyTitle : copy.resetTitle}</h1>
<p id="intro">${kind === "verify" ? copy.verifyIntro : copy.resetIntro}</p>
<form id="form">
${kind === "reset" ? `<label for="pw" id="label">${copy.resetLabel}</label><input id="pw" type="password" autocomplete="new-password" minlength="8" maxlength="256" required>` : ""}
<button id="go" type="submit">${kind === "verify" ? copy.verifyButton : copy.resetButton}</button>
</form>
<p id="msg" role="status"></p>
<p><a href="https://devmastery.org" id="back">${copy.back}</a></p>
</main>
<script nonce="${n}">
(() => {
  const config = ${scriptJson(config)};
  const params = new URLSearchParams(location.hash.slice(1));
  const token = params.get("token") || "";
  const lang = params.get("lang") === "de" || params.get("lang") === "en" ? params.get("lang") : config.fallback;
  const t = config.copy[lang];
  history.replaceState(null, "", location.pathname);
  document.documentElement.lang = lang;
  const set = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
  set("title", config.kind === "verify" ? t.verifyTitle : t.resetTitle);
  set("intro", config.kind === "verify" ? t.verifyIntro : t.resetIntro);
  set("label", t.resetLabel);
  set("go", config.kind === "verify" ? t.verifyButton : t.resetButton);
  set("back", t.back);
  const form = document.getElementById("form");
  const msg = document.getElementById("msg");
  const say = (text, error) => { msg.textContent = text; msg.className = error ? "err" : ""; };
  if (!token) { form.hidden = true; say(t.invalid, true); return; }
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const button = document.getElementById("go");
    button.disabled = true;
    const body = config.kind === "verify" ? { token } : { token, newPassword: document.getElementById("pw").value };
    const path = config.kind === "verify" ? "/v1/auth/email/verify" : "/v1/auth/password-reset/confirm";
    try {
      const response = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json", "Accept-Language": lang }, body: JSON.stringify(body) });
      const data = await response.json().catch(() => ({}));
      if (response.ok) { form.hidden = true; say(config.kind === "verify" ? t.verifyDone : t.resetDone, false); return; }
      const code = data && data.error;
      if (code === "weak_password") { button.disabled = false; say(t.weak, true); return; }
      if (code === "email_in_use") { form.hidden = true; say(t.taken, true); return; }
      if (code === "invalid_token") { form.hidden = true; say(t.invalid, true); return; }
      button.disabled = false; say(t.failed, true);
    } catch { button.disabled = false; say(t.failed, true); }
  });
})();
</script></body></html>`;

    return new Response(html, {
        status: 200,
        headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
            "Content-Security-Policy": `default-src 'none'; script-src 'nonce-${n}'; style-src 'nonce-${n}'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'`,
            "Referrer-Policy": "no-referrer",
            "X-Content-Type-Options": "nosniff",
            "X-Frame-Options": "DENY",
        },
    });
}

/** The pages, or null when the path is not one of them. */
export function routePages(request: Request, path: string, method: string): Response | null {
    if (method !== "GET") return null;
    if (path === "/account/verify-email") return render("verify", pageLanguage(request));
    if (path === "/account/reset-password") return render("reset", pageLanguage(request));
    return null;
}
