/* THE RULES. No drawing in here. It moves everything and records events ("boom", "gate"...)
   that the drawing and sound code react to. x goes right, y goes down, and the flat ground is near y = 0.
   Player 0 is on the left and shoots right. Player 1 is on the right and shoots left.
   A turn: "aim" (buy things, then shoot), "fly" (the shot is in the air), "rest" (blocks fall), then the other player. */
{
  const { clamp, pick, rng } = GAME.util, CELL = 28, COLS = 8, PAD = 62, G = 520, STEP = 8, DT = 1 / 60, WHEELS = 30;
  const smooth = t => (1 - Math.cos(clamp(t, 0, 1) * Math.PI)) / 2;

  GAME.createGame = function ({ land: landId, players, seed = Math.random() * 1e9, first = 0 }) {
    const B = GAME.balance, land = GAME.lands[landId], rand = rng(seed), W = land.width, wide = COLS * CELL;
    const g = { land, landId, width: W, cell: CELL, t: 0, phase: "aim", turn: first, first, round: 0, turns: 0, wind: 0, balls: [], gates: [], events: [], players: [], winner: -1, restFor: 0, ids: 1 };
    g.emit = (type, data = {}) => g.events.push({ type, ...data });

    /* ---------- the land ---------- */
    const heightAt = u => { const s = land.shape, k = u > .5 ? (1 - u) * 2 : u * 2; let i = 1; while (i < s.length - 1 && s[i][0] < k) i++; const [a, h] = s[i - 1], [b, q] = s[i]; return h + (q - h) * smooth((k - a) / (b - a)); };
    /* Where each castle is parked. th = how far it leans. On the giant peak the castles cling to the steep sides. */
    const cl = land.cling, steep = cl && (cl.top - cl.foot) / (cl.to - cl.from);
    const spots = [1, -1].map(k => { const th = -k * (cl ? Math.atan(steep) : (land.lean || 0) * Math.PI / 180), x = cl ? W / 2 - k * (cl.from + cl.to) / 2 : W / 2 - k * (W / 2 - PAD - wide / 2), y = cl ? -(cl.top + cl.foot) / 2 : -land.shape[0][1]; return { th, x, y, half: wide / 2 * Math.cos(th) }; });
    const peakAt = m => m < cl.from ? cl.top + steep * cl.from / 4 * (1 - (m / cl.from) ** 4) : m < cl.to ? cl.top - steep * (m - cl.from) : cl.foot * Math.exp((cl.to - m) * steep / cl.foot);
    g.ground = Array.from({ length: Math.ceil(W / STEP) + 1 }, (_, i) => {
      const x = i * STEP, m = Math.abs(x - W / 2); if (cl) return -peakAt(m); const s = spots[x < W / 2 ? 0 : 1], near = Math.max(0, Math.abs(x - s.x) - wide / 2), pad = s.y + Math.tan(s.th) * clamp(x - s.x, -wide / 2 - 50, wide / 2 + 50), bumps = Math.sin(m * .031) * 5 + Math.sin(m * .083 + 1) * 3;
      const edge = Math.max(0, 40 - Math.min(x, W - x)); return pad - (heightAt(x / W) + bumps + pad) * smooth((near - 26) / 70) + edge * edge * .02;
    });
    const deep = g.ground.map(y => y + (cl ? 50 : 95)), keep = i => spots.some(s => Math.abs(i * STEP - s.x) < s.half + 30);
    g.groundY = x => { const f = clamp(x / STEP, 0, g.ground.length - 1.001), i = Math.floor(f); return g.ground[i] + (g.ground[i + 1] - g.ground[i]) * (f - i); };
    function dig(x, y, r) { for (let i = Math.max(0, Math.floor((x - r) / STEP)); i <= Math.min(g.ground.length - 1, (x + r) / STEP); i++) { const d = i * STEP - x; if (Math.abs(d) < r && !keep(i)) { const floor = y + Math.sqrt(r * r - d * d) * .6; if (floor > g.ground[i]) g.ground[i] = Math.min(deep[i], floor, g.ground[i] + r * 1.3); } } }
    g.waterY = land.water == null ? 1e9 : -land.water;

    /* ---------- castles ---------- */
    /* A castle has its own up and down, because it may lean. u = along its floor, v = up from its floor. */
    g.world = (p, u, v) => ({ x: p.ox + u * p.cos + v * p.sin, y: p.oy + u * p.sin - v * p.cos });
    g.local = (p, x, y) => ({ u: (x - p.ox) * p.cos + (y - p.oy) * p.sin, v: (x - p.ox) * p.sin - (y - p.oy) * p.cos });
    players.forEach((o, side) => {
      const castle = GAME.castles[o.castle], hero = GAME.heroes[o.hero], perk = { walls: 1, blast: 1, punch: 1, coins: 0, aim: 1, heal: 0, speed: 1, ...hero.perks };
      const spot = spots[side], cos = Math.cos(spot.th), sin = Math.sin(spot.th);
      const p = { side, dir: side ? -1 : 1, th: spot.th, cos, sin, ox: spot.x + sin * WHEELS, oy: spot.y - cos * WHEELS, footY: spot.y, spotX: spot.x, half: spot.half, name: o.name, ai: o.ai || null, hero, heroId: o.hero, castle, castleId: o.castle, perk, coins: B.startCoins + (o.coins || 0) + (side !== first ? B.secondPlayerCoins : 0),
        tier: castle.startLauncher || 0, weapon: "stone", charge: 0, walls: 0, mine: 0, fixes: 0, bubble: side !== first && !players.some(q => q.ai) ? B.secondPlayerBubble : 0, dizzy: 0, next: {}, shots: 0, hits: 0, damage: 0, blocks: [], lastBar: 1, trail: null, lastAim: null, bonked: 0 };
      castle.rows.forEach((line, i) => [...line].forEach((ch, c) => { if (ch === ".") return; const [kind, k] = GAME.blockKinds[ch], hp = B.blockHp * castle.hp * k * perk.walls * (o.hp || 1); p.blocks.push({ id: g.ids++, p, c, r: castle.rows.length - 1 - i, kind, hp, max: hp, burn: 0, drop: 0, lost: [], shade: (c * 7 + i * 3) % 3 }); }));
      p.plan = p.blocks.map(b => ({ ...b })); p.mid = g.world(p, 0, 90); p.full = p.blocks.reduce((n, b) => n + b.max, 0); g.players.push(p);
    });
    const me = () => g.players[g.turn], foe = p => g.players[1 - p.side]; g.me = me; g.foe = foe;
    const colU = (p, c) => (p.dir > 0 ? c + .5 - COLS / 2 : COLS / 2 - .5 - c) * CELL, bu = b => colU(b.p, b.c), bv = b => (b.r + .5) * CELL; g.bu = bu; g.bv = bv;
    g.bx = b => b.p.ox + bu(b) * b.p.cos + bv(b) * b.p.sin; g.by = b => b.p.oy + bu(b) * b.p.sin - bv(b) * b.p.cos;
    const topOf = (p, c) => p.blocks.reduce((n, b) => b.c === c ? Math.max(n, b.r + 1) : n, 0);
    g.stand = (p, who) => ({ u: colU(p, p.castle[who]), v: topOf(p, p.castle[who]) * CELL + 20 });   // on top of the castle: "launcher" or "hero"
    const at = (p, who, up = 0) => { const s = g.stand(p, who); return g.world(p, s.u, s.v + up); };
    g.launcherAt = p => at(p, "launcher"); g.heroAt = p => at(p, "hero");
    g.bar = p => clamp((p.blocks.reduce((n, b) => n + b.hp, 0) / p.full - B.crumbleAt) / (1 - B.crumbleAt), 0, 1);
    const heat = () => 1 + Math.max(0, g.round - B.heatUpRound + 1) * B.heatUpPerRound; g.heat = heat;

    /* Which blocks can hold each other up? Sideways and hanging blocks can only stick out so far. */
    function steady(p, cells) {
      const far = new Map(), key = (c, r) => c + r * 20, at = new Map(cells.map(b => [key(b.c, b.r), b])), todo = [];
      const visit = (c, r, d) => { const k = key(c, r); if (at.has(k) && d <= (p.castle.reach || 3) && d < (far.get(k) ?? 99)) { far.set(k, d); todo.push([c, r, d]); } };
      for (const b of cells) if (b.r === 0) visit(b.c, 0, 0);
      while (todo.length) { const [c, r, d] = todo.shift(); if (d > far.get(key(c, r))) continue; visit(c, r + 1, d); visit(c - 1, r, d + 1); visit(c + 1, r, d + 1); visit(c, r - 1, d + 1); }
      return b => far.has(key(b.c, b.r));
    }
    function collapse(p) {   // loose blocks fall down until they land on something
      for (let go = 0; go < 12; go++) {
        const ok = steady(p, p.blocks), loose = p.blocks.filter(b => !ok(b)).sort((a, b) => a.r - b.r); if (!loose.length) return; let moved = false;
        for (const b of loose) {
          let r = 0; for (const o of p.blocks) if (o !== b && o.c === b.c && o.r < b.r) r = Math.max(r, o.r + 1); const rows = b.r - r; if (!rows) continue;
          moved = true; b.drop += rows * CELL; b.r = r; hurt(b, rows * B.fallHurt, null, true); g.fell = true;
        }
        p.blocks = p.blocks.filter(b => b.hp > 0); if (!moved) return;
      }
    }
    /* Each block is made of 4 little pieces. They break off one by one, nearest to the hit first. */
    function chip(b, from) {
      const gone = 4 - Math.ceil(b.hp / b.max * 4 - .001); while (b.lost.length > gone) b.lost.pop(); if (b.lost.length >= gone) return; const L = from ? g.local(b.p, from.x, from.y) : { u: bu(b) + b.p.dir * 9, v: bv(b) + 9 }, u = L.u - bu(b), v = L.v - bv(b);
      [0, 1, 2, 3].filter(i => !b.lost.includes(i)).sort((i, j) => Math.hypot((i & 1 ? 7 : -7) - u, (i & 2 ? 7 : -7) - v) - Math.hypot((j & 1 ? 7 : -7) - u, (j & 2 ? 7 : -7) - v)).slice(0, gone - b.lost.length).forEach(i => b.lost.push(i));
    }
    function hurt(b, d, by, quiet, from) {
      if (b.hp <= 0) return 0; const real = Math.min(b.hp, d); b.hp -= real; b.flash = .12; if (b.hp > .01) chip(b, from);
      const rival = foe(b.p); if (by !== b.p.side) { rival.damage += real; g.shotDamage += real; }
      if (b.hp <= .01) { b.hp = 0; if (by !== b.p.side) g.broken++; g.emit("break", { x: g.bx(b), y: g.by(b), look: b.p.castle.look, kind: b.kind, d: real }); } else if (!quiet) g.emit("crack", { x: from?.x ?? g.bx(b), y: from?.y ?? g.by(b), look: b.p.castle.look, d: real });
      return real;
    }
    const sweep = p => { p.blocks = p.blocks.filter(b => b.hp > 0); collapse(p); };
    g.shotDamage = 0;
    /* Coins you win during a shot go on a list. It is paid out when the shot is over. */
    g.pay = {}; g.broken = 0; g.earn = (why, n) => { if (n > 0) g.pay[why] = (g.pay[why] || 0) + n; };
    function payday(p) {
      const c = B.coins, pay = g.pay; g.pay = {}; g.earn("turn", c.turn); g.earn("mine", p.mine * B.build.mine.more); g.earn("pockets", p.perk.coins); g.earn("blocks", Math.min(c.most, Math.floor(g.broken / c.blocks))); for (const k in pay) g.earn(k, pay[k]);
      const list = Object.entries(g.pay), total = list.reduce((n, q) => n + q[1], 0); g.pay = {}; p.coins += total; g.emit("pay", { side: p.side, list, total, broken: g.broken });
    }
    function mend(p, share) { for (const b of p.blocks) { b.hp = Math.min(b.max, b.hp + b.max * share); chip(b); } }
    function rebuild(p, n) {   // put missing blocks back, lowest first
      const full = p.blocks[0] ? p.blocks[0].max / GAME.blockKinds["#"][1] : 0; let done = 0;
      for (const q of [...p.plan].sort((a, b) => a.r - b.r || Math.abs(a.c - 3.5) - Math.abs(b.c - 3.5))) {
        if (done >= n) break; if (p.blocks.some(b => b.c === q.c && b.r === q.r)) continue;
        const max = q.max * (1 + p.walls * B.build.walls.more), b = { ...q, id: g.ids++, p, hp: max, max, burn: 0, drop: 0, lost: [], pop: .4 }; if (!steady(p, [...p.blocks, b])(b)) continue;
        p.blocks.push(b); done++; g.emit("built", { x: g.bx(b), y: g.by(b) });
      }
      return done;
    }

    /* ---------- the sky gates ---------- */
    /* The lucky duck visits a spot that both players can really hit */
    function hatch() {
      g.duck = null; if (!g.duckDay) return; const fly = (p, a, q) => g.trace(p, "stone", a, q, { dt: 1 / 40 }).pts;
      for (let n = 0; n < 14 && !g.duck; n++) {
        const pts = fly(g.players[0], .7 + rand() * .6, .7 + rand() * .28), i = 2 * Math.floor(pts.length / 2 * (.25 + rand() * .5)), x = pts[i], y = pts[i + 1];
        if (!(x > W * .28 && x < W * .72) || y > g.groundY(x) - 90 || g.gates.some(q => Math.abs(q.x - x) < 88 && Math.abs(q.y - y) < q.h / 2 + 70)) continue;
        let ok = false; for (let a = .6; a < 1.4 && !ok; a += .08) for (let q = .6; q <= 1 && !ok; q += .08) { const o = fly(g.players[1], a, q); for (let k = 0; k < o.length && !ok; k += 2) ok = Math.abs(o[k] - x) < 40 && Math.abs(o[k + 1] - y) < 24; }
        if (ok) g.duck = { x, y, hit: false };
      }
    }
    g.duckX = () => g.duck.x + Math.sin(g.t * 1.1) * 40;
    function hangGates() {
      const good = ["big", "fire", "fast", "boom", "coins"], bad = ["tiny", "oops", "feather"], c = B.gateChance; g.gates = [];
      const hang = (kind, x, y) => g.gates.push({ id: g.ids++, x, y, h: GAME.gates[kind].h || 122, kind, hide: kind === "mystery" ? (rand() < B.mysteryGood ? pick(good, rand) : pick(bad, rand)) : null, used: 0 });
      const p = me(), a = g.launcherAt(p), b = foe(p).mid, dx = Math.abs(b.x - a.x), dy = b.y - a.y;
      const arc = (u, deg) => { const tan = Math.tan(deg * Math.PI / 180), k = (dy + dx * tan) / (dx * dx); return { x: a.x + dx * u * p.dir, y: a.y - dx * u * tan + k * (dx * u) ** 2 }; };   // a place on a good throwing path
      /* The glass panels: one above the other, somewhere near the middle. The bigger the number, the smaller the panel */
      const set = B.panels[Math.min(g.round, B.panels.length) - 1];
      if (land.stack) {   // over a peak: pile them up from the lowest spot. With a valley, the biggest number hides down in it
        const list = GAME.util.shuffle([...set], rand); if (land.valley) list.sort((a, b) => (b === set.at(-1)) - (a === set.at(-1)));
        const low = list.length < 3 && rand() < .5 ? land.stack.length - 1 : list.length - 1; let floor = 0;
        list.forEach((kind, i) => { const h = GAME.gates[kind].h, y = i ? floor - h / 2 - 8 : -land.stack[low] + (rand() - .5) * 24, side = !land.valley ? 90 : i ? 60 : land.valley; hang(kind, W / 2 + (rand() * 2 - 1) * side, y); floor = y - h / 2; });
      }
      else { const u = .5 + (rand() - .5) * .16, kinds = GAME.util.shuffle([...set], rand); let floor = 1e9; kinds.forEach((kind, i) => { const q = arc(u, [40, 52, 62][i + (kinds.length < 3 ? rand() < .5 : 0)] + (rand() - .5) * 5), h = GAME.gates[kind].h; q.y = Math.min(q.y, g.groundY(q.x) - 45 - h / 2, floor - h / 2 - 8); hang(kind, q.x, q.y); floor = q.y - h / 2; }); }
      const top = land.stack ? -land.stack[0] - 150 : spots[0].y - 520;
      for (let tries = 0, n = 0; n < B.gatesPerTurn && tries < 90; tries++) {
        const { x, y } = arc(.26 + rand() * .48, 34 + rand() * 32); if (y > g.groundY(x) - 100 || y < top || g.gates.some(q => Math.hypot((q.x - x) * 1.3, q.y - y) < 150 || (Math.abs(q.x - x) < W * .13 && Math.abs(q.y - y) < W * .065))) continue;
        const roll = rand(), all = good.filter(k => !g.gates.some(q => q.kind === k)); hang(roll < c.good ? pick(all, rand) : roll < c.good + c.mystery ? "mystery" : pick(bad, rand), x, y); n++;
      }
    }

    /* ---------- throwing ---------- */
    const speedOf = (p, w) => B.launchers[p.tier].speed * GAME.weapons[w].speed * p.perk.speed;
    g.priceOf = (p, w) => GAME.weapons[w].price;
    function makeBall(p, w, angle, power) {
      const d = GAME.weapons[w], from = at(p, "launcher", 6), v = speedOf(p, w) * power, k = B.launchers[p.tier].hurt * heat();
      return { id: g.ids++, type: w, owner: p.side, x: from.x, y: from.y, vx: Math.cos(angle) * v * p.dir, vy: -Math.sin(angle) * v, r: d.r, scale: 1, punch: d.punch * k * p.perk.punch, blast: (d.blast || 0) * p.perk.blast, power: (d.power || 0) * k * Math.sqrt(p.perk.blast),
        fall: d.fall, fire: !!d.fire, stink: !!d.stink, walks: !!d.walks, bounces: d.bounces || 0, tap: d.tap, clear: false, passed: new Set(), age: 0, dir: p.dir, hitIds: new Set(), share: 1, room: B.mostShots, wait: 0 };
    }
    /* One shot becomes n smaller ones. worth = how much stronger they are all together. */
    function shrink(b, n, worth) { const k = worth / n; b.share *= k; b.punch *= k; b.room = Math.max(1, Math.floor(b.room / n)); if (b.blast > 0) { const r = Math.max(15, b.blast * Math.sqrt(k)); b.power *= k * (b.blast / r) ** 2; b.blast = r; } }
    g.arm = (b, r, power) => { const q = Math.max(15, r * Math.sqrt(b.share)); b.blast = Math.max(b.blast, q); b.power += power * b.share * (r / b.blast) ** 2; };   // makes a shot explode
    g.multiply = function (b, n, worth, fan = Math.min(.17, .05 + n * .004), hold = .3) {
      n = Math.min(n, b.room); if (n < 2) { b.punch *= worth; return; } shrink(b, n, worth); const small = Math.max(.5, n ** -.16); b.scale *= small; b.r = Math.max(4, b.r * small);
      for (let i = 1; i < n; i++) { const a = ((i * .618) % 1 - .5) * 2 * fan, v = 1 + (i / n - .5) * .26, c = Math.cos(a) * v, s = Math.sin(a) * v; g.balls.push({ ...b, id: g.ids++, vx: b.vx * c - b.vy * s, vy: b.vx * s + b.vy * c, passed: new Set(b.passed), hitIds: new Set(), wait: i / n * hold, main: false }); }
    };
    function push(b, dt) { b.vy += G * land.gravity * b.fall * dt; b.vx += g.wind * dt; if (land.steam && Math.abs(b.x - W / 2) < land.steam.width / 2 && b.y < g.groundY(b.x)) b.vy -= land.steam.push * dt * clamp(1 + (b.y + 700) / 700, 0, 1); }
    const inside = (p, x, y, m) => { const L = g.local(p, x, y); return Math.abs(L.u) < wide / 2 + m && L.v > -WHEELS - m && L.v < 11 * CELL + m; };
    const gap = (a, half) => Math.max(0, Math.abs(a) - half);
    function blockAt(p, x, y, r) {   // the block that a ball touches here. A hit on the wagon counts for the block above it
      const L = g.local(p, x, y); let best = null, bd = r;
      for (const b of p.blocks) {
        if (b.hp <= 0) continue; const du = L.u - bu(b), dv = L.v - bv(b); let d = Math.hypot(gap(du, CELL / 2), gap(dv, CELL / 2)); if (d >= bd) continue;
        if (b.lost.length) { d = 99; for (let i = 0; i < 4; i++) if (!b.lost.includes(i)) d = Math.min(d, Math.hypot(gap(du - (i & 1 ? 7 : -7), 7), gap(dv - (i & 2 ? 7 : -7), 7))); if (d >= bd) continue; }
        bd = d; best = b;
      }
      if (!best && L.v < 0 && L.v > -16 - r && Math.abs(L.u) < wide / 2) { let far = 60; for (const b of p.blocks) { const d = Math.abs(bu(b) - L.u) + bv(b); if (b.hp > 0 && d < far) { far = d; best = b; } } }
      return best;
    }

    /* Where would this shot go? Used for the aiming dots and by the computer player. */
    g.trace = function (p, w, angle, power, { seconds = 12, gates = false, dt = DT } = {}) {
      const b = makeBall(p, w, angle, power), pts = [], hitGates = []; let own = true;
      for (let t = 0; t < seconds; t += dt) {
        push(b, dt); const ox = b.x; b.x += b.vx * dt; b.y += b.vy * dt; pts.push(b.x, b.y);
        if (gates) for (const q of g.gates) if (!hitGates.includes(q) && (q.x - ox) * (q.x - b.x) <= 0 && Math.abs(q.y - b.y) < q.h / 2) { hitGates.push(q); const d = GAME.gates[q.kind]; if (d.bends) d.apply(b, g); } if (b.floats) return { pts, end: "out", x: b.x, y: b.y, hitGates };
        const o = foe(p); if (own && !inside(p, b.x, b.y, 14)) own = false;
        if (inside(o, b.x, b.y, b.r)) { const k = blockAt(o, b.x, b.y, b.r); if (k) return { pts, end: "block", block: k, x: b.x, y: b.y, vx: b.vx, vy: b.vy, hitGates }; }
        if (!own && inside(p, b.x, b.y, b.r) && blockAt(p, b.x, b.y, b.r)) return { pts, end: "own", x: b.x, y: b.y, hitGates };
        if (b.y > g.waterY && g.groundY(b.x) > g.waterY) return { pts, end: "water", x: b.x, y: b.y, hitGates };
        if (b.y > g.groundY(b.x) - b.r * .5 && t > .1) return { pts, end: "ground", x: b.x, y: b.y, hitGates }; if (b.x < -260 || b.x > W + 260) break;
      }
      return { pts, end: "out", x: b.x, y: b.y, hitGates };
    };
    g.aimSeconds = p => p.dizzy > 0 ? 0 : B.aimSeconds * p.perk.aim;
    g.shoot = function (angle, power, plan = {}) {
      const p = me(); if (g.phase !== "aim") return; power = clamp(power, .12, 1); if (p.coins < g.priceOf(p, p.weapon)) p.weapon = "stone"; p.coins -= g.priceOf(p, p.weapon); p.shots++; p.lastAim = { angle, power }; p.trail = [];
      const d = GAME.weapons[p.weapon], shots = [], volley = d.burst || 1, main = makeBall(p, p.weapon, angle, power); g.shotDamage = 0; g.broken = 0; g.pay = {}; g.storm = 0; g.tapX = plan.tapX; g.fell = false; g.trailBall = main;
      for (const fan of p.next.broad ? [0, -.07, .07] : [0]) for (let i = 0; i < volley; i++) {   // most weapons fire a quick stream
        const b = !i && !fan ? main : makeBall(p, p.weapon, angle + fan + (i ? (rand() - .5) * .012 : 0), power); shrink(b, volley, 1); if (p.next.broad) b.room = Math.max(1, Math.floor(b.room / 3)); b.wait = i * B.streamGap; b.fresh = i > 0;
        if (p.next.mega) { GAME.gates.big.apply(b, g); b.punch *= 1.15; g.arm(b, 44, 8); } shots.push(b);
      } p.next = {};
      g.balls.push(...shots); g.phase = "fly"; g.emit("shoot", { side: p.side, x: main.x, y: main.y, weapon: p.weapon, tier: p.tier, power });
    };
    /* Tap while it flies */
    g.tap = function () {
      if (g.phase !== "fly") return; const list = g.balls.filter(b => b.tap && !b.done && !(b.wait > 0) && b.age > .12); if (!list.length) return;
      for (const b of list) {
        const how = b.tap; b.tap = how === "hop" && (b.hops = (b.hops || 0) + 1) < 3 ? "hop" : null; g.emit("tap", { x: b.x, y: b.y, how });
        if (how === "split") g.multiply(b, 3, 1.5, .07, 0);
        if (how === "pop") land_(b, b.x, b.y); if (how === "hop") { b.vy = -330; b.walk = 0; b.vx = b.dir * Math.max(170, Math.abs(b.vx)); }
        if (how === "drop") { b.vx *= .08; b.vy = 640; b.punch *= 1.15; } if (how === "boost") { const v = Math.hypot(b.vx, b.vy), k = Math.max(1.5, 820 / v); b.vx *= k; b.vy *= k; b.fall *= .6; b.power *= 1.2; }
      }
    };

    /* ---------- hitting ---------- */
    function land_(b, x, y, soft) {   // the end of a shot, with a boom if it has one
      if (b.done) return; b.done = true; const p = g.players[b.owner];
      if (b.blast > 0) {
        g.emit("boom", { x, y, small: b.blast < 30, r: b.blast, fire: b.fire, stink: b.stink }); if (!b.stink) dig(x, y, b.blast * .7);
        for (const o of g.players) { for (const q of o.blocks) { const d = Math.hypot(g.bx(q) - x, g.by(q) - y) - CELL * .4; if (d < b.blast) hurt(q, b.power * (1 - .55 * Math.max(0, d) / b.blast) * (o.castle.hurt.blast || 1), b.owner, false, { x, y }); } }
        if (b.stink) { const o = foe(p), h = g.heroAt(o); if (Math.hypot(h.x - x, h.y - y) < 260) { o.dizzy = B.dizzyTurns + 1; g.emit("dizzy", { side: o.side, x: h.x, y: h.y }); } }
      } else { if (soft) dig(x, y, Math.max(9, b.r * 1.3)); g.emit("thud", { x, y, soft }); }
      if (b.fire && rand() < b.share * 3) for (const o of g.players) for (const q of o.blocks) if (q.hp > 0 && Math.hypot(g.bx(q) - x, g.by(q) - y) < Math.max(24, 48 * Math.min(1, Math.sqrt(b.share)), b.blast)) q.burn = B.burnTurns;
      g.players.forEach(sweep); g.lastHit = { x, y };
    }
    function smash(b, q) {   // punch through blocks until the shot runs out of push
      const o = q.p, k = o.castle.hurt.punch || 1, need = q.hp, give = b.punch * k; b.hitIds.add(q.id);
      if (b.bounces > 0) {
        const real = hurt(q, give * .62, b.owner, false, b); b.bounces--; g.emit("bounce", { x: b.x, y: b.y }); if (real) sweep(o);
        const L = g.local(o, b.x, b.y), du = L.u - bu(q), dv = L.v - bv(q); let u = b.vx * o.cos + b.vy * o.sin, v = b.vx * o.sin - b.vy * o.cos;
        if (Math.abs(du) > Math.abs(dv)) { u = Math.abs(u) * Math.sign(du || -b.dir) * .62; v += 90; } else { v = Math.abs(v) * .72 * Math.sign(dv || 1); u *= .85; } b.vx = u * o.cos + v * o.sin; b.vy = u * o.sin - v * o.cos; b.punch *= .85; return b.bounces <= 0;
      }
      if (b.blast > 0 && !b.walks || (b.walks && b.punch <= 0)) { hurt(q, give, b.owner, false, b); land_(b, b.x, b.y); return true; }
      hurt(q, give, b.owner, false, b); if (give > need) { b.punch -= need / k; b.vx *= .8; b.vy *= .8; sweep(o); return false; }
      land_(b, b.x, b.y); return true;
    }
    function drift(b) {   // hanging from a balloon: up, up and away. Nothing stops it and it hits nothing
      b.tap = null; b.floatFor = (b.floatFor ?? 2.3 + rand() * .9) - DT; b.vx += (Math.sin(b.age * 2.4 + b.id) * 45 - b.vx) * DT * 3.5; b.vy += (-230 - b.vy) * DT * 2.6; b.x += b.vx * DT; b.y += b.vy * DT; if (b.floatFor <= 0) { b.done = true; g.lastHit = { x: b.x, y: b.y }; }
    }
    function stepBall(b) {
      if (b.wait > 0) { b.wait -= DT; if (b.wait <= 0 && b.fresh) { b.fresh = false; g.emit("again", { x: b.x, y: b.y }); } return; }
      b.age += DT; if (b.age > 14) { b.done = true; return; }
      if (b.floats) return drift(b); if (b.walk > 0) return walk(b);
      push(b, DT); const v = Math.hypot(b.vx, b.vy), n = Math.ceil(v * DT / 9);
      if (b === g.trailBall) g.players[b.owner].trail.push(b.x, b.y);
      if (g.tapX != null && b.tap && (b.x - g.tapX) * b.dir > 0) { g.tapX = null; g.tap(); if (b.done) return; }
      for (let i = 0; i < n; i++) {
        const ox = b.x; b.x += b.vx * DT / n; b.y += b.vy * DT / n;
        for (const q of g.gates) if (!b.passed.has(q.id) && (q.x - ox) * (q.x - b.x) <= 0 && Math.abs(q.y - b.y) < q.h / 2 + 4) {
          b.passed.add(q.id); let d = GAME.gates[q.kind]; const was = q.kind; if (d.mystery) { q.kind = q.hide; d = GAME.gates[q.kind]; } if (!q.used) g.emit("gate", { x: q.x, y: q.y, kind: q.kind, trap: !!d.trap, mystery: was === "mystery" }); else g.emit("more", { x: b.x, y: b.y, kind: q.kind }); if (!q.used || !d.once) d.apply(b, g); q.used = 1; q.pulse = .18;
        }
        const k = g.duck; if (k && !k.hit && Math.hypot(b.x - g.duckX(), b.y - k.y) < b.r + 22) { k.hit = true; g.earn("duck", B.coins.duck); g.emit("duck", { x: b.x, y: k.y }); }
        for (const o of g.players) {
          if (o.side === b.owner && !b.clear) { if (!inside(o, b.x, b.y, 14)) b.clear = true; else continue; }
          if (o.bubble > 0 && o.side !== b.owner && Math.hypot(b.x - o.mid.x, b.y - o.mid.y) < 205) { b.done = true; o.popped = true; g.emit("bubble", { x: b.x, y: b.y, side: o.side }); g.lastHit = { x: b.x, y: b.y }; return; }
          if (!inside(o, b.x, b.y, b.r + 40)) continue;
          if (o.side !== b.owner && !b.bonked) { const h = g.heroAt(o); if (Math.hypot(h.x - b.x, h.y - b.y) < b.r + 17) { b.bonked = true; if (!o.wasBonked) { o.wasBonked = true; g.emit("bonk", { side: o.side, x: h.x, y: h.y }); g.earn("bonk", B.coins.bonk); } } }
          for (let k = 0; k < 6 && !b.done; k++) { const q = blockAt(o, b.x, b.y, b.r); if (!q) break; if (smash(b, q)) { if (!b.done) { b.done = true; g.emit("thud", { x: b.x, y: b.y }); g.lastHit = { x: b.x, y: b.y }; } return; } if (b.bounces) break; }
          if (b.done) return;
        }
        const gy = g.groundY(b.x);
        if (gy > g.waterY && b.y > g.waterY) { b.done = true; g.emit("splash", { x: b.x, y: g.waterY }); g.lastHit = { x: b.x, y: g.waterY }; return; }
        if (b.y > gy - b.r * .7 && b.x > -40 && b.x < W + 40) {
          const slope = (g.groundY(b.x + 6) - g.groundY(b.x - 6)) / 12;
          if (b.walks) { b.walk = 7; b.y = gy - 10; b.tap = "hop"; g.emit("moo", { x: b.x, y: b.y }); return; }
          if (b.bounces > 0) { b.bounces--; const l = Math.hypot(1, slope), nx = slope / l, ny = -1 / l, dot = b.vx * nx + b.vy * ny; b.vx = (b.vx - 1.75 * dot * nx) * .9; b.vy = (b.vy - 1.75 * dot * ny); b.y = gy - b.r; g.emit("bounce", { x: b.x, y: b.y }); return; }
          land_(b, b.x, b.y > gy + 22 ? b.y : gy, true); return;
        }
        if (b.x < -260 || b.x > W + 260 || b.y > 500) { b.done = true; g.lastHit = { x: clamp(b.x, 0, W), y: -60 }; g.emit("lost"); return; }
      }
    }
    function walk(b) {   // the cow walks the rest of the way
      b.walk -= DT; const o = g.players[1 - b.owner], next = b.x + b.dir * 105 * DT, y = g.groundY(next), climb = (g.groundY(b.x) - g.groundY(next + b.dir * 14)) / 14;
      if (y > g.waterY) { b.done = true; g.emit("splash", { x: b.x, y: g.waterY }); g.lastHit = { x: b.x, y: g.waterY }; return; }
      if (b.walk <= 0 || climb > 2.6) { land_(b, b.x, b.y); return; } b.x = next; b.y = y - 14;
      const q = blockAt(o, b.x + b.dir * 8, b.y - 12, b.r); if (q) { hurt(q, b.punch * (o.castle.hurt.punch || 1), b.owner, false, b); land_(b, b.x + b.dir * 10, b.y - 14); }
    }

    /* ---------- the shop and super powers ---------- */
    g.select = w => { const p = me(); if (p.coins >= g.priceOf(p, w)) { p.weapon = w; return true; } return false; };
    g.offer = function (p, id) {   // what the shop shows: price, or why you can't have it
      const d = B.build[id]; let price = d.price, max = false;
      if (id === "launcher") { const n = B.launchers[p.tier + 1]; if (n) price = n.price; else max = true; }
      if (id === "walls") { max = p.walls >= d.max; price += p.walls * d.step; } if (id === "mine") { max = p.mine >= d.max; price += p.mine * d.step; } if (id === "bubble") max = p.bubble >= d.max;
      const left = id === "fix" ? d.max - p.fixes : null; if (id === "fix") max = left <= 0 || (p.blocks.length >= p.plan.length && p.blocks.every(b => b.hp >= b.max - .01)); return { left, id, ...d, price, max, ok: !max && p.coins >= price, next: id === "launcher" ? B.launchers[p.tier + 1] : null };
    };
    g.buy = function (id) {
      const p = me(), o = g.offer(p, id); if (g.phase !== "aim" || !o.ok) return false; p.coins -= o.price;
      if (id === "launcher") p.tier++; if (id === "bubble") p.bubble++; if (id === "mine") p.mine++;
      if (id === "fix") { p.fixes++; mend(p, B.build.fix.heal); p.blocks.forEach(b => { b.burn = 0; }); rebuild(p, B.build.fix.blocks); }
      if (id === "walls") { p.walls++; const was = 1 + (p.walls - 1) * B.build.walls.more, k = (was + B.build.walls.more) / was; p.full *= k; for (const b of p.blocks) { b.hp *= k; b.max *= k; } }
      g.emit("buy", { id, side: p.side }); return true;
    };
    g.superReady = p => p.charge >= B.superTurns;
    g.super = function () {
      const p = me(); if (g.phase !== "aim" || !g.superReady(p)) return false; p.charge = 0; const id = p.hero.super.id;
      if (id === "dome") { p.bubble = Math.max(1, p.bubble); mend(p, .2); } if (id === "mega") p.next.mega = true; if (id === "purse") { p.coins += 7; g.emit("coins", { side: p.side, n: 7, ...g.heroAt(p) }); } if (id === "broad") p.next.broad = true;
      if (id === "magic") for (const q of g.gates) { q.kind = "x20"; q.h = GAME.gates.x20.h; q.hide = null; } if (id === "build") { mend(p, .35); rebuild(p, 9); p.blocks.forEach(b => { b.burn = 0; }); }
      g.emit("super", { side: p.side, id, name: p.hero.super.name, ...g.heroAt(p) }); return true;
    };

    /* ---------- turns ---------- */
    function over() { const dead = [foe(me()), me()].find(p => g.bar(p) <= 0); if (!dead) return false; g.phase = "over"; g.winner = 1 - dead.side; g.emit("over", { side: dead.side }); return true; }
    function begin() {
      const p = me(); if (g.turn === g.first) { g.round++; g.duckDay = g.round > 1 && rand() < B.duckChance; g.breeze = land.wind ? Math.round((rand() * 2 - 1) * land.wind / 10) * 10 : 0; if (g.round === B.heatUpRound) g.emit("heat"); }
      const old = g.gates.map(q => ({ x: q.x, y: q.y })); hangGates(); hatch(); g.emit("swap", { old });   // new gates every turn. Both players get the same number panels and duck visits in a round, but in new places
      g.wind = (g.breeze || 0) * p.dir;   // the wind helps or hurts both players the same
      g.turns++; g.phase = "aim"; p.dizzy = Math.max(0, p.dizzy - 1); p.popped = p.wasBonked = false; foe(p).wasBonked = false;
      const bar = g.bar(p); p.charge = Math.min(B.superTurns, p.charge + (g.turns > 2 ? 1 : 0) + (p.lastBar - bar > .18 ? 1 : 0)); p.lastBar = bar;
      const heal = (p.castle.heal || 0) + p.perk.heal; if (heal && g.turns > 2) mend(p, heal);
      let burnt = 0; g.shotDamage = 0; for (const b of p.blocks) if (b.burn > 0) { b.burn--; burnt += hurt(b, B.burnHurt * (p.castle.hurt.fire || 1) * heat(), null, true); if (b.burn > 0 && rand() < .22) { const n = p.blocks.find(q => q.burn === 0 && Math.abs(q.c - b.c) + Math.abs(q.r - b.r) === 1); if (n) n.burn = 2; } }
      if (burnt) { g.emit("burn", { side: p.side, x: p.mid.x, y: p.mid.y }); sweep(p); if (over()) return; }
      if (p.coins < g.priceOf(p, p.weapon)) p.weapon = "stone"; g.emit("turn", { side: g.turn });
    }
    g.update = function (dt = DT) {
      g.t += dt; for (const p of g.players) for (const b of p.blocks) { if (b.drop > 0) { b.fallV = (b.fallV || 0) + 900 * dt; b.drop = Math.max(0, b.drop - b.fallV * dt); if (!b.drop) { b.fallV = 0; g.emit("land", { x: g.bx(b), y: g.by(b) }); } } b.flash = Math.max(0, (b.flash || 0) - dt); b.pop = Math.max(0, (b.pop || 0) - dt); }
      if (g.phase === "fly") { for (const b of [...g.balls]) if (!b.done) stepBall(b); g.storm = Math.max(g.storm, g.balls.length); g.balls = g.balls.filter(b => !b.done); if (!g.balls.length) { g.phase = "rest"; g.restFor = 1.15; } }
      else if (g.phase === "rest") {
        g.restFor -= dt; if (g.restFor > 0) return; const p = me(), o = foe(p); for (const q of g.players) if (q.popped) { q.bubble--; q.popped = false; }
        g.gates = g.gates.filter(q => !q.used || q.kind === "x"); if (g.shotDamage > 0) p.hits++; p.storm = Math.max(p.storm || 0, g.storm); if (over()) return; payday(p); g.turn = o.side; begin();
      }
    };
    begin(); g.events.length = 0; return g;
  };

  /* ---------- the computer player ---------- */
  GAME.think = function (g, skill) {
    const p = g.me(), foe = g.foe(p), B = GAME.balance, buys = [], rnd = Math.random, my = g.bar(p), o = id => g.offer(p, id), mid = foe.mid.x; let coins = p.coins;
    const buy = id => { const q = o(id); if (!q.max && coins >= q.price && !buys.includes(id)) { coins -= q.price; buys.push(id); } };
    if (rnd() < skill.shops) { if (my < .45) buy("fix"); if (g.turns < 9 && rnd() < .4) buy("mine"); if (rnd() < .55) buy("launcher"); if (my < .75 && rnd() < .3) buy("walls"); if (my < .6 && rnd() < .3) buy("bubble"); }
    const tier = p.tier; if (buys.includes("launcher")) p.tier++;
    const worth = (w, t) => {   // about how much damage would this do?
      const d = GAME.weapons[w], near = r => foe.blocks.reduce((n, b) => { const q = Math.hypot(g.bx(b) - t.x, g.by(b) - t.y) - 11; return q < r ? n + Math.min(b.hp, (d.power || 0) * (1 - .55 * Math.max(0, q) / r) * (foe.castle.hurt.blast || 1)) : n; }, 0); let v = -Math.abs(t.x - mid) / 40;
      if (t.end === "block") { v = d.punch * (d.tap === "split" ? 1.5 : 1) * (foe.castle.hurt.punch || 1) + (d.blast ? near(d.blast * p.perk.blast) : 0) + (d.fire ? 45 * (foe.castle.hurt.fire || 1) : 0) + (d.stink ? 15 : 0) + (t.block.r < 2 ? 5 : 0) + (d.bounces ? 14 : 0); }
      else if (d.walks && t.end === "ground" && (mid - t.x) * p.dir > 100 && (mid - t.x) * p.dir < 480) v = 40; if (t.end === "own") v = -90;
      for (const q of t.hitGates) v = v > 0 ? v * (GAME.gates[q.kind].worth || { big: 1.6, boom: 1.5, fire: 1.4, fast: 1.2, coins: 1.15, mystery: 1.1 }[q.kind] || .4) : v; return v;
    };
    const can = Object.keys(GAME.weapons).filter(w => GAME.weapons[w].price <= coins && (!GAME.weapons[w].price || rnd() < skill.shops * .75)); if (!can.includes("stone")) can.push("stone");
    let best = { v: -1e9, w: "stone", a: .8, q: .8 };
    for (const w of can) for (let a = .3; a < 1.35; a += .07) for (let q = .5; q <= 1.001; q += .05) { const t = g.trace(p, w, a, q, { gates: true, dt: 1 / 34 }), v = worth(w, t) - GAME.weapons[w].price * 4 + rnd() * 3; if (v > best.v) best = { v, w, a, q, t }; }
    if (best.v < 0) for (let a = .3; a < 1.35; a += .035) for (let q = .5; q <= 1.001; q += .02) { const t = g.trace(p, best.w, a, q, { gates: true, dt: 1 / 34 }), v = worth(best.w, t); if (v > best.v) best = { v, w: best.w, a, q, t }; }
    p.tier = tier; const miss = Math.max(skill.best, skill.miss * skill.learn ** p.shots) * (p.dizzy ? 2.2 : 1) * (p.perk.aim > 1 ? .5 : 1), wob = () => (rnd() + rnd() - 1) * miss;
    const tap = GAME.weapons[best.w].tap, tapX = tap === "split" ? mid - p.dir * 330 : tap === "drop" ? mid + (rnd() - .5) * 90 : tap === "boost" ? null : null;
    return { buys, super: g.superReady(p) && rnd() < .3 + skill.shops, weapon: best.w, angle: best.a + wob(), power: GAME.util.clamp(best.q + wob(), .2, 1), tapX };
  };
}
