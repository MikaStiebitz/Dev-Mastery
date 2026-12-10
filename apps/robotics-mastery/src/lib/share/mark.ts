/** Robotics Mastery's logo (public/icon.svg: a two-link robot arm with a gripper) in a 64-unit box scaled to `size`. */
export function drawRoboticsMark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 64, size / 64);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(22, 45);
    ctx.lineTo(31, 22);
    ctx.lineTo(47, 29);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(47, 29);
    ctx.lineTo(53, 24);
    ctx.moveTo(47, 29);
    ctx.lineTo(52, 35);
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(12, 46, 22, 7, 2);
    ctx.fill();
    for (const [cx, cy, r] of [
        [22, 45, 5],
        [31, 22, 5],
        [47, 29, 4],
    ] as const) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}
