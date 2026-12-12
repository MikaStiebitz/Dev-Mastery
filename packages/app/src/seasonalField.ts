import type { ParticleKind } from "./seasons";

/**
 * The falling (or rising) things of a season, drawn on one fixed canvas that never takes a click.
 * One requestAnimationFrame loop, a few dozen shapes, nothing allocated per frame. The loop stops
 * when the tab is hidden and when `stop()` is called.
 */

interface Particle {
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

interface Look {
    colors: readonly string[];
    /** Particles per 100 000 square pixels of viewport. */
    density: number;
    min: number;
    max: number;
    /** 1 falls, -1 rises. */
    direction: 1 | -1;
}

const LOOKS: Record<ParticleKind, Look> = {
    snow: { colors: ["#ffffff", "#e8f1ff", "#d6e6ff"], density: 7, min: 28, max: 90, direction: 1 },
    confetti: {
        colors: ["#ffd23f", "#ff5d73", "#4cc9f0", "#9ef01a", "#c77dff"],
        density: 4,
        min: 24,
        max: 60,
        direction: 1,
    },
    embers: { colors: ["#ff9a1f", "#ff6a00", "#ffc15e"], density: 4, min: 20, max: 50, direction: -1 },
    petals: { colors: ["#ffc2d9", "#ffadc7", "#fff0f5"], density: 4, min: 20, max: 48, direction: 1 },
};

export interface ParticleField {
    start(): void;
    stop(): void;
    resize(): void;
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

export function createParticleField(canvas: HTMLCanvasElement, kind: ParticleKind): ParticleField | null {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const look = LOOKS[kind];
    const dots = kind === "snow" || kind === "embers" ? new Map(look.colors.map(c => [c, makeDot(c)])) : null;

    let width = 0;
    let height = 0;
    let particles: Particle[] = [];
    let frame = 0;
    let last = 0;
    let running = false;

    const spawn = (anywhere: boolean): Particle => {
        const depth = Math.random();
        const base = kind === "snow" ? 1.6 + depth * 3.4 : 3 + depth * 4;
        return {
            x: Math.random() * width,
            y: anywhere ? Math.random() * height : look.direction === 1 ? -10 : height + 10,
            depth,
            size: base,
            // Pixels per second.
            speed: (kind === "snow" ? 22 : 34) + depth * (kind === "snow" ? 38 : 40),
            phase: Math.random() * Math.PI * 2,
            sway: 8 + Math.random() * 18,
            angle: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 3,
            color: look.colors[Math.floor(Math.random() * look.colors.length)] ?? "#fff",
        };
    };

    const resize = () => {
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        const wanted = Math.round(Math.min(look.max, Math.max(look.min, ((width * height) / 100000) * look.density)));
        // Fewer on a weak machine.
        const scaled = (navigator.hardwareConcurrency ?? 8) <= 2 ? Math.round(wanted * 0.6) : wanted;
        if (particles.length > scaled) particles.length = scaled;
        while (particles.length < scaled) particles.push(spawn(true));
    };

    const tick = (now: number) => {
        if (!running) return;
        // Clamp the step: after a pause (or a slow frame) things must not jump.
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        ctx.clearRect(0, 0, width, height);
        for (const p of particles) {
            p.y += p.speed * dt * look.direction;
            p.phase += dt * (0.6 + p.depth * 0.8);
            p.angle += p.spin * dt;
            const x = p.x + Math.sin(p.phase) * p.sway;
            if (look.direction === 1 ? p.y > height + 12 : p.y < -12) {
                Object.assign(p, spawn(false));
                continue;
            }
            draw(p, x);
        }
        ctx.globalAlpha = 1;
        frame = requestAnimationFrame(tick);
    };

    const draw = (p: Particle, x: number) => {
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
        if (kind === "confetti") {
            // Turning in 3D: the width breathes with the spin.
            ctx.fillRect(-p.size / 2, -p.size / 4, p.size, (p.size / 2) * Math.abs(Math.cos(p.phase * 2)) + 1);
        } else {
            ctx.beginPath();
            ctx.ellipse(0, 0, p.size * 0.9, p.size * 0.5, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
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
            resize();
            document.addEventListener("visibilitychange", onVisibility);
            if (!document.hidden) resume();
        },
        stop() {
            running = false;
            pause();
            document.removeEventListener("visibilitychange", onVisibility);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            particles = [];
        },
        resize() {
            if (running) resize();
        },
    };
}
