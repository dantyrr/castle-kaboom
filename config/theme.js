/* THEME: how the game looks, sounds and talks. Change this file to re-skin the whole game. */
window.GAME = window.GAME || {};
GAME.theme = {
  title: "Castle Kaboom",
  fonts: { title: '"Pirata One", Georgia, serif', text: '"Kalam", "Comic Sans MS", cursive' },

  /* Colours for each land (see data/lands.js) */
  moods: {
    meadow:   { sky: "#7fd0ee", skyLow: "#e6f7e4", far: "#a9d9a0", mid: "#8cc97f", land: "#c98f55", landDeep: "#a86f3f", top: "#6fbf4d", ink: "#23180f", sun: "sun" },
    mountain: { sky: "#8fc4ea", skyLow: "#fbeed2", far: "#b9c3da", mid: "#9aa9c4", land: "#9c8f83", landDeep: "#7c7067", top: "#74b061", ink: "#23180f", sun: "sun", snow: 330 },
    sea:      { sky: "#6cc7e0", skyLow: "#fdf0c4", far: "#8fd3d2", mid: "#6fbfc6", land: "#e8c06a", landDeep: "#c99a4b", top: "#8ccf5a", ink: "#23180f", water: "#3f9fc0", sun: "sun" },
    desert:   { sky: "#f7b56a", skyLow: "#fff0c0", far: "#eec07a", mid: "#e2a75e", land: "#e6b25f", landDeep: "#c78a43", top: "#f6d489", ink: "#2b170c", sun: "sun" },
    spooky:   { sky: "#4b4a7e", skyLow: "#d99a8a", far: "#6a5f8c", mid: "#564d78", land: "#6f6480", landDeep: "#524867", top: "#8fa05a", ink: "#17131f", sun: "moonface" },
    volcano:  { sky: "#6d2f3f", skyLow: "#ffb35c", far: "#8e4245", mid: "#74343e", land: "#6b5450", landDeep: "#4d3a3b", top: "#8d6d5f", ink: "#1a0e0d", lava: true, sun: null },
    candy:    { sky: "#8f7fae", skyLow: "#f6d5ea", far: "#a583b8", mid: "#7d5a94", land: "#3a2348", landDeep: "#2a1836", top: "#8a45b8", ink: "#160c1d", water: "#8b35c9", sun: "moonface" },
    redrock:  { sky: "#a79bbb", skyLow: "#f3cdb8", far: "#dc9a7c", mid: "#cf6a45", land: "#573a38", landDeep: "#43292a", top: "#ee9a35", ink: "#1d100d", water: "#c8364f", sun: "sun" },
    moon:     { sky: "#141936", skyLow: "#3a3f73", far: "#4d5285", mid: "#3e4375", land: "#b8bccf", landDeep: "#8f94ad", top: "#dfe2ee", ink: "#0d0f22", stars: true, sun: "earth" }
  },
  colors: {
    paper: "#fff6dc", bone: "#fffbea", red: "#e0362c", blue: "#2b6fc4", yellow: "#ffc825", skin: "#f2b98a", iron: "#4a4a55", wood: "#b06a33", leaf: "#4fae4a", purple: "#8a4fc0",
    teams: ["#e0362c", "#2b6fc4"],
    gateBlue: "#58c4f0", gateGold: "#ffb627", gateFire: "#ff8a3c", gateYellow: "#ffe04a", gateGreen: "#5fcf6a", gateLime: "#8fe32c", gatePink: "#ff8fc0", gatePurple: "#a86be0", gateRed: "#ec4b3f"
  },

  /* To use real art, add a picture file and list it here by sprite name, like  cow: "art/cow.png".  Names are in src/sprites.js. */
  images: {},
  /* To use real sounds, list files here by sound name, like  boom: "sound/boom.mp3".  Names are in src/audio.js. */
  sounds: {},

  /* Every word the game says */
  words: {
    teams: ["Red", "Blue"], you: "You",
    turn: name => name + "'s turn!", yourTurn: "Your turn!", thinking: name => name + " is aiming...", go: "Go!",
    hintAim: "Press, pull back, and let go!",
    hintShop: "Spend your coins! Pick a new shot, or tap Build.",
    second: (a, b) => a + " shoots first, so " + b + " gets a bubble shield",
    pay: { turn: () => "Taking your turn", blocks: n => n + " blocks broken", bonk: () => "Bonked the hero", duck: () => "Lucky duck!", gate: () => "Coin gate", mine: () => "Gold mine", pockets: () => "Goldie's pockets" },
    coins: c => "You get " + c.turn + " for every turn, 1 for every " + c.blocks + " blocks you break (up to " + c.most + "), " + c.bonk + " for a bonk and " + c.duck + " for the lucky duck.",
    booms: ["BOOM!", "KABOOM!", "BLAM!", "KAPOW!"], cracks: ["CRACK!", "BONK!", "SMASH!", "CRUNCH!"], bonk: "BONKED! ", dizzy: "SO STINKY!", splash: "SPLOOSH!", moo: "MOO!", miss: "Whoops!", floats: "Bye-bye!", bubble: "POP! Blocked!", heat: "Things are heating up! Shots hit harder!", burn: "Still burning!",
    win: name => name + " wins!", youWin: "Your castle stands!", youLose: "Your castle fell down!",
    help: n => "You get " + n + " extra coins. Try again!"
  }
};
