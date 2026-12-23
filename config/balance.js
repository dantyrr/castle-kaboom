/* BALANCE: the numbers that make the game easier or harder. */
window.GAME = window.GAME || {};
GAME.balance = {
  startCoins: 30,          // coins each player starts with
  secondPlayerBubble: 1,   // in 2 player games, whoever shoots second starts with this many bubble shields, to keep it fair
  secondPlayerCoins: 0,    // extra for whoever shoots second, to keep it fair
  coinsPerTurn: 20,
  coinsPerHit: 0.3,        // coins for each point of damage you do
  bonkCoins: 25,           // for hitting the rival hero
  blockHp: 14,             // how tough one block is
  fallHurt: 5,             // damage for each row a block falls
  crumbleAt: 0.35,         // a castle crumbles when this share of it is left (the bar shows 0)
  burnHurt: 5, burnTurns: 3,
  heatUpRound: 8,          // from this round every hit gets stronger, so games always end
  heatUpPerRound: 0.12,
  superTurns: 4,           // turns to fill the super power
  dizzyTurns: 1,           // stink bomb: turns without aiming dots
  aimSeconds: 0.75,        // how much of the path the dots show

  /* GATES IN THE SKY */
  gatesPerRound: 3,
  gateChance: { good: 0.55, mystery: 0.2, trap: 0.25 },
  mysteryGood: 0.65,       // about 2 good surprises for every trap

  /* LAUNCHERS: speed is how far you can throw, hurt is how hard it hits. price is the cost to get it. */
  launchers: [
    { name: "Slingshot",     sprite: "sling",    speed: 830,  hurt: 1 },
    { name: "Catapult",      sprite: "catapult", speed: 930,  hurt: 1.12, price: 55 },
    { name: "Cannon",        sprite: "cannon",   speed: 1040, hurt: 1.25, price: 80 },
    { name: "Dragon Cannon", sprite: "dragon",   speed: 1180, hurt: 1.4,  price: 110 }
  ],

  /* THE BUILD SHOP */
  build: {
    launcher: { name: "Better launcher", text: "Shoots farther and hits harder" },
    fix:      { name: "Fix the castle",  text: "Mends cracks and puts blocks back", price: 30, heal: 0.35, blocks: 5 },
    walls:    { name: "Stronger walls",  text: "Every block gets tougher", price: 50, more: 0.25, max: 3 },
    bubble:   { name: "Bubble shield",   text: "Pops the next shot that comes in", price: 40, max: 1 },
    mine:     { name: "Gold mine",       text: "10 more coins every turn", price: 35, more: 10, max: 3 }
  },

  /* HOW WELL THE COMPUTER PLAYS. miss = how far off it aims at first, learn = how fast it gets better, best = its smallest miss */
  rivals: {   // freshGates: true lets this rival use gates you already used
    easy:   { freshGates: false, label: "Squire", note: "Easier", miss: 0.075, learn: 0.86, best: 0.035, shops: 0.35, coins: 0,  hp: 0.85 },
    hard:   { freshGates: false, label: "Knight", note: "Harder", miss: 0.042, learn: 0.75, best: 0.012, shops: 0.9,  coins: 10, hp: 1 }
  },
  helpPerLoss: 20, helpMax: 3   // after losing a battle you start with extra coins
};
