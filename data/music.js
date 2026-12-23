/* MUSIC. Written as notes, played by the browser. Each row is 16 half-beats.
   Numbers are piano keys (40 = low E). null = rest. A plain number is a short chug, [n] is a ringing chord. */
GAME.music = {
  camp: {   // menus: a bouncy castle march
    bpm: 118,
    riffs: [[[45], null, null, 45, [48], null, null, 48, [43], null, null, 43, [40], null, 40, null], [[45], null, null, 45, [48], null, null, 48, [50], null, 50, null, [52], null, null, null]],
    leads: [[69, null, 72, 71, 69, null, 67, null, 64, null, 67, 69, 67, null, null, null], [69, null, 72, 74, 76, null, 74, 72, 71, null, 67, 71, 69, null, null, null]],
    kick: "x...x...x...x...", snare: "....x.......x.x.", hat: "x.x.x.x.x.x.x.x."
  },
  battle: {
    bpm: 132,
    riffs: [[[40], null, 40, 40, [43], null, 40, null, [45], null, 45, 45, [43], null, null, null], [[40], null, 40, 40, [43], null, 45, null, [47], null, 47, 47, [50], null, [47], null]],
    leads: [null, null, [64, null, 67, 69, 71, null, 69, 67, 69, null, 67, 64, 62, null, null, null], [64, null, 67, 69, 71, null, 74, 71, 76, null, 74, 71, 69, null, 71, null]],
    kick: "x..x..x.x..x..x.", snare: "....x.......x...", hat: "x.x.x.x.x.x.x.xx"
  },
  king: {   // the last battle
    bpm: 150,
    riffs: [[[40], 40, 40, [46], null, 40, [45], null, [40], 40, 40, [43], null, 43, [45], [46]], [[41], 41, 41, [41], null, 41, [45], null, [43], 43, 43, [46], null, [45], [43], [41]]],
    leads: [null, null, [76, null, 75, 76, null, 71, null, 70, 71, null, 67, null, 66, 67, 64, null], [77, null, 76, 77, null, 72, null, 74, 79, null, 77, null, 76, 74, 71, null]],
    kick: "x.xxx.x.x.xxx.x.", snare: "..x...x...x...x.", hat: "xxxxxxxxxxxxxxxx"
  }
};
