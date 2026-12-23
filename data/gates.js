/* SKY GATES. Fly a shot through one and it changes. color = a name from theme.colors.
   apply(ball, game) changes the ball. trap = a bad one. */
GAME.gates = {
  triple: { label: "x3",    color: "gateBlue",   apply: (b, g) => g.split(b, 3, .1, .62) },
  big:    { label: "BIG",   color: "gateGold",   apply: b => { b.r *= 1.6; b.punch *= 1.6; b.blast *= 1.35; b.power *= 1.3; b.scale *= 1.6; } },
  fire:   { label: "FIRE",  color: "gateFire",   apply: b => { b.fire = true; b.punch *= 1.15; } },
  fast:   { label: "ZOOM",  color: "gateYellow", apply: b => { b.vx *= 1.3; b.vy *= 1.3; b.punch *= 1.3; }, bends: true },
  boom:   { label: "BOOM",  color: "gateGold",   apply: b => { b.blast = Math.max(b.blast, 34) * 1.15; b.power += 8; } },
  coins:  { label: "+20",   color: "gateGreen",  icon: "coin", apply: (b, g) => g.gain(b.owner, 20, b) },
  mystery:{ label: "?",     color: "gatePurple", mystery: true, apply: () => {} },
  tiny:   { label: "tiny",  color: "gateRed", trap: true, apply: b => { b.r *= .6; b.scale *= .6; b.punch *= .5; b.blast *= .65; b.power *= .7; } },
  oops:   { label: "OOPS",  color: "gateRed", trap: true, bends: true, apply: b => { b.vx *= -.45; b.vy = -Math.abs(b.vy) * .5 - 120; } },
  feather:{ label: "floaty", color: "gateRed", trap: true, bends: true, apply: b => { b.vx *= .72; b.vy *= .72; b.punch *= .8; } }
};
