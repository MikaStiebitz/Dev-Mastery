import type { ParticleKind } from "./seasons";

/**
 * The moving things of a season, drawn on one fixed canvas that never takes a click: falling snow,
 * petals and leaves, New Year rockets, Halloween bats, summer fireflies. One requestAnimationFrame
 * loop, a few dozen shapes, nothing allocated per frame. The loop stops when the tab is hidden and
 * when `stop()` is called.
 */

export interface ParticleField {
    start(): void;
    stop(): void;
    resize(): void;
}

/** One season's picture: told the size of the page, then asked to move on and paint each frame. */
interface Scene {
    resize(width: number, height: number): void;
    frame(ctx: CanvasRenderingContext2D, dt: number): void;
}

const TAU = Math.PI * 2;

const between = (min: number, max: number): number => min + Math.random() * (max - min);

const oneOf = (colors: readonly string[]): string => colors[Math.floor(Math.random() * colors.length)] ?? "#fff";

/** How many of something fit this viewport; fewer on a weak machine. */
function countFor(width: number, height: number, density: number, min: number, max: number): number {
    const wanted = Math.round(Math.min(max, Math.max(min, ((width * height) / 100000) * density)));
    return (navigator.hardwareConcurrency ?? 8) <= 2 ? Math.round(wanted * 0.6) : wanted;
}

function makeDot(color: string): HTMLCanvasElement {
    const size = 32;
    const sprite = document.createElement("canvas");
    sprite.width = size;
    sprite.height = size;
    const ctx = sprite.getContext("2d");
    if (ctx) {
        const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
        gradient.addColorStop(0, color);
        gradient.addColorStop(0.45, color);
        gradient.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, size, size);
    }
    return sprite;
}

/* ── Falling and rising things ─────────────────────────────────────────────────────────────── */

type DriftKind = "snow" | "petals" | "leaves" | "embers";

const DRIFTS: Record<
    DriftKind,
    { colors: readonly string[]; density: number; min: number; max: number; direction: 1 | -1 }
> = {
    snow: { colors: ["#ffffff", "#e8f1ff", "#d6e6ff"], density: 7, min: 28, max: 90, direction: 1 },
    petals: { colors: ["#ffc2d9", "#ffadc7", "#fff0f5"], density: 4, min: 20, max: 48, direction: 1 },
    leaves: { colors: ["#ff9a3c", "#e4572e", "#f2c14e", "#c97b2a"], density: 2, min: 10, max: 26, direction: 1 },
    // A few sparks rising under the Halloween bats.
    embers: { colors: ["#ff9a1f", "#ff6a00", "#ffc15e"], density: 1.5, min: 8, max: 20, direction: -1 },
};

interface Drift {
    x: number;
    y: number;
    /** 0 (far, small, slow) to 1 (near, large, fast). */
    depth: number;
    size: number;
    speed: number;
    phase: number;
    sway: number;
    angle: number;
    spin: number;
    color: string;
}

