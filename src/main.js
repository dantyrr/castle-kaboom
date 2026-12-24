/* STARTING, STOPPING, MENUS AND CONTROLS */
{
  const $ = id => document.getElementById(id), V = GAME.view, A = GAME.audio, T = GAME.theme.words, B = GAME.balance, S = GAME.sprites, { clamp } = GAME.util;
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem("castle-kaboom." + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem("castle-kaboom." + k, JSON.stringify(v)); } catch {} } };
  const SCREENS = ["title", "pick", "map", "lands", "shop", "paused", "over"], STAR = on => `<svg viewBox="0 0 40 40" class="${on ? "on" : ""}"><path d="M20 3l5 12 12 1-9 8 3 13-11-7-11 7 3-13-9-8 12-1z"/></svg>`, three = n => `<span class="three" role="img" aria-label="${n} of 3 stars">${[0, 1, 2].map(i => STAR(i < n)).join("")}</span>`;
  let mode = "title", count = 1, picking = 0, g = null, setup = null, battle = null, then = 0, spare = 0, typed = false, drag = null, keyAim = null, robot = null, overIn = 0, shown = false, losses = 0, starter = 0, demo = null, demoIn = 0;
  let level = store.get("level", "easy"), quiet = store.get("quiet", false), stars = store.get("stars", {}), taught = store.get("taught", false), sides = store.get("sides", [{ hero: "stonewall", castle: "stone" }, { hero: "bess", castle: "tree" }]);
  if (!B.rivals[level]) level = "easy"; const open = id => !GAME.heroes[id].locked || Object.keys(B.rivals).some(d => stars[GAME.adventure.at(-1).id + "." + d]);
  sides = [0, 1].map(i => ({ hero: GAME.heroes[sides[i]?.hero] && open(sides[i].hero) ? sides[i].hero : ["stonewall", "bess"][i], castle: GAME.castles[sides[i]?.castle] ? sides[i].castle : ["stone", "tree"][i] }));
  const ui = { aim: null, shop: false, teach: false, tap: "", wait: 0, waitFull: 1 }, locked = () => ui.wait > 0;   // wait = seconds left to hand over the phone

  function show(m) { mode = m; document.body.dataset.mode = m; for (const id of SCREENS) $(id).hidden = id !== m; const play = ["play", "shop", "paused", "over"].includes(m); $("hud").hidden = !play; if (!play) $("tray").hidden = true; ui.shop = m === "shop"; if (m !== "play" && typed) $(m).querySelector(".go, .stop, .cardy")?.focus({ preventScroll: true }); }

  /* ---------- picking a hero and a castle ---------- */
  function openPick(i) {
    picking = i; const me = sides[i], sheet = $("pick").firstElementChild; if (count === 2) sheet.dataset.side = i; else delete sheet.dataset.side; $("pickTitle").textContent = (count === 2 ? T.teams[i] + ": pick" : "Pick") + " your hero";
    $("heroes").innerHTML = Object.entries(GAME.heroes).map(([id, h]) => `<button class="cardy ${me.hero === id ? "on" : ""} ${open(id) ? "" : "shut"}" data-hero="${id}" aria-pressed="${me.hero === id}"><img alt="" src="${S.picture(h.sprite)}"><b>${open(id) ? h.name : "???"}</b><small>${open(id) ? h.text : h.locked}</small></button>`).join("");
    const h = GAME.heroes[me.hero]; $("heroInfo").textContent = `Super power: ${h.super.name}. ${h.super.text}. Ready every ${B.superTurns} turns.`;
    $("castles").innerHTML = Object.entries(GAME.castles).map(([id, c]) => `<button class="cardy ${me.castle === id ? "on" : ""}" data-castle="${id}" aria-pressed="${me.castle === id}"><img alt="" src="${S.castle(id)}"><b>${c.name}</b><small>${c.text}</small></button>`).join("");
    $("picked").textContent = count === 2 && !i ? "Next: " + T.teams[1] : "Ready!"; $("picked").classList.toggle("blue", count === 2 && i === 1); if (mode !== "pick") { show("pick"); $("pick").scrollTop = 0; }
  }
  $("pick").addEventListener("click", e => { const b = e.target.closest("[data-hero], [data-castle]"); if (!b) return; const { hero, castle } = b.dataset; if (hero && !open(hero)) return; if (hero) sides[picking].hero = hero; else sides[picking].castle = castle; store.set("sides", sides); A.play("pop"); const y = $("pick").scrollTop, id = hero ? `[data-hero=${hero}]` : `[data-castle=${castle}]`; openPick(picking); $("pick").scrollTop = y; $("pick").querySelector(id).focus({ preventScroll: true }); });
  $("picked").onclick = () => { if (count === 2 && !picking) { openPick(1); $("pick").scrollTop = 0; } else if (count === 2) openLands(); else openMap(); };

  /* ---------- the adventure and the list of lands ---------- */
  function openMap() {
    A.music("camp"); $("levels").innerHTML = Object.entries(B.rivals).map(([k, d]) => `<label><input type="radio" name="level" value="${k}"${k === level ? " checked" : ""}><span><b>${d.label}</b>${d.note}</span></label>`).join("");
    const land = `<button class="stop" data-battle="any"><img alt="" src="${S.picture("bomb")}"><span><b>Surprise battle</b><small>A mystery rival in a mystery land</small></span></button>`;
    $("battles").innerHTML = GAME.adventure.map((a, i) => `<button class="stop" data-battle="${i}"><img alt="" src="${S.picture(GAME.heroes[a.hero].sprite)}"><span><b>${i + 1}. ${GAME.lands[a.land].name}</b><small>${GAME.heroes[a.hero].name}'s ${GAME.castles[a.castle].name}</small></span>${three(stars[a.id + "." + level] || 0)}</button>`).join("") + land; show("map");
  }
  $("levels").addEventListener("change", e => { level = e.target.value; losses = 0; store.set("level", level); openMap(); });
  const any = o => { const k = Object.keys(o); return k[Math.floor(Math.random() * k.length)]; };
  $("battles").addEventListener("click", e => { const b = e.target.closest("[data-battle]"); if (!b) return; const n = b.dataset.battle; fight(n === "any" ? { id: "any", land: any(GAME.lands), hero: any(GAME.heroes), castle: any(GAME.castles), hp: 1, coins: 0, says: "Surprise!" } : GAME.adventure[+n]); });
  function fight(a) { if (a !== battle) losses = 0; battle = a; const R = B.rivals[level], help = Math.min(losses, B.helpMax) * B.helpPerLoss; start({ land: a.land, first: 0, players: [{ ...sides[0], name: T.you, coins: help }, { hero: a.hero, castle: a.castle, hp: a.hp * R.hp, coins: a.coins + R.coins, name: GAME.heroes[a.hero].name, ai: R }] }, a.says, a.last ? "king" : "battle"); }
  function openLands() {
    A.music("camp"); $("landList").innerHTML = Object.entries(GAME.lands).map(([id, l]) => `<button class="stop" data-land="${id}"><canvas width="222" height="150"></canvas><span><b>${l.name}</b><small>${l.text}</small></span></button>`).join("") + `<button class="stop" data-land="any"><img alt="" src="${S.picture("bomb")}"><span><b>Surprise me</b><small>Any land at all</small></span></button>`; show("lands");
    for (const b of $("landList").querySelectorAll("canvas")) { const l = GAME.lands[b.parentElement.dataset.land], m = GAME.theme.moods[l.mood], x = b.getContext("2d"), q = GAME.createGame({ land: b.parentElement.dataset.land, players: [{ hero: "nana", castle: "stone" }, { hero: "nana", castle: "stone" }], seed: 1 }), k = 222 / q.width, base = 118, up = Math.min(1.15, 100 / (k * -Math.min(...q.ground))); x.fillStyle = m.sky; x.fillRect(0, 0, 222, 150); if (m.water) { x.fillStyle = m.water; x.fillRect(0, base, 222, 60); } x.fillStyle = m.land; x.strokeStyle = m.ink; x.lineWidth = 5; x.beginPath(); x.moveTo(-9, 200); q.ground.forEach((y, i) => x.lineTo(i * 8 * k, base + y * k * up)); x.lineTo(231, 200); x.fill(); x.stroke(); for (const p of q.players) { x.fillStyle = GAME.theme.colors.teams[p.side]; x.beginPath(); x.save(); x.translate(p.spotX * k, base + p.footY * k * up); x.rotate(p.th); x.rect(-12, -22, 24, 22); x.restore(); x.fill(); x.stroke(); } }
  }
  $("landList").addEventListener("click", e => { const b = e.target.closest("[data-land]"); if (!b) return; starter = Math.random() < .5 ? 0 : 1; duel(b.dataset.land === "any" ? any(GAME.lands) : b.dataset.land); });
  function duel(land) { battle = null; start({ land, first: starter, players: sides.map((s, i) => ({ ...s, name: T.teams[i] })) }, null, "battle"); }

  /* ---------- a battle ---------- */
  function start(o, says, song) {
    setup = { o, says, song }; A.start(); A.pause(false); A.music(song); g = GAME.createGame(o); V.reset(g, says); robot = null; drag = keyAim = null; ui.aim = null; shown = false; spare = 0; ui.teach = !taught;
    g.players.forEach((p, i) => { const h = $("h" + i); h.querySelector("img").src = S.picture(p.hero.sprite); h.querySelector("b").textContent = p.name; }); show("play"); newTurn(true);
  }
  function newTurn(first) {
    const p = g.me(); ui.aim = null; drag = keyAim = null; robot = p.ai ? { t: 0, plan: null } : null; if (!p.ai && p.weapon !== "stone" && p.coins < g.priceOf(p, p.weapon)) p.weapon = "stone";
    ui.wait = ui.waitFull = battle || p.ai ? 0 : B.passSeconds; if (!(first && setup.says) && !locked()) V.banner(p.ai ? T.thinking(p.name) : battle ? T.yourTurn : T.turn(p.name), p.side); if (!first) A.play("turn"); tray();
    if (first && !battle) { if (B.secondPlayerBubble) V.hint(T.second(p.name, g.foe(p).name), 3.4); } else if (!locked()) tips();
  }
  function tips() { const p = g.me(); if (!p.ai && p.shots === 1) V.hint(T.hintShop, 4); }
  function handOver(dt) { const was = Math.ceil(ui.wait); ui.wait = Math.max(0, ui.wait - dt); if (locked()) { if (Math.ceil(ui.wait) < was) A.play("tick"); return; } A.play("go"); V.banner(T.go, g.turn); tips(); tray(); }
  function tray() {   // what you can throw, plus the super and build buttons
    const p = g.me(), on = g.phase === "aim" && !p.ai && ["play", "shop"].includes(mode); $("tray").hidden = !on; if (!on) return; $("tray").inert = locked(); $("tray").classList.toggle("wait", locked());
    const at = $("weapons").scrollLeft; $("weapons").innerHTML = Object.entries(GAME.weapons).map(([id, w]) => `<button class="chip ${p.weapon === id ? "on" : ""} ${p.coins < w.price ? "poor" : ""}" data-weapon="${id}" aria-pressed="${p.weapon === id}"><img alt="" src="${S.picture(id)}"><b>${w.name}</b><span class="price ${w.price ? "" : "free"}">${w.price || "Free"}</span></button>`).join(""); $("weapons").scrollLeft = at;
    const ready = g.superReady(p); $("superBtn").classList.toggle("ready", ready); $("superBtn").querySelector(".fill").style.height = p.charge / B.superTurns * 100 + "%"; $("superBtn").querySelector("img").src = S.picture(p.hero.sprite); $("superBtn").querySelector("b").textContent = p.hero.super.name; $("buildBtn").querySelector("img").src = S.picture("fix");
  }
  $("weapons").addEventListener("click", e => { const b = e.target.closest("[data-weapon]"); if (!b || !g || g.phase !== "aim" || locked()) return; const w = b.dataset.weapon, d = GAME.weapons[w]; A.start(); if (g.select(w)) { A.play("pop"); V.hint(d.text); } else V.hint(d.name + " costs " + d.price + (d.price > 1 ? " coins" : " coin")); tray(); });
  $("superBtn").onclick = () => { if (!g || g.phase !== "aim" || locked()) return; const p = g.me(), n = B.superTurns - p.charge; if (!g.super()) V.hint(`${p.hero.super.name}: ready in ${n} turn${n > 1 ? "s" : ""}`); else V.hint(p.hero.super.text); tray(); };
  function openShop() {
    const p = g.me(); $("purse").innerHTML = `<b>You have ${p.coins} coins.</b> ${T.coins(B.coins)}`;
    $("offers").innerHTML = Object.keys(B.build).map(id => { const o = g.offer(p, id); return `<button class="stop" data-buy="${id}"${o.ok ? "" : " disabled"}><img alt="" src="${S.picture(id === "launcher" ? ["catapult", "cannonArm", "dragonArm", "dragonArm"][p.tier] : id)}"><span><b>${id === "launcher" && o.next ? o.next.name : o.name}</b><small>${o.text}${o.left > 0 ? `. ${o.left} left this game` : ""}</small></span>${o.max ? "<b>" + (id !== "fix" ? "Done" : o.left > 0 ? "All good" : "None left") + "</b>" : `<span class="price">${o.price}</span>`}</button>`; }).join(""); show("shop");
  }
  $("buildBtn").onclick = () => { if (g && g.phase === "aim" && !locked()) openShop(); };
  $("offers").addEventListener("click", e => { const b = e.target.closest("[data-buy]"); if (b && g.buy(b.dataset.buy)) { flush(); openShop(); tray(); } });
  $("shopDone").onclick = () => { show("play"); tray(); };
  function hud() {
    if (g.phase !== "aim") $("tray").hidden = true;
    g.players.forEach((p, i) => { const h = $("h" + i), f = Math.round(g.bar(p) * 100), key = [f, p.coins, g.turn === i && g.phase === "aim"].join(); if (h.dataset.key === key) return; h.dataset.key = key; const bar = h.querySelector("i"); bar.style.width = f + "%"; bar.classList.toggle("low", f < 35); bar.parentElement.setAttribute("aria-valuenow", f); h.querySelector(".coins").textContent = p.coins; h.classList.toggle("on", g.turn === i && g.phase === "aim"); });
    const n = Math.abs(g.wind), w = g.phase === "over" || !g.land.wind ? "" : n < 10 ? "No wind" : (g.wind < 0 ? "◀ " : "") + "Wind " + Math.ceil(n / 25) + (g.wind > 0 ? " ▶" : ""); if ($("wind").textContent !== w) $("wind").textContent = w;
  }
  function shoot(angle, power, plan) { const w = GAME.weapons[g.me().weapon]; ui.tap = !g.me().ai && w.tap ? GAME.tapWords[w.tap] : ""; g.shoot(angle, power, plan); V.hint(""); ui.aim = null; drag = keyAim = null; if (!g.players[g.turn].ai && !taught) { taught = true; ui.teach = false; store.set("taught", true); } tray(); }
  function robotTurn(dt) {   // the computer player shops, aims and shoots, slowly enough to watch
    const r = robot; r.t += dt; if (g.phase !== "aim") return; if (!r.plan) { if (r.t > (g.turns < 3 && setup.says ? 1.6 : 1)) { r.plan = GAME.think(g, g.me().ai); r.next = r.t + .3; } return; }
    if (r.t < r.next && !r.aimAt) return; const P = r.plan; if (P.buys.length) { g.buy(P.buys.shift()); r.next = r.t + .8; return; } if (P.super) { P.super = false; g.super(); r.next = r.t + 1; return; }
    if (!r.aimAt) { g.select(P.weapon); r.aimAt = r.t; } const k = clamp((r.t - r.aimAt) / 1.1, 0, 1), e = k * k * (3 - 2 * k); ui.aim = { angle: P.angle + (1 - e) * .5, power: P.power * e }; if (r.t - r.aimAt > 1.35) { robot = null; shoot(P.angle, P.power, P); }
  }
  function flush() { for (const e of g.events) { V.react(e, g); if (e.type === "turn") newTurn(); if (e.type === "over") { overIn = 3.6; A.music(null); } } g.events.length = 0; }
  function finish() {
    shown = true; const won = g.winner === 0, w = g.players[g.winner], bar = g.bar(w), n = bar >= .65 ? 3 : bar >= .3 ? 2 : 1, me = battle ? g.players[0] : w; A.play(battle && !won ? "lose" : "win");
    if (battle) { const key = battle.id + "." + level, was = open("kaboom"); losses = won ? 0 : losses + 1; if (won && battle.id !== "any" && n > (stars[key] || 0)) { stars[key] = n; store.set("stars", stars); } $("overTitle").textContent = won ? T.youWin : T.youLose; $("overNote").textContent = !won ? T.help(Math.min(losses, B.helpMax) * B.helpPerLoss) : !was && open("kaboom") ? "King Kaboom joined your heroes!" : `You beat ${GAME.heroes[battle.hero].name}!`; }
    else { $("overTitle").textContent = T.win(w.name); $("overNote").textContent = `${w.hero.name} did it! ${g.players[1 - g.winner].name} shoots first next time.`; }
    $("stars").innerHTML = battle && !won ? "" : [0, 1, 2].map(i => STAR(i < n)).join(""); $("stats").innerHTML = [[me.shots === 1 ? "shot" : "shots", me.shots], ["biggest storm", me.storm || 0], ["castle left", Math.round(g.bar(me) * 100) + "%"]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("");
    const next = battle && won && GAME.adventure[GAME.adventure.indexOf(battle) + 1]; $("again").textContent = next && battle.id !== "any" ? "Next battle" : battle && !won ? "Try again" : battle ? "Play again" : "Rematch!"; $("replay").hidden = !(next && battle.id !== "any"); $("leave").textContent = battle ? "Adventure map" : "New castles"; show("over");
  }
  const again = () => { if (battle) fight(battle); else { starter = shown ? 1 - g.winner : starter; duel(setup.o.land); } };
  $("again").onclick = () => { if (!$("replay").hidden) fight(GAME.adventure[GAME.adventure.indexOf(battle) + 1]); else again(); }; $("replay").onclick = again; $("retry").onclick = again;
  const leave = () => { g = null; A.pause(false); battle ? openMap() : openPick(0); }; for (const b of document.querySelectorAll(".quit")) b.onclick = leave;
  function pause() { if (mode !== "play") return; drag = null; if (!g.me().ai) ui.aim = null; A.pause(true); show("paused"); } function resume() { A.start(); A.pause(false); show("play"); tray(); } $("pause").onclick = pause; $("resume").onclick = resume;

  /* ---------- the title screen: two castles having a battle behind the buttons ---------- */
  function newDemo() { demo = GAME.createGame({ land: "meadow", players: [{ hero: "boom", castle: "ship", name: "" }, { hero: "stonewall", castle: "stone", name: "" }], seed: Math.random() * 1e6 }); demo.players.forEach(p => { p.coins = 0; }); V.reset(demo); demoIn = 1.2; }
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (now - then) / 1000 || 0); then = now;
    if (["title"].includes(mode)) { if (!demo) newDemo(); demoIn -= dt; demo.gates = demo.gates.filter(q => GAME.gates[q.kind].times); demo.duck = null; if (demo.phase === "aim" && demoIn < 0) { const t = GAME.think(demo, B.rivals.easy); demo.shoot(t.angle, t.power, t); demoIn = 1.6; } spare += dt; while (spare >= 1 / 60) { demo.update(1 / 60); spare -= 1 / 60; for (const e of demo.events) if (!["coins", "bonk", "burn", "pay"].includes(e.type)) V.react(e, demo); demo.events.length = 0; } if (demo.phase === "over" && (overIn += dt) > 5) { overIn = 0; newDemo(); } V.update(dt, demo, { aim: null }); V.draw(demo, { aim: null, shop: true, quiet: true }); return; }
    if (!g || ["pick", "map", "lands"].includes(mode)) return;
    if (mode !== "paused") {
      if (locked() && mode === "play" && g.phase === "aim") handOver(dt); if (robot && mode === "play") robotTurn(dt); const slow = g.phase === "over" && overIn > 3.2 ? .4 : V.slow ? .4 : 1; spare += dt * slow; while (spare >= 1 / 60) { g.update(1 / 60); spare -= 1 / 60; flush(); }
      if (keyAim && mode === "play") { const k = keyAim; k.angle = clamp(k.angle + ((k.up ? 1 : 0) - (k.down ? 1 : 0)) * dt * .7, -.3, 1.55); k.power = clamp(k.power + ((k.more ? 1 : 0) - (k.less ? 1 : 0)) * dt * .45, .15, 1); ui.aim = { angle: k.angle, power: k.power }; }
      if (g.phase === "over" && !shown && (overIn -= dt) < 0) finish(); V.update(dt * slow, g, ui); hud();
    }
    V.draw(g, ui);
  }

  /* ---------- pull back to aim, let go to shoot ---------- */
  const cv = $("game"), human = () => mode === "play" && g && g.phase === "aim" && !g.me().ai && !locked(), reach = () => clamp(Math.min(innerWidth, innerHeight) * .36, 110, 210);
  cv.addEventListener("pointerdown", e => { A.start(); if (mode !== "play" || !g) return; if (g.phase === "fly" && !g.players[g.turn].ai) { g.tap(); flush(); return; } if (!human() || drag) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; keyAim = null; try { cv.setPointerCapture(e.pointerId); } catch {} });
  cv.addEventListener("pointermove", e => {
    if (!drag || drag.id !== e.pointerId || !human()) return; const dx = drag.x - e.clientX, dy = drag.y - e.clientY, len = Math.hypot(dx, dy), d = g.me().dir; if (len < 14) { ui.aim = null; return; }
    let a = Math.atan2(-dy, dx * d); if (a < -Math.PI / 2) a += 2 * Math.PI; const power = clamp(len / reach(), 0, 1), was = ui.aim?.power || 0; ui.aim = { angle: clamp(a, -.35, 2.2), power, from: drag, to: { x: e.clientX, y: e.clientY } }; if (Math.abs(power - was) > .02) A.play("stretch", power);
  });
  cv.addEventListener("pointerup", e => { if (!drag || drag.id !== e.pointerId) return; drag = null; const a = ui.aim; if (human() && a && a.power > .12) shoot(a.angle, a.power); else ui.aim = null; });
  cv.addEventListener("pointercancel", () => { drag = null; if (g && !g.me().ai) ui.aim = null; });
  for (const n of ["contextmenu", "dragstart"]) addEventListener(n, e => e.preventDefault());

  /* keyboard: up and down turn, left and right change power, space shoots */
  const KEYS = { ArrowUp: "up", w: "up", ArrowDown: "down", s: "down", ArrowRight: "more", d: "more", ArrowLeft: "less", a: "less" };
  addEventListener("keydown", () => { typed = true; }, true); addEventListener("pointerdown", () => { typed = false; }, true);
  addEventListener("keydown", e => {
    const k = KEYS[e.key]; if (k && human()) { const L = g.me().lastAim; keyAim ??= { angle: L?.angle ?? .8, power: L?.power ?? .6 }; keyAim[k] = true; e.preventDefault(); }
    else if (e.key === " " && mode === "play" && !e.target.closest?.("button")) { e.preventDefault(); if (human() && keyAim && !e.repeat) shoot(keyAim.angle, keyAim.power); else if (g?.phase === "fly" && !g.players[g.turn].ai && !e.repeat) { g.tap(); flush(); } }
    else if ((e.key === "Escape" || e.key === "p") && !e.repeat) mode === "play" ? pause() : mode === "paused" ? resume() : mode === "shop" ? $("shopDone").click() : back();
  });
  addEventListener("keyup", e => { const k = KEYS[e.key]; if (k && keyAim) keyAim[k] = false; });
  document.addEventListener("visibilitychange", () => { if (document.hidden) { mode === "play" ? pause() : A.pause(true); } else if (mode !== "paused") A.pause(false); });

  const back = () => { if (mode === "pick" && picking && count === 2) openPick(0); else if (mode === "pick") home(); else if (mode === "map") openPick(0); else if (mode === "lands") openPick(1); };
  function home() { g = null; demo = null; overIn = 0; show("title"); A.music("camp"); }
  for (const b of document.querySelectorAll(".back")) b.onclick = back; for (const b of document.querySelectorAll("[data-players]")) b.onclick = () => { A.start(); A.music("camp"); count = +b.dataset.players; openPick(0); };
  const sound = () => { A.mute(quiet); for (const id of ["sound", "sound2"]) { $(id).textContent = quiet ? "Sound is off" : "Sound is on"; $(id).setAttribute("aria-pressed", !quiet); } }; for (const id of ["sound", "sound2"]) $(id).onclick = () => { quiet = !quiet; store.set("quiet", quiet); A.start(); sound(); };
  document.title = $("name").textContent = GAME.theme.title;
  const F = document.fonts, go = () => { V.init(cv); sound(); home(); requestAnimationFrame(frame); }; Promise.race([Promise.all([F.load('40px "Pirata One"'), F.load('700 20px "Kalam"')]), new Promise(r => setTimeout(r, 1500))]).then(go, go);
  /* Keep a copy on the device so it plays with no internet */
  if (location.protocol === "https:" || location.hostname === "localhost") navigator.serviceWorker?.register("sw.js").catch(() => {});
  GAME.app = { get g() { return g; }, get mode() { return mode; }, get ui() { return ui; }, fight, duel, start };
}
