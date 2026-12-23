/* THINGS TO THROW. price = coins each time you throw it (0 = free forever).
   punch = damage to the blocks it smashes through. blast = size of the explosion, power = its damage.
   speed = how light it is (1 = normal). fall = how fast it drops (1 = normal). tap = what a tap does in the air. */
GAME.weapons = {
  stone:  { name: "Stone",       price: 0,  punch: 34, r: 10, speed: 1,    fall: 1,   text: "Free! Smashes a block or two" },
  bouncy: { name: "Bouncy", price: 10, punch: 30, r: 11, speed: 1.04, fall: 1,   bounces: 5, text: "Boing! Bounces and keeps smashing" },
  bag:    { name: "Pebbles",  price: 15, punch: 22, r: 12, speed: 1,    fall: 1,   tap: "split", text: "Tap in the air: it splits into 5" },
  bomb:   { name: "Bomb",        price: 25, punch: 6,  r: 12, speed: .96,  fall: 1,   blast: 62, power: 17, tap: "pop", text: "Explodes when it lands" },
  fire:   { name: "Fire Pot",    price: 25, punch: 4,  r: 12, speed: .98,  fall: 1,   blast: 54, power: 5, fire: true, tap: "pop", text: "Sets blocks on fire for 3 turns" },
  stink:  { name: "Stinker",  price: 20, punch: 14, r: 12, speed: 1,    fall: 1,   blast: 70, power: 5, stink: true, tap: "pop", text: "Rival gets dizzy: no aiming dots!" },
  cow:    { name: "Moo Cow",  price: 30, punch: 44, r: 16, speed: .9,   fall: 1,   walks: true, blast: 40, power: 11, tap: "hop", text: "If she lands short, she walks there" },
  anvil:  { name: "Anvil",       price: 35, punch: 82, r: 14, speed: .84,  fall: 1.05, tap: "drop", text: "So heavy! Tap to drop it straight down" },
  rocket: { name: "Rocket",      price: 40, punch: 14, r: 11, speed: 1.05, fall: .45, blast: 58, power: 17, tap: "boost", text: "Flies far. Tap to zoom" }
};
GAME.pebble = { punch: 15, r: 7, fall: 1 };
/* What the button prompt says when a weapon has a tap */
GAME.tapWords = { split: "Tap to split!", pop: "Tap to pop!", hop: "Tap to hop!", drop: "Tap to drop!", boost: "Tap to zoom!" };
