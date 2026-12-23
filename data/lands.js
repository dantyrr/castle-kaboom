/* LANDS. lean = how many degrees the castles lean back on their wheels. stack = the heights of the glass panels, top one first
   (leave it out and they hang in a good place by themselves). cling = a giant peak with castles stuck on its steep sides.
   shape = the hills from your castle to the middle, as [how far along 0 to 1, height]. The other half is a mirror, so it is fair.
   width = how far apart you are. gravity: 1 = normal. wind = the strongest it can blow. water = the height of the sea.
   steam = hot air in the middle that pushes shots up. mood and things = how it looks (see config/theme.js). */
GAME.lands = {
  meadow:   { name: "Green Meadow",    text: "Nice and easy",                    width: 1280, gravity: 1,   wind: 0,   lean: 3, mood: "meadow", things: ["bush", "tree", "flower", "sheep", "flower"], shape: [[0, 40], [.45, 30], [.75, 95], [1, 70]] },
  mountain: { name: "Tall Mountain",   text: "Shoot up and over!",               width: 1400, gravity: 1,   wind: 0,   lean: 6, mood: "mountain", things: ["pine", "rock", "pine", "goat"], shape: [[0, 40], [.42, 50], [.62, 190], [.8, 250], [1, 385]] },
  islands:  { name: "Windy Islands",   text: "Watch the wind",                   width: 1480, gravity: 1,   wind: 110, water: 0, mood: "sea", things: ["palm", "crab", "palm", "rock"], shape: [[0, 45], [.42, 40], [.55, -70], [.82, -90], [.9, 40], [1, 85]] },
  desert:   { name: "The Long Desert", text: "So far! Heavy shots may not reach", width: 1960, gravity: 1,   wind: 0,   lean: 4, mood: "desert", things: ["cactus", "rock", "bones", "cactus"], shape: [[0, 40], [.3, 45], [.5, 110], [.68, 45], [.86, 130], [1, 60]] },
  cliffs:   { name: "Spooky Cliffs",   text: "Two high cliffs, one deep gap",    width: 1420, gravity: 1,   wind: 60,  lean: 7, mood: "spooky", things: ["deadtree", "rock", "grave", "pumpkin"], shape: [[0, 250], [.46, 250], [.52, 30], [.78, 10], [.86, 200], [1, 230]] },
  volcano:  { name: "Hot Volcano",     text: "Steam pushes shots up high",       width: 1500, gravity: 1,   wind: 0,   steam: { width: 190, push: 900 }, lean: 5, mood: "volcano", things: ["deadtree", "rock", "bones", "rock"], shape: [[0, 40], [.45, 45], [.72, 150], [.9, 300], [.94, 300], [1, 235]] },
  peaks:    { name: "Pumpkin Peaks",   text: "Big numbers hide between the peaks", width: 1500, gravity: 1,  wind: 0,   lean: 6, water: 8, stack: [590, 480, 372], mood: "candy", things: ["pumpkin", "deadtree", "grave", "candycane", "pumpkin"], shape: [[0, 62], [.4, 30], [.62, 190], [.8, 400], [.87, 430], [.895, 418], [.915, -40], [1, -60]] },
  giant:    { name: "The Giant Peak",  text: "Castles stuck on the sides!",       width: 1060, gravity: 1,   wind: 0,   water: 30, stack: [890, 775, 672], cling: { from: 120, to: 172, top: 440, foot: 190 }, mood: "redrock", things: ["deadtree", "cactus", "grave", "rock", "bones"], shape: [[0, 0], [1, 0]] },
  moon:     { name: "The Moon",        text: "Everything floats",                width: 1760, gravity: .52, wind: 0,   lean: 2, mood: "moon", things: ["moonrock", "crystal", "moonrock", "alien"], shape: [[0, 40], [.35, 30], [.5, 90], [.62, 15], [.8, 60], [.9, 20], [1, 120]] }
};