function drifting(kind: DriftKind): Scene {
    const look = DRIFTS[kind];
    const dots = kind === "snow" || kind === "embers" ? new Map(look.colors.map(c => [c, makeDot(c)])) : null;
    let width = 0;
    let height = 0;
    const particles: Drift[] = [];

    const spawn = (anywhere: boolean): Drift => {
        const depth = Math.random();
        const base = kind === "snow" ? 1.6 + depth * 3.4 : kind === "leaves" ? 6 + depth * 5 : 3 + depth * 4;
        return {
            x: Math.random() * width,
            y: anywhere ? Math.random() * height : look.direction === 1 ? -14 : height + 14,
            depth,
            size: base,
            // Pixels per second.
            speed: (kind === "snow" ? 22 : 34) + depth * (kind === "snow" ? 38 : 40),
            phase: Math.random() * TAU,
            sway: kind === "leaves" ? between(18, 42) : between(8, 26),
            angle: Math.random() * TAU,
            spin: (Math.random() - 0.5) * (kind === "leaves" ? 1.8 : 3),
            color: oneOf(look.colors),
        };
    };

    const draw = (ctx: CanvasRenderingContext2D, p: Drift, x: number) => {
        if (dots) {
            const sprite = dots.get(p.color);
            if (!sprite) return;
            const size = p.size * (kind === "embers" ? 1.6 : 2.2);
            ctx.globalAlpha = kind === "snow" ? 0.45 + p.depth * 0.5 : 0.35 + p.depth * 0.5;
            ctx.drawImage(sprite, x - size / 2, p.y - size / 2, size, size);
            return;
        }
        ctx.globalAlpha = 0.55 + p.depth * 0.4;
        ctx.fillStyle = p.color;
        ctx.save();
        ctx.translate(x, p.y);
        ctx.rotate(p.angle);
        if (kind === "leaves") {
            const s = p.size;
            // Turning over as it falls.
            ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(p.phase)));
            ctx.beginPath();
            ctx.moveTo(-s, 0);
            ctx.quadraticCurveTo(0, -s * 0.85, s, 0);
            ctx.quadraticCurveTo(0, s * 0.85, -s, 0);
            ctx.fill();
            ctx.strokeStyle = "#7a4a1d";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(-s * 1.35, 0);
            ctx.lineTo(s * 0.6, 0);
            ctx.stroke();
        } else {
            ctx.beginPath();
            ctx.ellipse(0, 0, p.size * 0.9, p.size * 0.5, 0, 0, TAU);
            ctx.fill();
        }
        ctx.restore();
    };

    return {
        resize(w, h) {
            width = w;
            height = h;
            const wanted = countFor(w, h, look.density, look.min, look.max);
            if (particles.length > wanted) particles.length = wanted;
            while (particles.length < wanted) particles.push(spawn(true));
        },
        frame(ctx, dt) {
            for (const p of particles) {
                p.y += p.speed * dt * look.direction;
                p.phase += dt * (0.6 + p.depth * 0.8);
                p.angle += p.spin * dt;
                if (look.direction === 1 ? p.y > height + 16 : p.y < -16) {
                    Object.assign(p, spawn(false));
                    continue;
                }
                draw(ctx, p, p.x + Math.sin(p.phase) * p.sway);
            }
        },
    };
}

/* ── New Year rockets ──────────────────────────────────────────────────────────────────────── */

const ROCKET_COLORS = ["#ffd23f", "#ff6b81", "#4cc9f0", "#c77dff", "#9ef01a"] as const;
const SPARKS = 34;
const BURSTS = 3;
/** Below this width the page is a single column of text: smaller and rarer bursts. */
const NARROW = 900;

interface Rocket {
    flying: boolean;
    x: number;
    from: number;
    to: number;
    /** 0 at launch, 1 where it bursts. */
    t: number;
    color: string;
}

interface Spark {
    /** Seconds left; 0 or less is a free slot. */
    life: number;
    span: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    color: string;
}

/**
 * Now and then a small rocket goes up and bursts, two shortly after the page opens and then one every
 * few seconds. On a wide screen only towards the left and right edges, and no new ones once
 * the visitor has scrolled down to read: a greeting, not a show.
 */
