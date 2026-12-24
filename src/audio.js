/* SOUND. A tiny rock band and sound effects, all made by the browser. No sound files needed. */
{
  let ac, master, musicBus, amp, noise, song = null, step = 0, nextAt = 0, timer = 0, muted = false; const last = {}, files = {};
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  function start() {
    if (ac) { if (ac.state !== "running") ac.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); ac.resume?.().catch(() => {});
    const squash = ac.createDynamicsCompressor(); squash.connect(ac.destination);
    master = ac.createGain(); master.gain.value = muted ? 0 : .8; master.connect(squash);
    musicBus = ac.createGain(); musicBus.gain.value = .34; musicBus.connect(master);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    /* the guitar amp: push hard, then soften like a speaker */
    amp = ac.createGain(); amp.gain.value = 5; const fuzz = ac.createWaveShaper(), curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) curve[i] = Math.tanh((i / 512 - 1) * 4); fuzz.curve = curve;
    const lo = ac.createBiquadFilter(), hi = ac.createBiquadFilter(), out = ac.createGain(); lo.type = "lowpass"; lo.frequency.value = 3400; hi.type = "highpass"; hi.frequency.value = 95; out.gain.value = .2;
    amp.connect(fuzz).connect(hi).connect(lo).connect(out).connect(musicBus);
    for (const [k, src] of Object.entries(GAME.theme.sounds)) fetch(src).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { files[k] = b; }).catch(() => {});
  }
  function tone(at, f, len, { type = "square", vol = .2, to = f, out = master } = {}) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + len);
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + len); o.connect(g).connect(out); o.start(at); o.stop(at + len + .02);
  }
  function hiss(at, len, { type = "lowpass", f = 800, to = f, vol = .4, q = 1, out = master } = {}) {
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, at); b.frequency.exponentialRampToValueAtTime(Math.max(30, to), at + len);
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + len); s.connect(b).connect(g).connect(out); s.start(at, Math.random() * .5); s.stop(at + len + .02);
  }
  const tune = (t, notes, gap, o) => notes.forEach((n, i) => tone(t + i * gap, hz(n), gap * 1.8, o));
  const FX = {
    stretch: [70, (t, a = 0) => tone(t, 130 + a * 260, .06, { type: "triangle", vol: .1 })],
    twang: [0, t => { tone(t, 190, .22, { type: "triangle", to: 70, vol: .3 }); hiss(t, .16, { type: "bandpass", f: 700, to: 2600, vol: .25 }); }],
    pew: [40, t => { const f = 250 + Math.random() * 60; tone(t, f, .12, { type: "triangle", to: 90, vol: .2 }); hiss(t, .07, { type: "bandpass", f: 1500, vol: .14 }); }],
    pop2: [55, t => { const f = 140 + Math.random() * 60; hiss(t, .2, { f: 1500, to: 90, vol: .34 }); tone(t, f, .18, { type: "sine", to: 40, vol: .34 }); }],
    storm: [0, (t, a = .4) => { hiss(t, .9 + a, { type: "bandpass", f: 500, to: 2800, q: .8, vol: .3 }); tune(t, [52, 59, 64, 68, 71, 76, 80].slice(0, 4 + Math.round(a * 3)), .055, { type: "sawtooth", vol: .13 }); }],
    quack: [0, t => { for (const d of [0, .16]) tone(t + d, 520, .13, { type: "sawtooth", to: 300, vol: .16 }); tune(t + .3, [83, 88], .07, { type: "triangle", vol: .14 }); }],
    cannon: [35, t => { hiss(t, .35, { f: 1200, to: 80, vol: .5 }); tone(t, 120, .3, { type: "sine", to: 34, vol: .5 }); }],
    boom: [60, t => { hiss(t, .55, { f: 1300, to: 60, vol: .6 }); tone(t, 110, .45, { type: "sine", to: 28, vol: .55 }); }],
    thud: [60, t => { tone(t, 120, .14, { type: "sine", to: 45, vol: .4 }); hiss(t, .1, { f: 500, to: 120, vol: .3 }); }],
    crack: [45, t => { const f = 500 + Math.random() * 500; hiss(t, .08, { type: "bandpass", f: f * 2, vol: .35 }); tone(t, f, .06, { type: "triangle", to: f * .6, vol: .14 }); }],
    crumble: [130, t => { for (let i = 0; i < 6; i++) hiss(t + i * .07 + Math.random() * .03, .12, { f: 700 - i * 70, to: 90, vol: .32 }); }],
    boing: [70, t => tone(t, 180, .16, { type: "sine", to: 640, vol: .24 })],
    splash: [90, t => { hiss(t, .5, { type: "bandpass", f: 1800, to: 400, q: .7, vol: .45 }); }],
    moo: [200, t => { tone(t, 175, .55, { type: "sawtooth", to: 118, vol: .12 }); tone(t, 178, .55, { type: "triangle", to: 120, vol: .22 }); }],
    stink: [90, t => { tone(t, 96, .4, { type: "sawtooth", to: 58, vol: .16 }); hiss(t, .4, { type: "bandpass", f: 260, to: 120, q: 3, vol: .4 }); }],
    gate: [0, t => tune(t, [64, 67, 71, 76], .06, { type: "triangle", vol: .3 })],
    trap: [0, t => tune(t, [58, 57, 56, 50], .12, { type: "sawtooth", vol: .14 })],
    coin: [60, t => { tone(t, 1568, .1, { type: "triangle", vol: .13 }); tone(t + .06, 2093, .18, { type: "triangle", vol: .11 }); }],
    buy: [0, t => tune(t, [67, 72, 76], .07, { type: "triangle", vol: .24 })],
    build: [0, t => { for (let i = 0; i < 4; i++) { tone(t + i * .11, 700, .05, { type: "square", to: 400, vol: .08 }); hiss(t + i * .11, .05, { type: "bandpass", f: 1500, vol: .25 }); } }],
    super: [0, t => tune(t, [52, 59, 64, 68, 71, 76], .05, { type: "sawtooth", vol: .14 })],
    bonk: [0, t => { tone(t, 880, .12, { type: "sine", to: 300, vol: .3 }); tune(t + .1, [88, 85, 88, 85], .07, { type: "triangle", vol: .1 }); }],
    bubble: [0, t => { tone(t, 300, .2, { type: "sine", to: 1400, vol: .25 }); hiss(t + .15, .08, { type: "highpass", f: 3000, vol: .2 }); }],
    fire: [150, t => hiss(t, .6, { type: "bandpass", f: 500, to: 1100, q: .6, vol: .35 })],
    turn: [0, t => tune(t, [71, 76], .09, { type: "triangle", vol: .18 })],
    tick: [0, t => tone(t, 620, .09, { type: "triangle", vol: .16 })],
    go: [0, t => tune(t, [76, 83], .08, { type: "triangle", vol: .22 })],
    pop: [40, t => tone(t, 480, .08, { type: "sine", to: 900, vol: .16 })],
    win: [0, t => { tune(t, [64, 64, 64, 67, 71, 71, 67, 71, 76], .13, { type: "sawtooth", vol: .16 }); for (let i = 0; i < 4; i++) hiss(t + 1.2 + i * .32, .5, { f: 1600, to: 90, vol: .35 }); }],
    lose: [0, t => tune(t, [64, 62, 60, 55, 52], .22, { type: "sawtooth", vol: .14 })]
  };
  function guitar(at, note, long, beat) {
    const len = long ? beat * 1.7 : beat * .55, g = ac.createGain(); g.gain.setValueAtTime(.2, at); g.gain.exponentialRampToValueAtTime(long ? .07 : .004, at + len); g.gain.linearRampToValueAtTime(0, at + len + .03); g.connect(amp);
    for (const [n, bend] of [[note, -6], [note + 7, 5], [note + 12, 7]]) { const o = ac.createOscillator(); o.type = "sawtooth"; o.frequency.value = hz(n); o.detune.value = bend; o.connect(g); o.start(at); o.stop(at + len + .05); }
    tone(at, hz(note - 12), len, { type: "triangle", vol: .4, out: musicBus });
  }
  function solo(at, note, beat) {
    const o = ac.createOscillator(), v = ac.createOscillator(), vg = ac.createGain(), g = ac.createGain(), f = ac.createBiquadFilter(), len = beat * 1.5; o.type = "sawtooth"; o.frequency.value = hz(note); v.frequency.value = 6; vg.gain.value = 9; v.connect(vg).connect(o.detune);
    f.type = "lowpass"; f.frequency.value = 2600; g.gain.setValueAtTime(.15, at); g.gain.exponentialRampToValueAtTime(.01, at + len); o.connect(f).connect(g).connect(musicBus); for (const n of [o, v]) { n.start(at); n.stop(at + len + .02); }
  }
  function tick() {
    if (!song || !ac || ac.state !== "running") return; const s = GAME.music[song], beat = 30 / s.bpm;
    if (nextAt < ac.currentTime) nextAt = ac.currentTime + .05;
    while (nextAt < ac.currentTime + .18) {
      const i = step % 16, bar = Math.floor(step / 16), n = s.riffs[bar % s.riffs.length][i], l = s.leads[bar % s.leads.length]?.[i], t = nextAt;
      if (n) guitar(t, Array.isArray(n) ? n[0] : n, Array.isArray(n), beat); if (l) solo(t, l, beat); const l2 = s.leads2?.[bar % s.leads2.length]?.[i]; if (l2) solo(t, l2, beat);
      if (s.kick[i] === "x") tone(t, 150, .16, { type: "sine", to: 42, vol: .75, out: musicBus });
      if (s.snare[i] === "x") { hiss(t, .15, { type: "bandpass", f: 1900, q: .6, vol: .6, out: musicBus }); tone(t, 210, .08, { type: "triangle", vol: .25, out: musicBus }); }
      if (s.hat[i] === "x") hiss(t, .035, { type: "highpass", f: 8000, vol: .16, out: musicBus }); if (i === 0 && bar % 4 === 0) hiss(t, .9, { type: "highpass", f: 5200, vol: .26, out: musicBus });
      nextAt += beat; step++;
    }
  }
  GAME.audio = {
    start,
    play(name, arg) {
      if (!ac || muted || ac.state !== "running") return; const [gap, make] = FX[name], now = performance.now(); if (now - (last[name] || -1e9) < gap) return; last[name] = now;
      if (files[name]) { const s = ac.createBufferSource(); s.buffer = files[name]; s.connect(master); s.start(); } else make(ac.currentTime, arg);
    },
    music(name) { if (song === name) return; song = name; step = 0; nextAt = 0; clearInterval(timer); if (name) timer = setInterval(tick, 40); },
    mute(on) { muted = on; if (master) master.gain.value = on ? 0 : .8; },
    pause(on) { if (ac) (on ? ac.suspend() : ac.resume()).catch(() => {}); },
    state: () => ac?.state
  };
}
