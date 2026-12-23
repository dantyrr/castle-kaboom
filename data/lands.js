/* LANDS. shape = the hills from your castle to the middle, as [how far along 0 to 1, height]. The other half is a mirror, so it is fair.
   width = how far apart you are. gravity: 1 = normal. wind = the strongest it can blow. water = the height of the sea.
   steam = hot air in the middle that pushes shots up. mood and things = how it looks (see config/theme.js). */
GAME.lands = {
  meadow:   { name: "Green Meadow",    text: "Nice and easy",                    width: 1280, gravity: 1,   wind: 0,   mood: "meadow", things: ["bush", "tree", "flower", "sheep", "flower"], shape: [[0, 40], [.45, 30], [.75, 95], [1, 70]] },
  mountain: { name: "Tall Mountain",   text: "Shoot up and over!",               width: 1400, gravity: 1,   wind: 0,   mood: "mountain", things: ["pine", "rock", "pine", "goat"], shape: [[0, 40], [.42, 50], [.62, 190], [.8, 250], [1, 385]] },
  islands:  { name: "Windy Islands",   text: "Watch the wind",                   width: 1480, gravity: 1,   wind: 110, water: 0, mood: "sea", things: ["palm", "crab", "palm", "rock"], shape: [[0, 45], [.42, 40], [.55, -70], [.82, -90], [.9, 40], [1, 85]] },
  desert:   { name: "The Long Desert", text: "So far! Heavy shots may not reach", width: 1960, gravity: 1,   wind: 0,   mood: "desert", things: ["cactus", "rock", "bones", "cactus"], shape: [[0, 40], [.3, 45], [.5, 110], [.68, 45], [.86, 130], [1, 60]] },
  cliffs:   { name: "Spooky Cliffs",   text: "Two high cliffs, one deep gap",    width: 1420, gravity: 1,   wind: 60,  mood: "spooky", things: ["deadtree", "rock", "grave", "pumpkin"], shape: [[0, 250], [.46, 250], [.52, 30], [.78, 10], [.86, 200], [1, 230]] },
  volcano:  { name: "Hot Volcano",     text: "Steam pushes shots up high",       width: 1500, gravity: 1,   wind: 0,   steam: { width: 190, push: 900 }, mood: "volcano", things: ["deadtree", "rock", "bones", "rock"], shape: [[0, 40], [.45, 45], [.72, 150], [.9, 300], [.94, 300], [1, 235]] },
  moon:     { name: "The Moon",        text: "Everything floats",                width: 1760, gravity: .52, wind: 0,   mood: "moon", things: ["moonrock", "crystal", "moonrock", "alien"], shape: [[0, 40], [.35, 30], [.5, 90], [.62, 15], [.8, 60], [.9, 20], [1, 120]] }
};