function fireworks(): Scene {
    let width = 0;
    let height = 0;
    let wait = 0.6;
    let launched = 0;
    const rockets: Rocket[] = Array.from({ length: 2 }, () => ({
        flying: false,
        x: 0,
        from: 0,
        to: 0,
        t: 0,
        color: "#fff",
    }));
    const sparks: Spark[] = Array.from({ length: SPARKS * BURSTS }, () => ({
        life: 0,
        span: 1,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        color: "#fff",
    }));

    const launch = () => {
        const rocket = rockets.find(r => !r.flying);
        if (!rocket) return;
        const wide = width >= NARROW;
        // Left, right, left: never two bursts on top of each other.
        const inMargin = between(0.05, 0.2);
        rocket.x = width * (wide ? (launched % 2 === 0 ? inMargin : 1 - inMargin) : between(0.14, 0.86));
        rocket.from = height + 8;
        rocket.to = height * (wide ? between(0.16, 0.42) : between(0.14, 0.3));
        rocket.t = 0;
        rocket.color = oneOf(ROCKET_COLORS);
        rocket.flying = true;
        launched++;
    };

    const burst = (x: number, y: number, color: string) => {
        const radius = width >= NARROW ? between(55, 90) : between(34, 50);
        const drag = 2.6;
        let made = 0;
        for (const spark of sparks) {
            if (spark.life > 0) continue;
            const angle = (made / SPARKS) * TAU + between(-0.08, 0.08);
            const speed = radius * drag * between(0.6, 1);
            spark.x = x;
            spark.y = y;
            spark.vx = Math.cos(angle) * speed;
            spark.vy = Math.sin(angle) * speed;
            spark.span = between(1, 1.5);
            spark.life = spark.span;
            spark.color = made % 4 === 0 ? "#fff3c4" : color;
            if (++made === SPARKS) break;
        }
    };

    /** Fast at first, hanging at the top. */
    const altitude = (rocket: Rocket, t: number) => rocket.from + (rocket.to - rocket.from) * (1 - (1 - t) ** 2);

    return {
        resize(w, h) {
            width = w;
            height = h;
        },
        frame(ctx, dt) {
            wait -= dt;
            if (wait <= 0) {
                if (window.scrollY < height * 0.6) launch();
                wait = launched < 2 ? 0.8 : width >= NARROW ? between(3, 7) : between(5, 9);
            }
            ctx.globalCompositeOperation = "lighter";
            ctx.lineCap = "round";
            for (const rocket of rockets) {
                if (!rocket.flying) continue;
                rocket.t += dt / 1.2;
                if (rocket.t >= 1) {
                    rocket.flying = false;
                    burst(rocket.x, rocket.to, rocket.color);
                    continue;
                }
                ctx.globalAlpha = 0.8;
                ctx.strokeStyle = "#ffe9a8";
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(rocket.x, altitude(rocket, Math.max(0, rocket.t - 0.07)));
                ctx.lineTo(rocket.x, altitude(rocket, rocket.t));
                ctx.stroke();
            }
            const slow = Math.exp(-2.6 * dt);
            for (const spark of sparks) {
                if (spark.life <= 0) continue;
                spark.life -= dt;
                spark.vx *= slow;
                spark.vy = spark.vy * slow + 45 * dt;
                spark.x += spark.vx * dt;
                spark.y += spark.vy * dt;
                if (spark.life <= 0) continue;
                ctx.globalAlpha = Math.min(1, (spark.life / spark.span) * 1.4);
                ctx.strokeStyle = spark.color;
                ctx.lineWidth = 2.2;
                ctx.beginPath();
                ctx.moveTo(spark.x - spark.vx * 0.05, spark.y - spark.vy * 0.05);
                ctx.lineTo(spark.x, spark.y);
                ctx.stroke();
            }
            ctx.globalCompositeOperation = "source-over";
        },
    };
}

/* ── Halloween bats ────────────────────────────────────────────────────────────────────────── */

interface Bat {
    /** Seconds until it sets off; 0 while it is on its way. */
    wait: number;
    x: number;
    y: number;
    vx: number;
    size: number;
    phase: number;
}

/** One wing, to the right of the body; `lift` moves the tip up and down. */
function wing(ctx: CanvasRenderingContext2D, s: number, lift: number): void {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.15);
    ctx.quadraticCurveTo(s * 0.6, -s * 0.8 + lift, s * 1.5, -s * 0.35 + lift);
    ctx.quadraticCurveTo(s * 1.15, -s * 0.1 + lift * 0.7, s * 1.05, s * 0.3 + lift * 0.6);
    ctx.quadraticCurveTo(s * 0.8, s * 0.05 + lift * 0.4, s * 0.6, s * 0.35 + lift * 0.3);
    ctx.quadraticCurveTo(s * 0.35, s * 0.1, 0, s * 0.25);
    ctx.fill();
}

