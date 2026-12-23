/* CASTLES. Each one is a drawing made of letters, 8 wide. Every letter is a block.
   # wall   o window   D door   ^ roof   = plank   T tree trunk   L leaves   S sail   M mast   . empty
   look = what the blocks are made of. launcher and hero = the column where they stand (0 to 7, 7 is nearest the rival).
   hp = block toughness. hurt = how much each kind of hit hurts (0.8 = 20% less). reach = how far blocks can stick out. */
GAME.castles = {
  stone: {
    name: "Stone Castle", look: "stone", text: "Strong and steady", hp: 1, hurt: {}, launcher: 4, hero: 3,
    rows: [
      ".^......",
      ".o....^.",
      ".#.##.o.",
      "##o##o##",
      "########",
      "#o####o#",
      "###DD###"]
  },
  tree: {
    name: "Treehouse", look: "wood", text: "High up, so shots fly far. Hates fire!", hp: 1.12, hurt: { fire: 1.5 }, launcher: 4, hero: 3, reach: 4,
    rows: [
      ".LL..LL.",
      "LL^##^LL",
      "L.#oo#.L",
      ".======.",
      "..LTTL..",
      "...TT...",
      "...TT...",
      "...TT...",
      "..TTTT.."]
  },
  mud: {
    name: "Mud Bunker", look: "mud", text: "Low and hard to hit. Bombs go splat", hp: 1.24, hurt: { blast: .82 }, launcher: 5, hero: 3,
    rows: [
      "..^##^..",
      ".##oo##.",
      "########",
      "#o#DD#o#"]
  },
  pillow: {
    name: "Pillow Fort", look: "pillow", text: "Boing! Stones bounce off. Hates fire!", hp: 1.05, hurt: { punch: .72, fire: 1.5 }, launcher: 4, hero: 3,
    rows: [
      "...##...",
      "..#oo#..",
      ".######.",
      ".#o##o#.",
      "########",
      "###DD###"]
  },
  cookie: {
    name: "Gingerbread House", look: "cookie", text: "Yum! Grows back a little every turn", hp: .95, hurt: {}, heal: .025, launcher: 4, hero: 3,
    rows: [
      "...^^...",
      "..^##^..",
      ".^#oo#^.",
      ".######.",
      ".#o##o#.",
      ".######.",
      "##oDDo##"]
  },
  ship: {
    name: "Pirate Ship", look: "hull", text: "Starts with a Catapult. Watch the stilts!", hp: 1.05, hurt: {}, launcher: 7, hero: 6, startLauncher: 1,
    rows: [
      ".SS.....",
      "SSMS....",
      ".SMS....",
      "#.M..###",
      "##M#####",
      "########",
      ".#o##o#.",
      "..####..",
      "..T##T.."]
  }
};
/* How tough each kind of block is compared to a wall */
GAME.blockKinds = { "#": ["wall", 1], "o": ["window", .8], "D": ["door", .9], "^": ["roof", .6], "=": ["plank", 1], "T": ["trunk", 2], "L": ["leaf", .3], "S": ["sail", .3], "M": ["mast", 1] };
