import type { BattleContent } from "./types";

/**
 * CSS battles: rebuild a 400 × 300 picture, scored by pixels. Easy to hard, all original art.
 * Every `target` is written the "plain" way (many elements, absolute boxes); every `solution` is a
 * different, shorter implementation that uses the feature the hints point to. `par` is about 1.3 x
 * the solution, so a clean answer fits and a lazy copy of the target does not.
 */

/** A triangle drawn with borders (the classic way): `w` is even. */
const borderTriangle = (cls: string, left: number, top: number, w: number, h: number, colour: string): string =>
    `.${cls}{left:${left}px;top:${top}px;border-left:${w / 2}px solid transparent;border-right:${w / 2}px solid transparent;border-bottom:${h}px solid ${colour}}`;

export const BATTLES: readonly BattleContent[] = [
    // 1 ----------------------------------------------------------------------------------------------
    {
        id: "battle-dot",
        title: { en: "The pink dot", de: "Der pinke Punkt" },
        goal: { en: "Rebuild the picture.", de: "Baue das Bild nach." },
        target: {
            html: '<div class="a"></div>',
            css: "body{background:#1b2b2e}.a{position:absolute;left:150px;top:100px;width:100px;height:100px;border-radius:50%;background:#ff4f9a}",
        },
        starter: { html: "", css: "body { background: #1b2b2e; }\n" },
        brief: [
            {
                en: "Colours: `#1b2b2e` and `#ff4f9a`. One element and CSS are enough.",
                de: "Farben: `#1b2b2e` und `#ff4f9a`. Ein Element und CSS reichen.",
            },
        ],
        par: 140,
        hints: [
            { en: "Use a div with `border-radius: 50%`.", de: "Nimm ein div mit `border-radius: 50%`." },
            {
                en: "The dot is 100 × 100 px, centred: `position: absolute` plus `left` and `top` places it.",
                de: "Der Punkt ist 100 × 100 px und zentriert: `position: absolute` mit `left` und `top` setzt ihn.",
            },
        ],
        solution: {
            html: "<i>",
            css: "body{background:#1b2b2e}i{position:absolute;inset:100px 150px;border-radius:50%;background:#ff4f9a}",
        },
        wrong: [
            { html: "<i>", css: "body{background:#1b2b2e}i{position:absolute;inset:100px 150px;background:#ff4f9a}" },
        ],
    },
    // 2 ----------------------------------------------------------------------------------------------
    {
        id: "battle-stripes",
        title: { en: "Three bars", de: "Drei Balken" },
        goal: {
            en: "Three bars, one above the other, with even gaps.",
            de: "Drei Balken untereinander, mit gleichen Abständen.",
        },
        target: {
            html: '<div class="s"><i></i><i></i><i></i></div>',
            css: ".s{position:absolute;left:60px;top:60px;width:280px;display:flex;flex-direction:column;gap:30px}.s i{height:40px}.s i:nth-child(1){background:#fca311}.s i:nth-child(2){background:#e5e5e5}.s i:nth-child(3){background:#2ec4b6}body{background:#14213d}",
        },
        starter: { html: "", css: "body { background: #14213d; }\n" },
        brief: [
            {
                en: "Colours: `#14213d` (background), `#fca311`, `#e5e5e5`, `#2ec4b6`, from top to bottom.",
                de: "Farben: `#14213d` (Hintergrund), `#fca311`, `#e5e5e5`, `#2ec4b6`, von oben nach unten.",
            },
            {
                en: "Each bar is 280 × 40 px, the gaps are 30 px, the first bar starts at 60 px / 60 px.",
                de: "Jeder Balken ist 280 × 40 px, die Lücken sind 30 px, der erste Balken beginnt bei 60 px / 60 px.",
            },
        ],
        par: 200,
        hints: [
            {
                en: "One box plus a `box-shadow` with an offset and no blur is a free copy of that box.",
                de: "Eine Box plus ein `box-shadow` mit Versatz und ohne Unschärfe ist eine kostenlose Kopie der Box.",
            },
            {
                en: "Or put the bars in a flex column and use `gap`.",
                de: "Oder setz die Balken in eine Flex-Spalte und nimm `gap`.",
            },
        ],
        solution: {
            html: "<i>",
            css: "body{background:#14213d}i{position:absolute;left:60px;top:60px;width:280px;height:40px;background:#fca311;box-shadow:0 70px #e5e5e5,0 140px #2ec4b6}",
        },
        wrong: [
            {
                html: "<i>",
                css: "body{background:#14213d}i{position:absolute;left:60px;top:60px;width:280px;height:40px;background:#fca311;box-shadow:0 60px #e5e5e5,0 120px #2ec4b6}",
            },
        ],
    },
    // 3 ----------------------------------------------------------------------------------------------
    {
        id: "battle-bullseye",
        title: { en: "Bullseye", de: "Zielscheibe" },
        goal: { en: "Three rings around one centre.", de: "Drei Ringe um einen Mittelpunkt." },
        target: {
            html: '<div class="r a"><div class="r b"><div class="r c"><div class="r d"></div></div></div></div>',
            css: "body{background:#0b132b}.r{display:flex;align-items:center;justify-content:center;border-radius:50%}.a{position:absolute;left:80px;top:30px;width:240px;height:240px;background:#f4d35e}.b{width:180px;height:180px;background:#ee964b}.c{width:120px;height:120px;background:#f95738}.d{width:60px;height:60px;background:#ebebd3}",
        },
        starter: { html: "", css: "body { background: #0b132b; }\n" },
        brief: [
            {
                en: "Colours: `#0b132b` (background), then from the outside in `#f4d35e`, `#ee964b`, `#f95738`, `#ebebd3`.",
                de: "Farben: `#0b132b` (Hintergrund), dann von außen nach innen `#f4d35e`, `#ee964b`, `#f95738`, `#ebebd3`.",
            },
            {
                en: "The centre is a 60 px circle in the middle of the scene; every ring is 30 px thick.",
                de: "Die Mitte ist ein 60-px-Kreis in der Mitte der Szene; jeder Ring ist 30 px dick.",
            },
        ],
        par: 230,
        hints: [
            {
                en: "A `box-shadow` with a spread radius and no offset draws a ring around the box.",
                de: "Ein `box-shadow` mit Spread-Wert und ohne Versatz zeichnet einen Ring um die Box.",
            },
            {
                en: "Several shadows are separated by commas; the first one is on top, so list the small ring first.",
                de: "Mehrere Schatten trennst du mit Kommas; der erste liegt oben, nenne also den kleinen Ring zuerst.",
            },
        ],
        solution: {
            html: "<i>",
            css: "body{background:#0b132b}i{position:absolute;inset:120px 170px;border-radius:50%;background:#ebebd3;box-shadow:0 0 0 30px #f95738,0 0 0 60px #ee964b,0 0 0 90px #f4d35e}",
        },
        wrong: [
            {
                html: "<i>",
                css: "body{background:#0b132b}i{position:absolute;inset:120px 170px;border-radius:50%;background:#ebebd3;box-shadow:0 0 0 25px #f95738,0 0 0 50px #ee964b,0 0 0 75px #f4d35e}",
            },
        ],
    },
    // 4 ----------------------------------------------------------------------------------------------
    {
        id: "battle-crescent",
        title: { en: "Crescent moon", de: "Mondsichel" },
        goal: { en: "A thin moon and a few stars.", de: "Eine schmale Mondsichel und ein paar Sterne." },
        target: {
            html: '<div class="m"></div><div class="c"></div><div class="s a"></div><div class="s b"></div><div class="s c2"></div><div class="s d"></div>',
            css: "body{background:#0b1b2a}.m{position:absolute;left:130px;top:60px;width:140px;height:140px;border-radius:50%;background:#f9e79f}.c{position:absolute;left:162px;top:48px;width:140px;height:140px;border-radius:50%;background:#0b1b2a}.s{position:absolute;width:8px;height:8px;border-radius:50%;background:#fff}.a{left:70px;top:60px}.b{left:320px;top:80px}.c2{left:300px;top:230px}.d{left:90px;top:220px}",
        },
        starter: { html: "", css: "body { background: #0b1b2a; }\n" },
        brief: [
            {
                en: "Colours: `#0b1b2a` (background), `#f9e79f` (moon), `#ffffff` (stars).",
                de: "Farben: `#0b1b2a` (Hintergrund), `#f9e79f` (Mond), `#ffffff` (Sterne).",
            },
            {
                en: "The moon is a 140 px circle at 130 px / 60 px with a bite taken out of its right side: a second circle of the same size at 162 px / 48 px in the background colour. The four stars are 8 px dots at 70/60, 320/80, 300/230 and 90/220.",
                de: "Der Mond ist ein 140-px-Kreis bei 130 px / 60 px, aus dem rechts ein Stück fehlt: ein zweiter, gleich großer Kreis bei 162 px / 48 px in der Hintergrundfarbe. Die vier Sterne sind 8-px-Punkte bei 70/60, 320/80, 300/230 und 90/220.",
            },
        ],
        par: 340,
        hints: [
            {
                en: "An `inset` box-shadow with an x and y offset leaves a crescent of the colour on one side.",
                de: "Ein `inset`-`box-shadow` mit x- und y-Versatz lässt auf einer Seite eine Sichel der Farbe stehen.",
            },
            {
                en: "The four stars are one star plus three more `box-shadow`s with offsets.",
                de: "Die vier Sterne sind ein Stern plus drei weitere `box-shadow`s mit Versatz.",
            },
        ],
        solution: {
            html: "<i></i><u>",
            css: "body{background:#0b1b2a}body *{position:absolute;border-radius:50%}i{inset:60px 130px 100px;box-shadow:inset 32px -12px #f9e79f}u{left:70px;top:60px;width:8px;height:8px;background:#fff;box-shadow:250px 20px #fff,230px 170px #fff,20px 160px #fff}",
        },
        wrong: [
            {
                html: "<i></i><u>",
                css: "body{background:#0b1b2a}body *{position:absolute;border-radius:50%}i{inset:60px 130px 100px;box-shadow:inset -32px -12px #f9e79f}u{left:70px;top:60px;width:8px;height:8px;background:#fff;box-shadow:250px 20px #fff,230px 170px #fff,20px 160px #fff}",
            },
        ],
    },
    // 5 ----------------------------------------------------------------------------------------------
    {
        id: "battle-traffic-light",
        title: { en: "Red means stop", de: "Rot heißt halt" },
        goal: {
            en: "A traffic light with only the red lamp on.",
            de: "Eine Ampel, bei der nur das rote Licht brennt.",
        },
        target: {
            html: '<div class="box"></div><div class="l r"></div><div class="l y"></div><div class="l g"></div>',
            css: "body{background:#2b2d42}.box{position:absolute;left:150px;top:15px;width:100px;height:270px;border-radius:24px;background:#0b0c10}.l{position:absolute;left:168px;width:64px;height:64px;border-radius:50%}.r{top:33px;background:#ef233c}.y{top:118px;background:#5c4a1a}.g{top:203px;background:#1b4d3e}",
        },
        starter: { html: "", css: "body { background: #2b2d42; }\n" },
        brief: [
            {
                en: "Colours: `#2b2d42` (background), `#0b0c10` (housing), `#ef233c` (red on), `#5c4a1a` and `#1b4d3e` (the two lamps that are off).",
                de: "Farben: `#2b2d42` (Hintergrund), `#0b0c10` (Gehäuse), `#ef233c` (Rot an), `#5c4a1a` und `#1b4d3e` (die beiden ausgeschalteten Lampen).",
            },
            {
                en: "The housing is 100 × 270 px with 24 px rounded corners, centred, 15 px from the top. The lamps are 64 px circles, 18 px from the edge and 21 px apart.",
                de: "Das Gehäuse ist 100 × 270 px mit 24 px runden Ecken, zentriert, 15 px vom oberen Rand. Die Lampen sind 64-px-Kreise, 18 px vom Rand und 21 px voneinander entfernt.",
            },
        ],
        par: 300,
        hints: [
            {
                en: "Two lamps are free: give the first one a `box-shadow` that is moved down by one lamp plus one gap (85 px).",
                de: "Zwei Lampen gibt es gratis: Gib der ersten einen `box-shadow`, der um eine Lampe plus eine Lücke (85 px) nach unten versetzt ist.",
            },
            {
                en: "Put the lamp inside the housing and position it with `inset`.",
                de: "Setz die Lampe in das Gehäuse und positioniere sie mit `inset`.",
            },
        ],
        solution: {
            html: "<b><i>",
            css: "body{background:#2b2d42}b{position:absolute;inset:15px 150px;border-radius:24px;background:#0b0c10}i{position:absolute;inset:18px;height:64px;border-radius:50%;background:#ef233c;box-shadow:0 85px #5c4a1a,0 170px #1b4d3e}",
        },
        wrong: [
            {
                html: "<b><i>",
                css: "body{background:#2b2d42}b{position:absolute;inset:15px 150px;border-radius:24px;background:#0b0c10}i{position:absolute;inset:18px;height:64px;border-radius:50%;background:#ef233c;box-shadow:0 80px #5c4a1a,0 160px #1b4d3e}",
            },
        ],
    },
    // 6 ----------------------------------------------------------------------------------------------
    {
        id: "battle-flag",
        title: { en: "Cross flag", de: "Kreuzflagge" },
        goal: { en: "A flag on a pole, with a double cross.", de: "Eine Flagge am Mast, mit einem Doppelkreuz." },
        target: {
            html: '<div class="p"></div><div class="k"></div><div class="f"><i class="a"></i><i class="b"></i><i class="c"></i><i class="d"></i></div>',
            css: "body{background:#a8dadc}.p{position:absolute;left:50px;top:20px;width:10px;height:270px;background:#5e503f}.k{position:absolute;left:43px;top:8px;width:24px;height:24px;border-radius:50%;background:#ffb703}.f{position:absolute;left:60px;top:30px;width:240px;height:160px;background:#1d3557}.f i{position:absolute}.a{left:70px;top:0;width:28px;height:160px;background:#f1faee}.b{left:0;top:66px;width:240px;height:28px;background:#f1faee}.c{left:78px;top:0;width:12px;height:160px;background:#e63946}.d{left:0;top:74px;width:240px;height:12px;background:#e63946}",
        },
        starter: { html: "", css: "body { background: #a8dadc; }\n" },
        brief: [
            {
                en: "Colours: `#a8dadc` (background), `#5e503f` (pole), `#ffb703` (ball), `#1d3557` (flag), `#f1faee` (white cross), `#e63946` (red cross).",
                de: "Farben: `#a8dadc` (Hintergrund), `#5e503f` (Mast), `#ffb703` (Kugel), `#1d3557` (Flagge), `#f1faee` (weißes Kreuz), `#e63946` (rotes Kreuz).",
            },
            {
                en: "Pole: 10 × 270 px at 50/20. Ball: 24 px circle centred on its top end (at 43/8). Flag: 240 × 160 px at 60/30. White bars are 28 px wide, red bars 12 px, each one centred on a white bar. The vertical white bar sits 70 px from the flag's left edge, the horizontal one is centred vertically.",
                de: "Mast: 10 × 270 px bei 50/20. Kugel: 24-px-Kreis mittig auf dem oberen Mastende (bei 43/8). Flagge: 240 × 160 px bei 60/30. Die weißen Balken sind 28 px breit, die roten 12 px, jeder mittig auf einem weißen. Der senkrechte weiße Balken liegt 70 px vom linken Flaggenrand, der waagerechte ist vertikal zentriert.",
            },
        ],
        par: 680,
        hints: [
            {
                en: "`linear-gradient(red 0 0)` is a solid colour you can size and position with `background-size` and `background-position`.",
                de: "`linear-gradient(red 0 0)` ist eine einfarbige Fläche, die du mit `background-size` und `background-position` platzieren kannst.",
            },
            {
                en: "Several backgrounds are comma separated, the first one is on top. Add `no-repeat`, or the bars will tile.",
                de: "Mehrere Hintergründe trennst du mit Kommas, der erste liegt oben. Mit `no-repeat`, sonst kacheln die Balken.",
            },
            {
                en: "A `::before` of the pole is a handy place for the ball.",
                de: "Ein `::before` am Mast ist ein guter Platz für die Kugel.",
            },
        ],
        solution: {
            html: "<b></b><i>",
            css: "body{background:#a8dadc}body *{position:absolute}b{left:50px;top:20px;width:10px;height:270px;background:#5e503f}b::before{content:'';position:absolute;left:-7px;top:-12px;width:24px;height:24px;border-radius:50%;background:#ffb703}i{left:60px;top:30px;width:240px;height:160px;background:linear-gradient(#e63946 0 0)78px 0/12px 100%,linear-gradient(#e63946 0 0)0 74px/100% 12px,linear-gradient(#f1faee 0 0)70px 0/28px 100%,linear-gradient(#f1faee 0 0)0 66px/100% 28px,#1d3557;background-repeat:no-repeat}",
        },
        wrong: [
            {
                html: "<b></b><i>",
                css: "body{background:#a8dadc}body *{position:absolute}b{left:50px;top:20px;width:10px;height:270px;background:#5e503f}b::before{content:'';position:absolute;left:-7px;top:-12px;width:24px;height:24px;border-radius:50%;background:#ffb703}i{left:60px;top:30px;width:240px;height:160px;background:linear-gradient(#e63946 0 0)78px 0/12px 100%,linear-gradient(#e63946 0 0)0 66px/100% 12px,linear-gradient(#f1faee 0 0)70px 0/28px 100%,linear-gradient(#f1faee 0 0)0 66px/100% 28px,#1d3557;background-repeat:no-repeat}",
            },
            {
                html: "<b></b><i>",
                css: "body{background:#a8dadc}body *{position:absolute}b{left:50px;top:20px;width:10px;height:270px;background:#5e503f}b::before{content:'';position:absolute;left:-7px;top:-12px;width:24px;height:24px;border-radius:50%;background:#ffb703}i{left:60px;top:30px;width:240px;height:160px;background:linear-gradient(#e63946 0 0)78px 0/12px 100%,linear-gradient(#e63946 0 0)0 74px/100% 12px,linear-gradient(#f1faee 0 0)62px 0/28px 100%,linear-gradient(#f1faee 0 0)0 66px/100% 28px,#1d3557;background-repeat:no-repeat}",
            },
        ],
    },
    // 7 ----------------------------------------------------------------------------------------------
    {
        id: "battle-checkerboard",
        title: { en: "Checkerboard", de: "Schachbrett" },
        goal: { en: "An 8 × 8 board in a wooden frame.", de: "Ein 8 × 8-Brett in einem Holzrahmen." },
        target: {
            html: `<div class="b">${`<p>${"<i></i>".repeat(4)}</p>`.repeat(8)}</div>`,
            css: "body{background:#1b1b2c}.b{position:absolute;left:70px;top:20px;width:240px;height:240px;border:10px solid #7f5539;background:#e9c46a;overflow:hidden}.b p{display:flex;gap:30px;height:30px;margin:0}.b p:nth-child(odd){margin-left:30px}.b i{flex:none;width:30px;height:30px;background:#2a9d8f}",
        },
        starter: { html: "", css: "body { background: #1b1b2c; }\n" },
        brief: [
            {
                en: "Colours: `#1b1b2c` (background), `#7f5539` (frame), `#e9c46a` and `#2a9d8f` (squares, `#e9c46a` in the top left corner).",
                de: "Farben: `#1b1b2c` (Hintergrund), `#7f5539` (Rahmen), `#e9c46a` und `#2a9d8f` (Felder, links oben `#e9c46a`).",
            },
            {
                en: "The board is 240 × 240 px with a 10 px frame around it. It sits in the middle of the scene, with the outer edge of the frame 20 px from the top. Squares are 30 px.",
                de: "Das Brett ist 240 × 240 px groß und hat außen einen 10 px breiten Rahmen. Es sitzt in der Mitte der Szene, die Außenkante des Rahmens ist 20 px vom oberen Rand entfernt. Die Felder sind 30 px groß.",
            },
        ],
        par: 220,
        hints: [
            {
                en: "Don't draw 64 squares. `repeating-conic-gradient` with two colours and a `background-size` of 2 squares repeats a 2 × 2 pattern.",
                de: "Zeichne nicht 64 Felder. `repeating-conic-gradient` mit zwei Farben und einer `background-size` von 2 Feldern wiederholt ein 2 × 2-Muster.",
            },
            {
                en: "In a conic gradient `0 25%, 0 50%` makes hard edges: one quarter turn each.",
                de: "In einem Kegelverlauf ergeben `0 25%, 0 50%` harte Kanten: je eine Vierteldrehung.",
            },
        ],
        solution: {
            html: "<i>",
            css: "body{background:#1b1b2c}i{position:absolute;inset:20px 70px;border:10px solid #7f5539;background:repeating-conic-gradient(#2a9d8f 0 25%,#e9c46a 0 50%)0 0/60px 60px}",
        },
        wrong: [
            {
                html: "<i>",
                css: "body{background:#1b1b2c}i{position:absolute;inset:20px 70px;border:10px solid #7f5539;background:repeating-conic-gradient(#e9c46a 0 25%,#2a9d8f 0 50%)0 0/60px 60px}",
            },
            {
                html: "<i>",
                css: "body{background:#1b1b2c}i{position:absolute;inset:20px 70px;border:10px solid #7f5539;background:repeating-conic-gradient(#2a9d8f 0 25%,#e9c46a 0 50%)0 0/50px 50px}",
            },
        ],
    },
    // 8 ----------------------------------------------------------------------------------------------
    {
        id: "battle-chevrons",
        title: { en: "Fast forward", de: "Vorspulen" },
        goal: { en: "Three chevrons that point right.", de: "Drei Pfeilspitzen, die nach rechts zeigen." },
        target: {
            html: '<div class="c c1"></div><div class="c c2"></div><div class="c c3"></div>',
            css: "body{background:#1a1423}.c{position:absolute;top:70px;width:100px;height:160px;clip-path:polygon(0 0,40px 0,100px 80px,40px 160px,0 160px,60px 80px)}.c1{left:70px;background:#ff595e}.c2{left:150px;background:#ffca3a}.c3{left:230px;background:#8ac926}",
        },
        starter: { html: "", css: "body { background: #1a1423; }\n" },
        brief: [
            {
                en: "Colours: `#1a1423` (background), `#ff595e`, `#ffca3a`, `#8ac926`, left to right.",
                de: "Farben: `#1a1423` (Hintergrund), `#ff595e`, `#ffca3a`, `#8ac926`, von links nach rechts.",
            },
            {
                en: "Each chevron lives in a 100 × 160 px box. The first box is at 70/70, and each one after it starts 80 px further right. The arms are 40 px wide, the tip is at the middle of the right edge.",
                de: "Jede Pfeilspitze steckt in einer Box von 100 × 160 px. Die erste Box liegt bei 70/70, jede weitere beginnt 80 px weiter rechts. Die Arme sind 40 px breit, die Spitze sitzt in der Mitte der rechten Kante.",
            },
        ],
        par: 330,
        hints: [
            {
                en: "`clip-path: polygon(...)` cuts a box into any shape: a list of corners, written clockwise.",
                de: "`clip-path: polygon(...)` schneidet eine Box in jede Form: eine Liste von Ecken, im Uhrzeigersinn.",
            },
            {
                en: "Percentages in a polygon refer to the box, so the same shape works for all three chevrons.",
                de: "Prozente in einem Polygon beziehen sich auf die Box, dieselbe Form passt also für alle drei.",
            },
            {
                en: "A flex row with a negative `margin-right` pulls the boxes together.",
                de: "Eine Flex-Reihe mit negativem `margin-right` schiebt die Boxen zusammen.",
            },
        ],
        solution: {
            html: "<b><i></i><i></i><i>",
            css: "body{background:#1a1423}b{position:absolute;inset:70px;display:flex}i{width:100px;margin-right:-20px;background:#ff595e;clip-path:polygon(0 0,40% 0,100% 50%,40% 100%,0 100%,60% 50%)}i+i{background:#ffca3a}i+i+i{background:#8ac926}",
        },
        wrong: [
            {
                html: "<b><i></i><i></i><i>",
                css: "body{background:#1a1423}b{position:absolute;inset:70px;display:flex}i{width:100px;margin-right:-20px;background:#ff595e;clip-path:polygon(0 0,30% 0,100% 50%,30% 100%,0 100%,70% 50%)}i+i{background:#ffca3a}i+i+i{background:#8ac926}",
            },
        ],
    },
    // 9 ----------------------------------------------------------------------------------------------
    {
        id: "battle-house",
        title: { en: "Little house", de: "Häuschen" },
        goal: {
            en: "A house with a chimney on a green meadow.",
            de: "Ein Haus mit Schornstein auf einer grünen Wiese.",
        },
        target: {
            html: '<div class="g"></div><div class="ch"></div><div class="roof"></div><div class="w"></div><div class="d"></div><div class="x"></div><div class="x x2"></div>',
            css: "body{background:#a9def9}.g{position:absolute;left:0;top:240px;width:400px;height:60px;background:#7bc96f}.ch{position:absolute;left:235px;top:65px;width:24px;height:50px;background:#8d5b4c}.roof{position:absolute;left:100px;top:60px;width:0;height:0;border-left:100px solid transparent;border-right:100px solid transparent;border-bottom:70px solid #d64550}.w{position:absolute;left:120px;top:130px;width:160px;height:110px;background:#fff3b0}.d{position:absolute;left:182px;top:180px;width:36px;height:60px;background:#6d4c41}.x{position:absolute;left:138px;top:152px;width:32px;height:32px;background:#3a86ff}.x2{left:230px}",
        },
        starter: { html: "", css: "body { background: #a9def9; }\n" },
        brief: [
            {
                en: "Colours: `#a9def9` (sky), `#7bc96f` (grass, from 240 px down), `#fff3b0` (walls), `#d64550` (roof), `#8d5b4c` (chimney), `#6d4c41` (door), `#3a86ff` (windows).",
                de: "Farben: `#a9def9` (Himmel), `#7bc96f` (Gras, ab 240 px nach unten), `#fff3b0` (Wände), `#d64550` (Dach), `#8d5b4c` (Schornstein), `#6d4c41` (Tür), `#3a86ff` (Fenster).",
            },
            {
                en: "Walls 160 × 110 px at 120/130. Roof: a triangle 200 px wide, 70 px high, tip at 200/60. Chimney 24 × 50 px at 235/65 (behind the roof). Door 36 × 60 px at 182/180. Two windows 32 px, at 138/152 and 230/152.",
                de: "Wände 160 × 110 px bei 120/130. Dach: ein Dreieck, 200 px breit und 70 px hoch, Spitze bei 200/60. Schornstein 24 × 50 px bei 235/65 (hinter dem Dach). Tür 36 × 60 px bei 182/180. Zwei Fenster mit 32 px, bei 138/152 und 230/152.",
            },
        ],
        par: 730,
        hints: [
            {
                en: "A roof is a box cut with `clip-path: polygon(50% 0, 100% 100%, 0 100%)`.",
                de: "Ein Dach ist eine Box, zugeschnitten mit `clip-path: polygon(50% 0, 100% 100%, 0 100%)`.",
            },
            {
                en: "`::before` and `::after` of the walls are two more boxes for door and window, positioned inside the walls.",
                de: "`::before` und `::after` der Wände sind zwei weitere Boxen für Tür und Fenster, innerhalb der Wände positioniert.",
            },
            {
                en: "The second window is a `box-shadow` of the first. The grass can be a `background` of the body.",
                de: "Das zweite Fenster ist ein `box-shadow` des ersten. Das Gras kann ein `background` des body sein.",
            },
            {
                en: "Draw the chimney before the roof, so the roof covers its foot.",
                de: "Zeichne den Schornstein vor dem Dach, dann verdeckt das Dach seinen Fuß.",
            },
        ],
        solution: {
            html: "<u></u><i></i><b>",
            css: "body{background:linear-gradient(#7bc96f 0 0)0 240px/100% 60px no-repeat,#a9def9}body *{position:absolute}u{left:235px;top:65px;width:24px;height:50px;background:#8d5b4c}i{left:100px;top:60px;width:200px;height:70px;background:#d64550;clip-path:polygon(50% 0,100% 100%,0 100%)}b{inset:130px 120px 60px;background:#fff3b0}b::before,b::after{content:'';position:absolute;left:18px;top:22px;width:32px;height:32px;background:#3a86ff;box-shadow:92px 0 #3a86ff}b::after{left:62px;top:50px;width:36px;height:60px;background:#6d4c41;box-shadow:none}",
        },
        wrong: [
            {
                html: "<u></u><i></i><b>",
                css: "body{background:linear-gradient(#7bc96f 0 0)0 240px/100% 60px no-repeat,#a9def9}body *{position:absolute}u{left:235px;top:65px;width:24px;height:50px;background:#8d5b4c}i{left:100px;top:80px;width:200px;height:50px;background:#d64550;clip-path:polygon(50% 0,100% 100%,0 100%)}b{inset:130px 120px 60px;background:#fff3b0}b::before,b::after{content:'';position:absolute;left:18px;top:22px;width:32px;height:32px;background:#3a86ff;box-shadow:92px 0 #3a86ff}b::after{left:62px;top:50px;width:36px;height:60px;background:#6d4c41;box-shadow:none}",
            },
        ],
    },
    // 10 ---------------------------------------------------------------------------------------------
    {
        id: "battle-sunset",
        title: { en: "Sunset", de: "Sonnenuntergang" },
        goal: { en: "A sun sinking behind two hills.", de: "Eine Sonne, die hinter zwei Hügeln versinkt." },
        target: {
            html: '<div class="s"></div><div class="h1"></div><div class="h2"></div>',
            css: "body{background:linear-gradient(#2b1055,#ff7e5f)}.s{position:absolute;left:150px;top:120px;width:100px;height:100px;border-radius:50%;background:#ffd166}.h1,.h2{position:absolute;width:360px;height:200px;border-radius:50%}.h1{left:-80px;top:190px;background:#6a2c70}.h2{left:130px;top:225px;background:#3a0f4e}",
        },
        starter: { html: "", css: "body { background: linear-gradient(#2b1055, #ff7e5f); }\n" },
        brief: [
            {
                en: "Colours: sky is a `linear-gradient` from `#2b1055` (top) to `#ff7e5f` (bottom) on the whole scene. Sun `#ffd166`, back hill `#6a2c70`, front hill `#3a0f4e`.",
                de: "Farben: Der Himmel ist ein `linear-gradient` von `#2b1055` (oben) nach `#ff7e5f` (unten) über die ganze Szene. Sonne `#ffd166`, hinterer Hügel `#6a2c70`, vorderer Hügel `#3a0f4e`.",
            },
            {
                en: "Sun: 100 px circle at 150/120. Hills: two ellipses of 360 × 200 px, the back one at -80/190, the front one at 130/225. The sun is behind the hills.",
                de: "Sonne: 100-px-Kreis bei 150/120. Hügel: zwei Ellipsen von 360 × 200 px, der hintere bei -80/190, der vordere bei 130/225. Die Sonne liegt hinter den Hügeln.",
            },
        ],
        par: 350,
        hints: [
            {
                en: "A hill is a wide box with `border-radius: 50%`, most of it hanging out of the scene (the body hides the rest).",
                de: "Ein Hügel ist eine breite Box mit `border-radius: 50%`, die zum großen Teil aus der Szene ragt (der body schneidet den Rest ab).",
            },
            {
                en: "Draw the front hill as the element, and the back hill as its `box-shadow` with a negative offset.",
                de: "Zeichne den vorderen Hügel als Element und den hinteren als seinen `box-shadow` mit negativem Versatz.",
            },
            {
                en: "What comes later in the HTML is drawn on top: the sun goes first.",
                de: "Was später im HTML steht, liegt oben: Die Sonne kommt zuerst.",
            },
        ],
        solution: {
            html: "<u></u><i>",
            css: "body{background:linear-gradient(#2b1055,#ff7e5f)}body *{position:absolute;border-radius:50%}u{left:150px;top:120px;width:100px;height:100px;background:#ffd166}i{left:130px;top:225px;width:360px;height:200px;background:#3a0f4e;box-shadow:-210px -35px #6a2c70}",
        },
        wrong: [
            {
                html: "<u></u><i>",
                css: "body{background:linear-gradient(#2b1055,#ff7e5f)}body *{position:absolute;border-radius:50%}u{left:150px;top:60px;width:100px;height:100px;background:#ffd166}i{left:130px;top:225px;width:360px;height:200px;background:#3a0f4e;box-shadow:-210px -35px #6a2c70}",
            },
            {
                html: "<u></u><i>",
                css: "body{background:linear-gradient(#2b1055,#ff7e5f)}body *{position:absolute;border-radius:50%}u{left:150px;top:120px;width:100px;height:100px;background:#ffd166}i{left:130px;top:225px;width:360px;height:200px;background:#6a2c70;box-shadow:-210px -35px #3a0f4e}",
            },
        ],
    },
    // 11 ---------------------------------------------------------------------------------------------
    {
        id: "battle-rainbow",
        title: { en: "Rainbow", de: "Regenbogen" },
        goal: {
            en: "A five-band rainbow with a cloud at each end.",
            de: "Ein fünfstreifiger Regenbogen mit je einer Wolke an den Enden.",
        },
        target: {
            html: '<div class="a"></div><div class="b"></div><div class="c"></div><div class="d"></div><div class="e"></div><div class="f"></div><div class="cl l"></div><div class="cl r"></div>',
            css: "body{background:#caf0f8}.a,.b,.c,.d,.e,.f{position:absolute}.a{left:50px;top:80px;width:300px;height:150px;border-radius:150px 150px 0 0;background:#ef476f}.b{left:70px;top:100px;width:260px;height:130px;border-radius:130px 130px 0 0;background:#f78c6b}.c{left:90px;top:120px;width:220px;height:110px;border-radius:110px 110px 0 0;background:#ffd166}.d{left:110px;top:140px;width:180px;height:90px;border-radius:90px 90px 0 0;background:#06d6a0}.e{left:130px;top:160px;width:140px;height:70px;border-radius:70px 70px 0 0;background:#118ab2}.f{left:150px;top:180px;width:100px;height:50px;border-radius:50px 50px 0 0;background:#caf0f8}.cl{position:absolute;top:210px;width:100px;height:30px;border-radius:15px;background:#fff}.cl::before{content:'';position:absolute;left:16px;top:-20px;width:44px;height:44px;border-radius:50%;background:#fff}.cl::after{content:'';position:absolute;left:52px;top:-14px;width:36px;height:36px;border-radius:50%;background:#fff}.l{left:20px}.r{left:280px}",
        },
        starter: { html: "", css: "body { background: #caf0f8; }\n" },
        brief: [
            {
                en: "Colours: `#caf0f8` (sky), then from the outside in `#ef476f`, `#f78c6b`, `#ffd166`, `#06d6a0`, `#118ab2`; clouds `#ffffff`.",
                de: "Farben: `#caf0f8` (Himmel), dann von außen nach innen `#ef476f`, `#f78c6b`, `#ffd166`, `#06d6a0`, `#118ab2`; Wolken `#ffffff`.",
            },
            {
                en: "The arch is centred on 200/230 and cut off flat at 230 px. Bands are 20 px thick, the hole in the middle has a radius of 50 px. Clouds: a 100 × 30 px pill at 20/210 and at 280/210 with two round bumps (44 px at 16/-20, 36 px at 52/-14, measured from the pill's top left corner).",
                de: "Der Bogen ist auf 200/230 zentriert und bei 230 px flach abgeschnitten. Die Streifen sind 20 px dick, das Loch in der Mitte hat 50 px Radius. Wolken: eine 100 × 30 px Pille bei 20/210 und bei 280/210 mit zwei runden Höckern (44 px bei 16/-20, 36 px bei 52/-14, gemessen ab der linken oberen Ecke der Pille).",
            },
        ],
        par: 700,
        hints: [
            {
                en: "One circle with five `box-shadow` rings (spread 20, 40, 60, 80, 100 px) is the whole rainbow; the middle stays see-through.",
                de: "Ein Kreis mit fünf `box-shadow`-Ringen (Spread 20, 40, 60, 80, 100 px) ist der ganze Regenbogen; die Mitte bleibt durchsichtig.",
            },
            {
                en: "`clip-path: inset(...)` can cut off the lower half, even for the shadows. Negative values grow the clip area.",
                de: "`clip-path: inset(...)` schneidet die untere Hälfte ab, auch bei den Schatten. Negative Werte vergrößern den Ausschnitt.",
            },
            {
                en: "A cloud is a pill with a `::before` and an `::after` circle. Write the shared rules once with a selector list.",
                de: "Eine Wolke ist eine Pille mit einem `::before`- und einem `::after`-Kreis. Schreib die gemeinsamen Regeln mit einer Selektorliste nur einmal.",
            },
        ],
        solution: {
            html: "<i></i><u></u><u>",
            css: "body{background:#caf0f8}body *{position:absolute}i{inset:180px 150px 20px;border-radius:50%;box-shadow:0 0 0 20px #118ab2,0 0 0 40px #06d6a0,0 0 0 60px #ffd166,0 0 0 80px #f78c6b,0 0 0 100px #ef476f;clip-path:inset(-100px -100px 50px)}u,u::before,u::after{background:#fff;border-radius:50%}u{left:20px;top:210px;width:100px;height:30px;border-radius:15px}u+u{left:280px}u::before,u::after{content:'';position:absolute;left:16px;top:-20px;width:44px;height:44px}u::after{left:52px;top:-14px;width:36px;height:36px}",
        },
        wrong: [
            {
                html: "<i></i><u></u><u>",
                css: "body{background:#caf0f8}body *{position:absolute}i{inset:180px 150px 20px;border-radius:50%;box-shadow:0 0 0 20px #118ab2,0 0 0 40px #06d6a0,0 0 0 60px #ffd166,0 0 0 80px #f78c6b,0 0 0 100px #ef476f;clip-path:inset(-100px -100px 50px)}",
            },
            {
                html: "<i></i><u></u><u>",
                css: "body{background:#caf0f8}body *{position:absolute}i{inset:180px 150px 20px;border-radius:50%;box-shadow:0 0 0 20px #118ab2,0 0 0 40px #06d6a0,0 0 0 60px #ffd166,0 0 0 80px #f78c6b,0 0 0 100px #ef476f}u,u::before,u::after{background:#fff;border-radius:50%}u{left:20px;top:210px;width:100px;height:30px;border-radius:15px}u+u{left:280px}u::before,u::after{content:'';position:absolute;left:16px;top:-20px;width:44px;height:44px}u::after{left:52px;top:-14px;width:36px;height:36px}",
            },
        ],
    },
    // 12 ---------------------------------------------------------------------------------------------
    {
        id: "battle-mountains",
        title: { en: "Night in the mountains", de: "Nacht in den Bergen" },
        goal: {
            en: "Snowy peaks, a moon and three pine trees.",
            de: "Schneebedeckte Gipfel, ein Mond und drei Tannen.",
        },
        target: {
            html: '<div class="moon"></div><div class="t a"></div><div class="t b"></div><div class="t sa"></div><div class="t sb"></div><div class="t c"></div><div class="t d"></div><div class="g"></div><div class="t p1"></div><div class="t p2"></div><div class="t p3"></div>',
            css: [
                "body{background:#1b2a49}.moon{position:absolute;left:40px;top:32px;width:56px;height:56px;border-radius:50%;background:#f4f1de}",
                ".t{position:absolute;width:0;height:0}.g{position:absolute;left:0;top:260px;width:400px;height:40px;background:#0e1a30}",
                borderTriangle("a", 10, 120, 240, 180, "#6c7fa5"),
                borderTriangle("b", 170, 100, 260, 200, "#6c7fa5"),
                borderTriangle("sa", 90, 120, 80, 60, "#eef1f6"),
                borderTriangle("sb", 261, 100, 78, 60, "#eef1f6"),
                borderTriangle("c", -80, 180, 300, 120, "#2f3e66"),
                borderTriangle("d", 140, 200, 300, 100, "#2f3e66"),
                borderTriangle("p1", 50, 205, 40, 65, "#12403c"),
                borderTriangle("p2", 92, 220, 32, 52, "#12403c"),
                borderTriangle("p3", 310, 210, 44, 70, "#12403c"),
            ].join(""),
        },
        starter: { html: "", css: "body { background: #1b2a49; }\n" },
        brief: [
            {
                en: "Colours: `#1b2a49` (sky), `#f4f1de` (moon), `#6c7fa5` (far peaks), `#eef1f6` (snow), `#2f3e66` (near hills), `#0e1a30` (ground), `#12403c` (trees).",
                de: "Farben: `#1b2a49` (Himmel), `#f4f1de` (Mond), `#6c7fa5` (ferne Gipfel), `#eef1f6` (Schnee), `#2f3e66` (nahe Hügel), `#0e1a30` (Boden), `#12403c` (Bäume).",
            },
            {
                en: "Triangles as left/top/width/height: peaks 10/120/240/180 and 170/100/260/200; snow 90/120/80/60 and 261/100/78/60; hills -80/180/300/120 and 140/200/300/100; trees 50/205/40/65, 92/220/32/52, 310/210/44/70. The ground is 40 px high at the bottom; the moon is a 56 px circle at 40/32.",
                de: "Dreiecke als links/oben/breite/höhe: Gipfel 10/120/240/180 und 170/100/260/200; Schnee 90/120/80/60 und 261/100/78/60; Hügel -80/180/300/120 und 140/200/300/100; Bäume 50/205/40/65, 92/220/32/52, 310/210/44/70. Der Boden ist unten 40 px hoch; der Mond ist ein 56-px-Kreis bei 40/32.",
            },
            {
                en: "Later shapes cover earlier ones: snow on the peaks, the ground over the foot of the mountains, trees on the ground.",
                de: "Spätere Formen verdecken frühere: Schnee auf den Gipfeln, der Boden über dem Fuß der Berge, Bäume auf dem Boden.",
            },
        ],
        par: 1110,
        hints: [
            {
                en: "Every triangle is the same shape: `clip-path: polygon(50% 0, 100% 100%, 0 100%)`. Write it once for all of them.",
                de: "Jedes Dreieck hat dieselbe Form: `clip-path: polygon(50% 0, 100% 100%, 0 100%)`. Schreib es nur einmal für alle.",
            },
            {
                en: "`inset: top right bottom left` sizes a box from the scene's edges: no width and height needed.",
                de: "`inset: oben rechts unten links` bemisst eine Box von den Rändern der Szene aus: Breite und Höhe sind nicht nötig.",
            },
            {
                en: "Give the triangles a class each (or `:nth-child`) for position and colour, in drawing order.",
                de: "Gib jedem Dreieck eine Klasse (oder `:nth-child`) für Position und Farbe, in der Zeichenreihenfolge.",
            },
        ],
        solution: {
            html: "<s></s><i></i><i></i><i></i><i></i><i></i><i></i><u></u><i></i><i></i><i></i>",
            css: "body{background:#1b2a49}u{position:absolute;inset:260px 0 0;background:#0e1a30}s{position:absolute;inset:32px 304px 212px 40px;border-radius:50%;background:#f4f1de}i{position:absolute;clip-path:polygon(50% 0,100% 100%,0 100%)}i:nth-of-type(1){inset:120px 150px 0 10px;background:#6c7fa5}i:nth-of-type(2){inset:100px -30px 0 170px;background:#6c7fa5}i:nth-of-type(3){inset:120px 230px 120px 90px;background:#eef1f6}i:nth-of-type(4){inset:100px 61px 140px 261px;background:#eef1f6}i:nth-of-type(5){inset:180px 180px 0 -80px;background:#2f3e66}i:nth-of-type(6){inset:200px -40px 0 140px;background:#2f3e66}i:nth-of-type(n+7){background:#12403c}i:nth-of-type(7){inset:205px 310px 30px 50px}i:nth-of-type(8){inset:220px 276px 28px 92px}i:nth-of-type(9){inset:210px 46px 20px 310px}",
        },
        wrong: [
            {
                html: "<s></s><i></i><i></i><i></i><i></i><i></i><i></i><u></u><i></i><i></i><i></i>",
                css: "body{background:#1b2a49}u{position:absolute;inset:260px 0 0;background:#0e1a30}s{position:absolute;inset:32px 304px 212px 40px;border-radius:50%;background:#f4f1de}i{position:absolute;clip-path:polygon(50% 0,100% 100%,0 100%)}i:nth-of-type(1){inset:120px 150px 0 10px;background:#6c7fa5}i:nth-of-type(2){inset:100px -30px 0 170px;background:#6c7fa5}i:nth-of-type(3){inset:140px 230px 100px 90px;background:#eef1f6}i:nth-of-type(4){inset:100px 61px 140px 261px;background:#eef1f6}i:nth-of-type(5){inset:180px 180px 0 -80px;background:#2f3e66}i:nth-of-type(6){inset:200px -40px 0 140px;background:#2f3e66}i:nth-of-type(n+7){background:#12403c}i:nth-of-type(7){inset:205px 310px 30px 50px}i:nth-of-type(8){inset:220px 276px 28px 92px}i:nth-of-type(9){inset:210px 46px 20px 310px}",
            },
        ],
    },
];
