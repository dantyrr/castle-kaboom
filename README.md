# Castle Kaboom

## ▶ [Play it now: dantyrr.github.io/castle-kaboom](https://dantyrr.github.io/castle-kaboom/)

A take-turns castle game for 1 or 2 players on one phone, tablet or computer. Pull back, let go, and knock down the other castle. No ads, nothing to buy with real money, no waiting, and it works without internet.

<p>
  <img src="docs/storm.jpg" width="49%" alt="A handful of candy corn turning into hundreds over two spooky peaks">
  <img src="docs/smash.jpg" width="49%" alt="A castle going up in flames while its little crew float down on parachutes">
</p>
<p>
  <img src="docs/giant.jpg" width="49%" alt="Two castles on wheels clinging to the sides of a giant peak">
  <img src="docs/castles.jpg" width="20%" alt="Picking a castle: stone, treehouse, mud bunker, pillow fort, gingerbread house or pirate ship">
  <img src="docs/phone.jpg" width="20%" alt="Playing on a phone in the long desert">
</p>

## How to play

1. Press anywhere, **pull back** like a slingshot, and **let go** to shoot. A longer pull is a stronger shot. Let go close to where you started to cancel.
2. Aim through the tall **glass panels**: x5, x10, x20 or even x50 turn a few shots into a storm. Smaller panels are worth more but harder to hit.
3. The hoops with balloons change your shot too: BIG, FIRE, BOOM, ZOOM or 2 coins. Red ones are traps: "floaty" ties a balloon to your shot and carries it away. `?` could be either!
4. The panels and hoops **move every turn**, so look before you shoot.
5. Some shots do a trick when you **tap** while they fly.
6. Each hero's **super power** fills up every 4 turns.

The first castle to fall down loses. Knock out the bottom and the top comes down too!

**2 players:** when it's the next player's turn there is a 3 second countdown. Nothing you touch does anything until it ends, so there's time to hand over the phone.

On a computer you can also use the arrow keys to aim and the space bar to shoot. P or Esc pauses.

### Coins

You get paid once, right after your shot, and a little receipt shows why:

| You did this | Coins |
| --- | --- |
| Took your turn | 2 |
| Broke blocks | 1 for every 3 blocks, up to 4 |
| Bonked the rival hero | 2 |
| Hit the lucky duck | 3 |
| Flew through a coin gate | 2 |

Spend them on a special shot (1 to 5 coins each time you use it), or tap **Build** for a bigger launcher, repairs, stronger walls, a bubble shield or a gold mine. Stones are always free, and building doesn't use up your turn. You can fix your castle 5 times in a game.

## What's in it

| | |
| --- | --- |
| **Ways to play** | 2 players taking turns, or a 1 player adventure with 10 battles, 2 difficulties and a secret hero |
| **Heroes** | Sir Stonewall (tough castle), Boomer Bess (bigger explosions), Goldie Pockets (2 extra coins every turn), Eagle-Eye Finn (sees where shots land), Nana Nail (mends the castle), Captain Boom (shoots harder), and one secret |
| **Castles** | Stone castle, treehouse, mud bunker, pillow fort, gingerbread house, pirate ship |
| **Shots** | Stones, candy corn, bouncy balls, bomb, fire pot, stink bomb, cow (or a whole herd), anvil, rockets |
| **Launchers** | Slingshot, catapult, cannon, dragon cannon |
| **Lands** | Green meadow, tall mountain, windy islands, long desert, spooky cliffs, hot volcano, the moon, pumpkin peaks, the giant peak |

## Play without internet

- **Tablet or phone:** open the play link once while online, then choose **Add to Home Screen** (iPhone and iPad: the Share button in Safari. Android: the menu in Chrome). After that it opens like an app, even in airplane mode.
- **Computer:** download [`dist/castle-kaboom.html`](dist/castle-kaboom.html) and double-click it. The whole game is in that one file.

## Change the game

Everything you might want to change is in small text files:

| To change | Edit |
| --- | --- |
| Coins, prices, castle strength, launcher power, how good the computer is, the hand-over countdown (`passSeconds`), how many times you can fix your castle (`max` on the `fix` line) | `config/balance.js` |
| Colors, words, title, and your own pictures or sounds | `config/theme.js` |
| Shots | `data/weapons.js` |
| Gates | `data/gates.js` |
| Heroes and castles | `data/heroes.js`, `data/castles.js` |
| Lands and the shape of the ground | `data/lands.js` |
| The adventure battles | `data/adventure.js` |
| Music | `data/music.js` |

Open `index.html` to try your change. When you like it, run `node tools/pack.js` so the one-file version and the offline version get it too.

`node tools/bots.js lands` (or `castles`, `heroes`, `adventure`, `coins`) makes robot players fight many battles to check that the game is still fair.

## Credits

Made with Claude Code. The art, music and sounds are all drawn and played by the code. Fonts: Pirata One and Kalam, both under the SIL Open Font License.
