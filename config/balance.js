/* BALANCE: the numbers that make the game easier or harder. */
window.GAME = window.GAME || {};
GAME.balance = {
  secondPlayerBubble: 1,   // in 2 player games, whoever shoots second starts with this many bubble shields, to keep it fair
  passSeconds: 3,          // in 2 player games, touches do nothing for this long at the start of a turn, so you can hand over the phone
  secondPlayerCoins: 0,    // extra for whoever shoots second, to keep it fair

  /* COINS. You get paid once, right after your shot, and a little receipt shows why. */
  startCoins: 3,           // coins each player starts with
  coins: {
    turn: 2,               // just for taking your turn
    blocks: 3, most: 4,    // 1 coin for every 3 blocks you break, but never more than 4
    bonk: 2,               // for hitting the rival hero
    duck: 3                // for hitting the lucky duck
  },
  duckChance: 0.5,         // how often the lucky duck visits (from round 2)

  blockHp: 33,             // how tough one block is
  fallHurt: 10,             // damage for each row a block falls
  crumbleAt: 0.35,         // a castle crumbles when this share of it is left (the bar shows 0)
  burnHurt: 9, burnTurns: 3,
  heatUpRound: 8,          // from this round every hit gets stronger, so games always end
  heatUpPerRound: 0.12,
  superTurns: 4,           // turns to fill the super power
  dizzyTurns: 1,           // stink bomb: turns without aiming dots
  aimSeconds: 0.75,        // how much of the path the dots show

  /* GATES IN THE SKY */
  panels: [["x5", "x10"], ["x5", "x10", "x20"], ["x10", "x20", "x50"]],   // the glass panels in round 1, round 2, and every round after that. All the gates change every turn
  gatesPerTurn: 2,         // other gates (BIG, FIRE, traps...) that hang around the panels
  streamGap: 0.075,        // seconds between shots in a stream
  mostShots: 300,          // never more than about this many in the air (turn down for slow tablets)
  gateChance: { good: 0.55, mystery: 0.2, trap: 0.25 },
  mysteryGood: 0.65,       // about 2 good surprises for every trap

  /* LAUNCHERS: speed is how far you can throw, hurt is how hard it hits. price is the cost to get it. */
  launchers: [
    { name: "Slingshot",     sprite: "sling",    speed: 830,  hurt: 1 },
    { name: "Catapult",      sprite: "catapult", speed: 930,  hurt: 1.12, price: 6 },
    { name: "Cannon",        sprite: "cannon",   speed: 1040, hurt: 1.25, price: 9 },
    { name: "Dragon Cannon", sprite: "dragon",   speed: 1180, hurt: 1.4,  price: 12 }
  ],

  /* THE BUILD SHOP */
  build: {   // step = how much the price goes up each time you buy it
    launcher: { name: "Better launcher", text: "Shoots farther and hits harder" },
    fix:      { name: "Fix the castle",  text: "Mends cracks and puts blocks back", price: 4, heal: 0.35, blocks: 6, max: 5 },   // max = how many times each player can do it in one game
    walls:    { name: "Stronger walls",  text: "Every block gets tougher", price: 5, step: 2, more: 0.25, max: 3 },
    bubble:   { name: "Bubble shield",   text: "Pops the next shot that comes in", price: 5, max: 1 },
    mine:     { name: "Gold mine",       text: "1 more coin every turn", price: 3, step: 1, more: 1, max: 3 }
  },

  /* HOW WELL THE COMPUTER PLAYS. miss = how far off it aims at first, learn = how fast it gets better, best = its smallest miss */
  rivals: {
    easy:   { label: "Squire", note: "Easier", miss: 0.12, learn: 0.86, best: 0.06, shops: 0.35, coins: 0,  hp: 0.85 },
    hard:   { label: "Knight", note: "Harder", miss: 0.07, learn: 0.75, best: 0.03, shops: 0.9,  coins: 1,  hp: 0.95 }
  },
  helpPerLoss: 3, helpMax: 3   // after losing a battle you start with extra coins
};
