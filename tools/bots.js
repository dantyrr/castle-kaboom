/* Robot players that test if battles are fair.
   node tools/bots.js castles|heroes|lands|adventure|coins [games] [one of them] */
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."); global.window = global;
for (const f of ["config/balance.js", "src/util.js", "data/weapons.js", "data/gates.js", "data/heroes.js", "data/castles.js", "data/lands.js", "data/adventure.js", "src/game.js"]) vm.runInThisContext(fs.readFileSync(path.join(root, f), "utf8"), f);
/* A kid: aims about right, gets better slowly, spends coins now and then */
const kid = { miss: .085, learn: .88, best: .045, shops: .5 }, parent = { miss: .05, learn: .8, best: .02, shops: .8 };
function play(o, skills) {
  const g = GAME.createGame(o); let n = 0;
  while (g.phase !== "over" && g.turns < 80 && n++ < 90000) {
    if (g.phase === "aim") { const s = skills[g.turn], t = GAME.think(g, s); t.buys.forEach(g.buy); if (t.super) g.super(); g.select(t.weapon); if (s.log) s.log(t); g.shoot(t.angle, t.power, t); }
    g.update(1 / 60); for (const e of g.events) if (s_(skills)) skills.count[e.type] = (skills.count[e.type] || 0) + 1; g.events.length = 0; for (const p of g.players) for (const b of p.blocks) if (!isFinite(b.hp)) throw Error("bad hp");
  }
  return g;
}
const s_ = s => s.count; module.exports = { play, kid, parent };
if (require.main === module) {
  const what = process.argv[2] || "adventure", N = +process.argv[3] || 40, pc = (a, b) => Math.round(a / b * 100) + "%", only = process.argv[4], any = o => Object.keys(o)[Math.floor(Math.random() * Object.keys(o).length)], names = Object.keys(GAME.heroes).filter(h => !GAME.heroes[h].locked);
  const duel = (o, skills, i) => play({ land: "meadow", first: i % 2, seed: i * 77 + 5, ...o }, skills);
  if (what === "castles" || what === "heroes") for (const id of what === "castles" ? Object.keys(GAME.castles) : names) if (!only || id === only) {
    let w = 0, turns = 0; for (let i = 0; i < N; i++) { const mine = what === "castles" ? { castle: id, hero: names[i % 6] } : { castle: any(GAME.castles), hero: id }, other = { castle: any(GAME.castles), hero: names[(i * 5 + 2) % 6] }; const g = duel({ land: any(GAME.lands), players: i % 4 < 2 ? [mine, other] : [other, mine] }, [parent, parent], i); w += g.winner === (i % 4 < 2 ? 0 : 1); turns += g.turns; }
    console.log(what, id.padEnd(10), "wins", pc(w, N), "turns", (turns / N).toFixed(1));
  }
  if (what === "coins") { const pay = {}; let shots = 0, left = 0, storm = 0; for (let i = 0; i < N; i++) { const g = GAME.createGame({ land: any(GAME.lands), first: i % 2, seed: i * 77 + 5, players: [0, 1].map(() => ({ castle: any(GAME.castles), hero: names[Math.floor(Math.random() * 6)] })) }); let n = 0; while (g.phase !== "over" && n++ < 90000) { if (g.phase === "aim") { const t = GAME.think(g, parent); t.buys.forEach(g.buy); if (t.super) g.super(); g.select(t.weapon); g.shoot(t.angle, t.power, t); shots++; } g.update(1 / 60); for (const e of g.events) if (e.type === "pay") for (const [k, v] of e.list) pay[k] = (pay[k] || 0) + v; g.events.length = 0; } for (const p of g.players) { left += p.coins; storm = Math.max(storm, p.storm || 0); } } console.log("coins earned per shot", Object.entries(pay).map(([k, v]) => k + " " + (v / shots).toFixed(1)).join(", "), "| left at the end", (left / N / 2).toFixed(1), "| biggest storm", storm); }
  if (what === "lands") for (const land of Object.keys(GAME.lands)) if (!only || land === only) { let pair, first = 0, turns = 0, hit = 0, shots = 0, stuck = 0; const s = [parent, parent]; s.count = {}; for (let i = 0; i < N; i++) { if (i % 2 === 0) pair = [0, 1].map(() => ({ castle: any(GAME.castles), hero: names[Math.floor(Math.random() * 6)] }));   // every match-up is played twice, so each side gets to go first
    const g = duel({ land, players: pair }, s, i); first += g.winner === i % 2; turns += g.turns; stuck += g.phase !== "over"; for (const p of g.players) { hit += p.hits; shots += p.shots; } } console.log("land", land.padEnd(9), "first player wins", pc(first, N), "turns", (turns / N).toFixed(1), "shots that hit", pc(hit, shots), "gates per shot", (s.count.gate / shots).toFixed(2), "never ended", stuck); }
  if (what === "adventure") for (const a of GAME.adventure) if (!only || a.id === only) { const out = []; for (const d of ["easy", "hard"]) for (const [n, me] of [["kid", kid], ["parent", parent]]) { let w = 0, t = 0; const R = GAME.balance.rivals[d]; for (let i = 0; i < N; i++) { const g = play({ land: a.land, seed: i * 31 + 7, players: [{ castle: Object.keys(GAME.castles)[i % 6], hero: names[i % 6 ? (i + 2) % 6 : 1] }, { castle: a.castle, hero: a.hero, ai: R, hp: a.hp * R.hp, coins: a.coins + R.coins }] }, [me, R]); w += g.winner === 0; t += g.turns; } out.push(`${d} ${n} ${pc(w, N)} (${(t / N).toFixed(0)} turns)`); } console.log(a.id, a.land.padEnd(9), out.join("   ")); }
}
