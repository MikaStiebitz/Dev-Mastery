import type { Files, Localized } from "./types";

/**
 * The component gallery: small, copyable building blocks, each in plain HTML + CSS and in Tailwind v4.
 * Both variants render live in the sandbox preview. Ids are lowercase slugs, never renamed.
 */

export type ComponentCategory = "actions" | "display" | "navigation" | "forms" | "feedback" | "overlays";

export interface ComponentEntry {
    id: string;
    category: ComponentCategory;
    title: Localized;
    /** One or two sentences: what it is for and the one thing to get right. */
    blurb: Localized;
    /** Plain HTML + CSS (the css file holds the whole stylesheet, the html the body). */
    css: Files;
    /** The same component with Tailwind utility classes; `css` is only for `@theme` or `@apply`, usually "". */
    tailwind: Files;
    /** The preview's height in px (default 180). */
    height?: number;
    /** Accessibility notes in one line each: what the markup does for keyboards and screen readers. */
    a11y?: readonly Localized[];
}

export const COMPONENTS: readonly ComponentEntry[] = [
    {
        id: "buttons",
        category: "actions",
        title: { en: "Buttons: primary, secondary, ghost", de: "Buttons: primär, sekundär, Ghost" },
        blurb: {
            en: "Three levels of emphasis. Use one primary button per view; the others step back with a border or no background at all.",
            de: "Drei Betonungsstufen. Pro Ansicht gibt es nur einen primären Button; die anderen treten mit Rahmen oder ganz ohne Hintergrund zurück.",
        },
        height: 120,
        a11y: [
            {
                en: "Real `<button>` elements: Enter and Space work, and they are announced as buttons.",
                de: "Echte `<button>`-Elemente: Enter und Leertaste funktionieren, und sie werden als Buttons angesagt.",
            },
            {
                en: "`:focus-visible` draws a ring only for keyboard users, so mouse clicks stay clean.",
                de: "`:focus-visible` zeigt den Ring nur bei Tastaturbedienung, Mausklicks bleiben sauber.",
            },
        ],
        css: {
            html: `<div class="actions">
  <button class="btn btn-primary">Save changes</button>
  <button class="btn btn-secondary">Cancel</button>
  <button class="btn btn-ghost">Learn more</button>
</div>`,
            css: `:root {
  --accent: #4f46e5;
  --accent-hover: #4338ca;
  --ink: #1f2430;
  --line: #d5d9e2;
  --surface: #f1f2f6;
  --tint: #eef0ff;
}
body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: system-ui, sans-serif; }
.actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
.btn {
  font: inherit; font-size: 15px; font-weight: 600;
  padding: 10px 16px; border: 1px solid transparent; border-radius: 12px;
  cursor: pointer; transition: background-color .15s, transform .15s;
}
.btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.btn:active { transform: translateY(1px); }
.btn-primary { background: var(--accent); color: #fff; box-shadow: 0 1px 2px rgb(31 36 48 / .2); }
.btn-primary:hover { background: var(--accent-hover); }
.btn-secondary { background: #fff; color: var(--ink); border-color: var(--line); }
.btn-secondary:hover { background: var(--surface); }
.btn-ghost { background: transparent; color: var(--accent); }
.btn-ghost:hover { background: var(--tint); }
@media (prefers-reduced-motion: reduce) {
  .btn { transition: none; }
  .btn:active { transform: none; }
}`,
        },
        tailwind: {
            html: `<div class="grid min-h-screen place-items-center">
  <div class="flex flex-wrap justify-center gap-2">
    <button class="cursor-pointer rounded-xl bg-indigo-600 px-4 py-2.5 text-[15px] font-semibold text-white shadow-xs transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 active:translate-y-px motion-reduce:transition-none motion-reduce:active:translate-y-0">Save changes</button>
    <button class="cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-[15px] font-semibold text-slate-900 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 active:translate-y-px motion-reduce:transition-none motion-reduce:active:translate-y-0">Cancel</button>
    <button class="cursor-pointer rounded-xl px-4 py-2.5 text-[15px] font-semibold text-indigo-600 transition hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 active:translate-y-px motion-reduce:transition-none motion-reduce:active:translate-y-0">Learn more</button>
  </div>
</div>`,
            css: "",
        },
    },
    {
        id: "button-states",
        category: "actions",
        title: { en: "Icon, loading and disabled buttons", de: "Icon-, Lade- und deaktivierte Buttons" },
        blurb: {
            en: "An icon-only button needs a text name, and a loading button must say it is busy without losing its place in the tab order.",
            de: "Ein reiner Icon-Button braucht einen Textnamen, und ein ladender Button muss sagen, dass er beschäftigt ist, ohne aus der Tab-Reihenfolge zu fallen.",
        },
        height: 120,
        a11y: [
            {
                en: "`aria-label` gives the icon button its name; the SVG itself is `aria-hidden`.",
                de: "`aria-label` gibt dem Icon-Button seinen Namen; das SVG selbst ist `aria-hidden`.",
            },
            {
                en: "`aria-busy` plus `aria-disabled` keeps the loading button focusable; a real `disabled` would drop it from the tab order.",
                de: "`aria-busy` plus `aria-disabled` hält den Lade-Button fokussierbar; ein echtes `disabled` würde ihn aus der Tab-Reihenfolge nehmen.",
            },
        ],
        css: {
            html: `<div class="row">
  <button class="icon-btn" aria-label="Add to favourites">
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-4.4-9.3-9A5.3 5.3 0 0 1 12 6.6 5.3 5.3 0 0 1 21.3 12C19 16.6 12 21 12 21z"/></svg>
  </button>
  <button class="btn" aria-busy="true" aria-disabled="true"><span class="spinner" aria-hidden="true"></span>Saving…</button>
  <button class="btn" disabled>Disabled</button>
</div>`,
            css: `:root {
  --accent: #4f46e5;
  --accent-dark: #4338ca;
  --ink: #1f2430;
  --line: #d5d9e2;
  --surface: #f1f2f6;
}
body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: system-ui, sans-serif; }
.row { display: flex; align-items: center; gap: 8px; }
.icon-btn {
  display: grid; place-items: center; width: 40px; height: 40px;
  border: 1px solid var(--line); border-radius: 50%; background: #fff; color: var(--ink); cursor: pointer;
}
.icon-btn:hover { background: var(--surface); }
.btn {
  display: inline-flex; align-items: center; gap: 8px;
  font: inherit; font-size: 15px; font-weight: 600;
  padding: 10px 16px; border: 0; border-radius: 12px;
  background: var(--accent); color: #fff; cursor: pointer;
}
.btn[aria-busy="true"] { background: var(--accent-dark); cursor: progress; }
.btn:disabled { background: var(--surface); color: #5b6475; cursor: not-allowed; }
.icon-btn:focus-visible, .btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.spinner {
  width: 16px; height: 16px; border-radius: 50%;
  border: 2px solid rgb(255 255 255 / .4); border-top-color: #fff;
  animation: spin .7s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) {
  .spinner { animation-duration: 3s; }
}`,
        },
        tailwind: {
            html: `<div class="grid min-h-screen place-items-center">
  <div class="flex items-center gap-2">
    <button aria-label="Add to favourites" class="grid size-10 cursor-pointer place-items-center rounded-full border border-slate-300 bg-white text-slate-900 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-4.4-9.3-9A5.3 5.3 0 0 1 12 6.6 5.3 5.3 0 0 1 21.3 12C19 16.6 12 21 12 21z"/></svg>
    </button>
    <button aria-busy="true" aria-disabled="true" class="inline-flex cursor-progress items-center gap-2 rounded-xl bg-indigo-700 px-4 py-2.5 text-[15px] font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">
      <span aria-hidden="true" class="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none"></span>Saving…
    </button>
    <button disabled class="cursor-not-allowed rounded-xl bg-slate-100 px-4 py-2.5 text-[15px] font-semibold text-slate-600">Disabled</button>
  </div>
</div>`,
            css: "",
        },
    },
    {
        id: "badges",
        category: "display",
        title: { en: "Badges and pills", de: "Badges und Pills" },
        blurb: {
            en: "Small status labels. Pair the colour with a word, never rely on colour alone, and keep the tinted background light enough for dark text.",
            de: "Kleine Status-Labels. Kombiniere die Farbe mit einem Wort, verlass dich nie nur auf Farbe, und halte den getönten Hintergrund hell genug für dunklen Text.",
        },
        height: 120,
        a11y: [
            {
                en: "The status is written out as text, so it does not depend on colour perception.",
                de: "Der Status steht als Text da und hängt nicht von der Farbwahrnehmung ab.",
            },
            {
                en: "The dot is a decorative `::before`; screen readers only read the label.",
                de: "Der Punkt ist ein dekoratives `::before`; Screenreader lesen nur das Label.",
            },
        ],
        css: {
            html: `<div class="badges">
  <span class="badge">Draft</span>
  <span class="badge badge-info">In review</span>
  <span class="badge badge-success">Published</span>
  <span class="badge badge-warning">Needs update</span>
  <span class="badge badge-danger">Failed</span>
</div>`,
            css: `:root {
  --neutral-bg: #f1f2f6;  --neutral-fg: #374151;
  --info-bg: #e0e7ff;     --info-fg: #4338ca;
  --success-bg: #dcfce7;  --success-fg: #166534;
  --warning-bg: #fef3c7;  --warning-fg: #92400e;
  --danger-bg: #fee2e2;   --danger-fg: #b91c1c;
}
body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: system-ui, sans-serif; }
.badges { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; max-width: 360px; }
.badge {
  --bg: var(--neutral-bg); --fg: var(--neutral-fg);
  display: inline-flex; align-items: center; gap: 6px;
  padding: 4px 12px; border-radius: 999px;
  background: var(--bg); color: var(--fg);
  font-size: 13px; font-weight: 600;
}
.badge::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.badge-info    { --bg: var(--info-bg);    --fg: var(--info-fg); }
.badge-success { --bg: var(--success-bg); --fg: var(--success-fg); }
.badge-warning { --bg: var(--warning-bg); --fg: var(--warning-fg); }
.badge-danger  { --bg: var(--danger-bg);  --fg: var(--danger-fg); }`,
        },
        tailwind: {
            html: `<div class="grid min-h-screen place-items-center">
  <div class="flex max-w-90 flex-wrap justify-center gap-2">
    <span class="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[13px] font-semibold text-slate-700"><span class="size-1.5 rounded-full bg-current"></span>Draft</span>
    <span class="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-[13px] font-semibold text-indigo-700"><span class="size-1.5 rounded-full bg-current"></span>In review</span>
    <span class="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-[13px] font-semibold text-emerald-800"><span class="size-1.5 rounded-full bg-current"></span>Published</span>
    <span class="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-[13px] font-semibold text-amber-800"><span class="size-1.5 rounded-full bg-current"></span>Needs update</span>
    <span class="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-[13px] font-semibold text-red-700"><span class="size-1.5 rounded-full bg-current"></span>Failed</span>
  </div>
</div>`,
            css: "",
        },
    },
    {
        id: "product-card",
        category: "display",
        title: { en: "Product card", de: "Produktkarte" },
        blurb: {
            en: "Media on top, text and one clear action below. Let `overflow: hidden` clip the image to the card's rounded corners.",
            de: "Bild oben, Text und eine klare Aktion darunter. Lass `overflow: hidden` das Bild an den runden Ecken der Karte abschneiden.",
        },
        height: 340,
        a11y: [
            {
                en: "The product name is a real heading, so screen reader users can jump between cards.",
                de: "Der Produktname ist eine echte Überschrift, so springen Screenreader-Nutzer zwischen Karten.",
            },
            {
                en: "The decorative picture is `aria-hidden`; give real photos a meaningful `alt` instead.",
                de: "Das dekorative Bild ist `aria-hidden`; echte Fotos bekommen stattdessen ein sinnvolles `alt`.",
            },
        ],
        css: {
            html: `<article class="card">
  <div class="media" aria-hidden="true"></div>
  <div class="body">
    <span class="tag">New</span>
    <h3>Stoneware pour-over set</h3>
    <p>Hand-glazed dripper and server.</p>
    <div class="buy">
      <span class="price">$48</span>
      <button class="btn">Add to cart</button>
    </div>
  </div>
</article>`,
            css: `:root {
  --accent: #4f46e5;
  --ink: #1f2430;
  --muted: #5b6475;
  --line: #e3e6ec;
}
*, *::before, *::after { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: system-ui, sans-serif; color: var(--ink); }
.card {
  width: 280px; overflow: hidden;
  border: 1px solid var(--line); border-radius: 16px; background: #fff;
  box-shadow: 0 1px 2px rgb(31 36 48 / .06), 0 8px 24px rgb(31 36 48 / .08);
}
.media { height: 120px; display: grid; place-items: center; background: linear-gradient(135deg, #818cf8, #c4b5fd); }
.media::after { content: ""; width: 64px; height: 64px; border-radius: 50%; background: rgb(255 255 255 / .8); }
.body { display: grid; gap: 8px; padding: 16px; }
.tag { justify-self: start; padding: 2px 8px; border-radius: 999px; background: #e0e7ff; color: #4338ca; font-size: 12px; font-weight: 600; }
h3 { margin: 0; font-size: 17px; }
p { margin: 0; font-size: 14px; color: var(--muted); }
.buy { display: flex; align-items: center; justify-content: space-between; margin-top: 8px; }
.price { font-size: 20px; font-weight: 700; }
.btn { font: inherit; font-size: 14px; font-weight: 600; padding: 8px 14px; border: 0; border-radius: 12px; background: var(--accent); color: #fff; cursor: pointer; }
.btn:hover { background: #4338ca; }
.btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }`,
        },
        tailwind: {
            html: `<div class="grid min-h-screen place-items-center">
  <article class="w-70 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg shadow-slate-900/8">
    <div aria-hidden="true" class="grid h-30 place-items-center bg-linear-to-br from-indigo-400 to-violet-300">
      <span class="size-16 rounded-full bg-white/80"></span>
    </div>
    <div class="grid gap-2 p-4">
      <span class="justify-self-start rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700">New</span>
      <h3 class="text-[17px] font-semibold text-slate-900">Stoneware pour-over set</h3>
      <p class="text-sm text-slate-600">Hand-glazed dripper and server.</p>
      <div class="mt-2 flex items-center justify-between">
        <span class="text-xl font-bold text-slate-900">$48</span>
        <button class="cursor-pointer rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">Add to cart</button>
      </div>
    </div>
  </article>
</div>`,
            css: "",
        },
    },
    {
        id: "profile-card",
        category: "display",
        title: { en: "Profile card", de: "Profilkarte" },
        blurb: {
            en: "Avatar, name, role and a few numbers, centred in a narrow card. A `<dl>` is the right element for label and value pairs.",
            de: "Avatar, Name, Rolle und ein paar Zahlen, zentriert in einer schmalen Karte. Für Paare aus Label und Wert ist `<dl>` das richtige Element.",
        },
        height: 340,
        a11y: [
            {
                en: "Stats use `<dl>`: each number is announced together with its label.",
                de: "Die Zahlen nutzen `<dl>`: Jede Zahl wird zusammen mit ihrem Label angesagt.",
            },
            {
                en: "The initials in the avatar are decorative (`aria-hidden`); the name below carries the meaning.",
                de: "Die Initialen im Avatar sind dekorativ (`aria-hidden`); die Bedeutung trägt der Name darunter.",
            },
        ],
        css: {
            html: `<article class="profile">
  <div class="avatar" aria-hidden="true">MK</div>
  <h3>Maya Keller</h3>
  <p class="role">Product designer · Berlin</p>
  <dl class="stats">
    <div><dt>Posts</dt><dd>128</dd></div>
    <div><dt>Followers</dt><dd>4.2k</dd></div>
    <div><dt>Following</dt><dd>312</dd></div>
  </dl>
  <button class="btn">Follow</button>
</article>`,
            css: `:root {
  --accent: #4f46e5;
  --ink: #1f2430;
  --muted: #5b6475;
  --line: #e3e6ec;
}
*, *::before, *::after { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: system-ui, sans-serif; color: var(--ink); }
.profile {
  width: 300px; padding: 24px; text-align: center;
  border: 1px solid var(--line); border-radius: 16px; background: #fff;
  box-shadow: 0 1px 2px rgb(31 36 48 / .06), 0 8px 24px rgb(31 36 48 / .08);
}
.avatar {
  display: grid; place-items: center; width: 72px; height: 72px; margin: 0 auto 12px;
  border-radius: 50%; background: linear-gradient(135deg, #4f46e5, #7c3aed);
  color: #fff; font-size: 24px; font-weight: 700;
}
h3 { margin: 0; font-size: 18px; }
.role { margin: 4px 0 0; font-size: 14px; color: var(--muted); }
.stats { display: grid; grid-template-columns: repeat(3, 1fr); margin: 20px 0; padding: 12px 0; border-block: 1px solid var(--line); }
.stats div { display: flex; flex-direction: column-reverse; }
.stats dt { font-size: 12px; color: var(--muted); }
.stats dd { margin: 0; font-size: 18px; font-weight: 700; }
.btn { width: 100%; font: inherit; font-size: 15px; font-weight: 600; padding: 10px 16px; border: 0; border-radius: 12px; background: var(--accent); color: #fff; cursor: pointer; }
.btn:hover { background: #4338ca; }
.btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }`,
        },
        tailwind: {
            html: `<div class="grid min-h-screen place-items-center">
  <article class="w-75 rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-lg shadow-slate-900/8">
    <div aria-hidden="true" class="mx-auto mb-3 grid size-18 place-items-center rounded-full bg-linear-to-br from-indigo-600 to-violet-600 text-2xl font-bold text-white">MK</div>
    <h3 class="text-lg font-semibold text-slate-900">Maya Keller</h3>
    <p class="mt-1 text-sm text-slate-600">Product designer · Berlin</p>
    <dl class="my-5 grid grid-cols-3 border-y border-slate-200 py-3">
      <div class="flex flex-col-reverse"><dt class="text-xs text-slate-600">Posts</dt><dd class="text-lg font-bold text-slate-900">128</dd></div>
      <div class="flex flex-col-reverse"><dt class="text-xs text-slate-600">Followers</dt><dd class="text-lg font-bold text-slate-900">4.2k</dd></div>
      <div class="flex flex-col-reverse"><dt class="text-xs text-slate-600">Following</dt><dd class="text-lg font-bold text-slate-900">312</dd></div>
    </dl>
    <button class="w-full cursor-pointer rounded-xl bg-indigo-600 px-4 py-2.5 text-[15px] font-semibold text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">Follow</button>
  </article>
</div>`,
            css: "",
        },
    },
    {
        id: "alerts",
        category: "feedback",
        title: { en: "Alerts: info, success, warning, error", de: "Hinweise: Info, Erfolg, Warnung, Fehler" },
        blurb: {
            en: "Inline messages in four tones. A coloured edge draws the eye, but the title says what kind of message it is.",
            de: "Inline-Meldungen in vier Tönen. Ein farbiger Rand lenkt den Blick, aber der Titel sagt, um welche Art Meldung es geht.",
        },
        height: 340,
        a11y: [
            {
                en: '`role="alert"` interrupts the screen reader at once (errors); `role="status"` waits politely (everything else).',
                de: '`role="alert"` unterbricht den Screenreader sofort (Fehler); `role="status"` wartet höflich (alles andere).',
            },
            {
                en: 'Each message starts with a word like "Error", so the tone is not only a colour.',
                de: 'Jede Meldung beginnt mit einem Wort wie "Error", der Ton ist also nicht nur eine Farbe.',
            },
        ],
        css: {
            html: `<div class="alerts">
  <div class="alert" role="status"><strong>Heads up</strong><p>A new version is available.</p></div>
  <div class="alert alert-success" role="status"><strong>Saved</strong><p>Your changes are live.</p></div>
  <div class="alert alert-warning" role="status"><strong>Almost full</strong><p>You used 90% of your storage.</p></div>
  <div class="alert alert-error" role="alert"><strong>Error</strong><p>The payment could not be processed.</p></div>
</div>`,
            css: `:root {
  --info: #4f46e5;    --info-bg: #eef2ff;    --info-ink: #1e1b4b;
  --success: #059669; --success-bg: #ecfdf5; --success-ink: #064e3b;
  --warning: #d97706; --warning-bg: #fffbeb; --warning-ink: #78350f;
  --error: #dc2626;   --error-bg: #fef2f2;   --error-ink: #7f1d1d;
}
body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: system-ui, sans-serif; }
.alerts { display: grid; gap: 8px; width: 400px; max-width: 100%; }
.alert {
  --c: var(--info); --bg: var(--info-bg); --ink: var(--info-ink);
  padding: 12px 16px; border-left: 4px solid var(--c); border-radius: 12px;
  background: var(--bg); color: var(--ink);
}
.alert p { margin: 2px 0 0; font-size: 14px; }
.alert-success { --c: var(--success); --bg: var(--success-bg); --ink: var(--success-ink); }
.alert-warning { --c: var(--warning); --bg: var(--warning-bg); --ink: var(--warning-ink); }
.alert-error   { --c: var(--error);   --bg: var(--error-bg);   --ink: var(--error-ink); }`,
        },
        tailwind: {
            html: `<div class="grid min-h-screen place-items-center">
  <div class="grid w-100 max-w-full gap-2">
    <div role="status" class="rounded-xl border-l-4 border-indigo-600 bg-indigo-50 px-4 py-3 text-indigo-950"><strong class="block">Heads up</strong><p class="mt-0.5 text-sm">A new version is available.</p></div>
    <div role="status" class="rounded-xl border-l-4 border-emerald-600 bg-emerald-50 px-4 py-3 text-emerald-950"><strong class="block">Saved</strong><p class="mt-0.5 text-sm">Your changes are live.</p></div>
    <div role="status" class="rounded-xl border-l-4 border-amber-600 bg-amber-50 px-4 py-3 text-amber-950"><strong class="block">Almost full</strong><p class="mt-0.5 text-sm">You used 90% of your storage.</p></div>
    <div role="alert" class="rounded-xl border-l-4 border-red-600 bg-red-50 px-4 py-3 text-red-950"><strong class="block">Error</strong><p class="mt-0.5 text-sm">The payment could not be processed.</p></div>
  </div>
</div>`,
            css: "",
        },
    },
    {
        id: "navbar",
        category: "navigation",
        title: { en: "Navbar", de: "Navigationsleiste" },
        blurb: {
            en: "Logo on the left, links in the middle, one call to action on the right. The current page is marked with `aria-current`, and the same attribute styles it.",
            de: "Logo links, Links in der Mitte, rechts ein Call-to-Action. Die aktuelle Seite trägt `aria-current`, und dasselbe Attribut stylt sie.",
        },
        height: 120,
        a11y: [
            {
                en: "`<nav aria-label>` makes it a landmark; screen reader users can jump straight to it.",
                de: "`<nav aria-label>` macht sie zu einer Landmarke; Screenreader-Nutzer springen direkt dorthin.",
            },
            {
                en: '`aria-current="page"` announces which link is the current page.',
                de: '`aria-current="page"` sagt an, welcher Link die aktuelle Seite ist.',
            },
        ],
        css: {
            html: `<header class="nav">
  <a class="logo" href="#"><span class="logo-mark" aria-hidden="true"></span>Lumen</a>
  <nav aria-label="Main">
    <ul>
      <li><a href="#" aria-current="page">Docs</a></li>
      <li><a href="#">Pricing</a></li>
      <li><a href="#">Blog</a></li>
    </ul>
  </nav>
  <a class="cta" href="#">Sign up</a>
</header>`,
            css: `:root {
  --accent: #4f46e5;
  --ink: #1f2430;
  --muted: #5b6475;
  --line: #e3e6ec;
  --surface: #f1f2f6;
}
*, *::before, *::after { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 16px; font-family: system-ui, sans-serif; color: var(--ink); }
.nav {
  display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%;
  padding: 8px 8px 8px 16px; border: 1px solid var(--line); border-radius: 16px; background: #fff;
  box-shadow: 0 1px 2px rgb(31 36 48 / .06);
}
.logo { display: flex; align-items: center; gap: 8px; font-weight: 700; color: var(--ink); text-decoration: none; }
.logo-mark { width: 24px; height: 24px; border-radius: 8px; background: linear-gradient(135deg, #4f46e5, #7c3aed); }
ul { display: flex; gap: 4px; margin: 0; padding: 0; list-style: none; }
nav a { display: block; padding: 8px 12px; border-radius: 10px; font-size: 14px; font-weight: 500; color: var(--muted); text-decoration: none; }
nav a:hover { background: var(--surface); color: var(--ink); }
nav a[aria-current="page"] { background: var(--surface); color: var(--ink); font-weight: 600; }
.cta { padding: 8px 16px; border-radius: 10px; background: var(--accent); color: #fff; font-size: 14px; font-weight: 600; text-decoration: none; }
.cta:hover { background: #4338ca; }
a:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }`,
        },
        tailwind: {
            html: `<div class="grid min-h-screen place-items-center p-4">
  <header class="flex w-full items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white py-2 pr-2 pl-4 shadow-xs">
    <a href="#" class="flex items-center gap-2 font-bold text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"><span aria-hidden="true" class="size-6 rounded-lg bg-linear-to-br from-indigo-600 to-violet-600"></span>Lumen</a>
    <nav aria-label="Main">
      <ul class="flex gap-1">
        <li><a href="#" aria-current="page" class="block rounded-[10px] px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 aria-[current=page]:bg-slate-100 aria-[current=page]:font-semibold aria-[current=page]:text-slate-900">Docs</a></li>
        <li><a href="#" class="block rounded-[10px] px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">Pricing</a></li>
        <li><a href="#" class="block rounded-[10px] px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">Blog</a></li>
      </ul>
    </nav>
    <a href="#" class="rounded-[10px] bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">Sign up</a>
  </header>
</div>`,
            css: "",
        },
    },
    {
        id: "text-field",
        category: "forms",
        title: { en: "Text field with hint and error", de: "Textfeld mit Hinweis und Fehler" },
        blurb: {
            en: "A visible label, a hint below and an error state. Connect hint and error to the input with `aria-describedby`.",
            de: "Ein sichtbares Label, ein Hinweis darunter und ein Fehlerzustand. Verbinde Hinweis und Fehler per `aria-describedby` mit dem Input.",
        },
        height: 300,
        a11y: [
            {
                en: "`<label for>` gives the input its name and makes the label clickable.",
                de: "`<label for>` gibt dem Input seinen Namen und macht das Label klickbar.",
            },
            {
                en: "`aria-invalid` plus `aria-describedby` makes screen readers read the error with the field.",
                de: "`aria-invalid` plus `aria-describedby` lässt Screenreader den Fehler zusammen mit dem Feld vorlesen.",
            },
        ],
        css: {
            html: `<form class="form" novalidate>
  <div class="field">
    <label for="email">Email</label>
    <input id="email" type="email" placeholder="you@example.com" aria-describedby="email-hint">
    <p class="hint" id="email-hint">We only use it to send your receipt.</p>
  </div>
  <div class="field">
    <label for="user">Username</label>
    <input id="user" value="ma" aria-invalid="true" aria-describedby="user-error">
    <p class="error" id="user-error">Use at least 3 characters.</p>
  </div>
</form>`,
            css: `:root {
  --accent: #4f46e5;
  --ink: #1f2430;
  --muted: #5b6475;
  --border: #64748b;
  --danger: #b91c1c;
}
*, *::before, *::after { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: system-ui, sans-serif; color: var(--ink); }
.form { display: grid; gap: 20px; width: 320px; max-width: 100%; }
.field { display: grid; gap: 4px; }
label { font-size: 14px; font-weight: 600; }
input {
  font: inherit; padding: 10px 12px;
  border: 1px solid var(--border); border-radius: 12px; background: #fff; color: var(--ink);
}
input::placeholder { color: #64748b; }
input:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; border-color: var(--accent); }
input[aria-invalid="true"] { border-color: var(--danger); }
input[aria-invalid="true"]:focus-visible { outline-color: var(--danger); }
.hint, .error { margin: 0; font-size: 13px; }
.hint { color: var(--muted); }
.error { color: var(--danger); font-weight: 500; }`,
        },
        tailwind: {
            html: `<div class="grid min-h-screen place-items-center">
  <form novalidate class="grid w-80 max-w-full gap-5">
    <div class="grid gap-1">
      <label for="email" class="text-sm font-semibold text-slate-900">Email</label>
      <input id="email" type="email" placeholder="you@example.com" aria-describedby="email-hint" class="rounded-xl border border-slate-500 bg-white px-3 py-2.5 text-slate-900 placeholder:text-slate-500 focus-visible:border-indigo-600 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-600">
      <p id="email-hint" class="text-[13px] text-slate-600">We only use it to send your receipt.</p>
    </div>
    <div class="grid gap-1">
      <label for="user" class="text-sm font-semibold text-slate-900">Username</label>
      <input id="user" value="ma" aria-invalid="true" aria-describedby="user-error" class="rounded-xl border border-slate-500 bg-white px-3 py-2.5 text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-1 aria-invalid:border-red-700 aria-invalid:focus-visible:outline-red-700">
      <p id="user-error" class="text-[13px] font-medium text-red-700">Use at least 3 characters.</p>
    </div>
  </form>
</div>`,
            css: "",
        },
    },
    {
        id: "choice-controls",
        category: "forms",
        title: { en: "Checkbox and radio groups", de: "Checkbox- und Radio-Gruppen" },
        blurb: {
            en: "Whole rows are the click target, and `:has(:checked)` highlights the chosen row. Keep the native inputs so keyboard and form behaviour come for free.",
            de: "Die ganze Zeile ist das Klickziel, und `:has(:checked)` hebt die gewählte Zeile hervor. Behalte die nativen Inputs, dann kommen Tastatur- und Formularverhalten gratis.",
        },
        height: 240,
        a11y: [
            {
                en: "`<fieldset>` and `<legend>` name the group; radios share one `name`, so arrow keys move between them.",
                de: "`<fieldset>` und `<legend>` benennen die Gruppe; Radios teilen sich einen `name`, Pfeiltasten wechseln zwischen ihnen.",
            },
            {
                en: "The `<label>` wraps the input, so the whole row is clickable and read as one.",
                de: "Das `<label>` umschließt den Input, die ganze Zeile ist klickbar und wird als Einheit vorgelesen.",
            },
        ],
        css: {
            html: `<div class="groups">
  <fieldset>
    <legend>Notify me by</legend>
    <label><input type="checkbox" checked> Email</label>
    <label><input type="checkbox"> SMS</label>
    <label><input type="checkbox" checked> Push</label>
  </fieldset>
  <fieldset>
    <legend>Plan</legend>
    <label><input type="radio" name="plan" checked> Free</label>
    <label><input type="radio" name="plan"> Pro</label>
    <label><input type="radio" name="plan"> Team</label>
  </fieldset>
</div>`,
            css: `:root {
  --accent: #4f46e5;
  --ink: #1f2430;
  --border: #cbd0da;
  --tint: #eef0ff;
}
*, *::before, *::after { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: system-ui, sans-serif; color: var(--ink); }
.groups { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; width: 420px; max-width: 100%; }
fieldset { display: grid; gap: 8px; margin: 0; padding: 0; border: 0; }
legend { padding: 0; margin-bottom: 8px; font-size: 14px; font-weight: 600; }
label {
  display: flex; align-items: center; gap: 12px; padding: 10px 12px;
  border: 1px solid var(--border); border-radius: 12px; font-size: 15px; cursor: pointer;
}
label:hover { background: #f8f9fb; }
label:has(:checked) { border-color: var(--accent); background: var(--tint); }
label:has(:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
input { width: 18px; height: 18px; margin: 0; accent-color: var(--accent); }`,
        },
        tailwind: {
            html: `<div class="grid min-h-screen place-items-center">
  <div class="grid w-105 max-w-full grid-cols-2 gap-4">
    <fieldset class="grid gap-2">
      <legend class="mb-2 text-sm font-semibold text-slate-900">Notify me by</legend>
      <label class="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-300 px-3 py-2.5 text-[15px] text-slate-900 hover:bg-slate-50 has-checked:border-indigo-600 has-checked:bg-indigo-50 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-indigo-600"><input type="checkbox" checked class="size-4.5 accent-indigo-600"> Email</label>
      <label class="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-300 px-3 py-2.5 text-[15px] text-slate-900 hover:bg-slate-50 has-checked:border-indigo-600 has-checked:bg-indigo-50 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-indigo-600"><input type="checkbox" class="size-4.5 accent-indigo-600"> SMS</label>
      <label class="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-300 px-3 py-2.5 text-[15px] text-slate-900 hover:bg-slate-50 has-checked:border-indigo-600 has-checked:bg-indigo-50 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-indigo-600"><input type="checkbox" checked class="size-4.5 accent-indigo-600"> Push</label>
    </fieldset>
    <fieldset class="grid gap-2">
      <legend class="mb-2 text-sm font-semibold text-slate-900">Plan</legend>
      <label class="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-300 px-3 py-2.5 text-[15px] text-slate-900 hover:bg-slate-50 has-checked:border-indigo-600 has-checked:bg-indigo-50 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-indigo-600"><input type="radio" name="plan" checked class="size-4.5 accent-indigo-600"> Free</label>
      <label class="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-300 px-3 py-2.5 text-[15px] text-slate-900 hover:bg-slate-50 has-checked:border-indigo-600 has-checked:bg-indigo-50 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-indigo-600"><input type="radio" name="plan" class="size-4.5 accent-indigo-600"> Pro</label>
      <label class="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-300 px-3 py-2.5 text-[15px] text-slate-900 hover:bg-slate-50 has-checked:border-indigo-600 has-checked:bg-indigo-50 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-indigo-600"><input type="radio" name="plan" class="size-4.5 accent-indigo-600"> Team</label>
    </fieldset>
  </div>
</div>`,
            css: "",
        },
    },
    {
        id: "toggle-switch",
        category: "forms",
        title: { en: "Toggle switch", de: "Toggle-Schalter" },
        blurb: {
            en: 'A real checkbox with `role="switch"`, restyled with `appearance: none` and a `::before` thumb. No JavaScript, and the state is the `:checked` state.',
            de: 'Eine echte Checkbox mit `role="switch"`, umgestylt mit `appearance: none` und einem `::before`-Daumen. Kein JavaScript, der Zustand ist der `:checked`-Zustand.',
        },
        height: 180,
        a11y: [
            {
                en: '`role="switch"` is announced as "on" or "off" instead of "checked"; Space toggles it.',
                de: '`role="switch"` wird als "ein" oder "aus" angesagt statt als "angehakt"; die Leertaste schaltet um.',
            },
            {
                en: "The track is dark enough (3:1) against white even when it is off.",
                de: "Die Spur hat auch im ausgeschalteten Zustand genug Kontrast (3:1) zu Weiß.",
            },
        ],
        css: {
            html: `<div class="switches">
  <label class="switch"><input type="checkbox" role="switch" checked> Email notifications</label>
  <label class="switch"><input type="checkbox" role="switch"> Push notifications</label>
  <label class="switch"><input type="checkbox" role="switch" disabled> SMS (unavailable)</label>
</div>`,
            css: `:root {
  --accent: #4f46e5;
  --off: #64748b;
  --ink: #1f2430;
}
body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: system-ui, sans-serif; color: var(--ink); }
.switches { display: grid; gap: 16px; }
.switch { display: flex; align-items: center; gap: 12px; font-size: 15px; cursor: pointer; }
.switch input {
  appearance: none; position: relative; flex: none; margin: 0;
  width: 44px; height: 26px; border-radius: 999px;
  background: var(--off); cursor: pointer; transition: background-color .2s;
}
.switch input::before {
  content: ""; position: absolute; top: 3px; left: 3px;
  width: 20px; height: 20px; border-radius: 50%;
  background: #fff; box-shadow: 0 1px 2px rgb(0 0 0 / .3); transition: transform .2s;
}
.switch input:checked { background: var(--accent); }
.switch input:checked::before { transform: translateX(18px); }
.switch input:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.switch input:disabled { opacity: .5; cursor: not-allowed; }
@media (prefers-reduced-motion: reduce) {
  .switch input, .switch input::before { transition: none; }
}`,
        },
        tailwind: {
            html: `<div class="grid min-h-screen place-items-center">
  <div class="grid gap-4">
    <label class="flex cursor-pointer items-center gap-3 text-[15px] text-slate-900"><input type="checkbox" role="switch" checked class="relative h-6.5 w-11 shrink-0 cursor-pointer appearance-none rounded-full bg-slate-500 transition-colors before:absolute before:top-[3px] before:left-[3px] before:size-5 before:rounded-full before:bg-white before:shadow-xs before:transition-transform checked:bg-indigo-600 checked:before:translate-x-[18px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none motion-reduce:before:transition-none"> Email notifications</label>
    <label class="flex cursor-pointer items-center gap-3 text-[15px] text-slate-900"><input type="checkbox" role="switch" class="relative h-6.5 w-11 shrink-0 cursor-pointer appearance-none rounded-full bg-slate-500 transition-colors before:absolute before:top-[3px] before:left-[3px] before:size-5 before:rounded-full before:bg-white before:shadow-xs before:transition-transform checked:bg-indigo-600 checked:before:translate-x-[18px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none motion-reduce:before:transition-none"> Push notifications</label>
    <label class="flex cursor-pointer items-center gap-3 text-[15px] text-slate-900"><input type="checkbox" role="switch" disabled class="relative h-6.5 w-11 shrink-0 cursor-pointer appearance-none rounded-full bg-slate-500 transition-colors before:absolute before:top-[3px] before:left-[3px] before:size-5 before:rounded-full before:bg-white before:shadow-xs before:transition-transform checked:bg-indigo-600 checked:before:translate-x-[18px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none motion-reduce:before:transition-none"> SMS (unavailable)</label>
  </div>
</div>`,
            css: "",
        },
    },
    {
        id: "modal-dialog",
        category: "overlays",
        title: { en: "Modal dialog", de: "Modaler Dialog" },
        blurb: {
            en: "A confirmation dialog on a dimmed backdrop. This is the static look; in a real page open it with `dialog.showModal()` and the browser adds the backdrop, focus trap and Esc.",
            de: "Ein Bestätigungsdialog auf abgedunkeltem Hintergrund. Das ist der statische Look; auf einer echten Seite öffnest du ihn mit `dialog.showModal()`, dann liefert der Browser Backdrop, Fokusfalle und Esc.",
        },
        height: 320,
        a11y: [
            {
                en: "`aria-labelledby` and `aria-describedby` give the dialog its name and description.",
                de: "`aria-labelledby` und `aria-describedby` geben dem Dialog Namen und Beschreibung.",
            },
            {
                en: "Put `autofocus` on the safe action (Cancel) so a stray Enter does not delete anything.",
                de: "Setz `autofocus` auf die sichere Aktion (Cancel), damit ein versehentliches Enter nichts löscht.",
            },
        ],
        css: {
            html: `<div class="backdrop">
  <dialog open aria-labelledby="dlg-title" aria-describedby="dlg-text">
    <h2 id="dlg-title">Delete project?</h2>
    <p id="dlg-text">This removes all 24 files. You can't undo this.</p>
    <div class="actions">
      <button class="btn btn-secondary" autofocus>Cancel</button>
      <button class="btn btn-danger">Delete</button>
    </div>
  </dialog>
</div>`,
            css: `:root {
  --accent: #4f46e5;
  --danger: #b91c1c;
  --ink: #1f2430;
  --muted: #5b6475;
  --scrim: rgb(15 23 42 / .5);
}
*, *::before, *::after { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, sans-serif; color: var(--ink); }
.backdrop { position: fixed; inset: 0; display: grid; place-items: center; padding: 16px; background: var(--scrim); }
dialog {
  position: static; width: 100%; max-width: 360px; margin: 0; padding: 24px;
  border: 0; border-radius: 16px; background: #fff; color: var(--ink);
  box-shadow: 0 24px 48px rgb(15 23 42 / .25);
}
h2 { margin: 0 0 8px; font-size: 18px; }
p { margin: 0 0 20px; font-size: 14px; color: var(--muted); }
.actions { display: flex; justify-content: flex-end; gap: 8px; }
.btn { font: inherit; font-size: 14px; font-weight: 600; padding: 9px 16px; border: 1px solid transparent; border-radius: 12px; cursor: pointer; }
.btn-secondary { background: #fff; border-color: #cbd0da; color: var(--ink); }
.btn-danger { background: var(--danger); color: #fff; }
.btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }`,
        },
        tailwind: {
            html: `<div class="fixed inset-0 grid place-items-center bg-slate-900/50 p-4">
  <dialog open aria-labelledby="dlg-title" aria-describedby="dlg-text" class="static m-0 w-full max-w-90 rounded-2xl bg-white p-6 text-slate-900 shadow-2xl">
    <h2 id="dlg-title" class="mb-2 text-lg font-semibold">Delete project?</h2>
    <p id="dlg-text" class="mb-5 text-sm text-slate-600">This removes all 24 files. You can't undo this.</p>
    <div class="flex justify-end gap-2">
      <button autofocus class="cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">Cancel</button>
      <button class="cursor-pointer rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">Delete</button>
    </div>
  </dialog>
</div>`,
            css: "",
        },
    },
    {
        id: "tabs",
        category: "navigation",
        title: { en: "Tabs (CSS only)", de: "Tabs (nur CSS)" },
        blurb: {
            en: "Radio inputs hold the state, labels are the tabs and `:checked + label + .panel` shows the matching panel. Arrow keys already work because radios do.",
            de: "Radio-Inputs halten den Zustand, Labels sind die Tabs und `:checked + label + .panel` zeigt das passende Panel. Pfeiltasten funktionieren schon, weil Radios das können.",
        },
        height: 200,
        a11y: [
            {
                en: "Radios in one group: Tab enters the group, arrow keys switch the tab, and the checked one is announced.",
                de: "Radios in einer Gruppe: Tab betritt die Gruppe, Pfeiltasten wechseln den Tab, der gewählte wird angesagt.",
            },
            {
                en: 'This is the no-JavaScript version. For a full ARIA `tablist` add `role="tab"` and `aria-selected` with a small script.',
                de: 'Das ist die Version ohne JavaScript. Für eine vollständige ARIA-`tablist` brauchst du `role="tab"` und `aria-selected` mit einem kleinen Skript.',
            },
        ],
        css: {
            html: `<div class="tabs" role="radiogroup" aria-label="Project sections">
  <input type="radio" name="tabs" id="tab-1" checked>
  <label for="tab-1">Overview</label>
  <div class="panel">A short summary of the project and who works on it.</div>

  <input type="radio" name="tabs" id="tab-2">
  <label for="tab-2">Activity</label>
  <div class="panel">Recent commits, comments and deploys appear here.</div>

  <input type="radio" name="tabs" id="tab-3">
  <label for="tab-3">Settings</label>
  <div class="panel">Rename the project, invite people, or archive it.</div>
</div>`,
            css: `:root {
  --accent: #4338ca;
  --ink: #1f2430;
  --muted: #5b6475;
  --line: #e3e6ec;
}
*, *::before, *::after { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: system-ui, sans-serif; color: var(--ink); }
.tabs { display: flex; flex-wrap: wrap; width: 400px; max-width: 100%; }
.tabs input { position: absolute; opacity: 0; pointer-events: none; }
.tabs label {
  order: 1; padding: 10px 16px; border-bottom: 2px solid var(--line);
  font-size: 14px; font-weight: 600; color: var(--muted); cursor: pointer;
}
.tabs label:hover { color: var(--ink); }
.tabs input:checked + label { border-color: var(--accent); color: var(--accent); }
.tabs input:focus-visible + label { outline: 2px solid var(--accent); outline-offset: -2px; border-radius: 8px 8px 0 0; }
.panel { order: 2; display: none; flex-basis: 100%; padding: 16px 4px; font-size: 14px; line-height: 1.5; color: var(--muted); }
.tabs input:checked + label + .panel { display: block; }`,
        },
        tailwind: {
            html: `<div class="grid min-h-screen place-items-center">
  <div role="radiogroup" aria-label="Project sections" class="flex w-100 max-w-full flex-wrap">
    <input type="radio" name="tabs" id="tab-1" checked class="peer/t1 sr-only">
    <label for="tab-1" class="order-1 cursor-pointer border-b-2 border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:text-slate-900 peer-checked/t1:border-indigo-700 peer-checked/t1:text-indigo-700 peer-focus-visible/t1:outline-2 peer-focus-visible/t1:-outline-offset-2 peer-focus-visible/t1:outline-indigo-700">Overview</label>
    <div class="order-2 hidden basis-full px-1 py-4 text-sm leading-normal text-slate-600 peer-checked/t1:block">A short summary of the project and who works on it.</div>

    <input type="radio" name="tabs" id="tab-2" class="peer/t2 sr-only">
    <label for="tab-2" class="order-1 cursor-pointer border-b-2 border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:text-slate-900 peer-checked/t2:border-indigo-700 peer-checked/t2:text-indigo-700 peer-focus-visible/t2:outline-2 peer-focus-visible/t2:-outline-offset-2 peer-focus-visible/t2:outline-indigo-700">Activity</label>
    <div class="order-2 hidden basis-full px-1 py-4 text-sm leading-normal text-slate-600 peer-checked/t2:block">Recent commits, comments and deploys appear here.</div>

    <input type="radio" name="tabs" id="tab-3" class="peer/t3 sr-only">
    <label for="tab-3" class="order-1 cursor-pointer border-b-2 border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:text-slate-900 peer-checked/t3:border-indigo-700 peer-checked/t3:text-indigo-700 peer-focus-visible/t3:outline-2 peer-focus-visible/t3:-outline-offset-2 peer-focus-visible/t3:outline-indigo-700">Settings</label>
    <div class="order-2 hidden basis-full px-1 py-4 text-sm leading-normal text-slate-600 peer-checked/t3:block">Rename the project, invite people, or archive it.</div>
  </div>
</div>`,
            css: "",
        },
    },
    {
        id: "tooltip",
        category: "overlays",
        title: { en: "Tooltip (CSS only)", de: "Tooltip (nur CSS)" },
        blurb: {
            en: "A short hint that appears on hover and on keyboard focus. Keep the text short, and never put anything essential or interactive in it.",
            de: "Ein kurzer Hinweis, der bei Hover und Tastaturfokus erscheint. Halte den Text kurz und pack nichts Wesentliches oder Interaktives hinein.",
        },
        height: 180,
        a11y: [
            {
                en: '`role="tooltip"` plus `aria-describedby` on the button makes screen readers read the hint as its description.',
                de: '`role="tooltip"` plus `aria-describedby` am Button lässt Screenreader den Hinweis als Beschreibung vorlesen.',
            },
            {
                en: "`:has(:focus-visible)` shows it for keyboard users too, not only on hover.",
                de: "`:has(:focus-visible)` zeigt ihn auch für Tastaturnutzer, nicht nur bei Hover.",
            },
        ],
        css: {
            html: `<div class="demo">
  <span class="tip">
    <button class="btn" aria-describedby="tip-1">Copy link</button>
    <span class="bubble" role="tooltip" id="tip-1">Copies the share URL</span>
  </span>
  <p>Hover the button or press Tab.</p>
</div>`,
            css: `:root {
  --accent: #4f46e5;
  --tip-bg: #1f2430;
  --tip-ink: #fff;
  --muted: #5b6475;
}
body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: system-ui, sans-serif; }
.demo { display: grid; justify-items: center; gap: 24px; padding-top: 24px; }
.demo p { margin: 0; font-size: 13px; color: var(--muted); }
.tip { position: relative; display: inline-block; }
.btn { font: inherit; font-size: 15px; font-weight: 600; padding: 10px 16px; border: 0; border-radius: 12px; background: var(--accent); color: #fff; cursor: pointer; }
.btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.bubble {
  position: absolute; bottom: calc(100% + 8px); left: 50%; translate: -50% 4px;
  padding: 6px 10px; border-radius: 8px; white-space: nowrap;
  background: var(--tip-bg); color: var(--tip-ink); font-size: 13px;
  opacity: 0; visibility: hidden; pointer-events: none;
  transition: opacity .15s, translate .15s, visibility .15s;
}
.bubble::after {
  content: ""; position: absolute; top: 100%; left: 50%; translate: -50% 0;
  border: 5px solid transparent; border-top-color: var(--tip-bg);
}
.tip:hover .bubble, .tip:has(:focus-visible) .bubble { opacity: 1; visibility: visible; translate: -50% 0; }
@media (prefers-reduced-motion: reduce) {
  .bubble { transition: none; }
}`,
        },
        tailwind: {
            html: `<div class="grid min-h-screen place-items-center">
  <div class="grid justify-items-center gap-6 pt-6">
    <span class="group relative inline-block">
      <button aria-describedby="tip-1" class="cursor-pointer rounded-xl bg-indigo-600 px-4 py-2.5 text-[15px] font-semibold text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">Copy link</button>
      <span role="tooltip" id="tip-1" class="pointer-events-none invisible absolute bottom-[calc(100%+8px)] left-1/2 -translate-x-1/2 translate-y-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[13px] whitespace-nowrap text-white opacity-0 transition after:absolute after:top-full after:left-1/2 after:-translate-x-1/2 after:border-[5px] after:border-transparent after:border-t-slate-900 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-has-[:focus-visible]:visible group-has-[:focus-visible]:translate-y-0 group-has-[:focus-visible]:opacity-100 motion-reduce:transition-none">Copies the share URL</span>
    </span>
    <p class="text-[13px] text-slate-600">Hover the button or press Tab.</p>
  </div>
</div>`,
            css: "",
        },
    },
    {
        id: "accordion",
        category: "display",
        title: { en: "Accordion", de: "Akkordeon" },
        blurb: {
            en: "`<details>` and `<summary>` give you open and close, keyboard support and state for free. Add the same `name` to make only one item open at a time.",
            de: "`<details>` und `<summary>` liefern Auf- und Zuklappen, Tastatur und Zustand gratis. Mit gleichem `name` ist immer nur ein Eintrag offen.",
        },
        height: 320,
        a11y: [
            {
                en: "`<summary>` is focusable and toggles with Enter and Space; the open state is announced by the browser.",
                de: "`<summary>` ist fokussierbar und schaltet mit Enter und Leertaste um; den offenen Zustand sagt der Browser an.",
            },
            {
                en: "The chevron is decorative and rotates with `[open]`, so the look follows the real state.",
                de: "Der Pfeil ist dekorativ und dreht sich mit `[open]`, der Look folgt also dem echten Zustand.",
            },
        ],
        css: {
            html: `<div class="accordion">
  <details name="faq" open>
    <summary>How does billing work?</summary>
    <p>You pay monthly and can cancel at any time.</p>
  </details>
  <details name="faq">
    <summary>Can I invite my team?</summary>
    <p>Yes, every paid plan includes unlimited seats.</p>
  </details>
  <details name="faq">
    <summary>Is there a free trial?</summary>
    <p>You get 14 days of Pro, no card needed.</p>
  </details>
</div>`,
            css: `:root {
  --accent: #4f46e5;
  --ink: #1f2430;
  --muted: #5b6475;
  --line: #e3e6ec;
}
*, *::before, *::after { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: system-ui, sans-serif; color: var(--ink); }
.accordion { width: 400px; max-width: 100%; overflow: hidden; border: 1px solid var(--line); border-radius: 16px; background: #fff; }
details + details { border-top: 1px solid var(--line); }
summary {
  display: flex; align-items: center; justify-content: space-between; gap: 16px;
  padding: 16px; font-size: 15px; font-weight: 600; cursor: pointer; list-style: none;
}
summary::-webkit-details-marker { display: none; }
summary::after {
  content: ""; flex: none; width: 8px; height: 8px;
  border-right: 2px solid var(--muted); border-bottom: 2px solid var(--muted);
  rotate: 45deg; transition: rotate .2s;
}
details[open] summary::after { rotate: 225deg; }
summary:hover { background: #f8f9fb; }
summary:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
details p { margin: 0; padding: 0 16px 16px; font-size: 14px; line-height: 1.5; color: var(--muted); }
@media (prefers-reduced-motion: reduce) {
  summary::after { transition: none; }
}`,
        },
        tailwind: {
            html: `<div class="grid min-h-screen place-items-center">
  <div class="w-100 max-w-full divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
    <details name="faq" open class="group">
      <summary class="flex cursor-pointer list-none items-center justify-between gap-4 p-4 text-[15px] font-semibold text-slate-900 marker:content-none hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-600 [&::-webkit-details-marker]:hidden">How does billing work?<span aria-hidden="true" class="size-2 flex-none rotate-45 border-r-2 border-b-2 border-slate-600 transition-transform group-open:rotate-225 motion-reduce:transition-none"></span></summary>
      <p class="px-4 pb-4 text-sm leading-normal text-slate-600">You pay monthly and can cancel at any time.</p>
    </details>
    <details name="faq" class="group">
      <summary class="flex cursor-pointer list-none items-center justify-between gap-4 p-4 text-[15px] font-semibold text-slate-900 marker:content-none hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-600 [&::-webkit-details-marker]:hidden">Can I invite my team?<span aria-hidden="true" class="size-2 flex-none rotate-45 border-r-2 border-b-2 border-slate-600 transition-transform group-open:rotate-225 motion-reduce:transition-none"></span></summary>
      <p class="px-4 pb-4 text-sm leading-normal text-slate-600">Yes, every paid plan includes unlimited seats.</p>
    </details>
    <details name="faq" class="group">
      <summary class="flex cursor-pointer list-none items-center justify-between gap-4 p-4 text-[15px] font-semibold text-slate-900 marker:content-none hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-600 [&::-webkit-details-marker]:hidden">Is there a free trial?<span aria-hidden="true" class="size-2 flex-none rotate-45 border-r-2 border-b-2 border-slate-600 transition-transform group-open:rotate-225 motion-reduce:transition-none"></span></summary>
      <p class="px-4 pb-4 text-sm leading-normal text-slate-600">You get 14 days of Pro, no card needed.</p>
    </details>
  </div>
</div>`,
            css: "",
        },
    },
    {
        id: "pricing-card",
        category: "display",
        title: { en: "Pricing card", de: "Preiskarte" },
        blurb: {
            en: "One plan, one price, a short feature list and a full-width button. Make the price the biggest thing on the card and keep the highlighted plan to one.",
            de: "Ein Tarif, ein Preis, eine kurze Feature-Liste und ein Button in voller Breite. Der Preis ist das Größte auf der Karte, und es wird nur ein Tarif hervorgehoben.",
        },
        height: 440,
        a11y: [
            {
                en: "Features are a real `<ul>`: the list size is announced before reading the items.",
                de: "Die Features sind eine echte `<ul>`: Die Listengröße wird vor den Einträgen angesagt.",
            },
            {
                en: "The check marks are CSS shapes, so they are not read aloud as extra text.",
                de: "Die Häkchen sind CSS-Formen und werden nicht als zusätzlicher Text vorgelesen.",
            },
        ],
        css: {
            html: `<article class="plan">
  <span class="flag">Most popular</span>
  <h3>Pro</h3>
  <p class="price"><span class="amount">$19</span> / month</p>
  <ul>
    <li>Unlimited projects</li>
    <li>Priority support</li>
    <li>Advanced analytics</li>
    <li>Custom domain</li>
  </ul>
  <button class="btn">Start free trial</button>
</article>`,
            css: `:root {
  --accent: #4f46e5;
  --ink: #1f2430;
  --muted: #5b6475;
}
*, *::before, *::after { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: system-ui, sans-serif; color: var(--ink); }
.plan {
  width: 300px; padding: 24px;
  border: 2px solid var(--accent); border-radius: 16px; background: #fff;
  box-shadow: 0 12px 32px rgb(79 70 229 / .15);
}
.flag { display: inline-block; padding: 2px 10px; border-radius: 999px; background: #e0e7ff; color: #4338ca; font-size: 12px; font-weight: 600; }
h3 { margin: 12px 0 0; font-size: 20px; }
.price { margin: 4px 0 20px; color: var(--muted); font-size: 14px; }
.amount { color: var(--ink); font-size: 40px; font-weight: 800; letter-spacing: -.02em; }
ul { display: grid; gap: 12px; margin: 0 0 24px; padding: 0; list-style: none; font-size: 15px; }
li { display: flex; align-items: flex-start; gap: 12px; }
li::before {
  content: ""; flex: none; width: 6px; height: 11px; margin: 2px 5px 0 4px;
  border-right: 2px solid var(--accent); border-bottom: 2px solid var(--accent); rotate: 45deg;
}
.btn { width: 100%; font: inherit; font-size: 15px; font-weight: 600; padding: 12px 16px; border: 0; border-radius: 12px; background: var(--accent); color: #fff; cursor: pointer; }
.btn:hover { background: #4338ca; }
.btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }`,
        },
        tailwind: {
            html: `<div class="grid min-h-screen place-items-center">
  <article class="w-75 rounded-2xl border-2 border-indigo-600 bg-white p-6 shadow-xl shadow-indigo-600/15">
    <span class="inline-block rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">Most popular</span>
    <h3 class="mt-3 text-xl font-semibold text-slate-900">Pro</h3>
    <p class="mt-1 mb-5 text-sm text-slate-600"><span class="text-[40px] font-extrabold tracking-tight text-slate-900">$19</span> / month</p>
    <ul class="mb-6 grid gap-3 text-[15px] text-slate-900">
      <li class="flex items-start gap-3 before:mt-0.5 before:mr-[5px] before:ml-1 before:h-[11px] before:w-1.5 before:flex-none before:rotate-45 before:border-r-2 before:border-b-2 before:border-indigo-600">Unlimited projects</li>
      <li class="flex items-start gap-3 before:mt-0.5 before:mr-[5px] before:ml-1 before:h-[11px] before:w-1.5 before:flex-none before:rotate-45 before:border-r-2 before:border-b-2 before:border-indigo-600">Priority support</li>
      <li class="flex items-start gap-3 before:mt-0.5 before:mr-[5px] before:ml-1 before:h-[11px] before:w-1.5 before:flex-none before:rotate-45 before:border-r-2 before:border-b-2 before:border-indigo-600">Advanced analytics</li>
      <li class="flex items-start gap-3 before:mt-0.5 before:mr-[5px] before:ml-1 before:h-[11px] before:w-1.5 before:flex-none before:rotate-45 before:border-r-2 before:border-b-2 before:border-indigo-600">Custom domain</li>
    </ul>
    <button class="w-full cursor-pointer rounded-xl bg-indigo-600 px-4 py-3 text-[15px] font-semibold text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">Start free trial</button>
  </article>
</div>`,
            css: "",
        },
    },
    {
        id: "progress-skeleton",
        category: "feedback",
        title: { en: "Progress bar and skeleton loader", de: "Fortschrittsbalken und Skeleton-Loader" },
        blurb: {
            en: "A progress bar for known progress and a shimmering skeleton for content that is still loading. Skeletons should match the shape of the real content.",
            de: "Ein Fortschrittsbalken für bekannten Fortschritt und ein schimmerndes Skeleton für Inhalte, die noch laden. Skeletons sollten die Form des echten Inhalts nachbilden.",
        },
        height: 280,
        a11y: [
            {
                en: '`role="progressbar"` with `aria-valuenow` and a label lets screen readers announce the percentage.',
                de: '`role="progressbar"` mit `aria-valuenow` und Label lässt Screenreader den Prozentwert ansagen.',
            },
            {
                en: "The skeleton is `aria-hidden` and the region is `aria-busy`; the shimmer stops with reduced motion.",
                de: "Das Skeleton ist `aria-hidden` und der Bereich `aria-busy`; der Schimmer stoppt bei reduzierter Bewegung.",
            },
        ],
        css: {
            html: `<div class="stack">
  <div>
    <div class="label"><span id="up-label">Uploading</span><span>64%</span></div>
    <div class="track" role="progressbar" aria-labelledby="up-label" aria-valuemin="0" aria-valuemax="100" aria-valuenow="64">
      <div class="fill" style="width:64%"></div>
    </div>
  </div>
  <div class="skeleton" aria-busy="true">
    <div class="sk sk-avatar" aria-hidden="true"></div>
    <div class="lines" aria-hidden="true">
      <div class="sk sk-line"></div>
      <div class="sk sk-line short"></div>
    </div>
  </div>
</div>`,
            css: `:root {
  --accent: #4f46e5;
  --ink: #1f2430;
  --track: #e3e6ec;
  --sk-a: #e2e8f0;
  --sk-b: #f1f5f9;
}
*, *::before, *::after { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: system-ui, sans-serif; color: var(--ink); }
.stack { display: grid; gap: 32px; width: 320px; max-width: 100%; }
.label { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 14px; font-weight: 600; }
.track { height: 10px; overflow: hidden; border-radius: 999px; background: var(--track); }
.fill { height: 100%; border-radius: inherit; background: var(--accent); transition: width .4s; }
.skeleton { display: flex; align-items: center; gap: 16px; padding: 16px; border: 1px solid var(--track); border-radius: 16px; }
.lines { flex: 1; display: grid; gap: 10px; }
.sk {
  background: linear-gradient(90deg, var(--sk-a), var(--sk-b), var(--sk-a)) 0 0 / 200% 100%;
  animation: shimmer 1.4s linear infinite;
}
.sk-avatar { flex: none; width: 48px; height: 48px; border-radius: 50%; }
.sk-line { height: 12px; border-radius: 6px; }
.sk-line.short { width: 60%; }
@keyframes shimmer { to { background-position: -200% 0; } }
@media (prefers-reduced-motion: reduce) {
  .sk { animation: none; }
  .fill { transition: none; }
}`,
        },
        tailwind: {
            html: `<div class="grid min-h-screen place-items-center">
  <div class="grid w-80 max-w-full gap-8">
    <div>
      <div class="mb-2 flex justify-between text-sm font-semibold text-slate-900"><span id="up-label">Uploading</span><span>64%</span></div>
      <div role="progressbar" aria-labelledby="up-label" aria-valuemin="0" aria-valuemax="100" aria-valuenow="64" class="h-2.5 overflow-hidden rounded-full bg-slate-200">
        <div class="h-full w-[64%] rounded-full bg-indigo-600 transition-[width] duration-400 motion-reduce:transition-none"></div>
      </div>
    </div>
    <div aria-busy="true" class="flex items-center gap-4 rounded-2xl border border-slate-200 p-4">
      <div aria-hidden="true" class="size-12 flex-none animate-shimmer rounded-full bg-linear-to-r from-slate-200 via-slate-100 to-slate-200 bg-size-[200%_100%] motion-reduce:animate-none"></div>
      <div aria-hidden="true" class="grid flex-1 gap-2.5">
        <div class="h-3 animate-shimmer rounded-md bg-linear-to-r from-slate-200 via-slate-100 to-slate-200 bg-size-[200%_100%] motion-reduce:animate-none"></div>
        <div class="h-3 w-3/5 animate-shimmer rounded-md bg-linear-to-r from-slate-200 via-slate-100 to-slate-200 bg-size-[200%_100%] motion-reduce:animate-none"></div>
      </div>
    </div>
  </div>
</div>`,
            css: `@theme {
  --animate-shimmer: shimmer 1.4s linear infinite;
  @keyframes shimmer {
    to { background-position: -200% 0; }
  }
}`,
        },
    },
    {
        id: "toast",
        category: "feedback",
        title: { en: "Toast", de: "Toast", context: "a short message that pops up on the page" },
        blurb: {
            en: "A short confirmation that fades in and offers one action. It must not steal focus, and it needs a close button for people who read slowly.",
            de: "Eine kurze Bestätigung, die einblendet und eine Aktion anbietet. Sie darf den Fokus nicht stehlen und braucht einen Schließen-Button für Menschen, die langsam lesen.",
        },
        height: 140,
        a11y: [
            {
                en: '`role="status"` announces the message politely without moving focus.',
                de: '`role="status"` sagt die Meldung höflich an, ohne den Fokus zu bewegen.',
            },
            {
                en: "The close button has an `aria-label`; the slide-in is skipped with reduced motion.",
                de: "Der Schließen-Button hat ein `aria-label`; das Einsliden entfällt bei reduzierter Bewegung.",
            },
        ],
        css: {
            html: `<div class="toast" role="status">
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#6ee7b7" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16 10"/></svg>
  <span class="msg">Changes saved</span>
  <button class="undo">Undo</button>
  <button class="close" aria-label="Dismiss">
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
  </button>
</div>`,
            css: `:root {
  --toast-bg: #1f2430;
  --toast-ink: #fff;
  --toast-link: #c7d2fe;
  --accent: #a5b4fc;
}
body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: system-ui, sans-serif; }
.toast {
  display: flex; align-items: center; gap: 12px; padding: 12px 12px 12px 16px;
  border-radius: 14px; background: var(--toast-bg); color: var(--toast-ink);
  box-shadow: 0 12px 32px rgb(15 23 42 / .3);
  animation: toast-in .3s ease-out;
}
.msg { font-size: 14px; font-weight: 500; }
.undo { font: inherit; font-size: 14px; font-weight: 600; padding: 4px 8px; border: 0; border-radius: 8px; background: transparent; color: var(--toast-link); cursor: pointer; }
.undo:hover { background: rgb(255 255 255 / .1); }
.close { display: grid; place-items: center; width: 28px; height: 28px; border: 0; border-radius: 8px; background: transparent; color: #d5d9e2; cursor: pointer; }
.close:hover { background: rgb(255 255 255 / .1); color: #fff; }
.undo:focus-visible, .close:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
@keyframes toast-in { from { opacity: 0; transform: translateY(8px); } }
@media (prefers-reduced-motion: reduce) {
  .toast { animation: none; }
}`,
        },
        tailwind: {
            html: `<div class="grid min-h-screen place-items-center">
  <div role="status" class="flex animate-toast-in items-center gap-3 rounded-[14px] bg-slate-900 py-3 pr-3 pl-4 text-white shadow-xl shadow-slate-900/30 motion-reduce:animate-none">
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#6ee7b7" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16 10"/></svg>
    <span class="text-sm font-medium">Changes saved</span>
    <button class="cursor-pointer rounded-lg px-2 py-1 text-sm font-semibold text-indigo-200 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-300">Undo</button>
    <button aria-label="Dismiss" class="grid size-7 cursor-pointer place-items-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-300">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
    </button>
  </div>
</div>`,
            css: `@theme {
  --animate-toast-in: toast-in .3s ease-out;
  @keyframes toast-in {
    from { opacity: 0; transform: translateY(8px); }
  }
}`,
        },
    },
];
