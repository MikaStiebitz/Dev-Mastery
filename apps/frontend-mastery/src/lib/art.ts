/**
 * The pictures of the lessons about `alt` text and figures: the learner's HTML names them like files
 * (`<img src="dog.svg">`), and the preview, which may load nothing, puts the drawing in. The file name
 * stays at the end of the address, so a check can still find the image by it.
 */

const svg = (width: number, height: number, body: string) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`;

const ART: Readonly<Record<string, string>> = {
    "dog.svg": svg(
        160,
        120,
        `<rect width="160" height="120" fill="#fde68a"/><ellipse cx="52" cy="52" rx="14" ry="28" fill="#7c4a21"/><ellipse cx="108" cy="52" rx="14" ry="28" fill="#7c4a21"/><circle cx="80" cy="62" r="34" fill="#b7793e"/><circle cx="68" cy="54" r="5" fill="#1b1b1f"/><circle cx="92" cy="54" r="5" fill="#1b1b1f"/><ellipse cx="80" cy="72" rx="9" ry="6" fill="#1b1b1f"/><path d="M72 82q8 8 16 0" stroke="#1b1b1f" stroke-width="3" fill="none"/>`,
    ),
    "wave.svg": svg(
        320,
        24,
        `<path d="M0 12q20-12 40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0" stroke="#818cf8" stroke-width="4" fill="none"/>`,
    ),
    "paw.svg": svg(
        48,
        48,
        `<rect width="48" height="48" rx="10" fill="#4338ca"/><ellipse cx="24" cy="31" rx="10" ry="8" fill="#fff"/><circle cx="12" cy="21" r="4" fill="#fff"/><circle cx="20" cy="14" r="4" fill="#fff"/><circle cx="29" cy="14" r="4" fill="#fff"/><circle cx="36" cy="21" r="4" fill="#fff"/>`,
    ),
    "lake.svg": svg(
        240,
        135,
        `<rect width="240" height="135" fill="#bae6fd"/><circle cx="190" cy="34" r="17" fill="#fbbf24"/><path d="M0 92l60-52 46 44 40-34 94 50v35H0z" fill="#4d7c5b"/><rect y="94" width="240" height="41" fill="#2563eb"/><path d="M28 110h50M130 120h66" stroke="#dbeafe" stroke-width="3"/>`,
    ),
    "pancakes.svg": svg(
        200,
        120,
        `<rect width="200" height="120" fill="#e0e7ff"/><ellipse cx="100" cy="98" rx="70" ry="12" fill="#94a3b8"/><g fill="#d9923b" stroke="#a5631c" stroke-width="3"><ellipse cx="100" cy="86" rx="52" ry="12"/><ellipse cx="100" cy="70" rx="52" ry="12"/><ellipse cx="100" cy="54" rx="52" ry="12"/></g><rect x="86" y="42" width="28" height="14" rx="3" fill="#fde047"/>`,
    ),
};

const SOURCE = /(<img\b[^>]*?\ssrc\s*=\s*)(["']?)(dog|wave|paw|lake|pancakes)\.svg\2(?=[\s/>])/gi;

export function withArt(html: string): string {
    return html.replace(SOURCE, (_, before: string, _quote: string, name: string) => {
        const file = `${name.toLowerCase()}.svg`;
        return `${before}"data:image/svg+xml,${encodeURIComponent(ART[file]!)}#${file}"`;
    });
}
