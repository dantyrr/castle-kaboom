/* THINGS TO THROW. price = coins each time you throw it (0 = free forever).
   burst = how many fly out in a quick stream. punch = damage of the whole stream to the blocks it smashes through.
   blast = size of the explosion, power = its damage. speed = how light it is (1 = normal). fall = how fast it drops (1 = normal).
   tap = what a tap does in the air. */
GAME.weapons = {
  stone:  { name: "Stones",   price: 0,  burst: 5, punch: 34, r: 8,  speed: 1,    fall: 1,   text: "Free! 5 stones in a row" },
  candy:  { name: "Candy",    price: 1, burst: 8, punch: 36, r: 8,  speed: 1,    fall: 1,   tap: "split", text: "8 candy corns. Tap: each one turns into 3" },
  bouncy: { name: "Bouncy",   price: 1, burst: 3, punch: 34, r: 10, speed: 1.04, fall: 1,   bounces: 5, text: "Boing! They bounce and keep smashing" },
  bomb:   { name: "Bomb",     price: 3, punch: 6,  r: 12, speed: .96,  fall: 1,   blast: 62, power: 17, tap: "pop", text: "Explodes when it lands" },
  fire:   { name: "Fire Pot", price: 3, punch: 4,  r: 12, speed: .98,  fall: 1,   blast: 54, power: 5, fire: true, tap: "pop", text: "Sets blocks on fire for 3 turns" },
  stink:  { name: "Stinker",  price: 2, punch: 14, r: 12, speed: 1,    fall: 1,   blast: 70, power: 5, stink: true, tap: "pop", text: "Rival gets dizzy: no aiming dots!" },
  cow:    { name: "Moo Cow",  price: 3, punch: 44, r: 16, speed: .9,   fall: 1,   walks: true, blast: 40, power: 11, tap: "hop", text: "If she lands short, she walks. Try a whole herd!" },
  anvil:  { name: "Anvil",    price: 4, punch: 82, r: 14, speed: .84,  fall: 1.05, tap: "drop", text: "So heavy! Tap to drop it straight down" },
  rocket: { name: "Rockets",  price: 5, burst: 3, punch: 16, r: 11, speed: 1.05, fall: .45, blast: 62, power: 18, tap: "boost", text: "3 rockets. They fly far. Tap to zoom" }
};
/* What the button prompt says when a weapon has a tap */
GAME.tapWords = { split: "Tap to split!", pop: "Tap to pop!", hop: "Tap to hop!", drop: "Tap to drop!", boost: "Tap to zoom!" };
