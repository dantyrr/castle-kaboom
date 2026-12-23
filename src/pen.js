/* THE INK PEN. Draws wobbly, hand-made lines. The same seed gives the same wobble. */
GAME.Pen = class {
  constructor(ctx, seed = 1, ink = "#23180f", wobble = .7) { this.c = ctx; this.rand = GAME.util.rng(seed); this.ink = ink; this.wobble = wobble; }
  j(a = this.wobble) { return (this.rand() - .5) * 2 * a; }
  trace(pts, closed, smooth, w = this.wobble) {
    const c = this.c, p = pts.map(([x, y]) => [x + this.j(w), y + this.j(w)]), n = p.length; c.beginPath();
    if (smooth && n > 2) {
      const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (closed) { c.moveTo(...mid(p[n - 1], p[0])); for (let i = 0; i < n; i++) c.quadraticCurveTo(...p[i], ...mid(p[i], p[(i + 1) % n])); c.closePath(); }
      else { c.moveTo(...p[0]); for (let i = 1; i < n - 1; i++) c.quadraticCurveTo(...p[i], ...(i === n - 2 ? p[n - 1] : mid(p[i], p[i + 1]))); }
    } else {
      c.moveTo(...p[0]);
      for (let i = 1; i <= (closed ? n : n - 1); i++) { const a = p[i - 1], b = p[i % n]; c.quadraticCurveTo((a[0] + b[0]) / 2 + this.j(w), (a[1] + b[1]) / 2 + this.j(w), ...b); }
      if (closed) c.closePath();
    }
  }
  /* A shape: colour wash first (slightly out of line, like a painted map), then ink */
  shape(pts, { fill, ink = this.ink, w = 1.8, smooth = false, closed = true } = {}) {
    const c = this.c; c.lineJoin = c.lineCap = "round";
    if (fill) { c.fillStyle = fill; this.trace(pts, true, smooth, .3); c.fill(); }
    if (ink) { c.strokeStyle = ink; c.lineWidth = w; this.trace(pts, closed, smooth); c.stroke(); c.lineWidth = w * .45; this.trace(pts, closed, smooth, this.wobble * 1.7); c.stroke(); }
  }
  line(pts, w = 1.6, ink = this.ink, smooth = true) { this.shape(pts, { w, ink, smooth, closed: false }); }
  oval(x, y, rx, ry, o = {}) { const p = []; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; p.push([x + Math.cos(a) * rx * 1.05, y + Math.sin(a) * ry * 1.05]); } this.shape(p, { smooth: true, ...o }); }
  dot(x, y, r, color = this.ink) { const c = this.c; c.fillStyle = color; c.beginPath(); c.arc(x + this.j(.2), y + this.j(.2), r, 0, 6.3); c.fill(); }
  /* Little shading strokes */
  hatch(x, y, w, h, n = 4, lw = .9) { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0; this.line([[x + w * t, y], [x + w * t - h * .5, y + h]], lw, this.ink, false); } }
};
