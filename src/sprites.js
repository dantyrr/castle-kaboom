/* THE PICTURES. Each one is [width, height, drawing]. 0,0 is the middle.
   Every picture is drawn 3 times with different wobble, so it shimmers like a living drawing.
   To use a real picture instead, add it to theme.images under the same name. */
{
  const C = GAME.theme.colors, W2 = 14, box = (a = -14, b = -14, c = 14, d = 14) => [[a, b], [c, b], [c, d], [a, d]];
  function star(p, x, y, r, fill) { const q = []; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, d = i % 2 ? r * .48 : r; q.push([x + Math.cos(a) * d, y + Math.sin(a) * d]); } p.shape(q, { fill, w: 1.7 }); }
  /* A small person */
  function person({ coat, hair, beard, long, hat, trim = C.yellow, extra }) {
    return p => {
      p.line([[-5, 18], [-6, 28]], 5.5); p.line([[5, 18], [6, 28]], 5.5);
      if (long) p.shape([[-12, -12], [-15, 2], [-12, 13], [12, 13], [15, 2], [12, -12]], { fill: hair, smooth: true, w: 1.8 });
      p.shape([[-11, 3], [11, 3], [14, 22], [4, 20], [0, 22], [-4, 20], [-14, 22]], { fill: coat, w: 2 }); p.shape(box(-12, 13, 12, 16.5), { fill: p.ink, w: 1 }); p.shape(box(-3, 12, 3, 17), { fill: trim, w: 1.1 });
      p.shape([[-11, -13], [-12, -3], [12, -3], [11, -13]], { fill: hair, w: 1.5 }); p.oval(0, -5, 10, 9, { fill: C.skin, w: 1.9 }); p.dot(-3.6, -5, 1.6); p.dot(3.6, -5, 1.6);
      if (beard) p.shape([[-10, -3], [-5, 0], [0, -1], [5, 0], [10, -3], [7, 9], [0, 15], [-7, 9]], { fill: beard, w: 1.6 }); else p.line([[-4, -1], [0, 1.6], [4, -1]], 1.6);
      hat(p); extra?.(p);
    };
  }
  /* ---------- castle blocks: every "look" has the same set of pieces ---------- */
  const LOOKS = {
    stone:  { fill: ["#b9b4ad", "#aca69f", "#c5c0b8"], dark: "#4b4038", roof: "#c4473a", door: C.wood, marks: (p, k) => { p.line([[-14, -1], [14, 1]], 1.1); p.line([[-4 + k * 3, -14], [-4 + k * 3, -1]], 1.1); p.line([[5 - k * 4, 1], [5 - k * 4, 14]], 1.1); } },
    wood:   { fill: ["#c98a4c", "#bf7f42", "#d2955a"], dark: "#4a2c17", roof: "#6d9f3f", door: "#8a5429", marks: (p, k) => { for (const x of [-5, 5]) p.line([[x, -14], [x + 1, 14]], 1.1); p.dot(-10, -9 + k * 5, 1.1); p.dot(10, 6 - k * 4, 1.1); } },
    mud:    { fill: ["#a9754a", "#9b6a42", "#b47f53"], dark: "#3b2413", roof: "#d8b45a", door: "#7a4c28", marks: (p, k) => { p.line([[-9, -6 + k * 3], [-3, -8 + k * 3]], 1.3); p.line([[2, 5 - k * 3], [9, 3 - k * 3]], 1.3); p.line([[-6, 9], [-1, 8]], 1.3); } },
    pillow: { fill: ["#ff9fb8", "#9fd4f5", "#ffe08a"], dark: "#6a4a7c", roof: "#c79bf0", door: "#8fd99a", soft: true, marks: p => { p.dot(0, 0, 1.8); p.line([[-4, -3], [0, 0], [-4, 4]], .9); p.line([[4, -3], [0, 0], [4, 4]], .9); } },
    cookie: { fill: ["#c98343", "#be7738", "#d38f50"], dark: "#ffe9a8", roof: "#fff3ee", door: "#8c4a26", marks: (p, k) => { p.line([[-13, -10], [-8, -6], [-3, -10], [3, -6], [8, -10], [13, -6]], 2.6, "#fff6f0"); p.oval(-5 + k * 5, 5, 3, 3, { fill: ["#e0362c", "#5fcf6a", "#58c4f0"][k], w: 1.1 }); } },
    hull:   { fill: ["#8d5a34", "#84522d", "#96633b"], dark: "#ffd98a", roof: "#5c3a20", door: "#5c3a20", marks: (p, k) => { p.line([[-14, -5], [14, -4]], 1.1); p.line([[-14, 5], [14, 6]], 1.1); p.dot(-10 + k * 3, -9, 1.1); p.dot(8 - k * 3, 1, 1.1); } }
  };
  const T = {};
  for (const [name, L] of Object.entries(LOOKS)) {
    const wall = (p, k) => { p.shape(L.soft ? [[-13, -11], [0, -14], [13, -11], [14, 0], [13, 11], [0, 14], [-13, 11], [-14, 0]] : box(), { fill: L.fill[k], w: 1.8, smooth: L.soft }); L.marks(p, k); };
    for (const k of [0, 1, 2]) T[`${name}-wall${k}`] = [32, 32, p => wall(p, k)];
    T[name + "-window"] = [32, 32, p => { p.shape(box(), { fill: L.fill[0], w: 1.8 }); p.shape([[-7, 9], [-7, -3], [0, -9], [7, -3], [7, 9]], { fill: L.dark, w: 1.7 }); p.line([[0, -8], [0, 9]], 1.4); p.line([[-7, 1], [7, 1]], 1.4); }];
    T[name + "-door"] = [32, 32, p => { p.shape(box(), { fill: L.fill[1], w: 1.8 }); p.shape([[-9, 14], [-9, -4], [0, -11], [9, -4], [9, 14]], { fill: L.door, w: 1.8 }); p.line([[-3, -9], [-3, 14]], 1); p.line([[3, -9], [3, 14]], 1); p.dot(5.5, 4, 1.7, C.yellow); }];
    T[name + "-roof"] = [36, 32, p => { p.shape([[-16, 14], [0, -14], [16, 14]], { fill: L.roof, w: 2 }); p.line([[-9, 6], [9, 6]], 1.1); p.line([[-4, -3], [4, -3]], 1.1); }];
    T[name + "-plank"] = [32, 32, p => { p.shape(box(-14, -14, 14, 2), { fill: L.fill[1], w: 1.9 }); p.line([[-14, -6], [14, -6]], 1.1); p.line([[-12, 2], [0, 14]], 3.4); p.line([[12, 2], [0, 14]], 3.4); }];
  }
  const heroes = {
    captain: p => { p.line([[-6, 19], [-7, 28]], 6); p.line([[6, 19], [7, 28]], 6);
      p.shape([[-13, 2], [13, 2], [17, 22], [4, 20], [0, 23], [-4, 20], [-17, 22]], { fill: C.red }); p.shape([[-4, 2], [4, 2], [3, 19], [-3, 19]], { fill: C.paper, w: 1.2 }); p.shape(box(-14, 14, 14, 17), { fill: p.ink, w: 1 }); p.shape(box(-3, 13, 3, 18), { fill: C.yellow, w: 1.2 });
      p.oval(0, -4, 10.5, 9.5, { fill: C.skin }); p.shape([[-11, -3], [-5, 0], [0, -1], [5, 0], [11, -3], [9, 8], [3, 12], [0, 15], [-3, 12], [-9, 8]], { fill: "#6b3b1e", w: 1.6 }); p.line([[-3, 3], [0, 5], [3, 3]], 1.8, C.paper); p.dot(-4, -5, 1.6); p.oval(4, -5, 3, 2.8, { fill: p.ink, w: 1 }); p.line([[-10, -9], [10, -4]], 1.2);
      p.shape([[-25, -10], [-17, -20], [-9, -19], [-6, -29], [0, -31], [6, -29], [9, -19], [17, -20], [25, -10], [12, -11], [0, -8], [-12, -11]], { fill: "#2b2433", w: 2 }); p.line([[-23, -11], [-12, -13], [0, -10.5], [12, -13], [23, -11]], 2, C.yellow); p.oval(0, -21, 4, 3.6, { fill: C.bone, w: 1 }); p.dot(-1.4, -21, .9); p.dot(1.4, -21, .9); },
    stonewall: person({ coat: "#8b97a5", hair: "#5a4632", hat: p => { p.shape([[-12, 1], [-13, -14], [0, -22], [13, -14], [12, 1], [8, 1], [8, -6], [-8, -6], [-8, 1]], { fill: "#b9c3cc", w: 2 }); p.line([[0, -22], [0, -8]], 1.4); p.shape([[-2, -21], [-8, -31], [4, -33], [9, -26], [2, -21]], { fill: C.red, w: 1.6, smooth: true }); }, extra: p => { p.shape([[-20, 4], [-11, 2], [-4, 5], [-6, 17], [-12, 22], [-18, 16]], { fill: "#7cb4dc", w: 1.8 }); star(p, -12, 11, 4.5, C.yellow); } }),
    bess: person({ coat: "#e8743b", hair: "#2f2430", long: true, hat: p => { p.shape([[-12, -9], [-10, -19], [0, -22], [10, -19], [12, -9], [0, -13]], { fill: "#3c4a5c", w: 1.9 }); p.oval(-4.5, -13, 4.6, 4, { fill: "#8fe3ff", w: 1.6 }); p.oval(4.5, -13, 4.6, 4, { fill: "#8fe3ff", w: 1.6 }); }, extra: p => { p.oval(14, 12, 6, 6, { fill: C.iron, w: 1.6 }); p.line([[16, 6], [19, 2]], 1.5); star(p, 20, 0, 3.4, C.yellow); } }),
    goldie: person({ coat: "#e3a91c", hair: "#c9862a", beard: null, trim: C.red, hat: p => { p.shape([[-11, -10], [-9, -26], [9, -26], [11, -10]], { fill: "#2f8f57", w: 1.9 }); p.shape(box(-17, -12, 17, -8), { fill: "#2f8f57", w: 1.8 }); p.shape(box(-10, -16, 10, -12), { fill: C.yellow, w: 1.2 }); }, extra: p => { p.shape([[9, 6], [17, 6], [21, 16], [17, 22], [9, 22], [6, 16]], { fill: "#b98048", w: 1.7, smooth: true }); p.oval(13, 15, 3.6, 3.6, { fill: C.yellow, w: 1.2 }); } }),
    finn: person({ coat: "#3f8f4a", hair: "#a35a2a", hat: p => { p.shape([[-15, -8], [-8, -18], [4, -21], [17, -9], [0, -12]], { fill: "#2f6f3a", w: 1.9 }); p.shape([[4, -19], [15, -31], [10, -17]], { fill: "#fff", w: 1.5 }); }, extra: p => { p.shape([[3, -9], [18, -13], [19, -7], [4, -3]], { fill: "#d6a236", w: 1.6 }); p.oval(19, -10, 2.4, 4, { fill: "#8fe3ff", w: 1.3 }); } }),
    nana: person({ coat: "#a05cb0", hair: "#e6e2dc", hat: p => { p.oval(0, -19, 7, 6, { fill: "#e6e2dc", w: 1.7 }); p.shape([[-11, -9], [-8, -16], [0, -17], [8, -16], [11, -9], [0, -13]], { fill: "#e6e2dc", w: 1.5 }); p.oval(-3.8, -5, 3.6, 3.2, { w: 1.2 }); p.oval(3.8, -5, 3.6, 3.2, { w: 1.2 }); }, extra: p => { p.line([[13, 18], [18, -4]], 4.4); p.line([[13, 18], [18, -4]], 2.4, C.wood); p.shape([[11, -10], [25, -6], [23, 1], [10, -3]], { fill: "#9aa6b2", w: 1.8 }); } }),
    kaboom: person({ coat: "#6b2f8f", hair: "#2b2433", beard: "#2b2433", hat: p => { p.shape([[-13, -10], [-15, -27], [-7, -19], [0, -31], [7, -19], [15, -27], [13, -10], [0, -13]], { fill: C.yellow, w: 2 }); p.dot(-15, -27, 2, C.red); p.dot(0, -31, 2.2, C.red); p.dot(15, -27, 2, C.red); p.line([[-8, -11], [-1, -8]], 2); p.line([[8, -11], [1, -8]], 2); }, extra: p => { p.oval(-15, 11, 6, 6, { fill: C.iron, w: 1.6 }); p.line([[-17, 5], [-20, 1]], 1.4); } })
  };
  /* The little crew that lives in each castle */
  const mate = ({ body, skin = C.skin, before, after }) => p => { before?.(p); p.line([[-3.5, 9], [-4, 14]], 3.4); p.line([[3.5, 9], [4, 14]], 3.4); p.shape([[-6, 1], [6, 1], [7.5, 10.5], [-7.5, 10.5]], { fill: body, w: 1.6 }); p.oval(0, -5, 7, 6.4, { fill: skin, w: 1.6 }); p.dot(-2.6, -5, 1.2); p.dot(2.6, -5, 1.2); p.line([[-2, -2], [0, -1], [2, -2]], 1.1); after?.(p); };
  const crew = {
    "stone-crew": mate({ body: "#7cb4dc", after: p => { p.shape([[-8, -4], [-8, -11], [0, -15], [8, -11], [8, -4], [5, -4], [5, -8], [-5, -8], [-5, -4]], { fill: "#b9c3cc", w: 1.5 }); p.line([[0, -15], [2, -18]], 2, C.red); } }),
    "wood-crew": mate({ body: "#c9743a", skin: "#d98a4c", before: p => { p.shape([[4, 11], [13, 8], [15, -4], [9, -11], [6, -4], [8, 3]], { fill: "#e09a5c", smooth: true, w: 1.6 }); for (const k of [-1, 1]) p.shape([[k * 6, -8], [k * 6, -15], [k * 2, -10]], { fill: "#c9743a", w: 1.4 }); }, after: p => { p.shape([[-2.6, 3], [2.6, 3], [2, 8], [-2, 8]], { fill: "#8d5a34", w: 1.2 }); } }),
    "mud-crew": mate({ body: "#4b3a4a", skin: "#6b5568", after: p => { p.oval(0, -2, 2.4, 1.8, { fill: "#ff9dae", w: 1.1 }); p.shape([[-8, -7], [-6, -13], [0, -15], [6, -13], [8, -7]], { fill: C.yellow, w: 1.5 }); p.dot(0, -11, 1.8, "#fff"); } }),
    "pillow-crew": mate({ body: "#b9825a", skin: "#c9936a", before: p => { for (const k of [-1, 1]) p.oval(k * 5.5, -10.5, 3.2, 3.2, { fill: "#b9825a", w: 1.4 }); }, after: p => { p.oval(0, 5.5, 3.6, 3.6, { fill: "#ffe3c0", ink: null }); p.line([[-4, 1.4], [4, 1.4]], 2.2, C.red); } }),
    "cookie-crew": mate({ body: "#b8712f", skin: "#c98343", after: p => { p.line([[-6, -9], [-2, -11], [2, -9], [6, -11]], 1.8, "#fff6f0"); p.dot(0, 4, 1.4, C.red); p.dot(0, 8, 1.4, "#5fcf6a"); } }),
    "hull-crew": mate({ body: "#fff6dc", after: p => { p.line([[-6, 4], [6, 4]], 1.8, C.red); p.line([[-7, 8], [7, 8]], 1.8, C.red); p.shape([[-8, -8], [-6, -13], [6, -13], [8, -8]], { fill: C.red, w: 1.5 }); p.line([[7, -9], [11, -6]], 2.4, C.red); } })
  };
  const balls = {
    candy: [24, 28, p => { p.shape([[-8, 9], [8, 9], [6, 2], [-6, 2]], { fill: C.yellow, ink: null }); p.shape([[-6.4, 3], [6.4, 3], [3.6, -5], [-3.6, -5]], { fill: "#ff7a1f", ink: null }); p.shape([[-3.8, -4], [3.8, -4], [0, -11]], { fill: "#fffbea", ink: null }); p.shape([[-8.5, 7], [-6, 10], [6, 10], [8.5, 7], [1.6, -10], [-1.6, -10]], { w: 1.9 }); }],    stone: [28, 28, p => { p.shape([[-9, 3], [-7, -7], [2, -10], [9, -4], [9, 5], [2, 10], [-6, 9]], { fill: "#a9a39b", w: 1.9 }); p.line([[-3, -5], [1, -2], [-1, 3]], 1.1); }],
    pebble: [18, 18, p => p.shape([[-6, 1], [-3, -6], [4, -5], [6, 2], [1, 6]], { fill: "#b9ac98", w: 1.6 })],
    bouncy: [30, 30, p => { p.oval(0, 0, 11, 11, { fill: "#ff6fa5", w: 2 }); p.shape([[-10, -3], [0, -6], [10, -3], [10, 3], [0, 0], [-10, 3]], { fill: C.yellow, w: 1.2 }); p.dot(-4, -6, 1.8, "#fff"); }],
    bag: [32, 34, p => { p.shape([[-5, -9], [5, -9], [11, 3], [8, 12], [-8, 12], [-11, 3]], { fill: "#c79a5e", smooth: true, w: 2 }); p.shape([[-6, -9], [-9, -14], [0, -12], [9, -14], [6, -9]], { fill: "#c79a5e", w: 1.7 }); p.line([[-6, -9], [6, -9]], 2.2, C.red); p.dot(-3, 3, 2); p.dot(4, 6, 2); p.dot(2, -1, 1.6); }],
    bomb: [34, 38, p => { p.oval(0, 4, 12, 12, { fill: C.iron, w: 2 }); p.shape(box(-4, -11, 4, -7), { fill: C.iron, w: 1.6 }); p.line([[0, -11], [3, -15], [8, -14]], 1.8, C.wood); star(p, 9, -14, 5, C.yellow); p.line([[-6, 0], [-3, -3]], 2.4, "#fff"); }],
    fire: [34, 42, p => { p.shape([[-8, -4], [-8, -13], [-3, -9], [0, -19], [4, -10], [8, -14], [8, -4]], { fill: "#ff7a1f", smooth: true, w: 1.6 }); p.shape([[-9, -4], [9, -4], [12, 6], [7, 15], [-7, 15], [-12, 6]], { fill: "#b5583a", w: 2 }); p.line([[-10, 2], [10, 2]], 1.6, C.yellow); }],
    stink: [34, 36, p => { p.shape([[-5, -8], [5, -8], [12, 6], [9, 14], [-9, 14], [-12, 6]], { fill: "#9fce4a", w: 2 }); p.shape(box(-4, -14, 4, -8), { fill: C.wood, w: 1.6 }); p.dot(-4, 3, 1.8); p.dot(4, 3, 1.8); p.line([[-4, 9], [-1, 7], [2, 9], [5, 7]], 1.5); }],
    cow: [54, 44, p => { for (const x of [-12, -6, 7, 12]) p.line([[x, 8], [x, 17]], 3.6); p.shape([[-16, -6], [10, -8], [16, 0], [14, 10], [-15, 10], [-18, 2]], { fill: "#fffdf5", smooth: true, w: 2 }); p.oval(-7, -1, 5, 4.4, { fill: "#3a3038", ink: null }); p.oval(5, 4, 4, 3, { fill: "#3a3038", ink: null }); p.line([[-17, -3], [-23, 4]], 1.7); p.shape([[11, -14], [22, -13], [24, -4], [19, 1], [11, -2]], { fill: "#fffdf5", w: 1.9 }); p.oval(21, -3, 4.4, 3.4, { fill: "#ffb0b8", w: 1.4 }); p.dot(16, -9, 1.7); p.line([[12, -14], [9, -19]], 2.2); p.line([[20, -14], [23, -19]], 2.2); }],
    anvil: [40, 32, p => { p.shape([[-17, -10], [15, -10], [17, -4], [6, -2], [5, 4], [11, 10], [-10, 10], [-5, 4], [-6, -2], [-14, -4]], { fill: "#5b5f6e", w: 2.1 }); p.line([[-13, -7], [11, -7]], 1.6, "#aab0c0"); }],
    rocket: [46, 28, p => { p.shape([[-16, -3], [-26, 0], [-16, 3]], { fill: "#ff8a3c", w: 1.3 }); p.shape([[-12, -5], [-18, -12], [-6, -6]], { fill: C.red, w: 1.6 }); p.shape([[-12, 5], [-18, 12], [-6, 6]], { fill: C.red, w: 1.6 }); p.shape([[-14, -6], [8, -6], [20, 0], [8, 6], [-14, 6]], { fill: C.paper, w: 2 }); p.shape([[8, -6], [20, 0], [8, 6]], { fill: C.red, w: 1.6 }); p.oval(0, 0, 3.2, 3.2, { fill: "#8fe3ff", w: 1.4 }); }]
  };
  const D = {
    ...T, ...Object.fromEntries(Object.entries(heroes).map(([k, f]) => [k, [58, 68, f]])), ...balls, ...Object.fromEntries(Object.entries(crew).map(([k, f]) => [k, [34, 38, f]])),
    trunk: [32, 32, p => { p.shape(box(-13, -14, 13, 14), { fill: "#8d5a34", w: 2 }); p.line([[-6, -14], [-7, 0], [-5, 14]], 1.2); p.line([[4, -14], [6, 2], [4, 14]], 1.2); p.oval(0, 0, 3, 4, { w: 1.1 }); }],
    leaf: [44, 42, p => { p.shape([[-17, 6], [-16, -8], [-6, -15], [6, -16], [16, -8], [17, 6], [8, 14], [-8, 14]], { fill: C.leaf, smooth: true, w: 1.9 }); p.line([[-8, -3], [-4, -7], [0, -3]], 1.2); p.line([[2, 6], [6, 2], [10, 6]], 1.2); p.dot(8, -6, 2, C.red); }],
    sail: [34, 32, p => { p.shape([[-14, -14], [14, -14], [16, 0], [14, 14], [-14, 14], [-12, 0]], { fill: C.paper, w: 1.9 }); p.line([[-13, -5], [15, -5]], 2.4, C.red); p.line([[-13, 6], [15, 6]], 2.4, C.red); }],
    mast: [32, 32, p => { p.shape(box(-4, -14, 4, 14), { fill: C.wood, w: 1.9 }); p.line([[-4, -3], [4, -1]], 1.2); }],
    crack1: [32, 32, p => { p.line([[-9, -14], [-3, -5], [-8, 1], [-2, 8]], 1.9); p.line([[-3, -5], [5, -3]], 1.4); }],
    crack2: [32, 32, p => { p.line([[-9, -14], [-3, -5], [-8, 1], [-1, 14]], 2.4); p.line([[-3, -5], [6, -3], [14, -9]], 2); p.line([[-5, 6], [6, 5], [10, 14]], 2); p.shape([[-14, 14], [-14, 5], [-6, 14]], { fill: p.ink, ink: null }); }],
    flame: [30, 40, p => { p.shape([[-10, 10], [-11, -2], [-5, -6], [-3, -17], [4, -8], [9, -11], [11, 3], [8, 13], [0, 16]], { fill: "#ff7a1f", smooth: true, w: 1.8 }); p.shape([[-5, 10], [-4, 0], [0, -7], [5, 1], [4, 10], [0, 13]], { fill: C.yellow, ink: null, smooth: true }); }],
    /* launchers, all pointing right. The game turns the barrel. */
    sling: [44, 56, p => { p.line([[0, 26], [0, 4]], 9); p.line([[0, 26], [0, 4]], 6, C.wood); for (const k of [-1, 1]) { p.line([[0, 5], [k * 9, -5], [k * 11, -20]], 8.5); p.line([[0, 5], [k * 9, -5], [k * 11, -20]], 5.5, C.wood); } }],
    catapult: [64, 40, p => { p.shape([[-24, 14], [24, 14], [22, 6], [-22, 6]], { fill: C.wood, w: 2 }); p.shape([[-8, 6], [2, -14], [12, 6]], { fill: "#bf7a42", w: 2 }); for (const x of [-16, 16]) { p.oval(x, 14, 7, 7, { fill: "#8d5229", w: 2 }); p.dot(x, 14, 1.8); } }],
    catapultArm: [70, 20, p => { p.line([[-14, 0], [22, 0]], 7); p.line([[-14, 0], [22, 0]], 4.4, C.wood); p.shape([[20, -8], [32, -7], [32, 7], [20, 8], [24, 0]], { fill: "#8d5229", w: 2 }); }],
    cannon: [46, 34, p => { p.shape([[-16, 8], [-10, -5], [10, -5], [16, 8]], { fill: C.wood, w: 2 }); p.oval(0, 7, 9, 9, { fill: "#8d5229", w: 2 }); p.line([[-8, 7], [8, 7]], 1.3); p.line([[0, -1], [0, 15]], 1.3); }],
    cannonArm: [70, 32, p => { p.shape([[-20, -10], [18, -7], [18, 7], [-20, 10], [-26, 0]], { fill: C.iron, w: 2.1 }); p.shape([[17, -10], [25, -10], [25, 10], [17, 10]], { fill: C.yellow, w: 1.8 }); p.line([[-14, -5], [12, -3]], 1.8, "#9a9aa8"); }],
    dragonArm: [86, 48, p => { p.shape([[-24, -11], [14, -9], [14, 9], [-24, 11], [-32, 0]], { fill: "#3f9c5c", w: 2.1 }); for (const x of [-18, -8, 2]) p.shape([[x - 5, -10], [x, -20], [x + 5, -10]], { fill: C.yellow, w: 1.5 }); p.shape([[11, -11], [26, -15], [38, -8], [36, -2], [22, -1], [36, 4], [30, 10], [11, 10]], { fill: "#57bd74", w: 2 }); p.dot(22, -9, 2.2, "#fff"); p.dot(22.6, -9, 1.2); p.shape([[28, -2], [31, 2], [34, -2]], { fill: "#fff", w: 1 }); }],
    wagon: [262, 34, p => { p.shape([[-120, -9], [120, -9], [116, 5], [-116, 5]], { fill: C.wood, w: 2.2 }); p.line([[-117, -3], [117, -2]], 1.2); for (let x = -96; x <= 96; x += 24) p.line([[x, -8], [x + 1, 4]], 1.1); }],
    wheel: [32, 32, p => { p.oval(0, 0, 12, 12, { fill: "#8d5229", w: 2.4 }); p.oval(0, 0, 8, 8, { fill: "#d29a5a", w: 1.4 }); p.line([[-8, 0], [8, 0]], 1.8); p.line([[0, -8], [0, 8]], 1.8); p.dot(0, 0, 2.8); }],
    chute: [48, 42, p => { p.line([[-16, 2], [0, 18]], 1.2); p.line([[16, 2], [0, 18]], 1.2); p.line([[0, 2], [0, 18]], 1.2); p.shape([[-20, 2], [-15, -12], [0, -18], [15, -12], [20, 2], [10, -2], [0, 2], [-10, -2]], { fill: C.paper, w: 1.8 }); p.shape([[-10, -2], [-5, -16], [0, -18], [5, -16], [10, -2], [0, 2]], { fill: C.red, w: 1.3 }); }],
    duck: [56, 48, p => { p.shape([[-20, -2], [-12, 4], [4, 0], [12, 4], [14, 12], [2, 17], [-12, 14]], { fill: C.yellow, smooth: true, w: 2 }); p.oval(12, -7, 8, 7.6, { fill: C.yellow, w: 2 }); p.shape([[19, -8], [27, -6], [19, -2]], { fill: "#ff8a2e", w: 1.6 }); p.dot(14, -9, 1.7); p.shape([[-10, 4], [4, 4], [-2, 12]], { fill: "#ffe37a", w: 1.6 }); p.shape([[4, -13], [6, -24], [18, -24], [19, -14]], { fill: "#2b2433", w: 1.7 }); p.line([[1, -13], [22, -14]], 2.6); }],
    /* bits and bobs */
    coin: [20, 20, p => { p.oval(0, 0, 7, 7.5, { fill: C.yellow, w: 1.7 }); p.line([[0, -3.2], [0, 3.2]], 1.6); }],
    heart: [26, 24, p => p.shape([[0, 9], [-9, 0], [-9, -6], [-4, -9], [0, -5], [4, -9], [9, -6], [9, 0]], { fill: C.red, w: 1.9 })],
    star: [28, 28, p => star(p, 0, 0, 11, C.yellow)],
    balloonRed: [30, 46, p => { p.line([[0, 10], [2, 16], [-1, 22]], 1.3); p.shape([[0, 11], [-10, 1], [-10, -10], [0, -17], [10, -10], [10, 1]], { fill: C.red, smooth: true, w: 1.9 }); p.dot(-4, -9, 2.2, "#ffd0c8"); }],
    balloonBlue: [30, 46, p => { p.line([[0, 10], [-2, 16], [1, 22]], 1.3); p.shape([[0, 11], [-10, 1], [-10, -10], [0, -17], [10, -10], [10, 1]], { fill: "#58c4f0", smooth: true, w: 1.9 }); p.dot(-4, -9, 2.2, "#e4f8ff"); }],
    fix: [44, 44, p => { p.line([[-12, 16], [6, -6]], 7); p.line([[-12, 16], [6, -6]], 4.6, C.wood); p.shape([[-4, -14], [4, -18], [18, -4], [14, 4], [8, -2], [2, -2]], { fill: "#9aa6b2", w: 2 }); }],
    walls: [44, 40, p => { for (const [x, y] of [[-10, 8], [10, 8], [0, -6]]) { p.shape(box(x - 10, y - 7, x + 10, y + 7), { fill: "#b9b4ad", w: 2 }); } }],
    bubble: [44, 44, p => { p.oval(0, 0, 17, 17, { fill: "rgba(143,227,255,.6)", w: 2.2 }); p.line([[-9, -6], [-4, -11]], 3, "#fff"); }],
    mine: [44, 40, p => { p.shape([[-18, 15], [-12, -8], [0, -16], [12, -8], [18, 15]], { fill: "#8a7a6a", w: 2 }); p.shape([[-8, 15], [-8, 0], [0, -6], [8, 0], [8, 15]], { fill: "#2b2433", w: 1.8 }); p.oval(-3, 11, 4, 4, { fill: C.yellow, w: 1.3 }); p.oval(5, 12, 3.6, 3.6, { fill: C.yellow, w: 1.3 }); }],
    /* skies */
    sun: [120, 120, p => { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; p.shape([[Math.cos(a - .13) * 36, Math.sin(a - .13) * 36], [Math.cos(a) * 54, Math.sin(a) * 54], [Math.cos(a + .13) * 36, Math.sin(a + .13) * 36]], { fill: C.yellow, w: 1.6 }); } p.oval(0, 0, 31, 31, { fill: C.yellow, w: 2.2 }); p.dot(-10, -4, 3); p.dot(10, -4, 3); p.line([[-10, 8], [0, 14], [10, 8]], 2.4); p.oval(-18, 6, 4, 3, { fill: "#ff9d5c", ink: null }); p.oval(18, 6, 4, 3, { fill: "#ff9d5c", ink: null }); }],
    moonface: [100, 100, p => { p.shape([[8, -38], [-20, -30], [-34, -4], [-24, 24], [6, 38], [24, 30], [2, 18], [-6, -2], [4, -24], [22, -32]], { fill: "#fff1b8", smooth: true, w: 2.2 }); p.dot(-16, -8, 2.6); p.line([[-20, 10], [-12, 14], [-6, 10]], 2); }],
    earth: [120, 120, p => { p.oval(0, 0, 40, 40, { fill: "#4aa3dc", w: 2.4 }); p.shape([[-26, -20], [-6, -30], [4, -16], [-8, -4], [-24, -4]], { fill: C.leaf, smooth: true, w: 1.6 }); p.shape([[2, 6], [20, -4], [30, 8], [16, 26], [4, 20]], { fill: C.leaf, smooth: true, w: 1.6 }); }],
    cloud: [150, 70, p => p.shape([[-62, 18], [-58, -2], [-38, -10], [-22, -24], [2, -26], [18, -14], [40, -14], [60, 2], [60, 18], [20, 22], [-20, 22]], { fill: "#fffdf4", smooth: true, w: 2 })],
    /* land decorations. 0,0 is the middle, the feet are at the bottom */
    bush: [64, 44, p => { p.shape([[-26, 18], [-26, 2], [-14, -8], [0, -14], [14, -8], [26, 2], [26, 18]], { fill: C.leaf, smooth: true, w: 2 }); p.dot(-10, 2, 2.4, C.red); p.dot(6, -4, 2.4, C.red); p.dot(14, 8, 2.4, C.red); }],
    tree: [70, 96, p => { p.shape(box(-6, 10, 6, 46), { fill: C.wood, w: 2 }); p.shape([[-28, 12], [-30, -10], [-16, -32], [6, -42], [26, -28], [30, -6], [22, 14], [0, 18]], { fill: "#5fb653", smooth: true, w: 2.2 }); p.line([[-12, -8], [-6, -14], [0, -8]], 1.4); p.line([[6, 2], [12, -4], [18, 2]], 1.4); }],
    flower: [26, 40, p => { p.line([[0, 18], [0, -4]], 2.4, "#3f8f3a"); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; p.oval(Math.cos(a) * 6, -9 + Math.sin(a) * 6, 4, 4, { fill: "#ff8fb4", w: 1.3 }); } p.oval(0, -9, 3.4, 3.4, { fill: C.yellow, w: 1.2 }); }],
    sheep: [56, 44, p => { p.line([[-8, 8], [-8, 18]], 3.4); p.line([[8, 8], [8, 18]], 3.4); p.shape([[-19, 4], [-17, -9], [-5, -15], [9, -13], [18, -3], [15, 9], [0, 13], [-13, 11]], { fill: "#fffdf5", smooth: true, w: 2 }); p.oval(18, -7, 6.4, 7, { fill: "#3a3038", w: 1.6 }); p.dot(20, -8, 1.4, "#fff"); }],
    pine: [60, 96, p => { p.shape(box(-5, 26, 5, 46), { fill: C.wood, w: 2 }); for (const [y, w] of [[28, 26], [8, 21], [-12, 15]]) p.shape([[-w, y], [0, y - 32], [w, y]], { fill: "#3f8a55", w: 2 }); }],
    goat: [54, 48, p => { for (const x of [-11, -5, 6, 11]) p.line([[x, 6], [x, 20]], 3); p.shape([[-16, -4], [10, -6], [13, 8], [-14, 9]], { fill: "#f3ede0", w: 2, smooth: true }); p.shape([[9, -14], [20, -12], [21, -4], [11, -2]], { fill: "#f3ede0", w: 1.8 }); p.line([[12, -14], [8, -22], [2, -22]], 2.4); p.dot(16, -9, 1.5); p.line([[17, -3], [16, 4]], 2); }],
    rock: [54, 42, p => { p.shape([[-22, 18], [-18, 0], [-6, -13], [7, -9], [18, -2], [22, 18]], { fill: "#b9ac98" }); p.line([[-6, -13], [-3, 0], [-9, 10]], 1.2); p.hatch(9, 0, 8, 14, 4, 1); }],
    palm: [84, 96, p => { p.shape([[-5, 46], [-3, 16], [4, -10], [10, -9], [5, 16], [6, 46]], { fill: C.wood }); for (const y of [36, 24, 12]) p.line([[-4, y], [5, y - 2]], 1.2); for (const [a, b, c, d] of [[-32, -10, -16, -30], [-20, 6, -14, -14], [38, -12, 22, -30], [30, 6, 22, -14], [8, -40, 0, -24]]) p.shape([[7, -10], [c, d], [a, b], [(c + 7) / 2, (d - 2) / 2]], { fill: C.leaf, smooth: true, w: 1.8 }); }],
    crab: [44, 34, p => { for (const k of [-1, 1]) { p.line([[k * 9, 7], [k * 16, 14]], 1.8); p.line([[k * 9, -1], [k * 16, -7]], 2); p.oval(k * 17, -9, 4, 3.4, { fill: C.red, w: 1.5 }); } p.oval(0, 4, 12, 8, { fill: C.red }); p.dot(-4, 1, 1.8); p.dot(4, 1, 1.8); p.line([[-3, 6], [0, 8], [3, 6]], 1.4); }],
    cactus: [56, 86, p => { const g = "#5a9e4f"; p.shape([[-8, 40], [-9, -26], [0, -35], [9, -26], [8, 40]], { fill: g, w: 2.1 }); p.shape([[-8, 12], [-22, 8], [-23, -12], [-15, -12], [-15, 1], [-8, 3]], { fill: g, w: 1.9 }); p.shape([[8, 4], [22, 0], [23, -20], [15, -20], [15, -7], [8, -5]], { fill: g, w: 1.9 }); p.line([[0, -26], [0, 34]], 1.1); star(p, 0, -34, 6, "#ff8fb4"); }],
    bones: [56, 30, p => { p.line([[-18, 10], [16, 6]], 5.4); p.line([[-18, 10], [16, 6]], 3, C.bone); p.oval(14, -1, 9, 8, { fill: C.bone, w: 1.8 }); p.dot(11, -1, 2.2); p.dot(18, -1, 2.2); }],
    deadtree: [70, 92, p => { p.line([[0, 44], [-2, 8], [2, -14]], 9); p.line([[0, 44], [-2, 8], [2, -14]], 6, "#6b4a3a"); for (const q of [[[-1, 10], [-18, -8], [-26, -10]], [[1, -2], [16, -18], [18, -30]], [[2, -14], [-8, -32]]]) { p.line(q, 5); p.line(q, 2.8, "#6b4a3a"); } }],
    grave: [44, 48, p => { p.shape([[-14, 22], [-14, -8], [0, -20], [14, -8], [14, 22]], { fill: "#a8a4b4", w: 2 }); p.line([[-6, -5], [6, -5]], 1.7); p.line([[-6, 2], [6, 2]], 1.7); }],
    candycane: [40, 80, p => { p.line([[4, 38], [4, -14], [0, -26], [-10, -26], [-13, -16]], 9); p.line([[4, 38], [4, -14], [0, -26], [-10, -26], [-13, -16]], 6, "#fffbea"); for (const y of [30, 18, 6, -6]) p.line([[1.5, y + 3], [6.5, y - 3]], 3, C.red); p.line([[-3, -28], [-6, -23]], 3, C.red); }],
    pumpkin: [44, 40, p => { p.shape([[-16, 6], [-12, -8], [0, -10], [12, -8], [16, 6], [8, 16], [-8, 16]], { fill: "#ff8a2e", smooth: true, w: 2 }); p.line([[0, -10], [3, -17]], 3.4, "#3f8f3a"); p.shape([[-8, 0], [-5, -5], [-2, 0]], { fill: p.ink, ink: null }); p.shape([[2, 0], [5, -5], [8, 0]], { fill: p.ink, ink: null }); p.line([[-7, 6], [-3, 9], [0, 6], [3, 9], [7, 6]], 1.8); }],
    moonrock: [60, 40, p => { p.shape([[-24, 17], [-20, 0], [-4, -10], [14, -7], [24, 6], [25, 17]], { fill: "#9a9fb6", w: 2 }); p.oval(-6, 4, 5, 3.4, { fill: "#7d829a", w: 1.3 }); p.oval(10, 8, 3.6, 2.6, { fill: "#7d829a", w: 1.2 }); }],
    crystal: [48, 60, p => { p.shape([[-14, 28], [-18, 2], [-10, -10], [-3, 4], [-2, 28]], { fill: "#8fe3ff", w: 1.9 }); p.shape([[-2, 28], [-4, -12], [6, -26], [15, -8], [12, 28]], { fill: "#c79bf0", w: 1.9 }); p.line([[6, -26], [5, 26]], 1.2); }],
    alien: [44, 54, p => { p.line([[-4, 14], [-5, 25]], 3.4); p.line([[4, 14], [5, 25]], 3.4); p.shape([[-8, 2], [8, 2], [9, 17], [-9, 17]], { fill: "#5fcf6a", w: 1.9 }); p.shape([[-14, -10], [0, -20], [14, -10], [7, 4], [-7, 4]], { fill: "#7be086", smooth: true, w: 2 }); p.oval(-5, -8, 3, 4, { fill: p.ink, w: 1 }); p.oval(5, -8, 3, 4, { fill: p.ink, w: 1 }); p.line([[9, 5], [17, -4]], 2.6); }]
  };
  const made = {};
  GAME.sprites = {
    names: Object.keys(D), castleSprite: (look, b) => b.kind === "wall" ? `${look}-wall${b.shade}` : ["trunk", "leaf", "sail", "mast"].includes(b.kind) ? b.kind : `${look}-${b.kind}`,
    picture(name) { const m = made[name]; return m.url ??= m.v[0].toDataURL ? m.v[0].toDataURL() : m.v[0].src; },
    /* A small picture of a whole castle, for the menus */
    castle(id) {
      const k = "castle:" + id; if (made[k]) return made[k]; const c = GAME.castles[id], n = c.rows.length, cv = document.createElement("canvas"), px = 1.5; cv.width = 8 * 28 * px + 20; cv.height = n * 28 * px + 20; const x = cv.getContext("2d"); x.translate(10, 10); x.scale(px, px);
      c.rows.forEach((row, i) => [...row].forEach((ch, j) => { if (ch !== ".") GAME.sprites.draw(x, this.castleSprite(c.look, { kind: GAME.blockKinds[ch][0], shade: (j * 7 + i * 3) % 3 }), j * 28 + 14, i * 28 + 14); })); return made[k] = cv.toDataURL();
    },
    build(size) {
      for (const [name, [w, h, draw]] of Object.entries(D)) {
        const px = heroes[name] || balls[name] ? Math.max(size * 1.5, 3) : Math.max(size, 1.6);
        made[name] = { w, h, v: [0, 1, 2].map(k => { const c = document.createElement("canvas"); c.width = Math.ceil(w * px); c.height = Math.ceil(h * px); const x = c.getContext("2d"); x.scale(px, px); x.translate(w / 2, h / 2); draw(new GAME.Pen(x, k * 131 + name.length * 17 + 3)); return c; }) };
        const src = GAME.theme.images[name]; if (src) { const i = new Image(); i.onload = () => { made[name].v = [i, i, i]; made[name].url = null; }; i.src = src; }
      }
    },
    size: name => made[name],
    /* One little quarter of a block: qx 0 = left half, qy 0 = top half */
    quarter(ctx, name, x, y, qx, qy, k, flip) { const m = made[name], c = m.v[k % 3], a = c.width / 2, b = c.height / 2; ctx.save(); ctx.translate(x, y); if (flip < 0) { ctx.scale(-1, 1); qx = 1 - qx; } ctx.drawImage(c, qx * a, qy * b, a, b, (qx - 1) * m.w / 2, (qy - 1) * m.h / 2, m.w / 2, m.h / 2); ctx.restore(); },
    draw(ctx, name, x, y, { s = 1, rot = 0, k = 0, flip = 1, a = 1, sx = 1, sy = 1 } = {}) {
      const m = made[name]; ctx.save(); ctx.translate(x, y); if (flip < 0) ctx.scale(-1, 1); if (rot) ctx.rotate(rot); ctx.scale(s * sx, s * sy); if (a < 1) ctx.globalAlpha *= a; ctx.drawImage(m.v[k % 3], -m.w / 2, -m.h / 2, m.w, m.h); ctx.restore();
    }
  };
}
