import type { Files, Localized } from "./types";

/**
 * Frontend rules and current practice: short and practical. Each section is a handful of rules; a rule
 * can carry a small before/after demo that is rendered live (`bad` and `good` are plain HTML + CSS).
 */

export type RuleTopic =
    | "accessibility"
    | "contrast"
    | "spacing"
    | "typography"
    | "motion"
    | "performance"
    | "layout"
    | "forms";

export interface Rule {
    id: string;
    title: Localized;
    /** Two or three sentences: the rule, the reason, the exception. */
    body: Localized;
    demo?: { bad: Files; good: Files; height?: number };
}

export interface RuleSection {
    id: RuleTopic;
    title: Localized;
    intro: Localized;
    rules: readonly Rule[];
}

export const RULE_SECTIONS: readonly RuleSection[] = [
    // ---------------------------------------------------------------- accessibility
    {
        id: "accessibility",
        title: { en: "Accessibility", de: "Barrierefreiheit" },
        intro: {
            en: "Most accessibility comes from using the platform properly. Aim for WCAG 2.2 level AA and test with the keyboard before anything else.",
            de: "Das meiste an Barrierefreiheit entsteht, wenn du die Plattform richtig nutzt. Ziel ist WCAG 2.2 Level AA, und der erste Test ist immer die Tastatur.",
        },
        rules: [
            {
                id: "semantic-html-first",
                title: { en: "Semantic HTML first", de: "Zuerst semantisches HTML" },
                body: {
                    en: "Use `button`, `a`, `nav`, `main`, `label` and real headings instead of styled `div`s. They come with focus, keyboard support and screen reader roles for free, which ARIA can only imitate. Reach for ARIA only when no native element does the job.",
                    de: "Nimm `button`, `a`, `nav`, `main`, `label` und echte Überschriften statt gestylter `div`s. Sie bringen Fokus, Tastaturbedienung und Rollen für Screenreader gratis mit, was ARIA nur nachbauen kann. ARIA brauchst du erst, wenn kein natives Element passt.",
                },
            },
            {
                id: "visible-focus",
                title: { en: "Keep a visible focus ring", de: "Fokus-Ring sichtbar lassen" },
                body: {
                    en: "Never write `outline: none` without a replacement. Style `:focus-visible` with a clear ring (at least 2px, 3:1 against its surroundings) and an `outline-offset`, so keyboard users always see where they are. On buttons and links, `:focus-visible` shows the ring for the keyboard but not for mouse clicks, so nobody has a reason to remove it.",
                    de: "Schreib nie `outline: none` ohne Ersatz. Gestalte `:focus-visible` mit einem klaren Ring (mindestens 2px, 3:1 zur Umgebung) und `outline-offset`, damit Tastaturnutzer immer sehen, wo sie sind. Bei Buttons und Links zeigt `:focus-visible` den Ring für die Tastatur, aber nicht bei Mausklicks, also gibt es keinen Grund, ihn zu entfernen.",
                },
                demo: {
                    bad: {
                        html: `<p class="cap">Keyboard focus is on the second button:</p>
<div class="row"><button class="btn">Cancel</button> <button class="btn is-focus">Save</button></div>`,
                        css: `body { padding: 16px; }
.cap { margin: 0 0 12px; color: #444; }
.row { display: flex; gap: 12px; }
.btn { font: inherit; padding: 10px 18px; border: 1px solid #c7ccd4; border-radius: 8px; background: #f3f4f6; color: #1f2937; }
/* the classic "make the ugly ring go away" */
.btn:focus, .btn.is-focus { outline: none; }`,
                    },
                    good: {
                        html: `<p class="cap">Keyboard focus is on the second button:</p>
<div class="row"><button class="btn">Cancel</button> <button class="btn is-focus">Save</button></div>`,
                        css: `body { padding: 16px; }
.cap { margin: 0 0 12px; color: #444; }
.row { display: flex; gap: 12px; }
.btn { font: inherit; padding: 10px 18px; border: 1px solid #c7ccd4; border-radius: 8px; background: #f3f4f6; color: #1f2937; }
/* .is-focus only fakes the state for this demo; real code uses :focus-visible */
.btn:focus-visible, .btn.is-focus { outline: 3px solid #1d4ed8; outline-offset: 3px; }`,
                    },
                    height: 130,
                },
            },
            {
                id: "target-size",
                title: { en: "Make targets big enough", de: "Klickziele groß genug machen" },
                body: {
                    en: "WCAG 2.2 asks for at least 24x24 CSS px per target (or enough space around it). On touch screens aim for 44x44px (Apple) or 48x48 (Google). If the icon must stay small, grow the hit area with `padding` or `min-width` and `min-height`, not the glyph.",
                    de: "WCAG 2.2 verlangt mindestens 24x24 CSS-px pro Ziel (oder genug Abstand drumherum). Auf Touch-Geräten solltest du 44x44px (Apple) oder 48x48 (Google) anpeilen. Soll das Icon klein bleiben, vergrößerst du die Trefferfläche mit `padding` oder `min-width` und `min-height`, nicht das Symbol.",
                },
                demo: {
                    bad: {
                        html: `<div class="bar"><span>Row actions</span><div class="acts"><button class="ib" aria-label="Add">+</button><button class="ib" aria-label="Close">×</button><button class="ib" aria-label="More">…</button></div></div>`,
                        css: `body { padding: 16px; }
.bar { display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; border: 1px solid #d1d5db; border-radius: 10px; }
.acts { display: flex; gap: 2px; }
.ib { width: 16px; height: 16px; padding: 0; font-size: 11px; line-height: 1; border: 1px solid #9ca3af; border-radius: 4px; background: #fff; color: #111; }`,
                    },
                    good: {
                        html: `<div class="bar"><span>Row actions</span><div class="acts"><button class="ib" aria-label="Add">+</button><button class="ib" aria-label="Close">×</button><button class="ib" aria-label="More">…</button></div></div>`,
                        css: `body { padding: 16px; }
.bar { display: flex; align-items: center; justify-content: space-between; padding: 4px 8px 4px 12px; border: 1px solid #d1d5db; border-radius: 10px; }
.acts { display: flex; gap: 4px; }
.ib { min-width: 44px; min-height: 44px; padding: 0; font-size: 20px; line-height: 1; border: 1px solid #9ca3af; border-radius: 8px; background: #fff; color: #111; }`,
                    },
                    height: 130,
                },
            },
            {
                id: "not-color-alone",
                title: { en: "Never rely on colour alone", de: "Nie nur mit Farbe arbeiten" },
                body: {
                    en: "Links inside text, errors, charts and states must differ by more than hue, because colour blind users and bright sunlight both erase it. Keep the underline on links in body text, and add an icon, a label or a pattern next to the colour.",
                    de: "Links im Fließtext, Fehler, Diagramme und Zustände müssen sich nicht nur im Farbton unterscheiden, denn Farbfehlsichtigkeit und helles Sonnenlicht löschen ihn aus. Lass bei Links im Text die Unterstreichung stehen und ergänze neben der Farbe ein Icon, ein Label oder ein Muster.",
                },
                demo: {
                    bad: {
                        html: `<p>Read the <a href="#">setup guide</a> before you change the <a href="#">build settings</a>, or your deploy will fail.</p>`,
                        css: `body { padding: 16px; }
p { margin: 0; font-size: 17px; line-height: 1.5; color: #333; }
a { color: #2a5db0; text-decoration: none; }`,
                    },
                    good: {
                        html: `<p>Read the <a href="#">setup guide</a> before you change the <a href="#">build settings</a>, or your deploy will fail.</p>`,
                        css: `body { padding: 16px; }
p { margin: 0; font-size: 17px; line-height: 1.5; color: #333; }
a { color: #1a4fa0; text-decoration: underline; text-underline-offset: 0.2em; }`,
                    },
                    height: 130,
                },
            },
            {
                id: "alt-text",
                title: { en: "Write useful alt text", de: "Sinnvolle Alt-Texte schreiben" },
                body: {
                    en: 'Describe what the image means in context, not what pixels it has: skip "image of". Decorative images get an empty `alt=""` so screen readers skip them, and an image that is a link or button needs alt text that names the action.',
                    de: 'Beschreibe, was das Bild im Zusammenhang bedeutet, nicht seine Pixel, und lass "Bild von" weg. Dekorative Bilder bekommen ein leeres `alt=""`, damit Screenreader sie überspringen, und ein Bild als Link oder Button braucht einen Alt-Text, der die Aktion benennt.',
                },
            },
            {
                id: "keyboard-and-order",
                title: { en: "Keep keyboard order and labels sane", de: "Tastaturreihenfolge und Namen sauber halten" },
                body: {
                    en: "Tab order follows the DOM, so build the HTML in reading order and avoid positive `tabindex` values. Every control needs an accessible name (visible text, `aria-label` only as a fallback), and anything that opens on hover must also open on focus and be dismissible with Esc.",
                    de: "Die Tab-Reihenfolge folgt dem DOM, also schreib das HTML in Lesereihenfolge und vermeide positive `tabindex`-Werte. Jedes Steuerelement braucht einen zugänglichen Namen (sichtbarer Text, `aria-label` nur als Notlösung), und alles, was bei Hover aufgeht, muss auch bei Fokus aufgehen und sich mit Esc schließen lassen.",
                },
            },
        ],
    },

    // ---------------------------------------------------------------- contrast
    {
        id: "contrast",
        title: { en: "Contrast and colour", de: "Kontrast und Farbe" },
        intro: {
            en: "Contrast decides whether people can read and use your interface at all. WCAG AA sets the minimum, and it is easy to measure.",
            de: "Der Kontrast entscheidet, ob Menschen deine Oberfläche überhaupt lesen und bedienen können. WCAG AA setzt das Minimum, und es lässt sich leicht messen.",
        },
        rules: [
            {
                id: "text-contrast",
                title: { en: "4.5:1 for text, 3:1 for large text", de: "4,5:1 für Text, 3:1 für großen Text" },
                body: {
                    en: "Body text needs a contrast ratio of at least 4.5:1 against its background. Large text (from 24px, or 18.66px bold) may drop to 3:1. Light grey on white is the most common failure, so check your muted text colour too, not only the main one.",
                    de: "Fließtext braucht ein Kontrastverhältnis von mindestens 4,5:1 zum Hintergrund. Großer Text (ab 24px oder 18,66px fett) darf auf 3:1 sinken. Hellgrau auf Weiß ist der häufigste Fehler, prüfe also auch deine gedämpfte Textfarbe und nicht nur die Hauptfarbe.",
                },
                demo: {
                    bad: {
                        html: `<div class="card"><h3>Weekly report</h3><p>Your team shipped 12 changes and closed 8 issues. Nothing needs your attention.</p></div>`,
                        css: `body { padding: 16px; }
.card { padding: 16px; border: 1px solid #e5e7eb; border-radius: 12px; background: #fff; }
h3 { margin: 0 0 6px; font-size: 18px; color: #9aa0a6; }
p { margin: 0; line-height: 1.5; color: #9aa0a6; } /* about 2.6:1 */`,
                    },
                    good: {
                        html: `<div class="card"><h3>Weekly report</h3><p>Your team shipped 12 changes and closed 8 issues. Nothing needs your attention.</p></div>`,
                        css: `body { padding: 16px; }
.card { padding: 16px; border: 1px solid #e5e7eb; border-radius: 12px; background: #fff; }
h3 { margin: 0 0 6px; font-size: 18px; color: #111827; }
p { margin: 0; line-height: 1.5; color: #4b5563; } /* about 7.6:1 */`,
                    },
                    height: 150,
                },
            },
            {
                id: "ui-contrast",
                title: { en: "3:1 for borders, icons and focus", de: "3:1 für Rahmen, Icons und Fokus" },
                body: {
                    en: "Parts of the interface that you need to see to use it (input borders, icons, checkboxes, focus rings) need 3:1 against their neighbours. A pale `#ddd` border looks tidy but makes the field invisible for many people. Decorative lines such as card borders are exempt.",
                    de: "Teile der Oberfläche, die man sehen muss, um sie zu bedienen (Eingabe-Rahmen, Icons, Checkboxen, Fokus-Ringe), brauchen 3:1 zu ihrer Umgebung. Ein blasser `#ddd`-Rahmen sieht aufgeräumt aus, macht das Feld für viele aber unsichtbar. Dekorative Linien wie Karten-Rahmen sind ausgenommen.",
                },
                demo: {
                    bad: {
                        html: `<label for="q">Search</label><input id="q" type="text" value="invoices">`,
                        css: `body { padding: 16px; }
label { display: block; margin-bottom: 6px; font-size: 14px; color: #374151; }
input { box-sizing: border-box; width: 100%; padding: 10px 12px; font: inherit; border: 1px solid #d9d9d9; border-radius: 8px; background: #fff; }`,
                    },
                    good: {
                        html: `<label for="q">Search</label><input id="q" type="text" value="invoices">`,
                        css: `body { padding: 16px; }
label { display: block; margin-bottom: 6px; font-size: 14px; color: #374151; }
input { box-sizing: border-box; width: 100%; padding: 10px 12px; font: inherit; border: 1px solid #6b7280; border-radius: 8px; background: #fff; }`,
                    },
                    height: 110,
                },
            },
            {
                id: "text-on-images",
                title: { en: "Put a scrim under text on images", de: "Text auf Bildern braucht einen Scrim" },
                body: {
                    en: "Text over photos or gradients changes contrast from pixel to pixel, so measure the worst spot, not the average. A dark overlay (a semi-transparent gradient between image and text) is the reliable fix. Test it with a very bright image too.",
                    de: "Text über Fotos oder Verläufen ändert den Kontrast von Pixel zu Pixel, miss also die schlechteste Stelle und nicht den Durchschnitt. Ein dunkles Overlay (ein halbtransparenter Verlauf zwischen Bild und Text) ist die verlässliche Lösung. Teste es auch mit einem sehr hellen Bild.",
                },
                demo: {
                    bad: {
                        html: `<div class="hero"><h3>Summer sale</h3><p>Up to 40% off until Sunday</p></div>`,
                        css: `body { padding: 16px; }
.hero { padding: 36px 20px; border-radius: 14px; color: #fff; background: linear-gradient(135deg, #f9d976, #f39f86); }
h3 { margin: 0 0 4px; font-size: 26px; }
p { margin: 0; font-size: 16px; }`,
                    },
                    good: {
                        html: `<div class="hero"><h3>Summer sale</h3><p>Up to 40% off until Sunday</p></div>`,
                        css: `body { padding: 16px; }
.hero { padding: 36px 20px; border-radius: 14px; color: #fff;
  background: linear-gradient(rgb(0 0 0 / 0.55), rgb(0 0 0 / 0.55)), linear-gradient(135deg, #f9d976, #f39f86); }
h3 { margin: 0 0 4px; font-size: 26px; }
p { margin: 0; font-size: 16px; }`,
                    },
                    height: 170,
                },
            },
            {
                id: "dark-mode-not-inverted",
                title: { en: "Design dark mode, do not invert it", de: "Dark Mode gestalten, nicht invertieren" },
                body: {
                    en: "Pure white on pure black vibrates and tires the eyes. Use a near-black surface and an off-white text colour, and keep the contrast above 4.5:1 rather than at the maximum. Define colours as custom properties and swap them under `prefers-color-scheme` and set `color-scheme` so form controls follow.",
                    de: "Reines Weiß auf reinem Schwarz flimmert und ermüdet die Augen. Nimm eine fast schwarze Fläche und ein gebrochenes Weiß für den Text, und halte den Kontrast über 4,5:1, statt ihn zu maximieren. Definiere Farben als Custom Properties, tausche sie unter `prefers-color-scheme` aus und setze `color-scheme`, damit Formularelemente mitziehen.",
                },
                demo: {
                    bad: {
                        html: `<div class="panel"><h3>Deployments</h3><p>Production is healthy. The last release went out 2 hours ago.</p></div>`,
                        css: `body { margin: 0; padding: 16px; background: #000; }
.panel { padding: 16px; border: 1px solid #fff; border-radius: 12px; color: #fff; }
h3 { margin: 0 0 6px; font-size: 18px; }
p { margin: 0; line-height: 1.5; }`,
                    },
                    good: {
                        html: `<div class="panel"><h3>Deployments</h3><p>Production is healthy. The last release went out 2 hours ago.</p></div>`,
                        css: `body { margin: 0; padding: 16px; background: #0b1220; }
.panel { padding: 16px; border: 1px solid #334155; border-radius: 12px; background: #111827; color: #e5e7eb; }
h3 { margin: 0 0 6px; font-size: 18px; color: #f3f4f6; }
p { margin: 0; line-height: 1.5; color: #cbd5e1; }`,
                    },
                    height: 150,
                },
            },
            {
                id: "palette-in-oklch",
                title: { en: "Build palettes from lightness steps", de: "Paletten aus Helligkeitsstufen bauen" },
                body: {
                    en: "Define a scale per colour (for example 50 to 950) and pick text and background pairs from steps that are far enough apart. In `oklch()` lightness is perceptual, so two colours with an L difference of about 0.45 usually clear 4.5:1. Always verify with a checker, as the rule of thumb is only a start.",
                    de: "Lege pro Farbe eine Skala fest (zum Beispiel 50 bis 950) und wähle Text- und Hintergrundpaare aus weit genug entfernten Stufen. In `oklch()` ist die Helligkeit wahrnehmungsbasiert, zwei Farben mit etwa 0,45 Unterschied bei L schaffen meist 4,5:1. Prüf trotzdem immer mit einem Checker, die Faustregel ist nur ein Anfang.",
                },
            },
        ],
    },

    // ---------------------------------------------------------------- spacing
    {
        id: "spacing",
        title: { en: "Spacing", de: "Abstände" },
        intro: {
            en: "Good spacing is mostly consistency: a small scale, used the same way everywhere, and distances that tell the eye what belongs together.",
            de: "Gute Abstände bedeuten vor allem Konsistenz: eine kleine Skala, überall gleich angewendet, und Distanzen, die dem Auge zeigen, was zusammengehört.",
        },
        rules: [
            {
                id: "spacing-scale",
                title: { en: "Use a 4px / 8px spacing scale", de: "Eine 4px/8px-Abstandsskala nutzen" },
                body: {
                    en: "Pick values from a short scale (4, 8, 12, 16, 24, 32, 48, 64) instead of inventing a new number each time. It speeds up decisions, makes the layout feel calm and maps to `--space-*` variables or Tailwind's `p-4`. Give content room: cards usually want 16 to 24px of padding, not 6.",
                    de: "Nimm Werte aus einer kurzen Skala (4, 8, 12, 16, 24, 32, 48, 64), statt jedes Mal eine neue Zahl zu erfinden. Das beschleunigt Entscheidungen, wirkt ruhig und passt zu `--space-*`-Variablen oder Tailwinds `p-4`. Gib Inhalten Luft: Karten wollen meist 16 bis 24px Padding, nicht 6.",
                },
                demo: {
                    bad: {
                        html: `<div class="card"><h3>Pro plan</h3><p>Unlimited projects and priority support.</p><a class="cta" href="#">Upgrade</a></div>`,
                        css: `body { padding: 16px; }
.card { padding: 6px 7px; border: 1px solid #d1d5db; border-radius: 12px; background: #fff; }
h3 { margin: 0 0 2px; font-size: 18px; }
p { margin: 0 0 3px; color: #4b5563; }
.cta { display: inline-block; padding: 3px 7px; border-radius: 6px; background: #2563eb; color: #fff; text-decoration: none; }`,
                    },
                    good: {
                        html: `<div class="card"><h3>Pro plan</h3><p>Unlimited projects and priority support.</p><a class="cta" href="#">Upgrade</a></div>`,
                        css: `body { padding: 16px; }
.card { padding: 24px; border: 1px solid #d1d5db; border-radius: 12px; background: #fff; }
h3 { margin: 0 0 8px; font-size: 18px; }
p { margin: 0 0 16px; color: #4b5563; }
.cta { display: inline-block; padding: 8px 16px; border-radius: 8px; background: #2563eb; color: #fff; text-decoration: none; }`,
                    },
                    height: 190,
                },
            },
            {
                id: "proximity",
                title: { en: "Group with proximity", de: "Mit Nähe gruppieren" },
                body: {
                    en: "Things that belong together sit closer than things that do not. A label should be nearer to its own field than to the previous one, and a section gap should be clearly bigger than the gap inside a section. If all gaps are equal, the eye has to guess.",
                    de: "Was zusammengehört, liegt näher beieinander als das, was nicht zusammengehört. Ein Label sollte näher an seinem eigenen Feld sitzen als am vorherigen, und der Abstand zwischen Abschnitten deutlich größer sein als innerhalb. Sind alle Abstände gleich, muss das Auge raten.",
                },
                demo: {
                    bad: {
                        html: `<form><label for="a">First name</label><input id="a"><label for="b">Last name</label><input id="b"></form>`,
                        css: `body { padding: 16px; }
label { display: block; margin: 16px 0; font-size: 14px; color: #374151; }
input { box-sizing: border-box; width: 100%; padding: 8px 10px; font: inherit; border: 1px solid #6b7280; border-radius: 6px; }`,
                    },
                    good: {
                        html: `<form><div class="f"><label for="a">First name</label><input id="a"></div><div class="f"><label for="b">Last name</label><input id="b"></div></form>`,
                        css: `body { padding: 16px; }
.f + .f { margin-top: 24px; }
label { display: block; margin-bottom: 6px; font-size: 14px; color: #374151; }
input { box-sizing: border-box; width: 100%; padding: 8px 10px; font: inherit; border: 1px solid #6b7280; border-radius: 6px; }`,
                    },
                    height: 190,
                },
            },
            {
                id: "gap-not-margins",
                title: { en: "Use gap, not margin hacks", de: "gap statt Margin-Tricks" },
                body: {
                    en: "Let the parent space its children with `gap` on Flexbox and Grid, instead of margins on every child plus a `:last-child` reset. Components stay free of outside spacing and can be reused anywhere. In a normal text flow, a single direction of margins (only `margin-block-start`, or a flow utility) keeps things predictable.",
                    de: "Lass das Elternelement seine Kinder mit `gap` bei Flexbox und Grid verteilen, statt an jedem Kind Margins zu setzen und per `:last-child` zurückzunehmen. Komponenten haben dann keinen Außenabstand und lassen sich überall wiederverwenden. Im normalen Textfluss hält eine einzige Margin-Richtung (nur `margin-block-start` oder ein Flow-Utility) alles berechenbar.",
                },
            },
            {
                id: "logical-properties",
                title: { en: "Prefer logical properties", de: "Logische Properties bevorzugen" },
                body: {
                    en: "Write `margin-inline`, `padding-block`, `inset-inline-start` and `border-inline-end` instead of left, right, top and bottom. They follow the writing direction, so right-to-left languages work without a second stylesheet. The shorthands `padding-inline: 16px` and `margin-block: 8px` are also shorter.",
                    de: "Schreib `margin-inline`, `padding-block`, `inset-inline-start` und `border-inline-end` statt left, right, top und bottom. Sie folgen der Schreibrichtung, sodass Rechts-nach-links-Sprachen ohne zweites Stylesheet funktionieren. Die Kurzformen `padding-inline: 16px` und `margin-block: 8px` sind außerdem kürzer.",
                },
            },
            {
                id: "no-fixed-heights",
                title: { en: "Let content set the height", de: "Die Höhe vom Inhalt bestimmen lassen" },
                body: {
                    en: "A fixed `height` breaks as soon as the text wraps, gets translated (German is often 30% longer) or the user zooms. Use `min-height` and padding, and let the box grow. Fixed heights are fine for things with a known size, like an icon or an avatar.",
                    de: "Eine feste `height` bricht, sobald der Text umbricht, übersetzt wird (Deutsch ist oft 30% länger) oder der Nutzer zoomt. Nimm `min-height` und Padding und lass die Box wachsen. Feste Höhen sind okay für Dinge mit bekannter Größe wie ein Icon oder einen Avatar.",
                },
                demo: {
                    bad: {
                        html: `<div class="notice"><strong>Update available</strong><p>A new version is ready. Restart the app to apply the changes and get the latest fixes.</p></div><p class="after">Next section</p>`,
                        css: `body { padding: 16px; }
.notice { box-sizing: border-box; height: 64px; padding: 12px 16px; border: 1px solid #f59e0b; border-radius: 10px; background: #fffbeb; }
.notice p { margin: 4px 0 0; line-height: 1.4; }
.after { margin: 16px 0 0; color: #6b7280; }`,
                    },
                    good: {
                        html: `<div class="notice"><strong>Update available</strong><p>A new version is ready. Restart the app to apply the changes and get the latest fixes.</p></div><p class="after">Next section</p>`,
                        css: `body { padding: 16px; }
.notice { box-sizing: border-box; min-height: 64px; padding: 12px 16px; border: 1px solid #f59e0b; border-radius: 10px; background: #fffbeb; }
.notice p { margin: 4px 0 0; line-height: 1.4; }
.after { margin: 16px 0 0; color: #6b7280; }`,
                    },
                    height: 190,
                },
            },
        ],
    },

    // ---------------------------------------------------------------- typography
    {
        id: "typography",
        title: { en: "Typography", de: "Typografie" },
        intro: {
            en: "Text is most of your interface. Readable size, comfortable line height and a short line length do more for it than any font choice.",
            de: "Text ist der Großteil deiner Oberfläche. Lesbare Größe, bequemer Zeilenabstand und kurze Zeilen bringen mehr als jede Schriftwahl.",
        },
        rules: [
            {
                id: "body-size-and-leading",
                title: {
                    en: "16px and line-height 1.4 to 1.6 for body",
                    de: "16px und line-height 1,4 bis 1,6 für Fließtext",
                },
                body: {
                    en: "Body text should be at least 16px with a unitless `line-height` of 1.4 to 1.6. WCAG also asks that nothing breaks when a reader sets the line height to 1.5. Tighter line height (1.1 to 1.25) is for large headings only. Unitless values scale with the font size, so they do not break when a child changes size.",
                    de: "Fließtext sollte mindestens 16px haben, mit einem einheitenlosen `line-height` von 1,4 bis 1,6. Laut WCAG darf außerdem nichts kaputtgehen, wenn jemand die Zeilenhöhe auf 1,5 stellt. Engerer Zeilenabstand (1,1 bis 1,25) ist nur für große Überschriften gedacht. Einheitenlose Werte skalieren mit der Schriftgröße und brechen nicht, wenn ein Kind die Größe ändert.",
                },
                demo: {
                    bad: {
                        html: `<p>Good typography is invisible. Readers should be able to settle into a paragraph and finish it without effort, which is hard when the letters are small and the lines are packed tightly together.</p>`,
                        css: `body { padding: 16px; }
p { margin: 0; font-size: 12px; line-height: 1.1; color: #1f2937; }`,
                    },
                    good: {
                        html: `<p>Good typography is invisible. Readers should be able to settle into a paragraph and finish it without effort, which is hard when the letters are small and the lines are packed tightly together.</p>`,
                        css: `body { padding: 16px; }
p { margin: 0; font-size: 1rem; line-height: 1.5; color: #1f2937; }`,
                    },
                    height: 170,
                },
            },
            {
                id: "line-length",
                title: { en: "Keep lines to 45 to 75 characters", de: "Zeilen auf 45 bis 75 Zeichen begrenzen" },
                body: {
                    en: "Long lines make the eye lose its place at the line break, short ones chop sentences. Set `max-width: 65ch` on text containers and let the page layout be wider around them. The `ch` unit is the width of a zero in the current font, so it follows your type size.",
                    de: "Lange Zeilen lassen das Auge beim Zeilenwechsel die Stelle verlieren, kurze zerhacken die Sätze. Setz `max-width: 65ch` auf Textcontainer und lass das Seitenlayout drumherum breiter sein. Die Einheit `ch` ist die Breite einer Null in der aktuellen Schrift und folgt damit deiner Schriftgröße.",
                },
            },
            {
                id: "rem-for-type",
                title: { en: "Size type in rem, not px", de: "Schrift in rem statt px angeben" },
                body: {
                    en: "`rem` follows the size the user chose in the browser, `px` ignores it. Use `rem` for `font-size` and often for spacing, and keep `px` for hairlines such as borders. Avoid tricks like `html { font-size: 62.5% }` that confuse the maths, as the browser default of 16px is a fine base.",
                    de: "`rem` folgt der Größe, die der Nutzer im Browser eingestellt hat, `px` ignoriert sie. Nimm `rem` für `font-size` und oft auch für Abstände, und `px` nur für Haarlinien wie Rahmen. Verzichte auf Tricks wie `html { font-size: 62.5% }`, die die Rechnung verwirren, denn die Browser-Vorgabe von 16px ist eine gute Basis.",
                },
            },
            {
                id: "type-scale",
                title: { en: "Use a type scale with a ratio", de: "Eine Typo-Skala mit festem Verhältnis nutzen" },
                body: {
                    en: "Derive sizes from a ratio such as 1.25 (major third): 16, 20, 25, 31, 39. Visible steps make the hierarchy obvious, while sizes only 2px apart look like mistakes. Combine it with weight and colour, and use as few sizes as you can.",
                    de: "Leite Größen aus einem Verhältnis wie 1,25 (große Terz) ab: 16, 20, 25, 31, 39. Sichtbare Stufen machen die Hierarchie klar, Größen mit nur 2px Unterschied wirken wie Fehler. Kombiniere das mit Gewicht und Farbe und nutze so wenige Größen wie möglich.",
                },
                demo: {
                    bad: {
                        html: `<article><h1>Release notes</h1><h2>What is new</h2><p>Faster builds, a calmer dashboard and better keyboard support.</p></article>`,
                        css: `body { padding: 16px; }
h1 { margin: 0 0 6px; font-size: 22px; line-height: 1.2; }
h2 { margin: 0 0 6px; font-size: 20px; line-height: 1.2; }
p { margin: 0; font-size: 17px; line-height: 1.5; color: #374151; }`,
                    },
                    good: {
                        html: `<article><h1>Release notes</h1><h2>What is new</h2><p>Faster builds, a calmer dashboard and better keyboard support.</p></article>`,
                        css: `body { padding: 16px; }
h1 { margin: 0 0 8px; font-size: 2.441rem; line-height: 1.15; }
h2 { margin: 0 0 8px; font-size: 1.563rem; line-height: 1.25; color: #374151; }
p { margin: 0; font-size: 1rem; line-height: 1.5; color: #374151; }`,
                    },
                    height: 190,
                },
            },
            {
                id: "fluid-type-clamp",
                title: { en: "Make headings fluid with clamp()", de: "Überschriften mit clamp() fluide machen" },
                body: {
                    en: "`font-size: clamp(1.75rem, 1.2rem + 2.5vw, 3rem)` grows smoothly between a minimum and a maximum, without breakpoints. Keep a `rem` part in the middle value so browser zoom still enlarges the text. Tools like Utopia generate whole fluid scales for you.",
                    de: "`font-size: clamp(1.75rem, 1.2rem + 2.5vw, 3rem)` wächst fließend zwischen Minimum und Maximum, ohne Breakpoints. Behalte im mittleren Wert einen `rem`-Anteil, damit der Browser-Zoom den Text weiter vergrößert. Tools wie Utopia erzeugen dir ganze fluide Skalen.",
                },
            },
            {
                id: "text-wrap-balance",
                title: {
                    en: "Balance headings, prettify paragraphs",
                    de: "Überschriften ausbalancieren, Absätze verschönern",
                },
                body: {
                    en: "`text-wrap: balance` evens out the lines of short text such as headings and captions, so no single word hangs on the last line. `text-wrap: pretty` avoids orphans in longer paragraphs. Both are progressive enhancements: older browsers simply wrap as before.",
                    de: "`text-wrap: balance` gleicht die Zeilen kurzer Texte wie Überschriften und Bildunterschriften aus, damit kein einzelnes Wort allein in der letzten Zeile hängt. `text-wrap: pretty` vermeidet Einzelwörter in längeren Absätzen. Beides ist Progressive Enhancement: ältere Browser brechen einfach wie bisher um.",
                },
                demo: {
                    bad: {
                        html: `<h1>Build interfaces that everyone can use today</h1>`,
                        css: `body { padding: 16px; }
h1 { margin: 0; font-size: 30px; line-height: 1.2; }`,
                    },
                    good: {
                        html: `<h1>Build interfaces that everyone can use today</h1>`,
                        css: `body { padding: 16px; }
h1 { margin: 0; font-size: 30px; line-height: 1.2; text-wrap: balance; }`,
                    },
                    height: 130,
                },
            },
        ],
    },

    // ---------------------------------------------------------------- layout
    {
        id: "layout",
        title: { en: "Layout", de: "Layout" },
        intro: {
            en: "Modern CSS lets layouts adapt to the space they get instead of to a list of devices. Start small, and let content decide.",
            de: "Modernes CSS lässt Layouts auf den verfügbaren Platz reagieren statt auf eine Liste von Geräten. Fang klein an und lass den Inhalt entscheiden.",
        },
        rules: [
            {
                id: "grid-or-flex",
                title: { en: "Flexbox for one axis, Grid for two", de: "Flexbox für eine Achse, Grid für zwei" },
                body: {
                    en: "Use Flexbox to line things up in a row or column (toolbars, buttons, a card's inside). Use Grid when rows and columns must line up together (page layouts, galleries, forms). Mixing them is normal: a grid of cards whose insides are flex.",
                    de: "Nimm Flexbox, um Dinge in einer Reihe oder Spalte auszurichten (Toolbars, Buttons, das Innere einer Karte). Nimm Grid, wenn Zeilen und Spalten gemeinsam ausgerichtet sein müssen (Seitenlayouts, Galerien, Formulare). Beides zu mischen ist normal: ein Grid aus Karten, deren Inneres Flex ist.",
                },
            },
            {
                id: "auto-fit-grid",
                title: { en: "Responsive grids without media queries", de: "Responsive Grids ohne Media Queries" },
                body: {
                    en: "`grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr))` fits as many columns as have room and wraps the rest. No breakpoints, no device list, and the `min(100%, ...)` stops a column from overflowing on very narrow screens.",
                    de: "`grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr))` packt so viele Spalten rein, wie Platz haben, und bricht den Rest um. Keine Breakpoints, keine Geräteliste, und das `min(100%, ...)` verhindert, dass eine Spalte auf sehr schmalen Bildschirmen überläuft.",
                },
                demo: {
                    bad: {
                        html: `<div class="grid"><div class="c">Analytics dashboard</div><div class="c">Notifications</div><div class="c">Integrations</div></div>`,
                        css: `body { padding: 16px; }
.grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.c { padding: 12px; border: 1px solid #cbd5e1; border-radius: 10px; background: #f8fafc; font-size: 16px; overflow-wrap: normal; }`,
                    },
                    good: {
                        html: `<div class="grid"><div class="c">Analytics dashboard</div><div class="c">Notifications</div><div class="c">Integrations</div></div>`,
                        css: `body { padding: 16px; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 9.5rem), 1fr)); gap: 12px; }
.c { padding: 12px; border: 1px solid #cbd5e1; border-radius: 10px; background: #f8fafc; font-size: 16px; }`,
                    },
                    height: 170,
                },
            },
            {
                id: "container-queries",
                title: { en: "Components respond to their container", de: "Komponenten reagieren auf ihren Container" },
                body: {
                    en: "Set `container-type: inline-size` on a wrapper and use `@container (min-width: 30rem)` for the component inside. The card then adapts to the slot it sits in (sidebar, main column, modal), not to the viewport. Keep media queries for page-level decisions.",
                    de: "Setz `container-type: inline-size` auf einen Wrapper und nimm `@container (min-width: 30rem)` für die Komponente darin. Die Karte passt sich dann dem Platz an, in dem sie sitzt (Sidebar, Hauptspalte, Modal), nicht dem Viewport. Media Queries bleiben für Entscheidungen auf Seitenebene.",
                },
            },
            {
                id: "mobile-first-dvh",
                title: {
                    en: "Start mobile-first and mind viewport units",
                    de: "Mobile-first starten und Viewport-Einheiten beachten",
                },
                body: {
                    en: "Write the base styles for a small screen and add `min-width` queries as the content needs room. For full-height sections use `min-height: 100dvh`, because `100vh` ignores mobile browser toolbars and cuts off content. Prefer `min-height` over `height` so content can still grow.",
                    de: "Schreib die Basis-Styles für einen kleinen Bildschirm und ergänze `min-width`-Queries, wenn der Inhalt mehr Platz braucht. Für Abschnitte in voller Höhe nimm `min-height: 100dvh`, denn `100vh` ignoriert die Toolbars mobiler Browser und schneidet Inhalt ab. Bevorzuge `min-height` vor `height`, damit der Inhalt wachsen kann.",
                },
            },
            {
                id: "edge-padding",
                title: {
                    en: "Never let content touch the screen edge",
                    de: "Inhalt nie an den Bildschirmrand stoßen lassen",
                },
                body: {
                    en: "Give page wrappers `padding-inline` (16px on phones, more on desktop) and a `max-width` with `margin-inline: auto`. Text that touches the edge is hard to read and hard to tap. A common pattern is `width: min(100% - 2rem, 70rem)`.",
                    de: "Gib Seiten-Wrappern `padding-inline` (16px auf dem Handy, mehr am Desktop) sowie `max-width` mit `margin-inline: auto`. Text am Rand ist schwer zu lesen und schwer zu treffen. Ein verbreitetes Muster ist `width: min(100% - 2rem, 70rem)`.",
                },
                demo: {
                    bad: {
                        html: `<main><h3>Account settings</h3><p>Change your name, email address and notification preferences.</p></main>`,
                        css: `body { margin: 0; background: #e5e7eb; }
main { background: #fff; }
h3 { margin: 0; padding-top: 12px; }
p { margin: 8px 0 0; padding-bottom: 12px; line-height: 1.5; }`,
                    },
                    good: {
                        html: `<main><h3>Account settings</h3><p>Change your name, email address and notification preferences.</p></main>`,
                        css: `body { margin: 0; background: #e5e7eb; }
main { box-sizing: border-box; width: min(100% - 2rem, 70rem); margin-inline: auto; padding: 16px; background: #fff; }
h3 { margin: 0; }
p { margin: 8px 0 0; line-height: 1.5; }`,
                    },
                    height: 150,
                },
            },
        ],
    },

    // ---------------------------------------------------------------- forms
    {
        id: "forms",
        title: { en: "Forms", de: "Formulare" },
        intro: {
            en: "Forms are where people give you something, so every bit of friction costs. Clear labels, the right input types and helpful errors do most of the work.",
            de: "In Formularen geben dir Menschen etwas, jede Reibung kostet also. Klare Labels, passende Input-Typen und hilfreiche Fehlermeldungen leisten das meiste.",
        },
        rules: [
            {
                id: "visible-labels",
                title: { en: "Every input gets a visible label", de: "Jedes Eingabefeld bekommt ein sichtbares Label" },
                body: {
                    en: "Connect a `label` to its input with `for` and `id`, and keep it visible. A placeholder disappears when typing, has weak contrast and is not a label. Clicking the label also focuses the field, which gives you a bigger target for free.",
                    de: "Verbinde ein `label` über `for` und `id` mit dem Feld und lass es sichtbar. Ein Placeholder verschwindet beim Tippen, hat schwachen Kontrast und ist kein Label. Ein Klick aufs Label fokussiert außerdem das Feld, und du bekommst ein größeres Ziel geschenkt.",
                },
                demo: {
                    bad: {
                        html: `<form><input type="text" placeholder="Email" aria-label="Email"><input type="password" placeholder="Password" aria-label="Password"></form>`,
                        css: `body { padding: 16px; }
input { display: block; box-sizing: border-box; width: 100%; margin-bottom: 12px; padding: 10px 12px; font: inherit; border: 1px solid #6b7280; border-radius: 8px; }
input::placeholder { color: #9ca3af; }`,
                    },
                    good: {
                        html: `<form><div class="f"><label for="em">Email</label><input id="em" type="email" placeholder="you@example.com"></div><div class="f"><label for="pw">Password</label><input id="pw" type="password"></div></form>`,
                        css: `body { padding: 16px; }
.f { margin-bottom: 12px; }
label { display: block; margin-bottom: 4px; font-size: 14px; font-weight: 600; color: #374151; }
input { display: block; box-sizing: border-box; width: 100%; padding: 10px 12px; font: inherit; border: 1px solid #6b7280; border-radius: 8px; }
input::placeholder { color: #6b7280; }`,
                    },
                    height: 210,
                },
            },
            {
                id: "right-input-type",
                title: { en: "Pick the right type and autocomplete", de: "Passenden Typ und autocomplete wählen" },
                body: {
                    en: '`type="email"`, `tel`, `url` and `inputmode="numeric"` bring up the right mobile keyboard, and `autocomplete="email"`, `"one-time-code"` or `"new-password"` lets browsers and password managers fill the field. It is also a WCAG requirement for personal data. Avoid `type="number"` for things that are not quantities, like zip codes.',
                    de: '`type="email"`, `tel`, `url` und `inputmode="numeric"` öffnen die passende mobile Tastatur, und `autocomplete="email"`, `"one-time-code"` oder `"new-password"` lässt Browser und Passwortmanager das Feld ausfüllen. Bei persönlichen Daten verlangt das auch WCAG. Nimm `type="number"` nicht für Dinge, die keine Mengen sind, etwa Postleitzahlen.',
                },
            },
            {
                id: "useful-errors",
                title: { en: "Say what is wrong and how to fix it", de: "Sagen, was falsch ist und wie man es behebt" },
                body: {
                    en: 'Show the error next to the field in text, with an icon or prefix besides the red colour, and link it with `aria-describedby`. Write what to do ("Enter an email like name@example.com"), not "Invalid input". Validate after the user leaves the field, not on every keystroke, and keep what they typed.',
                    de: 'Zeig den Fehler als Text direkt am Feld, mit Icon oder Präfix zusätzlich zum Rot, und verknüpfe ihn per `aria-describedby`. Schreib, was zu tun ist ("Gib eine E-Mail wie name@example.com ein"), nicht "Ungültige Eingabe". Validiere, wenn der Nutzer das Feld verlässt, nicht bei jedem Tastendruck, und behalte, was er getippt hat.',
                },
                demo: {
                    bad: {
                        html: `<label for="m">Email</label><input id="m" type="email" value="anna@example" class="err">`,
                        css: `body { padding: 16px; }
label { display: block; margin-bottom: 4px; font-size: 14px; font-weight: 600; color: #374151; }
input { box-sizing: border-box; width: 100%; padding: 10px 12px; font: inherit; border: 1px solid #6b7280; border-radius: 8px; }
.err { border-color: #dc2626; }`,
                    },
                    good: {
                        html: `<label for="m">Email</label><input id="m" type="email" value="anna@example" class="err" aria-invalid="true" aria-describedby="m-err"><p id="m-err" class="msg"><span aria-hidden="true">!</span> Enter an email like name@example.com</p>`,
                        css: `body { padding: 16px; }
label { display: block; margin-bottom: 4px; font-size: 14px; font-weight: 600; color: #374151; }
input { box-sizing: border-box; width: 100%; padding: 10px 12px; font: inherit; border: 1px solid #6b7280; border-radius: 8px; }
.err { border: 2px solid #b91c1c; }
.msg { display: flex; align-items: center; gap: 8px; margin: 6px 0 0; font-size: 14px; color: #b91c1c; }
.msg span { display: inline-grid; place-items: center; width: 18px; height: 18px; border-radius: 50%; background: #b91c1c; color: #fff; font-size: 12px; font-weight: 700; }`,
                    },
                    height: 150,
                },
            },
            {
                id: "input-font-size",
                title: { en: "Use at least 16px in inputs", de: "Mindestens 16px in Eingabefeldern" },
                body: {
                    en: "iOS Safari zooms the whole page when you focus an input with a font size below 16px, and does not zoom back. Set `font: inherit` or `font-size: 1rem` on `input`, `select` and `textarea`, since browsers do not inherit fonts into controls by default. Never block zooming with `maximum-scale`.",
                    de: "iOS Safari zoomt die ganze Seite, wenn du ein Feld mit einer Schriftgröße unter 16px fokussierst, und zoomt nicht zurück. Setz `font: inherit` oder `font-size: 1rem` auf `input`, `select` und `textarea`, denn Browser erben die Schrift nicht von sich aus in Formularelemente. Blockiere das Zoomen nie mit `maximum-scale`.",
                },
            },
            {
                id: "group-with-fieldset",
                title: {
                    en: "Group related options with fieldset",
                    de: "Zusammengehörige Optionen mit fieldset gruppieren",
                },
                body: {
                    en: "Radio buttons and related checkboxes belong in a `fieldset` with a `legend` that asks the question, so screen readers announce the question with each option. Make the whole row clickable by wrapping or linking the label. Prefer a few clear choices over a long `select` when there are fewer than about five.",
                    de: "Radio-Buttons und zusammengehörige Checkboxen gehören in ein `fieldset` mit einer `legend`, die die Frage stellt, damit Screenreader die Frage zu jeder Option vorlesen. Mach die ganze Zeile klickbar, indem du das Label umschließt oder verknüpfst. Bei weniger als etwa fünf Optionen sind sichtbare Auswahlfelder besser als ein langes `select`.",
                },
            },
        ],
    },

    // ---------------------------------------------------------------- motion
    {
        id: "motion",
        title: { en: "Motion", de: "Bewegung" },
        intro: {
            en: "Motion should explain a change or give feedback, not just decorate. Keep it short, cheap for the browser and optional for people who get sick from it.",
            de: "Bewegung soll eine Änderung erklären oder Feedback geben, nie nur dekorieren. Halte sie kurz, günstig für den Browser und optional für Menschen, denen davon schlecht wird.",
        },
        rules: [
            {
                id: "respect-reduced-motion",
                title: { en: "Respect prefers-reduced-motion", de: "prefers-reduced-motion respektieren" },
                body: {
                    en: "Some people get dizzy or nauseous from parallax, zooms and big slides. Wrap non-essential animation in `@media (prefers-reduced-motion: no-preference)`, or switch it off or replace it with a fade under `reduce`. Small state changes such as a colour fade are usually fine.",
                    de: "Manchen Menschen wird von Parallax, Zooms und großen Slides schwindelig oder übel. Pack nicht notwendige Animation in `@media (prefers-reduced-motion: no-preference)` oder schalte sie unter `reduce` aus beziehungsweise ersetze sie durch ein Überblenden. Kleine Zustandswechsel wie ein Farbübergang sind meist okay.",
                },
            },
            {
                id: "transform-and-opacity",
                title: { en: "Animate transform and opacity", de: "transform und opacity animieren" },
                body: {
                    en: "`transform` and `opacity` can run on the GPU without re-layout, so they stay smooth. Animating `width`, `height`, `top` or `margin` forces layout on every frame. For size changes, scale with `transform`, or use `grid-template-rows: 0fr` to `1fr` for collapsing panels.",
                    de: "`transform` und `opacity` laufen auf der GPU ohne neues Layout und bleiben deshalb flüssig. Wer `width`, `height`, `top` oder `margin` animiert, erzwingt in jedem Frame ein Layout. Für Größenänderungen skalierst du mit `transform` oder nimmst `grid-template-rows: 0fr` zu `1fr` für aufklappende Bereiche.",
                },
            },
            {
                id: "short-durations",
                title: { en: "Keep it between 150 and 300 ms", de: "Zwischen 150 und 300 ms bleiben" },
                body: {
                    en: "Hover and press feedback should feel instant (100 to 200 ms), menus and dialogs fit in 200 to 300 ms, and anything beyond 500 ms feels slow. Use `ease-out` for things that enter and `ease-in` for things that leave. Put durations and easings into custom properties so the whole app moves the same way.",
                    de: "Hover- und Klick-Feedback soll sofort wirken (100 bis 200 ms), Menüs und Dialoge passen in 200 bis 300 ms, und alles über 500 ms fühlt sich träge an. Nimm `ease-out` für Dinge, die erscheinen, und `ease-in` für solche, die verschwinden. Leg Dauer und Easing in Custom Properties ab, damit sich die ganze App gleich bewegt.",
                },
            },
            {
                id: "transition-specific-properties",
                title: { en: "Transition named properties, not all", de: "Konkrete Properties animieren, nicht all" },
                body: {
                    en: "`transition: all` also animates things you did not plan, like layout or focus outlines, and costs more. Name the properties: `transition: background-color 150ms ease-out, transform 150ms ease-out`. Add `will-change` only on the rare element that really stutters, and remove it again.",
                    de: "`transition: all` animiert auch Dinge, die du nicht geplant hast, etwa Layout oder Fokus-Outlines, und kostet mehr. Nenne die Properties: `transition: background-color 150ms ease-out, transform 150ms ease-out`. `will-change` setzt du nur auf das seltene Element, das wirklich ruckelt, und nimmst es danach wieder weg.",
                },
            },
            {
                id: "no-autoplay-flash",
                title: { en: "No flashing, and pausable movement", de: "Kein Blitzen, Bewegung pausierbar" },
                body: {
                    en: "Nothing may flash more than three times per second, which can trigger seizures. Moving, blinking or auto-updating content that lasts longer than 5 seconds needs a way to pause or stop it, and autoplaying video should be muted. Loops should be the exception, not the rule.",
                    de: "Nichts darf häufiger als dreimal pro Sekunde blitzen, das kann Anfälle auslösen. Bewegte, blinkende oder sich selbst aktualisierende Inhalte, die länger als 5 Sekunden laufen, brauchen eine Möglichkeit zum Pausieren oder Stoppen, und automatisch startende Videos sollten stumm sein. Endlosschleifen sind die Ausnahme, nicht die Regel.",
                },
            },
        ],
    },

    // ---------------------------------------------------------------- performance
    {
        id: "performance",
        title: { en: "Performance", de: "Performance" },
        intro: {
            en: "Fast pages feel better and rank better. Most wins come from stable layout, fewer and smaller files, and not loading what nobody sees yet.",
            de: "Schnelle Seiten fühlen sich besser an und ranken besser. Die meisten Gewinne kommen von stabilem Layout, weniger und kleineren Dateien und davon, nichts zu laden, was noch niemand sieht.",
        },
        rules: [
            {
                id: "avoid-layout-shift",
                title: { en: "Reserve space to avoid layout shift", de: "Platz reservieren gegen Layout-Sprünge" },
                body: {
                    en: "Give images and videos `width` and `height` attributes (or a CSS `aspect-ratio`) so the browser reserves the box before the file arrives. Otherwise content jumps when the media loads, which hurts Cumulative Layout Shift (CLS, aim for under 0.1). Do the same for ads, embeds and late-loading banners.",
                    de: "Gib Bildern und Videos `width`- und `height`-Attribute (oder ein CSS-`aspect-ratio`), damit der Browser die Box reserviert, bevor die Datei da ist. Sonst springt der Inhalt, wenn das Medium lädt, und der Cumulative Layout Shift (CLS, Ziel unter 0,1) leidet. Dasselbe gilt für Werbung, Einbettungen und spät ladende Banner.",
                },
                demo: {
                    bad: {
                        html: `<div class="media"></div><p>This text jumps down as soon as the picture above has loaded.</p>`,
                        css: `body { padding: 16px; }
.media { border-radius: 10px; background: #cbd5e1; } /* no size: collapses until the file arrives */
p { margin: 12px 0 0; line-height: 1.5; color: #374151; }`,
                    },
                    good: {
                        html: `<div class="media"></div><p>This text stays where it is: the box is reserved before the picture loads.</p>`,
                        css: `body { padding: 16px; }
.media { aspect-ratio: 16 / 9; border-radius: 10px; background: #cbd5e1; }
p { margin: 12px 0 0; line-height: 1.5; color: #374151; }`,
                    },
                    height: 230,
                },
            },
            {
                id: "lazy-load-below-fold",
                title: {
                    en: "Lazy-load below the fold, not the hero",
                    de: "Unterhalb des Sichtbereichs lazy laden, nicht das Hero",
                },
                body: {
                    en: 'Add `loading="lazy"` and `decoding="async"` to images and iframes that start off screen. Never lazy-load the largest image at the top, which is usually the LCP element: give it `fetchpriority="high"` instead. Lazy images still need their dimensions to avoid shifts.',
                    de: 'Setz `loading="lazy"` und `decoding="async"` auf Bilder und iframes, die außerhalb des Sichtbereichs starten. Lade nie das größte Bild ganz oben lazy, meist ist es das LCP-Element: gib ihm stattdessen `fetchpriority="high"`. Auch lazy Bilder brauchen ihre Maße, damit nichts springt.',
                },
            },
            {
                id: "responsive-modern-images",
                title: { en: "Ship the right image size and format", de: "Richtige Bildgröße und -format ausliefern" },
                body: {
                    en: "Use AVIF or WebP, and `srcset` with `sizes` so a phone does not download a 2400px file. Set the `sizes` attribute honestly (for example `(min-width: 60rem) 50vw, 100vw`) or the browser guesses too large. Use SVG for icons and logos.",
                    de: "Nimm AVIF oder WebP und `srcset` mit `sizes`, damit ein Handy keine 2400px-Datei lädt. Setz `sizes` ehrlich (zum Beispiel `(min-width: 60rem) 50vw, 100vw`), sonst schätzt der Browser zu groß. Für Icons und Logos nimmst du SVG.",
                },
            },
            {
                id: "font-loading",
                title: {
                    en: "Few font files, with font-display: swap",
                    de: "Wenige Schriftdateien, mit font-display: swap",
                },
                body: {
                    en: "Every weight and style is another download, so use one variable font or two to three static files, as WOFF2, self-hosted. Add `font-display: swap` so text shows in a fallback immediately, and `preload` only the one file you need above the fold. A close fallback (`size-adjust`) reduces the jump when the font arrives.",
                    de: "Jeder Schnitt ist ein weiterer Download, nimm also eine Variable Font oder zwei bis drei statische Dateien als WOFF2, selbst gehostet. Mit `font-display: swap` erscheint der Text sofort in einer Ersatzschrift, und per `preload` lädst du nur die eine Datei vor, die oben gebraucht wird. Eine passende Ersatzschrift (`size-adjust`) mindert den Sprung, wenn die Schrift eintrifft.",
                },
            },
            {
                id: "content-visibility",
                title: {
                    en: "Skip rendering off-screen sections",
                    de: "Rendern von Offscreen-Abschnitten überspringen",
                },
                body: {
                    en: "For long pages, `content-visibility: auto` on big below-the-fold sections lets the browser skip their layout and paint until they come near the viewport. Add `contain-intrinsic-size: auto 600px` so the scrollbar does not jump. Use it on independent blocks like feed items or footers, not on the first screen.",
                    de: "Auf langen Seiten lässt `content-visibility: auto` bei großen Abschnitten unterhalb des Sichtbereichs den Browser Layout und Paint überspringen, bis sie in die Nähe des Viewports kommen. Ergänze `contain-intrinsic-size: auto 600px`, damit die Scrollbar nicht springt. Nutze es für unabhängige Blöcke wie Feed-Einträge oder Footer, nicht für den ersten Bildschirm.",
                },
            },
            {
                id: "less-code-shipped",
                title: { en: "Prefer CSS and HTML over JavaScript", de: "CSS und HTML vor JavaScript bevorzugen" },
                body: {
                    en: "What the browser does natively (`details`, `dialog`, `popover`, `:has()`, scroll snapping, `position: sticky`) is faster and more robust than a script or a library. Keep CSS lean: remove unused rules, avoid very deep selectors and measure before you optimise. Check the real numbers with Lighthouse and the Performance panel.",
                    de: "Was der Browser nativ kann (`details`, `dialog`, `popover`, `:has()`, Scroll-Snapping, `position: sticky`), ist schneller und robuster als ein Skript oder eine Bibliothek. Halte das CSS schlank: ungenutzte Regeln entfernen, sehr tiefe Selektoren vermeiden und messen, bevor du optimierst. Die echten Zahlen liefern Lighthouse und das Performance-Panel.",
                },
            },
        ],
    },
];
