/* Paints a stretch of yarn: a dark edge, the colour, and the twist. `off` is an optional wobble per point. */
export const paintYarn = (ctx, pts, from, to, thick, ink, shade, y0 = 0, off = null) => {
  const X = off ? (i) => pts[i][0] + off[i * 4] : (i) => pts[i][0];
  const Y = off ? (i) => pts[i][1] + off[i * 4 + 1] - y0 : (i) => pts[i][1] - y0;
  const trace = (a) => {
    ctx.beginPath();
    ctx.moveTo(X(a), Y(a));
    for (let i = a + 1; i <= to; i++) ctx.lineTo(X(i), Y(i));
  };
  trace(from);
  ctx.lineJoin = 'round';
  ctx.lineWidth = thick + 2.5; ctx.strokeStyle = shade; ctx.lineCap = 'butt'; ctx.stroke();
  trace(Math.max(0, from - 1));
  ctx.lineWidth = thick - 0.5; ctx.strokeStyle = ink; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath();
  for (let i = from; i < to; i++) {
    const x = X(i), y = Y(i), dx = X(i + 1) - x, dy = Y(i + 1) - y;
    const k = (thick * 0.42) / (Math.hypot(dx, dy) || 1), ux = dx * k, uy = dy * k;
    ctx.moveTo(x - ux + uy, y - uy - ux);
    ctx.lineTo(x + ux - uy, y + uy + ux);
  }
  ctx.lineWidth = thick > 6 ? 1.6 : 1.1; ctx.strokeStyle = shade; ctx.stroke();
};
