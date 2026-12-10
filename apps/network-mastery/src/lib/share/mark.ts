/** Network Mastery's logo (public/icon.svg: three nodes linked in a triangle) in a 64-unit box scaled to `size`. */
export function drawNetworkMark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 64, size / 64);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(32, 18);
    ctx.lineTo(17, 44);
    ctx.lineTo(47, 44);
    ctx.closePath();
    ctx.stroke();
    for (const [cx, cy] of [
        [32, 18],
        [17, 44],
        [47, 44],
    ] as const) {
        ctx.beginPath();
        ctx.arc(cx, cy, 7, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}
