/* DRAWING THE GAME. Reads the game and paints it. Never changes the rules. */
{
  const { clamp, rng, pick } = GAME.util, S = GAME.sprites, TH = GAME.theme, C = TH.colors, TAU = 6.2832;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, dirt = { stone: "#b9b4ad", wood: "#c98a4c", mud: "#a9754a", pillow: "#ffd3e0", cookie: "#c98343", hull: "#8d5a34" };
  let cv, ctx, W, H, dpr, K = 0, clock = 0, grain, mood = TH.moods.meadow, wall = false, gy = 0;
  const cam = { x: 640, y: -200, z: .6, set: false };
  let bits = [], words = [], rings = [], puffs = [], crew = [], flyers = [], shake = 0, banner = null, speech = null, hint = null, slow = 0, finale = null, pay = null, dmg = { n: 0, x: 0, y: 0, t: 0 };
  const cap = (l, n) => { if (l.length > n) l.splice(0, l.length - n); };
  function resize() { dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); S.build(clamp(Math.min(W / 1000, 1.2) * dpr, 1.6, 3)); cam.set = false; }
  const sx = x => (x - cam.x) * cam.z + W / 2, sy = y => (y - cam.y) * cam.z + H / 2;
  function text(str, x, y, px, { fill = C.paper, ink = mood.ink, line = px * .22, title = false, a = 1, rot = 0, max = 0, align = "center" } = {}) {
    ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.globalAlpha *= a; ctx.font = (title ? "" : "700 ") + px + "px " + (title ? TH.fonts.title : TH.fonts.text); ctx.textAlign = align; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    if (max) { const w = ctx.measureText(str).width; if (w > max) ctx.scale(max / w, max / w); } if (line) { ctx.strokeStyle = ink; ctx.lineWidth = line; ctx.strokeText(str, 0, 0); } ctx.fillStyle = fill; ctx.fillText(str, 0, 0); ctx.restore();
  }

  /* ---------- the camera ---------- */
  function aimCamera(g, ui, dt) {
    wall = H > W * 1.05; gy = wall ? H - 176 - Math.min(90, H * .09) : H - 92 - Math.min(60, H * .07);
    const p = g.me(), base = g.land.cling ? -10 : p.footY * .8, topY = Math.min(p.mid.y - 270, ...g.gates.map(q => q.y - q.h / 2 - (GAME.gates[q.kind].times ? 14 : 46)), g.duck ? g.duck.y - 40 : 0), room = gy - (wall ? 92 : 62);
    const all = Math.min(W / (g.width + 30), room / (base - topY)), near = wall ? Math.max(all, Math.min(W / 760, room / (base - topY))) : all; let z = near, x = g.width / 2;
    const side = q => q.dir > 0 ? W / z / 2 - 20 : g.width - W / z / 2 + 20, up = g.balls.filter(b => !b.done && !(b.wait > 0)), live = (up.some(b => !b.floats) ? up.filter(b => !b.floats) : up).sort((a, b) => (b.x - a.x) * p.dir).slice(0, 60), mean = k => live.reduce((n, b) => n + b[k], 0) / live.length;
    if (g.phase === "aim") { z = near + (all - near) * (g.t < 2 || speech || ui.wait > .3 ? 1 : clamp((ui.aim?.power || 0) * 1.6, 0, 1)); x = side(p); }
    else if (g.phase === "fly") { z = wall ? Math.max(all, W / 900) : Math.max(all, Math.min(W / 1250, 1)); x = live.length ? mean("x") + p.dir * 60 : p.mid.x; }
    else if (g.lastHit) { z = wall ? Math.max(all, W / 700) : Math.max(all, Math.min(W / 1150, 1.05)); x = g.phase === "over" ? g.players[1 - g.winner].mid.x : g.lastHit.x; }
    const half = W / z / 2; x = half * 2 >= g.width + 30 ? g.width / 2 : clamp(x, half - 20, g.width - half + 20); let y = base - (gy - H / 2) / z;
    if (g.phase === "fly" && live.length) y = Math.min(y, mean("y") - 40 + (H / 2 - (wall ? 130 : 84)) / z);
    if (g.land.cling && (g.phase === "rest" || g.phase === "over") && g.lastHit) y = Math.min(y, g.lastHit.y + H * .1 / z);
    const k = cam.set ? 1 - Math.exp(-dt * (g.phase === "fly" ? 7 : 4.5)) : 1; cam.x += (x - cam.x) * k; cam.y += (y - cam.y) * k; cam.z += (z - cam.z) * k; cam.set = true;
  }

  /* ---------- sky and land ---------- */
  function sky(width) {
    const q = ctx.createLinearGradient(0, 0, 0, gy); q.addColorStop(0, mood.sky); q.addColorStop(1, mood.skyLow); ctx.fillStyle = q; ctx.fillRect(0, 0, W, H);
    const u = Math.max(.7, Math.min(W, H) / 640), par = (cam.x - width / 2) * cam.z;
    if (mood.stars) { const r = rng(5); for (let i = 0; i < 70; i++) { const x = r() * W, y = r() * gy, t = r(); ctx.globalAlpha = .4 + .5 * Math.abs(Math.sin(clock * (.5 + t) + i)); ctx.fillStyle = "#fff6dc"; ctx.beginPath(); ctx.arc(x, y, .8 + t * 1.5, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
    if (mood.sun) S.draw(ctx, mood.sun, W * .5 + Math.min(W * .3, 330) - par * .04, wall ? H * .24 : H * .25, { k: K, s: u * .85, rot: mood.sun === "sun" && !calm ? clock * .04 : 0 });
    const hills = (color, h, amp, f, m) => { ctx.fillStyle = color; ctx.strokeStyle = mood.ink; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-10, H); for (let x = -10; x <= W + 10; x += 12) { const v = (x + par * m) * f / u; ctx.lineTo(x, gy - (h + amp * (Math.sin(v) + .6 * Math.sin(v * 2.3 + 1) + .3 * Math.sin(v * 5.1))) * u); } ctx.lineTo(W + 10, H); ctx.fill(); ctx.globalAlpha = .3; ctx.stroke(); ctx.globalAlpha = 1; };
    hills(mood.far, 105, 32, .006, .12); hills(mood.mid, 52, 20, .011, .25);
    if (!mood.stars && !mood.lava) for (let i = 0; i < 5; i++) { const span = W + 260, x = ((i * 337 + clock * (5 + i * 1.7) - par * (.1 + i * .03)) % span + span) % span - 130; S.draw(ctx, "cloud", x, (wall ? 120 : 62) + (i * 61) % (gy * .38), { k: K, s: u * (.62 + (i % 3) * .16), a: mood.sun === "moonface" ? .35 : .92 }); }
  }
  let decor = null, decorFor = null;
  function things(g) {
    if (decorFor !== g) { decorFor = g; const r = rng(g.landId.length * 91 + 7); decor = []; const edge = g.land.cling ? 90 : 330; for (let x = edge, lean = 0; x < g.width - edge; x += (46 + r() * 70) / Math.sqrt(1 + lean * lean)) { lean = (g.groundY(x + 12) - g.groundY(x - 12)) / 24; if (g.players.some(p => Math.abs(x - p.spotX) < p.half + 14)) continue; decor.push({ x, name: pick(g.land.things, r), s: .7 + r() * .45, flip: r() < .5 ? -1 : 1 }); } }
    for (const d of decor) { const y = g.groundY(d.x), slope = (g.groundY(d.x + 12) - g.groundY(d.x - 12)) / 24; if (y > g.waterY - 8 || Math.abs(slope) > (g.land.cling ? 6 : 2.6)) continue; const m = S.size(d.name), a = Math.abs(slope) > .5 ? Math.atan(slope) : 0, up = m.h / 2 * d.s - 5; ctx.save(); ctx.translate(d.x + Math.sin(a) * up, y - Math.cos(a) * up); ctx.rotate(a); S.draw(ctx, d.name, 0, 0, { k: K, s: d.s, flip: d.flip }); ctx.restore(); }
  }
  function water(g, back) {
    if (g.waterY > 1e8) return; const x0 = cam.x - W / cam.z / 2 - 20, x1 = cam.x + W / cam.z / 2 + 20, y = g.waterY; ctx.fillStyle = mood.water; ctx.globalAlpha = back ? 1 : .55; ctx.beginPath(); ctx.moveTo(x0, 2000); for (let x = x0; x <= x1; x += 14) ctx.lineTo(x, y + Math.sin(x * .035 + clock * 2 + (back ? 1 : 0)) * 4 + (back ? -4 : 3)); ctx.lineTo(x1, 2000); ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = mood.ink; ctx.lineWidth = back ? 1.4 : 2.2; ctx.beginPath(); for (let x = x0; x <= x1; x += 14) ctx.lineTo(x, y + Math.sin(x * .035 + clock * 2 + (back ? 1 : 0)) * 4 + (back ? -4 : 3)); ctx.stroke();
  }
  function ground(g) {
    const x0 = Math.min(-40, cam.x - W / cam.z / 2 - 30), x1 = Math.max(g.width + 40, cam.x + W / cam.z / 2 + 30), edge = () => { ctx.lineTo(x0, g.ground[0]); for (let i = 0; i < g.ground.length; i++) ctx.lineTo(i * 8, g.ground[i] + Math.sin(i * 1.7 + K * 2.1) * .7); ctx.lineTo(x1, g.ground.at(-1)); };
    ctx.beginPath(); ctx.moveTo(x0, 2000); edge(); ctx.lineTo(x1, 2000); ctx.closePath(); ctx.save(); ctx.fillStyle = mood.land; ctx.fill(); ctx.clip();
    ctx.lineJoin = "round"; ctx.strokeStyle = mood.landDeep; for (const [d, w, a] of [[46, 12, .35], [92, 20, .4], [150, 34, .45], [240, 80, .5]]) { ctx.globalAlpha = a; ctx.lineWidth = w; ctx.beginPath(); for (let x = x0; x <= x1; x += 24) ctx.lineTo(x, g.groundY(x) * .55 + d + Math.sin(x * .013 + d) * 8 - 10); ctx.stroke(); } ctx.globalAlpha = 1;
    ctx.strokeStyle = mood.ink; ctx.lineWidth = 1.2; ctx.globalAlpha = .28; const r = rng(77); for (let i = 0; i < 150; i++) { const x = r() * g.width, y = g.groundY(x) + 26 + r() * 230; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 5 + r() * 7, y - 3 + r() * 6); ctx.stroke(); } ctx.globalAlpha = 1;
    ctx.strokeStyle = mood.top; ctx.lineWidth = 17; ctx.beginPath(); edge(); ctx.stroke();
    if (mood.snow) { ctx.fillStyle = "#fffdf8"; ctx.beginPath(); ctx.moveTo(x0, -3000); for (let x = g.width * .2; x <= g.width * .8; x += 16) ctx.lineTo(x, -mood.snow + 62 + Math.sin(x * .13) * 13); ctx.lineTo(x1, -3000); ctx.fill(); ctx.strokeStyle = mood.ink; ctx.lineWidth = 1.5; ctx.globalAlpha = .5; ctx.beginPath(); for (let x = g.width * .2; x <= g.width * .8; x += 16) ctx.lineTo(x, -mood.snow + 62 + Math.sin(x * .13) * 13); ctx.stroke(); ctx.globalAlpha = 1; }
    if (mood.lava) { const cx = g.width / 2; ctx.fillStyle = "#ff6a1f"; ctx.beginPath(); ctx.moveTo(cx - 90, 2000); for (let x = -70; x <= 70; x += 10) ctx.lineTo(cx + x, g.groundY(cx) + 6 + Math.sin(x * .1 + clock * 3) * 3 + Math.abs(x) * .1); ctx.lineTo(cx + 90, 2000); ctx.fill(); ctx.fillStyle = C.yellow; ctx.globalAlpha = .6; ctx.beginPath(); ctx.ellipse(cx, g.groundY(cx) + 24, 40, 9, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.restore();
    ctx.strokeStyle = mood.ink; ctx.lineWidth = 2.6; ctx.lineJoin = "round"; ctx.beginPath(); edge(); ctx.stroke();
  }
  function steam(g) {
    if (!g.land.steam) return; const cx = g.width / 2, y0 = g.groundY(cx), w = g.land.steam.width; ctx.save();
    for (let i = 0; i < 16; i++) { const t = (clock * .28 + i / 16) % 1, x = cx + Math.sin(i * 2.4 + clock) * w * .32, y = y0 - t * 520; ctx.globalAlpha = .3 * Math.sin(t * Math.PI); ctx.fillStyle = "#fff3e2"; ctx.strokeStyle = mood.ink; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, y, 14 + t * 34, 0, TAU); ctx.fill(); ctx.stroke(); } ctx.restore();
  }

  /* ---------- castles, heroes and launchers ---------- */
  function flag(x, y, side, t) { ctx.lineCap = "round"; ctx.strokeStyle = mood.ink; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 42); ctx.stroke(); const d = side ? -1 : 1, w = calm ? 0 : Math.sin(clock * 5 + side) * 4; ctx.fillStyle = C.teams[side]; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - 42); ctx.quadraticCurveTo(x + d * 15, y - 47 + w, x + d * 30, y - 34 + w); ctx.quadraticCurveTo(x + d * 14, y - 30 - w * .5, x, y - 23); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  const muzzle = p => [0, 30, 26, 40][p.tier];
  function launcher(g, p, aim, ui) {
    const at = g.stand(p, "launcher"), x = at.u, y = -at.v - 6, d = p.dir, A = aim ? aim.angle : p.lastAim?.angle ?? (g.land.cling ? 1.2 : .75), wx = Math.cos(A) * d, wy = -Math.sin(A), a = Math.atan2(wx * p.sin - wy * p.cos, (wx * p.cos + wy * p.sin) * d), pull = aim ? aim.power : 0, mine = g.phase === "aim" && g.turn === p.side, w = GAME.weapons[p.weapon], cos = Math.cos(a), sin = Math.sin(a), wob = pull > .9 && !calm ? Math.sin(clock * 60) * 1.5 : 0;
    const hold = (dist, s = 1) => { if (mine) S.draw(ctx, p.weapon, x + d * cos * dist, y - sin * dist + wob, { k: K, s: s * (p.next.mega ? 1.6 : 1), flip: d, rot: p.weapon === "rocket" ? -a : 0 }); };
    if (p.tier === 0) {
      const px = x - d * cos * (10 + pull * 62), py = y - 4 + sin * (10 + pull * 62); ctx.lineCap = "round"; const band = k => { ctx.strokeStyle = mood.ink; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x + k * 11, y - 18); ctx.lineTo(mine ? px : x + k * 4, mine ? py : y - 8); ctx.stroke(); ctx.strokeStyle = "#a33b2f"; ctx.lineWidth = 3.4; ctx.stroke(); };
      band(-d); if (mine) S.draw(ctx, p.weapon, px + wob, py, { k: K, s: p.next.mega ? 1.6 : 1, flip: d, rot: p.weapon === "rocket" ? -a : 0 }); S.draw(ctx, "sling", x, y, { k: K, flip: d }); band(d);
    } else {
      const back = pull * 16, arm = ["", "catapultArm", "cannonArm", "dragonArm"][p.tier], base = p.tier === 1 ? "catapult" : "cannon"; if (p.tier === 1) S.draw(ctx, base, x, y + 5, { k: K, flip: d });
      hold(muzzle(p) - back + (p.tier > 1 ? 6 : 0), .9); S.draw(ctx, arm, x - d * cos * back + wob, y + sin * back - (p.tier === 1 ? 4 : 0), { k: K, flip: d, rot: -a }); if (p.tier > 1) S.draw(ctx, base, x, y + 10, { k: K, flip: d });
    }
  }
  const cast = look => look + "-crew";
  function castle(g, p, ui) {   // drawn in the castle's own frame, so it can lean or cling to a wall
    const over = g.phase === "over", fell = over && g.winner !== p.side, win = over && g.winner === p.side, look = p.castle.look, had = p.cells ??= new Set(p.plan.map(b => b.c + b.r * 20)), now = new Map(p.blocks.map(b => [b.c + b.r * 20, b])), holes = [];
    ctx.save(); ctx.translate(p.ox, p.oy); ctx.rotate(p.th); for (const x of [-92, -34, 34, 92]) S.draw(ctx, "wheel", x, 17, { k: K, rot: x }); S.draw(ctx, "wagon", 0, 9, { k: K });
    for (const b of p.blocks) {
      const x = g.bu(b), y = -g.bv(b) - b.drop, name = S.castleSprite(look, b), s = b.pop > 0 ? 1 + b.pop * .8 : 1;
      if (!b.lost.length) S.draw(ctx, name, x, y, { k: K + b.id, s, flip: p.dir }); else for (let i = 0; i < 4; i++) if (!b.lost.includes(i)) S.quarter(ctx, name, x, y, i & 1, i & 2 ? 0 : 1, K + b.id, p.dir);
      if (b.hp < b.max * .8 && b.lost.length < 2 && !["leaf", "sail"].includes(b.kind)) S.draw(ctx, "crack1", x, y, { k: b.id });
      /* where a neighbour is gone, the edge is dark and ragged */
      if (!["leaf", "sail", "mast"].includes(b.kind) && !b.drop) for (let i = 0; i < 4; i++) if (!b.lost.includes(i)) for (const [dx, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const qx = (i & 1) + dx, qv = (i >> 1) + dv; let gone; if (qx >= 0 && qx < 2 && qv >= 0 && qv < 2) gone = b.lost.includes(qx + qv * 2); else { const key = b.c + dx * p.dir + (b.r + dv) * 20, n = now.get(key); gone = had.has(key) && (!n || n.lost.includes((qx & 1) + (qv & 1) * 2)); }
        if (gone) holes.push([x + (i & 1 ? 7 : -7) + dx * 7, y - (i & 2 ? 7 : -7) - dv * 7, dx, -dv, b.id * 4 + i]);
      }
    }
    if (holes.length) { ctx.fillStyle = "#2a1c18"; ctx.beginPath(); for (const [x, y, nx, ny, seed] of holes) { ctx.moveTo(x - ny * 8 + nx, y - nx * 8 + ny); for (let i = 0; i <= 4; i++) { const t = -8 + i * 4, d = 2 + ((seed * 7 + i * 13) % 5) * 1.1; ctx.lineTo(x + ny * t - nx * d, y + nx * t - ny * d); ctx.lineTo(x + ny * (t + 2) - nx * d * .3, y + nx * (t + 2) - ny * d * .3); } ctx.lineTo(x + ny * 8 + nx * 1.5, y + nx * 8 + ny * 1.5); ctx.closePath(); } ctx.fill(); }
    if (!fell) for (const m of crew) if (m.side === p.side && !m.gone) { const b = m.b, x = g.bu(b), y = -g.bv(b) - b.drop; ctx.fillStyle = mood.ink; ctx.fillRect(x - 9, y + 11, 18, 3.4); S.draw(ctx, cast(look), x, y - 3 - (win ? Math.abs(Math.sin(clock * 8 + b.id)) * 9 : Math.max(0, Math.sin(clock * 2.2 + b.id * 1.7) - .8) * 12), { k: K, flip: p.dir }); }
    for (const b of p.blocks) if (b.flash > 0) { ctx.globalAlpha = b.flash * 4; ctx.fillStyle = "#fff"; ctx.fillRect(g.bu(b) - 13, -g.bv(b) - b.drop - 13, 26, 26); ctx.globalAlpha = 1; }
    const fire = (x, y, i, s = 1) => { ctx.save(); ctx.translate(x, y); ctx.rotate(-p.th); S.draw(ctx, "flame", 0, -8 * s, { k: K + i, s: s * (.85 + Math.sin(clock * 9 + i) * .1) }); ctx.restore(); };
    for (const b of p.blocks) if (b.burn > 0) fire(g.bu(b), -g.bv(b) - b.drop, b.id);
    if (fell) { for (let i = 0; i < 6; i++) fire(-90 + i * 36, -8, i * 3, 1.5 + (i % 3) * .3); ctx.restore(); return; }
    const drop = c => { let m = null; for (const b of p.blocks) if (b.c === c && (!m || b.r > m.r)) m = b; return m ? m.drop : 0; }, h = g.stand(p, "hero");
    const tall = p.blocks.filter(b => b.c !== p.castle.launcher && b.c !== p.castle.hero).sort((a, b) => b.r - a.r || a.c - b.c)[0]; if (tall) flag(g.bu(tall), -g.bv(tall) - 13 - tall.drop, p.side);
    ctx.save(); ctx.translate(0, -drop(p.castle.launcher)); launcher(g, p, g.turn === p.side ? ui.aim : null, ui); ctx.restore();
    const hop = win ? Math.abs(Math.sin(clock * 7)) * 22 : g.turn === p.side && g.phase === "aim" ? Math.abs(Math.sin(clock * 4)) * 4 : 0, hx = h.u - p.dir * 5, hy = -h.v - 10 - drop(p.castle.hero) - hop; S.draw(ctx, p.hero.sprite, hx, hy, { k: K, s: 1.12, flip: p.dir, rot: p.wasBonked && g.phase !== "aim" ? Math.sin(clock * 16) * .25 : 0 });
    if (p.dizzy > 0) for (let i = 0; i < 3; i++) { const q = clock * 4 + i * 2.1; S.draw(ctx, "star", hx + Math.cos(q) * 24, hy - 38 + Math.sin(q) * 7, { s: .6 }); } ctx.restore();
    if (p.bubble > 0) { const cx = p.mid.x, cy = p.mid.y; ctx.save(); ctx.globalAlpha = .24 + Math.sin(clock * 3) * .05; ctx.fillStyle = "#8fe3ff"; ctx.beginPath(); ctx.arc(cx, cy, 208, 0, TAU); ctx.fill(); ctx.globalAlpha = .9; ctx.strokeStyle = "#e8fbff"; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = mood.ink; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(cx, cy, 212, 0, TAU); ctx.stroke(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 9; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(cx, cy, 184, 3.6, 4.3); ctx.stroke(); ctx.restore(); }
  }
  /* The crew stand on little ledges. When their wall goes, they fly out and float down on parachutes. */
  function hire(g) {
    crew = []; flyers = []; for (const p of g.players) { const mine = []; for (const b of [...p.blocks].filter(b => ["wall", "window", "plank"].includes(b.kind)).sort((a, b) => (b.kind === "window") - (a.kind === "window") || (a.id * 7919) % 101 - (b.id * 7919) % 101)) if (mine.length < 7 && !mine.some(q => Math.abs(q.c - b.c) + Math.abs(q.r - b.r) < 2)) mine.push(b); for (const b of mine) crew.push({ side: p.side, b, look: p.castle.look }); }
  }
  function eject(g, m, wild = 1) { m.gone = true; const r = Math.random; flyers.push({ name: cast(m.look), x: m.lastX, y: m.lastY, vx: (r() - .5) * 340 * wild, vy: -(190 + r() * 260) * wild, r: 0, vr: (r() - .5) * 22, t: 0, open: .7 + r() * .4, go: r() < .5 ? -1 : 1 }); }
  function crewStep(g, dt) {
    for (const m of crew) if (!m.gone) { const p = g.players[m.side]; if (m.b.hp > 0 && m.b.lost.length < 3 && p.blocks.includes(m.b)) { m.lastX = g.bx(m.b); m.lastY = g.by(m.b); } else if (m.lastX != null) eject(g, m); }
    for (const f of flyers) {
      f.t += dt; if (f.down) { f.down += dt; f.x += f.go * 75 * dt; f.y = g.groundY(f.x) - 13 - Math.abs(Math.sin(f.t * 11)) * 7; if (f.y > g.waterY - 16) f.done = true; continue; }
      if (f.t < f.open) { f.vy += 620 * dt; f.r += f.vr * dt; } else { f.vy += (68 - f.vy) * Math.min(1, dt * 5); f.vx += (Math.sin(f.t * 2.4) * 34 - f.vx) * Math.min(1, dt * 3); f.r = Math.sin(f.t * 2.4) * .22; } f.x += f.vx * dt; f.y += f.vy * dt;
      if (f.vy > 0 && f.y > g.groundY(f.x) - 14) { f.down = .01; f.r = 0; } if (f.y > g.waterY - 8) { f.done = true; rings.push({ x: f.x, y: g.waterY, r: 26, t: 0, color: "#fff", thin: true }); }
    } flyers = flyers.filter(f => !f.done && f.t < 14 && !(f.down > 3.5));
  }

  /* ---------- sky gates: a hoop held up by balloons ---------- */
  const grow = (q, y) => { const t = q.show ?? 0, k = t < 1 ? Math.max(.01, 1 - (1 - t) ** 3 + Math.sin(t * Math.PI) * .16) : 1; if (k !== 1) { ctx.translate(q.x, y); ctx.scale(k, k); ctx.translate(-q.x, -y); } };   // new gates pop up
  function hoop(q, front) {
    const d = GAME.gates[q.kind], y = q.y + (calm ? 0 : Math.sin(clock * 1.6 + q.id) * 4), h = q.h / 2, col = C[d.color]; ctx.save(); grow(q, y); if (q.used) ctx.globalAlpha = .35; ctx.lineCap = "round";
    const arc = () => { ctx.beginPath(); ctx.ellipse(q.x, y, 19, h, 0, front ? -Math.PI / 2 : Math.PI / 2, front ? Math.PI / 2 : Math.PI * 1.5); };
    for (const [w, c] of [[13, mood.ink], [8.5, col], [2.4, "rgba(255,255,255,.65)"]]) { ctx.lineWidth = w; ctx.strokeStyle = c; arc(); ctx.stroke(); }
    if (!front) { S.draw(ctx, "balloonRed", q.x - 13, y - h - 24, { k: K, s: 1.1, rot: -.12 }); S.draw(ctx, "balloonBlue", q.x + 13, y - h - 24, { k: K, s: 1.1, rot: .12 }); }
    ctx.restore();
  }
  /* The glass number panels. Shots go in the back and pour out of the front. */
  const PANEL = 25;
  function panel(q, front) {
    const d = GAME.gates[q.kind], y = q.y + (calm ? 0 : Math.sin(clock * 1.6 + q.id) * 4), h = q.h / 2, k = 1 + (q.pulse > 0 ? q.pulse * .9 : 0), col = C[d.color]; ctx.save(); grow(q, y); ctx.translate(q.x, y); ctx.scale(k, 1 + (k - 1) * .5);
    if (!front) { ctx.globalAlpha = .4; ctx.fillStyle = col; ctx.fillRect(-PANEL, -h, PANEL * 2, h * 2); ctx.restore(); return; }
    ctx.globalAlpha = q.used && !(q.pulse > 0) ? .35 : .5; ctx.fillStyle = col; ctx.fillRect(-PANEL, -h, PANEL * 2, h * 2); ctx.globalAlpha = .45; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(-14, -h); ctx.lineTo(-3, -h); ctx.lineTo(-16, h); ctx.lineTo(-PANEL, h); ctx.lineTo(-PANEL, h * .6); ctx.fill(); ctx.globalAlpha = 1;
    const p = new GAME.Pen(ctx, q.id * 7 + K, mood.ink, .6); p.shape([[-PANEL, -h], [PANEL, -h], [PANEL, h], [-PANEL, h]], { w: 2 }); for (const s of [-1, 1]) p.shape([[-PANEL - 4, s * h - 5], [PANEL + 4, s * h - 5], [PANEL + 4, s * h + 5], [-PANEL - 4, s * h + 5]], { fill: col, w: 2.2 }); ctx.restore();
  }
  function gateSign(q) {
    if (!(q.show > .6)) return;
    if (GAME.gates[q.kind].times) { const u = clamp(cam.z * 1.55, .62, 1.3), hot = q.pulse > 0 ? 1.18 : 1; text(GAME.gates[q.kind].label, sx(q.x), sy(q.y + (calm ? 0 : Math.sin(clock * 1.6 + q.id) * 4)) + 2, 30 * u * hot, { fill: "#fff", line: 8 * u, a: q.used && !(q.pulse > 0) ? .6 : 1 }); return; }
    if (q.used) return; const d = GAME.gates[q.kind], x = sx(q.x), y = sy(q.y + q.h / 2 + 4) + 8, u = clamp(cam.z * 1.5, .72, 1.15), p = new GAME.Pen(ctx, q.id * 9 + K, mood.ink, .7), w = (d.mystery ? 22 : 38) * u, h = 14 * u; p.shape([[x - w, y - h], [x + w, y - h], [x + w - 3, y + h], [x - w + 3, y + h]], { fill: C[d.color], w: 2 });
    if (d.icon) S.draw(ctx, d.icon, x - w * .55, y, { k: K, s: u }); text(d.label, x + (d.icon ? w * .25 : 0), y + 1, 21 * u, { line: 4.5 * u, max: w * (d.icon ? 1.1 : 1.8) });
  }

  /* ---------- shots ---------- */
  let g_balls = 1;
  function trails(g) {   // smoke and fire behind every shot, painted all at once so hundreds stay fast
    const live = g.balls.filter(b => !b.done && !(b.wait > 0) && !(b.walk > 0) && !b.floats); g_balls = Math.max(1, live.length); if (!live.length) return; const wide = live.reduce((n, b) => n + b.r * Math.min(1.4, clamp(.62 / cam.z, 1, 1.7)), 0) / live.length; ctx.lineCap = "round";
    for (const [len, w, c, a] of [[.24, 1.9, mood.stars ? "#8a8fae" : "#5d5450", .36], [.11, 1.6, "#ff9a4d", .55], [.045, .9, "#ffe08a", .8]]) { ctx.globalAlpha = a; ctx.strokeStyle = c; ctx.lineWidth = wide * w; ctx.beginPath(); for (const b of live) { const t = Math.min(len, b.age); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * t, b.y - b.vy * t + 260 * t * t); } ctx.stroke(); } ctx.globalAlpha = 1;
  }
  function shot(b) {
    const up = clamp(.62 / cam.z, 1, 1.7) * (b.share < .05 ? 1.12 : 1), go = Math.sign(b.vx) || b.dir, name = b.type; let rot = 0; if (name === "candy") rot = Math.atan2(b.vy, Math.abs(b.vx)) + Math.PI / 2; else if (name === "rocket") rot = Math.atan2(b.vy, Math.abs(b.vx)); else if (name === "cow") rot = b.walk > 0 ? Math.sin(clock * 16) * .09 : clamp(b.vy / 900, -.6, .6) + Math.sin(b.age * 6) * .15; else if (name !== "anvil") rot = b.age * 9 + b.id;
    if (b.floats) { const s = up * Math.max(.75, Math.min(1.5, b.scale)), sway = Math.sin(b.age * 2.4 + b.id) * .16; ctx.save(); ctx.globalAlpha = clamp((b.floatFor ?? 1) * 2.5, 0, 1); ctx.translate(b.x, b.y); ctx.rotate(sway); S.draw(ctx, b.id % 2 ? "balloonRed" : "balloonBlue", 0, -(b.r * up * .7 + 21 * s), { k: K, s }); S.draw(ctx, name, 0, 0, { k: K, s: b.scale * up, rot: 0, flip: go }); ctx.restore(); return; }
    S.draw(ctx, name, b.x, b.y - (b.walk > 0 ? Math.abs(Math.sin(clock * 12)) * 5 : 0), { k: K, s: b.scale * up, rot, flip: go }); if (b.fire && name !== "fire") S.draw(ctx, "flame", b.x - go * 4, b.y - 14 * b.scale, { k: K, s: .9 * b.scale * up, rot: .2 });
    if (Math.random() < Math.min(.55, 14 / g_balls) && !calm) puffs.push({ x: b.x, y: b.y, r: 4 * b.scale + Math.random() * 3, t: 0, life: b.fire || name === "rocket" ? .55 : .35, c: b.fire || name === "rocket" ? "#ffb35c" : b.stink ? "#bfe06a" : "#fffaf0" });
  }
  function aimHelp(g, ui) {
    const p = g.me(), human = !p.ai; if (g.phase !== "aim" || !human || ui.shop) return;
    if (p.trail?.length > 20) { ctx.fillStyle = C.teams[p.side]; ctx.globalAlpha = .4; for (let i = 0; i < p.trail.length; i += 12) { ctx.beginPath(); ctx.arc(sx(p.trail[i]), sy(p.trail[i + 1]), 2.2, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
    if (ui.aim) {
      const t = g.trace(p, p.weapon, ui.aim.angle, ui.aim.power, { seconds: g.aimSeconds(p) }); for (let i = 8, n = 0; i < t.pts.length; i += 8, n++) { const r = Math.max(2, 5.4 - n * .16); ctx.beginPath(); ctx.arc(sx(t.pts[i]), sy(t.pts[i + 1]), r, 0, 7); ctx.fillStyle = C.paper; ctx.fill(); ctx.strokeStyle = mood.ink; ctx.lineWidth = 1.8; ctx.stroke(); }
      if (ui.aim.from) { const { from: a, to: b } = ui.aim; ctx.lineCap = "round"; ctx.globalAlpha = .75; ctx.strokeStyle = mood.ink; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.strokeStyle = C.paper; ctx.lineWidth = 5; ctx.stroke(); ctx.globalAlpha = 1; for (const [q, r, c] of [[a, 9, C.paper], [b, 17, C.yellow]]) { ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, 7); ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = mood.ink; ctx.lineWidth = 2.4; ctx.stroke(); } }
      const at = g.launcherAt(p), x = clamp(sx(at.x), 70, W - 70), y = Math.max(sy(at.y) - 74, wall ? 100 : 78); text("Power " + Math.round(ui.aim.power * 100), x, y, 22, { fill: ui.aim.power > .95 ? "#ff9d5c" : C.paper }); if (p.dizzy > 0) text("Dizzy! No dots", x, y - 24, 18, { fill: "#d4f07a" });
    } else if (ui.teach && !speech && !banner && !(ui.wait > 0)) {   // a little hand shows how to pull
      const t = (clock * .55) % 1, k = t < .55 ? t / .55 : t < .8 ? 1 : 0, x0 = p.dir > 0 ? W * .5 : W * .5, y0 = gy - H * .3, x = x0 - p.dir * 90 * k, y = y0 + 62 * k; ctx.globalAlpha = t > .8 ? 1 - (t - .8) * 5 : 1; ctx.strokeStyle = mood.ink; ctx.lineWidth = 8; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x, y); ctx.stroke(); ctx.strokeStyle = C.paper; ctx.lineWidth = 4; ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, 17, 0, 7); ctx.fillStyle = C.yellow; ctx.fill(); ctx.strokeStyle = mood.ink; ctx.lineWidth = 2.6; ctx.stroke(); ctx.globalAlpha = 1; text(TH.words.hintAim, W / 2, y0 - 36, Math.min(28, W / 15));
    }
  }
  /* The coin receipt: why you got paid */
  function receipt(g) {
    const w = Math.min(216, W * .47), rows = pay.list, h = 40 + rows.length * 21, a = clamp((3.2 - pay.t) * 4, 0, 1) * clamp(pay.t * 6, 0, 1), x = pay.side ? W - w - 10 : 10, y = (wall ? 74 : 72) - (1 - Math.min(1, pay.t * 5)) * 14, L = TH.words.pay; ctx.save(); ctx.globalAlpha = a; new GAME.Pen(ctx, 5, mood.ink, .5).shape([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { fill: "#fffdf5", w: 2.2 });
    rows.forEach(([why, n], i) => { if (pay.t < i * .16) return; const yy = y + 17 + i * 21; text(L[why](pay.broken), x + 10, yy, 14.5, { fill: mood.ink, line: 0, align: "left", max: w - 56, a: 1 }); text("+" + n, x + w - 12, yy, 16, { fill: mood.ink, line: 0, align: "right" }); });
    if (pay.t > rows.length * .16) { const yy = y + h - 15; ctx.strokeStyle = mood.ink; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x + 8, yy - 12); ctx.lineTo(x + w - 8, yy - 12); ctx.stroke(); S.draw(ctx, "coin", x + 18, yy + 1, { k: K }); text("Coins earned", x + 32, yy + 1, 15, { fill: mood.ink, line: 0, align: "left", max: w - 80 }); text("+" + pay.total, x + w - 12, yy + 1, 19, { fill: "#2f8f3a", line: 0, align: "right" }); } ctx.restore();
  }
  const say = (str, x, y, px, o = {}) => { if (!o.num && words.some(q => q.str === str && q.t < .7)) return; words.push({ str, x, y, px, t: 0, life: 1.1, vy: -34, ...o }); cap(words, 14); };
  function fling(n, x, y, color, power = 1) { for (let i = 0; i < n; i++) { const a = -Math.PI * Math.random(), v = (90 + Math.random() * 260) * power; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6, vr: (Math.random() - .5) * 14, s: 3 + Math.random() * 7, color, t: 0, life: .9 + Math.random() * .6 }); } cap(bits, 170); }

  function ouch(e) { if (e.d) { dmg.n += e.d; dmg.x = e.x; dmg.y = e.y; } }
  function blast(p) {   // the loser's castle goes up in a chain of booms
    const f = finale, r = Math.random; f.next = .1 + f.n * .02; f.n++; const big = f.n === 4, a = r() * TAU, d = big ? 0 : r() * 90, x = p.mid.x + Math.cos(a) * d, y = p.mid.y + 30 + Math.sin(a) * d * .7; GAME.audio.play("boom"); shake = big ? 26 : Math.max(shake, 12);
    rings.push({ x, y, r: big ? 230 : 70 + r() * 50, t: big ? -.05 : 0, color: big ? "#ff7a1f" : pick(["#ff9d2e", "#ff5a3c", "#ffc825"], r) }); for (let i = 0; i < (big ? 26 : 6); i++) puffs.push({ x: x + (r() - .5) * (big ? 200 : 70), y: y + (r() - .5) * (big ? 170 : 60), r: 18 + r() * 24, t: -r() * .2, life: 1.1 + r(), c: pick(["#8b817a", "#6f6661", "#a59a92"], r) }); fling(big ? 26 : 8, x, y, dirt[p.castle.look], big ? 1.8 : 1.3); if (big) say("KABOOM!", x, y - 120, 64, { title: true, fill: C.yellow, life: 1.8 });
  }

  GAME.view = {
    init(canvas) {
      cv = canvas; ctx = cv.getContext("2d"); const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"), r = rng(9); for (let i = 0; i < 900; i++) { x.fillStyle = r() < .5 ? "rgba(70,40,10,.06)" : "rgba(255,255,240,.08)"; x.fillRect(r() * 256, r() * 256, 1 + r() * 7, 1 + r() * 1.6); } grain = ctx.createPattern(c, "repeat"); resize(); addEventListener("resize", resize);
    },
    reset(g, says) { mood = TH.moods[g.land.mood]; bits = []; words = []; rings = []; puffs = []; shake = slow = 0; banner = hint = finale = pay = null; dmg.n = 0; cam.set = false; hire(g); speech = says ? { str: says, side: 1, t: 0 } : null; },
    get slow() { return slow > 0; }, get finale() { return finale; },
    hint(str, life = 2.6) { hint = str ? { str, t: 0, life } : null; }, banner(str, side) { banner = { str, side, t: 0 }; },
    react(e, g) {
      const A = GAME.audio, w = TH.words, r = Math.random;
      switch (e.type) {
        case "again": A.play(e.tier > 1 ? "cannon" : "pew"); break;
        case "more": break;
        case "duck": A.play("quack"); say("QUACK! +" + GAME.balance.coins.duck, e.x, e.y - 40, 34, { title: true, fill: C.yellow, life: 1.6 }); fling(14, e.x, e.y, C.yellow, .8); break;
        case "pay": pay = { ...e, t: 0 }; if (e.total) A.play("coin"); break;
        case "shoot": A.play(e.tier > 1 ? "cannon" : "twang"); if (e.weapon === "cow") A.play("moo"); if (e.tier > 1) { shake = 4; for (let i = 0; i < 8; i++) puffs.push({ x: e.x + (r() - .5) * 20, y: e.y + (r() - .5) * 20, r: 8 + r() * 8, t: 0, life: .7, c: "#fffaf0" }); } break;
        case "boom": if (e.small) { A.play("pop2"); shake = Math.max(shake, 5); if (Math.random() < .5) rings.push({ x: e.x, y: e.y, r: e.r * 1.5, t: 0, color: e.stink ? "#b6dc5a" : "#ff9d2e" }); if (Math.random() < .3) puffs.push({ x: e.x, y: e.y, r: 12, t: 0, life: .7, c: "#8b817a" }); cap(rings, 40); break; } A.play("boom"); if (e.fire) A.play("fire"); if (e.stink) A.play("stink"); shake = Math.max(shake, e.stink ? 4 : 11); rings.push({ x: e.x, y: e.y, r: e.r, t: 0, color: e.stink ? "#b6dc5a" : "#ff9d2e" }); for (let i = 0; i < (e.stink ? 16 : 7); i++) puffs.push({ x: e.x + (r() - .5) * e.r, y: e.y + (r() - .5) * e.r, r: 12 + r() * 16, t: 0, life: e.stink ? 1.6 : .7, c: e.stink ? "#bfe06a" : "#fff0d0" }); if (!e.stink) { say(pick(w.booms, r), e.x, e.y - 30, 34, { title: true, fill: C.yellow, rot: (r() - .5) * .3 }); fling(8, e.x, e.y, mood.land); } break;
        case "thud": A.play("thud"); shake = Math.max(shake, 3); fling(g_balls > 20 ? 1 : 4, e.x, e.y, mood.land, .6); if (e.soft && Math.random() < .4) puffs.push({ x: e.x, y: e.y, r: 9, t: 0, life: .6, c: "#cdbfae" }); break;
        case "break": A.play("crack"); ouch(e); shake = Math.max(shake, 4); if (Math.random() < .4) puffs.push({ x: e.x, y: e.y, r: 11, t: 0, life: .7, c: "#a59a92" }); fling(3, e.x, e.y, ({ trunk: "#8d5a34", leaf: C.leaf, sail: C.paper })[e.kind] || dirt[e.look]); if (words.filter(q => q.crack).length < 3 && r() < .5) say(pick(w.cracks, r), e.x, e.y - 10, 24, { title: true, crack: true, rot: (r() - .5) * .4 }); break;
        case "crack": A.play("crack"); ouch(e); fling(1, e.x, e.y, dirt[e.look] || "#e6dccb", .6); if (Math.random() < .5) rings.push({ x: e.x, y: e.y, r: 15, t: .15, color: "#fff", thin: true }); cap(rings, 40); break;
        case "land": A.play("crumble"); shake = Math.max(shake, 4); puffs.push({ x: e.x, y: e.y + 12, r: 10, t: 0, life: .5, c: "#efe3cc" }); break;
        case "bounce": A.play("boing"); rings.push({ x: e.x, y: e.y, r: 18, t: 0, color: "#ff9dc4", thin: true }); break;
        case "tap": A.play(e.how === "hop" ? "moo" : "pop"); rings.push({ x: e.x, y: e.y, r: 34, t: 0, color: "#fff6dc", thin: true }); break;
        case "gate": A.play(e.trap ? "trap" : "gate"); if (GAME.gates[e.kind].times) { slow = .5; A.play("storm", GAME.gates[e.kind].times / 50); say(GAME.gates[e.kind].label + "!", e.x, e.y - 70, 40 + GAME.gates[e.kind].times * .5, { title: true, fill: C[GAME.gates[e.kind].color], life: 1.5 }); shake = 6; rings.push({ x: e.x, y: e.y, r: 110, t: 0, color: "#fff", thin: true }); break; } rings.push({ x: e.x, y: e.y, r: 70, t: 0, color: C[GAME.gates[e.kind].color], thin: true }); say(e.kind === "feather" ? w.floats : (e.trap ? "Uh-oh! " : "") + GAME.gates[e.kind].label + (e.trap ? "" : "!"), e.x, e.y - 50, 32, { fill: C[GAME.gates[e.kind].color], life: 1.4 }); fling(8, e.x, e.y, C[GAME.gates[e.kind].color], .7); break;
        case "coins": if (e.n > 0) { A.play("coin"); const at = e.x != null ? e : g.heroAt(g.players[e.side]); say("+" + e.n + " coins", at.x, at.y - 92, 24, { fill: C.yellow, life: 1.4 }); for (let i = 0; i < Math.min(8, e.n + 1); i++) bits.push({ x: at.x, y: at.y - 20, vx: (r() - .5) * 160, vy: -160 - r() * 160, r: 0, vr: 0, name: "coin", t: 0, life: .9 }); } break;
        case "bonk": A.play("bonk"); say(w.bonk, e.x, e.y - 50, 36, { title: true, fill: C.yellow, life: 1.5 }); for (let i = 0; i < 6; i++) bits.push({ x: e.x, y: e.y, vx: (r() - .5) * 260, vy: -r() * 260, r: 0, vr: 6, name: "star", t: 0, life: 1 }); break;
        case "dizzy": say(w.dizzy, e.x, e.y - 70, 32, { title: true, fill: "#d4f07a", life: 1.6 }); break;
        case "bubble": A.play("bubble"); say(w.bubble, e.x, e.y - 20, 32, { fill: "#bff0ff", life: 1.5 }); rings.push({ x: g.players[e.side].mid.x, y: g.players[e.side].mid.y, r: 230, t: 0, color: "#bff0ff", thin: true }); break;
        case "splash": A.play("splash"); say(w.splash, e.x, e.y - 40, 32, { title: true, fill: "#bff0ff" }); fling(12, e.x, e.y, "#8fd8ee", 1.1); break;
        case "moo": A.play("moo"); say(w.moo, e.x, e.y - 34, 30, { title: true }); break;
        case "lost": if (g.shotDamage <= 0 && g.balls.filter(b => !b.done).length < 1) say(w.miss, g.lastHit.x, -150, 32, { title: true }); break;
        case "built": bits.push({ x: e.x, y: e.y, vx: 0, vy: -90, r: 0, vr: 5, name: "star", t: 0, life: .6 }); break;
        case "burn": A.play("fire"); say(w.burn, e.x, e.y - 90, 26, { fill: "#ffb35c", life: 1.4 }); break;
        case "buy": A.play(["fix", "walls"].includes(e.id) ? "build" : "buy"); { const h = g.heroAt(g.players[e.side]), o = GAME.balance.build[e.id]; say(e.id === "launcher" ? GAME.balance.launchers[g.players[e.side].tier].name + "!" : o.name + "!", h.x, h.y - 60, 27, { fill: "#c9f7b0", life: 1.5 }); } break;
        case "super": A.play("super"); banner = { str: e.name + "!", side: e.side, t: 0 }; rings.push({ x: e.x, y: e.y, r: 120, t: 0, color: C.yellow, thin: true }); break;
        case "swap": for (const q of e.old) puffs.push({ x: q.x, y: q.y, r: 24, t: 0, life: .5, c: "#fffaf0" }, { x: q.x + 12, y: q.y - 26, r: 15, t: -.06, life: .5, c: "#fffaf0" }, { x: q.x - 10, y: q.y + 26, r: 15, t: -.1, life: .5, c: "#fffaf0" }); break;
        case "heat": hint = { str: w.heat, t: 0, life: 3 }; break;
        case "over": { const p = g.players[e.side]; shake = 18; A.play("crumble"); for (const b of p.blocks) fling(2, g.bx(b), g.by(b), dirt[p.castle.look], 1.2); for (const m of crew) if (m.side === e.side && !m.gone && m.lastX != null) eject(g, m, 1.5); flyers.push({ name: p.hero.sprite, x: p.mid.x, y: p.mid.y - 40, vx: -p.dir * 60, vy: -620, r: 0, vr: 9, t: 0, open: 1.1, go: -p.dir, big: true });
          p.blocks = []; g.lastHit = { x: p.mid.x, y: p.mid.y }; finale = { side: e.side, t: 0, next: 0, n: 0 }; } break;
      }
    },
    update(dt, g, ui) {
      clock += dt; K = calm ? 0 : Math.floor(clock * 6) % 3; if (g) { aimCamera(g, ui, dt); crewStep(g, dt); for (const q of g.gates) { if (q.pulse > 0) q.pulse -= dt; q.show = Math.min(1, (q.show ?? 0) + dt * 2.6); } } shake = Math.max(0, shake - dt * 26); slow = Math.max(0, slow - dt); if (pay && (pay.t += dt) > 3.2) pay = null;
      if ((dmg.t += dt) > .1 && dmg.n > 0) { if (words.filter(q => q.num).length < 7) say("-" + Math.max(1, Math.round(dmg.n * 3)), dmg.x + (Math.random() - .5) * 30, dmg.y - 14, 15 + Math.min(11, dmg.n * .35), { fill: "#fff", num: true, life: .8, vy: -60 }); dmg.n = dmg.t = 0; }
      if (finale) { const p = g.players[finale.side], f = finale; f.t += dt; if (f.n < 9 && (f.next -= dt) < 0) blast(p); if (Math.random() < dt * 14) puffs.push({ x: p.ox + (Math.random() - .5) * 170 * p.cos, y: p.oy + (Math.random() - .5) * 170 * p.sin - 20, r: 16 + Math.random() * 14, t: 0, life: 2, c: "#7a716b", rise: 60 }); }
      for (const b of bits) { b.t += dt; b.vy += 620 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; if (g && !b.name && b.vy > 0) { const y = g.groundY(b.x); if (b.y > y) { b.y = y; b.vy *= -.3; b.vx *= .6; b.vr *= .5; } } } bits = bits.filter(b => b.t < b.life);
      for (const q of puffs) { q.t += dt; q.y -= (q.rise || 16) * dt; } puffs = puffs.filter(q => q.t < q.life); cap(puffs, 170); for (const q of rings) q.t += dt; rings = rings.filter(q => q.t < .5); for (const q of words) { q.t += dt; q.y += q.vy * dt; } words = words.filter(q => q.t < q.life);
      if (banner && (banner.t += dt) > 1.5) banner = null; if (hint && (hint.t += dt) > hint.life) hint = null; if (speech && (speech.t += dt) > 3.6) speech = null;
    },
    draw(g, ui) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); sky(g.width); ctx.save(); const q = calm ? 0 : shake; ctx.translate(W / 2 + (Math.random() - .5) * q, H / 2 + (Math.random() - .5) * q); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y);
      water(g, true); steam(g); water(g, false); things(g); ground(g); for (const p of g.players) castle(g, p, ui);
      const glass = h => GAME.gates[h.kind].times; for (const h of g.gates) glass(h) ? panel(h, false) : hoop(h, false); trails(g); for (const b of g.balls) if (!b.done && !(b.wait > 0)) shot(b); for (const h of g.gates) glass(h) ? panel(h, true) : hoop(h, true);
      if (g.duck && !g.duck.hit) S.draw(ctx, "duck", g.duckX(), g.duck.y + (calm ? 0 : Math.sin(clock * 3) * 5), { k: K, s: 1.25, flip: Math.cos(g.t * 1.1) > 0 ? 1 : -1 });
      for (const f of flyers) { const s = f.big ? 1.12 : 1; ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.r); if (f.t > f.open && !f.down) S.draw(ctx, "chute", 0, -30 * s - (f.big ? 14 : 0), { k: K, s: 1.15 * s }); S.draw(ctx, f.name, 0, f.big ? -14 : 0, { k: K, s, flip: f.go }); ctx.restore(); }
      for (const f of puffs) if (f.t >= 0) { const k = f.t / f.life; ctx.globalAlpha = (1 - k) * .75; ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (.6 + k), 0, TAU); ctx.fill(); ctx.globalAlpha *= .5; ctx.strokeStyle = mood.ink; ctx.lineWidth = 1.3; ctx.stroke(); } ctx.globalAlpha = 1;
      for (const r of rings) { const k = Math.max(0, r.t / .5); ctx.globalAlpha = 1 - k; const R = r.r * (.35 + .75 * Math.sqrt(k)); if (!r.thin) { ctx.fillStyle = r.color; ctx.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, m = i % 2 ? R : R * .72; ctx.lineTo(r.x + Math.cos(a) * m, r.y + Math.sin(a) * m); } ctx.closePath(); ctx.fill(); ctx.strokeStyle = mood.ink; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = "#fff3b8"; ctx.beginPath(); ctx.arc(r.x, r.y, R * .45, 0, TAU); ctx.fill(); } else { ctx.strokeStyle = r.color; ctx.lineWidth = 6 * (1 - k) + 1; ctx.beginPath(); ctx.arc(r.x, r.y, R, 0, TAU); ctx.stroke(); } } ctx.globalAlpha = 1;
      for (const b of bits) { ctx.globalAlpha = clamp((b.life - b.t) * 3, 0, 1); if (b.name) S.draw(ctx, b.name, b.x, b.y, { k: K, rot: b.r, s: 1.1 }); else { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r); ctx.fillStyle = b.color; ctx.strokeStyle = mood.ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.rect(-b.s, -b.s * .7, b.s * 2, b.s * 1.4); ctx.fill(); ctx.stroke(); ctx.restore(); } } ctx.globalAlpha = 1; ctx.restore();
      /* from here on, everything is in screen pixels so words stay easy to read */
      for (const h of g.gates) gateSign(h); aimHelp(g, ui);
      const u = clamp(Math.min(W, H) / 480, .78, 1.25); for (const m of words) { const k = m.t / m.life; text(m.str, clamp(sx(m.x), 60, W - 60), clamp(sy(m.y), 90, H - 40), m.px * u * (k < .12 ? .6 + k * 3.4 : 1), { ...m, line: m.px * u * .22, a: clamp((1 - k) * 3, 0, 1), rot: m.rot || 0 }); }
      const rival = g.foe(g.me()), rx = sx(rival.mid.x); if (wall && !ui.shop && g.phase === "aim" && (rx > W + 30 || rx < -30)) { const d = rival.dir > 0 ? -1 : 1, x = d > 0 ? W - 34 : 34, y = gy - 190 + Math.sin(clock * 4) * 4; new GAME.Pen(ctx, K + 5, mood.ink).shape([[x - d * 18, y - 13], [x, y - 13], [x, y - 24], [x + d * 24, y], [x, y + 24], [x, y + 13], [x - d * 18, y + 13]], { fill: C.teams[rival.side], w: 2.4 }); }
      if (speech) { const h = g.heroAt(g.players[1]), w = Math.min(230, W * .56), x = clamp(sx(h.x), w / 2 + 10, W - w / 2 - 10), y = Math.max(120, sy(h.y) - 86), p = new GAME.Pen(ctx, K + 3, mood.ink, .6); ctx.globalAlpha = clamp((3.6 - speech.t) * 3, 0, 1); p.shape([[x - w / 2, y - 25], [x + w / 2, y - 25], [x + w / 2, y + 22], [x + 12, y + 22], [x + 4, y + 40], [x - 6, y + 22], [x - w / 2, y + 22]], { fill: "#fffdf5", w: 2.2 }); text(speech.str, x, y - 1, 18, { fill: mood.ink, line: 0, max: w - 20 }); ctx.globalAlpha = 1; }
      const many = g.balls.filter(b => !b.done && !(b.wait > 0)).length; if (many >= 25 && !ui.quiet) text(many + " in the air!", W / 2, wall ? 96 : ui.tap ? 84 : H - 34, Math.min(30, W / 14) * (1 + Math.min(.4, many / 700)), { title: true, fill: C.yellow });
      if (pay && pay.list.length && !ui.quiet) receipt(g);
      if (ui.wait > 0) {   /* time to hand over the phone */
        const px = wall ? Math.min(46, W / 8.6) : Math.min(62, H / 6), str = TH.words.turn(g.me().name), n = Math.ceil(ui.wait), f = n - ui.wait, R = px * .72, col = C.teams[g.turn]; ctx.font = px + "px " + TH.fonts.title; const w = ctx.measureText(str).width, y = wall ? gy + 38 + R : gy - R - 12, cx = W / 2 + w / 2 + 12;   // down on the ground, so you can look at the new gates
        text(str, W / 2 - R - 12, y, px, { title: true, fill: ["#ff9d92", "#9fd0ff"][g.turn], line: px * .24 });
        ctx.save(); ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(cx, y, R, 0, TAU); ctx.fillStyle = C.paper; ctx.fill(); ctx.lineWidth = 11; ctx.strokeStyle = mood.ink; ctx.stroke(); ctx.lineWidth = 6; ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(cx, y, R, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(ui.wait / ui.waitFull, 0, 1)); ctx.stroke(); ctx.restore(); text(String(n), cx, y + 2, px * (f < .2 ? 1.25 - f * 1.5 : .95), { title: true, fill: col, line: 0 });
      } else if (banner) { const t = banner.t, k = t < .16 ? t / .16 : t > 1.2 ? (1.5 - t) / .3 : 1, px = Math.min(62, W / 7.4); text(banner.str, W / 2, H * (wall ? .3 : .34), px * (.7 + .3 * k), { title: true, a: k, fill: banner.side == null ? C.paper : ["#ff9d92", "#9fd0ff"][banner.side], line: px * .24 }); }
      if (ui.tap && g.phase === "fly" && g.balls.some(b => b.tap && !b.done)) { const px = Math.min(34, W / 13); text(ui.tap, W / 2, H - (wall ? 110 : 60), px * (1 + Math.sin(clock * 9) * .05), { fill: C.yellow }); }
      if (hint) text(hint.str, W / 2, wall ? gy + 26 : gy + 20, Math.min(22, W / 17), { a: clamp((hint.life - hint.t) * 3, 0, 1), max: W - 24 });
      ctx.fillStyle = grain; ctx.fillRect(0, 0, W, H);
    }
  };
}
