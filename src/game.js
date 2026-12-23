/* THE RULES. No drawing in here. It moves everything and records events ("boom", "gate"...)
   that the drawing and sound code react to. x goes right, y goes down, and the flat ground is near y = 0.
   Player 0 is on the left and shoots right. Player 1 is on the right and shoots left.
   A turn: "aim" (buy things, then shoot), "fly" (the shot is in the air), "rest" (blocks fall), then the other player. */
{
  const { clamp, pick, rng } = GAME.util, CELL = 28, COLS = 8, PAD = 62, G = 520, STEP = 8, DT = 1 / 60;
  const smooth = t => (1 - Math.cos(clamp(t, 0, 1) * Math.PI)) / 2;

  GAME.createGame = function ({ land: landId, players, seed = Math.random() * 1e9, first = 0 }) {
    const B = GAME.balance, land = GAME.lands[landId], rand = rng(seed), W = land.width, wide = COLS * CELL;
    const g = { land, landId, width: W, cell: CELL, t: 0, phase: "aim", turn: first, first, round: 0, turns: 0, wind: 0, balls: [], gates: [], events: [], players: [], winner: -1, restFor: 0, ids: 1 };
    g.emit = (type, data = {}) => g.events.push({ type, ...data });

    /* ---------- the land ---------- */
    const heightAt = u => { const s = land.shape, k = u > .5 ? (1 - u) * 2 : u * 2; let i = 1; while (i < s.length - 1 && s[i][0] < k) i++; const [a, h] = s[i - 1], [b, q] = s[i]; return h + (q - h) * smooth((k - a) / (b - a)); };
    const pads = [[PAD, PAD + wide], [W - PAD - wide, W - PAD]], padH = land.shape[0][1];
    g.ground = Array.from({ length: Math.ceil(W / STEP) + 1 }, (_, i) => {
      const x = i * STEP, near = Math.min(...pads.map(([a, b]) => x < a ? a - x : x > b ? x - b : 0)), m = Math.abs(x - W / 2), bumps = Math.sin(m * .031) * 5 + Math.sin(m * .083 + 1) * 3;
      const edge = Math.max(0, 40 - Math.min(x, W - x)); return -(near < 26 ? padH : padH + (heightAt(x / W) + bumps - padH) * smooth((near - 26) / 70)) + edge * edge * .02;
    });
    const deep = g.ground.map(y => y + 95), keep = i => pads.some(([a, b]) => i * STEP > a - 30 && i * STEP < b + 30);
    g.groundY = x => { const f = clamp(x / STEP, 0, g.ground.length - 1.001), i = Math.floor(f); return g.ground[i] + (g.ground[i + 1] - g.ground[i]) * (f - i); };
    function dig(x, y, r) { for (let i = Math.max(0, Math.floor((x - r) / STEP)); i <= Math.min(g.ground.length - 1, (x + r) / STEP); i++) { const d = i * STEP - x; if (Math.abs(d) < r && !keep(i)) { const floor = y + Math.sqrt(r * r - d * d) * .6; if (floor > g.ground[i]) g.ground[i] = Math.min(deep[i], floor); } } }
    g.waterY = land.water == null ? 1e9 : -land.water;

    /* ---------- castles ---------- */
    players.forEach((o, side) => {
      const castle = GAME.castles[o.castle], hero = GAME.heroes[o.hero], perk = { walls: 1, blast: 1, punch: 1, coins: 1, aim: 1, heal: 0, speed: 1, ...hero.perks };
      const p = { side, dir: side ? -1 : 1, name: o.name, ai: o.ai || null, hero, heroId: o.hero, castle, castleId: o.castle, perk, padX: pads[side][0], padY: -padH, coins: B.startCoins + (o.coins || 0) + (side !== first ? B.secondPlayerCoins : 0),
        tier: castle.startLauncher || 0, weapon: "stone", charge: 0, walls: 0, mine: 0, bubble: side !== first && !players.some(q => q.ai) ? B.secondPlayerBubble : 0, dizzy: 0, next: {}, shots: 0, hits: 0, damage: 0, blocks: [], lastBar: 1, trail: null, lastAim: null, bonked: 0 };
      castle.rows.forEach((line, i) => [...line].forEach((ch, c) => { if (ch === ".") return; const [kind, k] = GAME.blockKinds[ch], hp = B.blockHp * castle.hp * k * perk.walls * (o.hp || 1); p.blocks.push({ id: g.ids++, p, c, r: castle.rows.length - 1 - i, kind, hp, max: hp, burn: 0, drop: 0, shade: (c * 7 + i * 3) % 3 }); }));
      p.plan = p.blocks.map(b => ({ ...b })); p.full = p.blocks.reduce((n, b) => n + b.max, 0); g.players.push(p);
    });
    const me = () => g.players[g.turn], foe = p => g.players[1 - p.side]; g.me = me; g.foe = foe;
    g.bx = b => b.p.padX + (b.p.dir > 0 ? b.c + .5 : COLS - .5 - b.c) * CELL; g.by = b => b.p.padY - (b.r + .5) * CELL;
    const colX = (p, c) => p.padX + (p.dir > 0 ? c + .5 : COLS - .5 - c) * CELL, topOf = (p, c) => p.blocks.reduce((n, b) => b.c === c ? Math.max(n, b.r + 1) : n, 0);
    g.launcherAt = p => ({ x: colX(p, p.castle.launcher), y: p.padY - topOf(p, p.castle.launcher) * CELL - 20 });
    g.heroAt = p => ({ x: colX(p, p.castle.hero), y: p.padY - topOf(p, p.castle.hero) * CELL - 20 });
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
    function hurt(b, d, by, quiet) {
      if (b.hp <= 0) return 0; const real = Math.min(b.hp, d); b.hp -= real; b.flash = .15;
      const rival = foe(b.p); if (by !== b.p.side) { rival.damage += real; g.shotDamage += real; }
      if (b.hp <= .01) { b.hp = 0; g.emit("break", { x: g.bx(b), y: g.by(b), look: b.p.castle.look, kind: b.kind }); } else if (!quiet) g.emit("crack", { x: g.bx(b), y: g.by(b) });
      return real;
    }
    const sweep = p => { p.blocks = p.blocks.filter(b => b.hp > 0); collapse(p); };
    g.shotDamage = 0;
    g.gain = (side, n, at) => { const p = g.players[side]; n = Math.round(n * p.perk.coins); p.coins += n; g.emit("coins", { side, n, x: at?.x, y: at?.y }); };
    function mend(p, share) { for (const b of p.blocks) b.hp = Math.min(b.max, b.hp + b.max * share); }
    function rebuild(p, n) {   // put missing blocks back, lowest first
      const full = p.blocks[0] ? p.blocks[0].max / GAME.blockKinds["#"][1] : 0; let done = 0;
      for (const q of [...p.plan].sort((a, b) => a.r - b.r || Math.abs(a.c - 3.5) - Math.abs(b.c - 3.5))) {
        if (done >= n) break; if (p.blocks.some(b => b.c === q.c && b.r === q.r)) continue;
        const max = q.max * (1 + p.walls * B.build.walls.more), b = { ...q, id: g.ids++, p, hp: max, max, burn: 0, drop: 0, pop: .4 }; if (!steady(p, [...p.blocks, b])(b)) continue;
        p.blocks.push(b); done++; g.emit("built", { x: g.bx(b), y: g.by(b) });
      }
      return done;
    }

    /* ---------- the sky gates ---------- */
    function hangGates() {
      const good = ["triple", "big", "fire", "fast", "boom", "coins"], bad = ["tiny", "oops", "feather"], c = B.gateChance; g.gates = [];
      const a = g.launcherAt(g.players[0]), b = { x: g.players[1].padX + wide / 2, y: -padH - 80 };
      for (let i = 0, tries = 0; g.gates.length < B.gatesPerRound && tries < 90; tries++) {
        const th = (34 + rand() * 32) * Math.PI / 180, dx = b.x - a.x, dy = b.y - a.y, u = .32 + rand() * .36, x = a.x + dx * u, tan = Math.tan(th), k = (dy + dx * tan) / (dx * dx);   // a place on a good throwing path
        const y = a.y - (x - a.x) * tan + k * (x - a.x) ** 2; if (y > g.groundY(x) - 100 || y < -padH - 500 || g.gates.some(q => Math.hypot((q.x - x) * 1.1, q.y - y) < 165)) continue;
        const roll = rand(), all = good.filter(n => !g.gates.some(q => q.kind === n)); let kind = roll < c.good || (!i && roll < .8) ? pick(all, rand) : roll < c.good + c.mystery ? "mystery" : pick(bad, rand);
        g.gates.push({ id: g.ids++, x, y, h: 122, kind, hide: kind === "mystery" ? (rand() < B.mysteryGood ? pick(good, rand) : pick(bad, rand)) : null, used: 0 }); i++;
      }
    }

    /* ---------- throwing ---------- */
    const speedOf = (p, w) => B.launchers[p.tier].speed * GAME.weapons[w].speed * p.perk.speed;
    g.priceOf = (p, w) => GAME.weapons[w].price;
    function makeBall(p, w, angle, power) {
      const d = GAME.weapons[w], at = g.launcherAt(p), v = speedOf(p, w) * power, k = B.launchers[p.tier].hurt * heat();
      return { id: g.ids++, type: w, owner: p.side, x: at.x, y: at.y - 6, vx: Math.cos(angle) * v * p.dir, vy: -Math.sin(angle) * v, r: d.r, scale: 1, punch: d.punch * k * p.perk.punch, blast: (d.blast || 0) * p.perk.blast, power: (d.power || 0) * k * Math.sqrt(p.perk.blast),
        fall: d.fall, fire: !!d.fire, stink: !!d.stink, walks: !!d.walks, bounces: d.bounces || 0, tap: d.tap, clear: false, passed: new Set(), age: 0, dir: p.dir, hitIds: new Set() };
    }
    function push(b, dt) { b.vy += G * land.gravity * b.fall * dt; b.vx += g.wind * dt; if (land.steam && Math.abs(b.x - W / 2) < land.steam.width / 2 && b.y < g.groundY(b.x)) b.vy -= land.steam.push * dt * clamp(1 + (b.y + 700) / 700, 0, 1); }
    const inside = (p, x, y, m) => x > p.padX - m && x < p.padX + wide + m && y > p.padY - 11 * CELL - m && y < p.padY + m;
    function blockAt(p, x, y, r) { let best = null, bd = r; for (const b of p.blocks) { if (b.hp <= 0) continue; const dx = Math.max(0, Math.abs(x - g.bx(b)) - CELL / 2), dy = Math.max(0, Math.abs(y - g.by(b)) - CELL / 2), d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = b; } } return best; }

    /* Where would this shot go? Used for the aiming dots and by the computer player. */
    g.trace = function (p, w, angle, power, { seconds = 12, gates = false, dt = DT } = {}) {
      const b = makeBall(p, w, angle, power), pts = [], hitGates = []; let own = true;
      for (let t = 0; t < seconds; t += dt) {
        push(b, dt); const ox = b.x; b.x += b.vx * dt; b.y += b.vy * dt; pts.push(b.x, b.y);
        if (gates) for (const q of g.gates) if (!hitGates.includes(q) && (q.x - ox) * (q.x - b.x) <= 0 && Math.abs(q.y - b.y) < q.h / 2) { hitGates.push(q); const d = GAME.gates[q.kind]; if (d.bends) d.apply(b, g); }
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
      const main = makeBall(p, p.weapon, angle, power), shots = [main]; g.shotDamage = 0; g.tapX = plan.tapX; g.fell = false; g.trailBall = main;
      if (p.next.mega) GAME.gates.big.apply(main), main.punch *= 1.15, main.blast = Math.max(main.blast, 40), main.power += 7;
      if (p.next.broad) for (const k of [-.07, .07]) { const b = makeBall(p, p.weapon, angle + k, power); shots.push(b); } p.next = {};
      g.balls.push(...shots); g.phase = "fly"; g.emit("shoot", { side: p.side, x: main.x, y: main.y, weapon: p.weapon, tier: p.tier, power });
    };
    g.split = function (b, n, fan, share) {
      b.punch *= share; b.power *= share + .1; b.tap = b.tap === "split" ? b.tap : null;
      for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * fan; if (Math.abs(a) < .001) continue; const c = Math.cos(a), s = Math.sin(a); g.balls.push({ ...b, id: g.ids++, vx: b.vx * c - b.vy * s, vy: b.vx * s + b.vy * c, passed: new Set(b.passed), hitIds: new Set() }); }
    };
    /* Tap while it flies */
    g.tap = function () {
      if (g.phase !== "fly") return; const list = g.balls.filter(b => b.tap && !b.done && b.age > .12); if (!list.length) return;
      for (const b of list) {
        const how = b.tap; b.tap = how === "hop" && (b.hops = (b.hops || 0) + 1) < 3 ? "hop" : null; g.emit("tap", { x: b.x, y: b.y, how });
        if (how === "split") { b.type = "pebble"; b.punch = GAME.pebble.punch * (b.punch / GAME.weapons.bag.punch); b.r = GAME.pebble.r * b.scale; const base = b.punch; g.split(b, 5, .075, 1); b.punch = base; }
        if (how === "pop") land_(b, b.x, b.y); if (how === "hop") { b.vy = -330; b.walk = 0; b.vx = b.dir * Math.max(170, Math.abs(b.vx)); }
        if (how === "drop") { b.vx *= .08; b.vy = 640; b.punch *= 1.15; } if (how === "boost") { const v = Math.hypot(b.vx, b.vy), k = Math.max(1.5, 820 / v); b.vx *= k; b.vy *= k; b.fall *= .6; b.power *= 1.2; }
      }
    };

    /* ---------- hitting ---------- */
    function land_(b, x, y, soft) {   // the end of a shot, with a boom if it has one
      if (b.done) return; b.done = true; const p = g.players[b.owner];
      if (b.blast > 0) {
        g.emit("boom", { x, y, r: b.blast, fire: b.fire, stink: b.stink }); if (!b.stink) dig(x, y, b.blast * .7);
        for (const o of g.players) { for (const q of o.blocks) { const d = Math.hypot(g.bx(q) - x, g.by(q) - y) - CELL * .4; if (d < b.blast) hurt(q, b.power * (1 - .55 * Math.max(0, d) / b.blast) * (o.castle.hurt.blast || 1), b.owner); } }
        if (b.stink) { const o = foe(p), h = g.heroAt(o); if (Math.hypot(h.x - x, h.y - y) < 260) { o.dizzy = B.dizzyTurns + 1; g.emit("dizzy", { side: o.side, x: h.x, y: h.y }); } }
      } else g.emit("thud", { x, y, soft });
      if (b.fire) for (const o of g.players) for (const q of o.blocks) if (q.hp > 0 && Math.hypot(g.bx(q) - x, g.by(q) - y) < Math.max(48, b.blast)) q.burn = B.burnTurns;
      g.players.forEach(sweep); g.lastHit = { x, y };
    }
    function smash(b, q) {   // punch through blocks until the shot runs out of push
      const o = q.p, k = o.castle.hurt.punch || 1, need = q.hp, give = b.punch * k; b.hitIds.add(q.id);
      if (b.bounces > 0) {
        const real = hurt(q, give * .62, b.owner); b.bounces--; g.emit("bounce", { x: b.x, y: b.y }); if (real) sweep(o);
        const dx = b.x - g.bx(q), dy = b.y - g.by(q); if (Math.abs(dx) > Math.abs(dy)) { b.vx = Math.abs(b.vx) * Math.sign(dx || -b.dir) * .62; b.vy -= 90; } else { b.vy = -Math.abs(b.vy) * .72 * (dy > 0 ? -1 : 1); b.vx *= .85; } b.punch *= .85; return b.bounces <= 0;
      }
      if (b.blast > 0 && !b.walks || (b.walks && b.punch <= 0)) { hurt(q, give, b.owner); land_(b, b.x, b.y); return true; }
      hurt(q, give, b.owner); if (give > need) { b.punch -= need / k; b.vx *= .8; b.vy *= .8; sweep(o); return false; }
      land_(b, b.x, b.y); return true;
    }
    function stepBall(b) {
      b.age += DT; if (b.age > 14) { b.done = true; return; }
      if (b.walk > 0) return walk(b);
      push(b, DT); const v = Math.hypot(b.vx, b.vy), n = Math.ceil(v * DT / 9);
      if (b === g.trailBall) g.players[b.owner].trail.push(b.x, b.y);
      if (g.tapX != null && b.tap && (b.x - g.tapX) * b.dir > 0) { g.tapX = null; g.tap(); if (b.done) return; }
      for (let i = 0; i < n; i++) {
        const ox = b.x; b.x += b.vx * DT / n; b.y += b.vy * DT / n;
        for (const q of g.gates) if (!b.passed.has(q.id) && (q.x - ox) * (q.x - b.x) <= 0 && Math.abs(q.y - b.y) < q.h / 2 + 4) {
          b.passed.add(q.id); let d = GAME.gates[q.kind]; const was = q.kind; if (d.mystery) { q.kind = q.hide; d = GAME.gates[q.kind]; } g.emit("gate", { x: q.x, y: q.y, kind: q.kind, trap: !!d.trap, mystery: was === "mystery" }); q.used = 1; d.apply(b, g);
        }
        for (const o of g.players) {
          if (o.side === b.owner && !b.clear) { if (!inside(o, b.x, b.y, 14)) b.clear = true; else continue; }
          if (o.bubble > 0 && o.side !== b.owner && Math.hypot(b.x - o.padX - wide / 2, (b.y - o.padY + 90) * .95) < 205) { b.done = true; o.popped = true; g.emit("bubble", { x: b.x, y: b.y, side: o.side }); g.lastHit = { x: b.x, y: b.y }; return; }
          if (!inside(o, b.x, b.y, b.r + 40)) continue;
          if (o.side !== b.owner && !b.bonked) { const h = g.heroAt(o); if (Math.hypot(h.x - b.x, h.y - b.y) < b.r + 17) { b.bonked = true; if (!o.wasBonked) { o.wasBonked = true; g.emit("bonk", { side: o.side, x: h.x, y: h.y }); g.gain(b.owner, B.bonkCoins, h); } } }
          for (let k = 0; k < 6 && !b.done; k++) { const q = blockAt(o, b.x, b.y, b.r); if (!q) break; if (smash(b, q)) { if (!b.done) { b.done = true; g.emit("thud", { x: b.x, y: b.y }); g.lastHit = { x: b.x, y: b.y }; } return; } if (b.bounces) break; }
          if (b.done) return;
        }
        const gy = g.groundY(b.x);
        if (gy > g.waterY && b.y > g.waterY) { b.done = true; g.emit("splash", { x: b.x, y: g.waterY }); g.lastHit = { x: b.x, y: g.waterY }; return; }
        if (b.y > gy - b.r * .7 && b.x > -40 && b.x < W + 40) {
          const slope = (g.groundY(b.x + 6) - g.groundY(b.x - 6)) / 12;
          if (b.walks) { b.walk = 7; b.y = gy - 10; b.tap = "hop"; g.emit("moo", { x: b.x, y: b.y }); return; }
          if (b.bounces > 0) { b.bounces--; const l = Math.hypot(1, slope), nx = slope / l, ny = -1 / l, dot = b.vx * nx + b.vy * ny; b.vx = (b.vx - 1.75 * dot * nx) * .9; b.vy = (b.vy - 1.75 * dot * ny); b.y = gy - b.r; g.emit("bounce", { x: b.x, y: b.y }); return; }
          land_(b, b.x, gy, true); return;
        }
        if (b.x < -260 || b.x > W + 260 || b.y > 500) { b.done = true; g.lastHit = { x: clamp(b.x, 0, W), y: -60 }; g.emit("lost"); return; }
      }
    }
    function walk(b) {   // the cow walks the rest of the way
      b.walk -= DT; const o = g.players[1 - b.owner], next = b.x + b.dir * 105 * DT, y = g.groundY(next), climb = (g.groundY(b.x) - g.groundY(next + b.dir * 14)) / 14;
      if (y > g.waterY) { b.done = true; g.emit("splash", { x: b.x, y: g.waterY }); g.lastHit = { x: b.x, y: g.waterY }; return; }
      if (b.walk <= 0 || climb > 2.6) { land_(b, b.x, b.y); return; } b.x = next; b.y = y - 14;
      const q = blockAt(o, b.x + b.dir * 8, b.y, b.r); if (q) { hurt(q, b.punch * (o.castle.hurt.punch || 1), b.owner); land_(b, b.x + b.dir * 10, b.y - 6); }
    }

    /* ---------- the shop and super powers ---------- */
    g.select = w => { const p = me(); if (p.coins >= g.priceOf(p, w)) { p.weapon = w; return true; } return false; };
    g.offer = function (p, id) {   // what the shop shows: price, or why you can't have it
      const d = B.build[id]; let price = d.price, max = false;
      if (id === "launcher") { const n = B.launchers[p.tier + 1]; if (n) price = n.price; else max = true; }
      if (id === "walls") { max = p.walls >= d.max; price += p.walls * 20; } if (id === "mine") { max = p.mine >= d.max; price += p.mine * 10; } if (id === "bubble") max = p.bubble >= d.max;
      if (id === "fix") max = p.blocks.length >= p.plan.length && p.blocks.every(b => b.hp >= b.max - .01); return { id, ...d, price, max, ok: !max && p.coins >= price, next: id === "launcher" ? B.launchers[p.tier + 1] : null };
    };
    g.buy = function (id) {
      const p = me(), o = g.offer(p, id); if (g.phase !== "aim" || !o.ok) return false; p.coins -= o.price;
      if (id === "launcher") p.tier++; if (id === "bubble") p.bubble++; if (id === "mine") p.mine++;
      if (id === "fix") { mend(p, B.build.fix.heal); p.blocks.forEach(b => { b.burn = 0; }); rebuild(p, B.build.fix.blocks); }
      if (id === "walls") { p.walls++; const was = 1 + (p.walls - 1) * B.build.walls.more, k = (was + B.build.walls.more) / was; p.full *= k; for (const b of p.blocks) { b.hp *= k; b.max *= k; } }
      g.emit("buy", { id, side: p.side }); return true;
    };
    g.superReady = p => p.charge >= B.superTurns;
    g.super = function () {
      const p = me(); if (g.phase !== "aim" || !g.superReady(p)) return false; p.charge = 0; const id = p.hero.super.id;
      if (id === "dome") { p.bubble = Math.max(1, p.bubble); mend(p, .2); } if (id === "mega") p.next.mega = true; if (id === "purse") g.gain(p.side, 60 / p.perk.coins, g.heroAt(p)); if (id === "broad") p.next.broad = true;
      if (id === "magic") for (const q of g.gates) { q.kind = "triple"; q.hide = null; } if (id === "build") { mend(p, .35); rebuild(p, 9); p.blocks.forEach(b => { b.burn = 0; }); }
      g.emit("super", { side: p.side, id, name: p.hero.super.name, ...g.heroAt(p) }); return true;
    };

    /* ---------- turns ---------- */
    function over() { const dead = [foe(me()), me()].find(p => g.bar(p) <= 0); if (!dead) return false; g.phase = "over"; g.winner = 1 - dead.side; g.emit("over", { side: dead.side }); return true; }
    function begin() {
      const p = me(); if (g.turn === g.first) { g.round++; hangGates(); g.hung = g.gates.map(q => ({ ...q })); g.breeze = land.wind ? Math.round((rand() * 2 - 1) * land.wind / 10) * 10 : 0; if (g.round === B.heatUpRound) g.emit("heat"); } else if (!p.ai || p.ai.freshGates) g.gates = g.hung.map(q => ({ ...q }));   // fair: the second player gets the very same gates
      g.wind = (g.breeze || 0) * p.dir;   // the wind helps or hurts both players the same
      g.turns++; g.phase = "aim"; if (g.turns > 2) { p.coins += B.coinsPerTurn + p.mine * B.build.mine.more; } p.dizzy = Math.max(0, p.dizzy - 1); p.popped = p.wasBonked = false; foe(p).wasBonked = false;
      const bar = g.bar(p); p.charge = Math.min(B.superTurns, p.charge + (g.turns > 2 ? 1 : 0) + (p.lastBar - bar > .18 ? 1 : 0)); p.lastBar = bar;
      const heal = (p.castle.heal || 0) + p.perk.heal; if (heal && g.turns > 2) mend(p, heal);
      let burnt = 0; g.shotDamage = 0; for (const b of p.blocks) if (b.burn > 0) { b.burn--; burnt += hurt(b, B.burnHurt * (p.castle.hurt.fire || 1) * heat(), null, true); if (b.burn > 0 && rand() < .22) { const n = p.blocks.find(q => q.burn === 0 && Math.abs(q.c - b.c) + Math.abs(q.r - b.r) === 1); if (n) n.burn = 2; } }
      if (burnt) { g.emit("burn", { side: p.side, x: p.padX + wide / 2, y: p.padY - 100 }); sweep(p); if (over()) return; }
      if (p.coins < g.priceOf(p, p.weapon)) p.weapon = "stone"; g.emit("turn", { side: g.turn });
    }
    g.update = function (dt = DT) {
      g.t += dt; for (const p of g.players) for (const b of p.blocks) { if (b.drop > 0) { b.fallV = (b.fallV || 0) + 900 * dt; b.drop = Math.max(0, b.drop - b.fallV * dt); if (!b.drop) { b.fallV = 0; g.emit("land", { x: g.bx(b), y: g.by(b) }); } } b.flash = Math.max(0, (b.flash || 0) - dt); b.pop = Math.max(0, (b.pop || 0) - dt); }
      if (g.phase === "fly") { for (const b of [...g.balls]) if (!b.done) stepBall(b); g.balls = g.balls.filter(b => !b.done); if (!g.balls.length) { g.phase = "rest"; g.restFor = 1.15; } }
      else if (g.phase === "rest") {
        g.restFor -= dt; if (g.restFor > 0) return; const p = me(), o = foe(p); for (const q of g.players) if (q.popped) { q.bubble--; q.popped = false; }
        g.gates = g.gates.filter(q => !q.used || q.kind === "x"); if (g.shotDamage > 0) { p.hits++; g.gain(p.side, g.shotDamage * B.coinsPerHit, null); } if (over()) return; g.turn = o.side; begin();
      }
    };
    begin(); g.events.length = 0; return g;
  };

  /* ---------- the computer player ---------- */
  GAME.think = function (g, skill) {
    const p = g.me(), foe = g.foe(p), B = GAME.balance, buys = [], rnd = Math.random, my = g.bar(p), o = id => g.offer(p, id), mid = foe.padX + 4 * g.cell; let coins = p.coins;
    const buy = id => { const q = o(id); if (!q.max && coins >= q.price && !buys.includes(id)) { coins -= q.price; buys.push(id); } };
    if (rnd() < skill.shops) { if (my < .45) buy("fix"); if (g.turns < 9 && rnd() < .4) buy("mine"); if (rnd() < .55) buy("launcher"); if (my < .75 && rnd() < .3) buy("walls"); if (my < .6 && rnd() < .3) buy("bubble"); }
    const tier = p.tier; if (buys.includes("launcher")) p.tier++;
    const worth = (w, t) => {   // about how much damage would this do?
      const d = GAME.weapons[w], near = r => foe.blocks.reduce((n, b) => { const q = Math.hypot(g.bx(b) - t.x, g.by(b) - t.y) - 11; return q < r ? n + Math.min(b.hp, (d.power || 0) * (1 - .55 * Math.max(0, q) / r) * (foe.castle.hurt.blast || 1)) : n; }, 0); let v = -Math.abs(t.x - mid) / 40;
      if (t.end === "block") { v = (w === "bag" ? 50 : d.punch) * (foe.castle.hurt.punch || 1) + (d.blast ? near(d.blast * p.perk.blast) : 0) + (d.fire ? 45 * (foe.castle.hurt.fire || 1) : 0) + (d.stink ? 15 : 0) + (t.block.r < 2 ? 5 : 0) + (d.bounces ? 14 : 0); }
      else if (d.walks && t.end === "ground" && (foe.padX + 112 - t.x) * p.dir > 100 && (foe.padX + 112 - t.x) * p.dir < 480) v = 40; if (t.end === "own") v = -90;
      for (const q of t.hitGates) v = v > 0 ? v * ({ triple: 1.7, big: 1.6, boom: 1.5, fire: 1.4, fast: 1.2, coins: 1.15, mystery: 1.1 }[q.kind] || .4) : v; return v;
    };
    const can = Object.keys(GAME.weapons).filter(w => GAME.weapons[w].price <= coins && (!GAME.weapons[w].price || rnd() < skill.shops * .75)); if (!can.includes("stone")) can.push("stone");
    let best = { v: -1e9, w: "stone", a: .8, q: .8 };
    for (const w of can) for (let a = .3; a < 1.35; a += .07) for (let q = .5; q <= 1.001; q += .05) { const t = g.trace(p, w, a, q, { gates: true, dt: 1 / 34 }), v = worth(w, t) - GAME.weapons[w].price * .5 + rnd() * 3; if (v > best.v) best = { v, w, a, q, t }; }
    if (best.v < 0) for (let a = .3; a < 1.35; a += .035) for (let q = .5; q <= 1.001; q += .02) { const t = g.trace(p, best.w, a, q, { gates: true, dt: 1 / 34 }), v = worth(best.w, t); if (v > best.v) best = { v, w: best.w, a, q, t }; }
    p.tier = tier; const miss = Math.max(skill.best, skill.miss * skill.learn ** p.shots) * (p.dizzy ? 2.2 : 1) * (p.perk.aim > 1 ? .5 : 1), wob = () => (rnd() + rnd() - 1) * miss;
    const tap = GAME.weapons[best.w].tap, tapX = tap === "split" ? mid - p.dir * 330 : tap === "drop" ? mid + (rnd() - .5) * 90 : tap === "boost" ? null : null;
    return { buys, super: g.superReady(p) && rnd() < .3 + skill.shops, weapon: best.w, angle: best.a + wob(), power: GAME.util.clamp(best.q + wob(), .2, 1), tapX };
  };
}
