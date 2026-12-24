/* SKY GATES. Fly a shot through one and it changes. color = a name from theme.colors.
   times = a glass panel: 1 shot becomes this many. worth = how much stronger they are all together. h = how tall the panel is.
   apply(ball, game) changes the ball. once = only the first shot of a stream gets it. trap = a bad one. */
GAME.gates = {
  x5:     { label: "x5",    color: "gatePink",   times: 5,  worth: 1.7, h: 132 },
  x10:    { label: "x10",   color: "gateBlue",   times: 10, worth: 2.2, h: 112 },
  x20:    { label: "x20",   color: "gateGold",   times: 20, worth: 3,   h: 92 },
  x50:    { label: "x50",   color: "gateLime",   times: 50, worth: 4.2, h: 76 },
  big:    { label: "BIG",   color: "gateGold",   apply: b => { b.r *= 1.6; b.punch *= 1.6; b.blast *= 1.35; b.power *= 1.3; b.scale *= 1.6; } },
  fire:   { label: "FIRE",  color: "gateFire",   apply: b => { b.fire = true; b.punch *= 1.15; } },
  fast:   { label: "ZOOM",  color: "gateYellow", apply: b => { b.vx *= 1.3; b.vy *= 1.3; b.punch *= 1.3; }, bends: true },
  boom:   { label: "BOOM",  color: "gateGold",   apply: (b, g) => g.arm(b, 40, 9) },
  coins:  { label: "+2",   color: "gateGreen",  icon: "coin", once: true, apply: (b, g) => g.earn("gate", 2) },
  mystery:{ label: "?",     color: "gatePurple", mystery: true, apply: () => {} },
  tiny:   { label: "tiny",  color: "gateRed", trap: true, apply: b => { b.r *= .6; b.scale *= .6; b.punch *= .5; b.blast *= .65; b.power *= .7; } },
  oops:   { label: "OOPS",  color: "gateRed", trap: true, bends: true, apply: b => { b.vx *= -.45; b.vy = -Math.abs(b.vy) * .5 - 120; } },
  feather:{ label: "floaty", color: "gateRed", trap: true, bends: true, apply: b => { b.floats = true; } }   // a balloon carries the shot away
};
for (const d of Object.values(GAME.gates)) if (d.times) d.apply = (b, g) => g.multiply(b, d.times, d.worth);
