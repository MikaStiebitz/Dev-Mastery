/** SQL Mastery's logo (public/icon.svg: a database cylinder) in a 64-unit box scaled to `size`. */
export function drawSqlMark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 64, size / 64);
    ctx.strokeStyle = color;
    ctx.lineWidth = 5.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.ellipse(32, 19, 15, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(17, 19);
    ctx.lineTo(17, 45);
    ctx.bezierCurveTo(17, 48.3, 23.7, 51, 32, 51);
    ctx.bezierCurveTo(40.3, 51, 47, 48.3, 47, 45);
    ctx.lineTo(47, 19);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(17, 32);
    ctx.bezierCurveTo(17, 35.3, 23.7, 38, 32, 38);
    ctx.bezierCurveTo(40.3, 38, 47, 35.3, 47, 32);
    ctx.stroke();
    ctx.restore();
}