/** A few bats crossing the upper half now and then, over a handful of rising sparks. */
function bats(): Scene {
    let width = 0;
    let height = 0;
    const embers = drifting("embers");
    const flock: Bat[] = [];

    const rest = (bat: Bat, wait: number) => {
        const rightwards = Math.random() < 0.5;
        bat.size = between(9, 16);
        bat.wait = wait;
        bat.x = rightwards ? -bat.size * 2 : width + bat.size * 2;
        bat.y = height * between(0.1, 0.55);
        // Across the page in 6 to 10 seconds, never crawling on a phone.
        bat.vx = (rightwards ? 1 : -1) * Math.max(80, width / between(6, 10));
        bat.phase = Math.random() * TAU;
    };

    return {
        resize(w, h) {
            width = w;
            height = h;
            embers.resize(w, h);
            const wanted = w >= NARROW ? 3 : 2;
            if (flock.length > wanted) flock.length = wanted;
            while (flock.length < wanted) {
                const bat: Bat = { wait: 0, x: 0, y: 0, vx: 0, size: 0, phase: 0 };
                rest(bat, 0.3 + flock.length * 2.5);
                flock.push(bat);
            }
        },
        frame(ctx, dt) {
            embers.frame(ctx, dt);
            for (const bat of flock) {
                if (bat.wait > 0) {
                    bat.wait -= dt;
                    continue;
                }
                bat.x += bat.vx * dt;
                bat.phase += dt * 11;
                if (bat.x < -bat.size * 3 || bat.x > width + bat.size * 3) {
                    rest(bat, between(2, 8));
                    continue;
                }
                const s = bat.size;
                const lift = Math.sin(bat.phase) * s * 0.7;
                ctx.save();
                ctx.translate(bat.x, bat.y + Math.sin(bat.phase / 5) * 22);
                ctx.globalAlpha = 0.75;
                ctx.fillStyle = "#9d7bea";
                wing(ctx, s, lift);
                ctx.save();
                ctx.scale(-1, 1);
                wing(ctx, s, lift);
                ctx.restore();
                ctx.beginPath();
                ctx.ellipse(0, s * 0.05, s * 0.28, s * 0.42, 0, 0, TAU);
                // Two ears.
                ctx.moveTo(-s * 0.26, -s * 0.2);
                ctx.lineTo(-s * 0.2, -s * 0.62);
                ctx.lineTo(-s * 0.02, -s * 0.32);
                ctx.moveTo(s * 0.26, -s * 0.2);
                ctx.lineTo(s * 0.2, -s * 0.62);
                ctx.lineTo(s * 0.02, -s * 0.32);
                ctx.fill();
                ctx.globalAlpha = 1;
                ctx.fillStyle = "#ffb347";
                ctx.fillRect(-s * 0.16, -s * 0.12, 2, 2);
                ctx.fillRect(s * 0.16 - 2, -s * 0.12, 2, 2);
                ctx.restore();
            }
        },
    };
}

/* ── Summer fireflies ──────────────────────────────────────────────────────────────────────── */

interface Firefly {
    x: number;
    y: number;
    phase: number;
    pace: number;
    size: number;
}

/** Slow points of light wandering in the lower part of the page, glowing and going dark. */
function fireflies(): Scene {
    let width = 0;
    let height = 0;
    const dot = makeDot("#e9ff8a");
    const swarm: Firefly[] = [];
    const spawn = (): Firefly => ({
        x: Math.random() * width,
        y: height * between(0.35, 0.98),
        phase: Math.random() * TAU,
        pace: between(0.5, 1.3),
        size: between(7, 13),
    });

    return {
        resize(w, h) {
            width = w;
            height = h;
            const wanted = countFor(w, h, 1.4, 8, 22);
            swarm.length = 0;
            while (swarm.length < wanted) swarm.push(spawn());
        },
        frame(ctx, dt) {
            for (const fly of swarm) {
                fly.phase += dt * fly.pace;
                fly.x += Math.cos(fly.phase * 0.7) * 18 * dt;
                fly.y += Math.sin(fly.phase * 1.1) * 14 * dt;
                const glow = Math.max(0, Math.sin(fly.phase * 1.6));
                ctx.globalAlpha = 0.08 + glow * 0.85;
                ctx.drawImage(dot, fly.x - fly.size / 2, fly.y - fly.size / 2, fly.size, fly.size);
            }
        },
    };
}

const SCENES: Record<ParticleKind, () => Scene> = {
    snow: () => drifting("snow"),
    petals: () => drifting("petals"),
    leaves: () => drifting("leaves"),
    fireworks,
    bats,
    fireflies,
};

export function createParticleField(canvas: HTMLCanvasElement, kind: ParticleKind): ParticleField | null {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    let scene: Scene | null = null;
    let frame = 0;
    let last = 0;
    let running = false;

    const resize = () => {
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        const width = window.innerWidth;
        const height = window.innerHeight;
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        scene?.resize(width, height);
    };

    const tick = (now: number) => {
        if (!running) return;
        // Clamp the step: after a pause (or a slow frame) things must not jump.
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        scene?.frame(ctx, dt);
        ctx.globalAlpha = 1;
        frame = requestAnimationFrame(tick);
    };

    const onVisibility = () => {
        if (document.hidden) pause();
        else if (running) resume();
    };
    const pause = () => cancelAnimationFrame(frame);
    const resume = () => {
        cancelAnimationFrame(frame);
        last = performance.now();
        frame = requestAnimationFrame(tick);
    };

    return {
        start() {
            if (running) return;
            running = true;
            scene = SCENES[kind]();
            resize();
            document.addEventListener("visibilitychange", onVisibility);
            if (!document.hidden) resume();
        },
        stop() {
            running = false;
            pause();
            document.removeEventListener("visibilitychange", onVisibility);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            scene = null;
        },
        resize() {
            if (running) resize();
        },
    };
}
