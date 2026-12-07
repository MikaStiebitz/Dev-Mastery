/** Agentic Mastery's logo (public/icon.svg: a friendly bot head) in a 64-unit box scaled to `size`. */
export function drawAgenticMark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 64, size / 64);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.roundRect(15, 25, 34, 23, 7);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(32, 25);
    ctx.lineTo(32, 17);
    ctx.moveTo(8, 35);
    ctx.lineTo(8, 39);
    ctx.moveTo(56, 35);
    ctx.lineTo(56, 39);
    ctx.stroke();
    for (const [cx, cy, r] of [
        [32, 14, 2.5],
        [25, 36, 3],
        [39, 36, 3],
    ] as const) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}
