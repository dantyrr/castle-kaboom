/* HEROES. perks change numbers all game long. super is the big button, ready every few turns.
   coins = extra coins each turn. The other perks multiply: walls, blast, punch, aim, heal, speed (1.2 = 20% more). heal = share of the castle mended each turn. */
GAME.heroes = {
  stonewall: { name: "Sir Stonewall",   sprite: "stonewall", text: "Tougher castle", perks: { walls: 1.12 },               super: { id: "dome",  name: "Iron Dome",   text: "A bubble shield, and some cracks mended" } },
  bess:      { name: "Boomer Bess",     sprite: "bess",      text: "Bigger explosions", perks: { blast: 1.08 },            super: { id: "mega",  name: "Mega Shot",   text: "Your next shot is GIANT" } },
  goldie:    { name: "Goldie Pockets",  sprite: "goldie",    text: "2 extra coins every turn", perks: { coins: 2 },              super: { id: "purse", name: "Treasure!",   text: "7 coins right now" } },
  finn:      { name: "Eagle-Eye Finn",  sprite: "finn",      text: "Sees where shots will land", perks: { aim: 3.4 },       super: { id: "magic", name: "Magic Gates", text: "Every gate turns into x20" } },
  nana:      { name: "Nana Nail",       sprite: "nana",      text: "Mends the castle every turn", perks: { heal: .035 },    super: { id: "build", name: "Super Fix",   text: "Rebuilds a big piece of the castle" } },
  boom:      { name: "Captain Boom",    sprite: "captain",   text: "Shoots farther and harder", perks: { punch: 1.06, speed: 1.08, blast: 1.08 }, super: { id: "broad", name: "Broadside",   text: "Your next shot fires 3 at once" } },
  kaboom:    { name: "King Kaboom",     sprite: "kaboom",    text: "A bit of everything", perks: { walls: 1.06, blast: 1.1, coins: 1 }, super: { id: "mega", name: "Mega Shot", text: "Your next shot is GIANT" }, locked: "Win the last adventure battle" }
};
