# Card night

24 single player card, table, arcade and puzzle games in the browser. Play chips only, no real money.

**Indian favourites:** Teen Patti (14 variations), Rummy, Call break, Andar Bahar, Dragon Tiger, 7 up 7 down

**Casino:** Texas Hold'em, Blackjack, Roulette, Baccarat, Three card poker, Video poker, Hi-lo

**Solitaire:** Klondike, Spider, FreeCell, Pyramid, TriPeaks

**Arcade and puzzles:** Bubble pop, Jewels, Sudoku, Gravity blocks, Gem drop, Mahjong 3D

There is also a daily challenge and a daily wheel.

## Run it

Plain HTML, CSS and JavaScript, with no build step. Serve the folder and open `index.html`:

```
python3 -m http.server
```

Chips, stats and unfinished games are saved in the browser you play in.

## Files

| File | What it holds |
| --- | --- |
| `index.html` | Home screen, shared code, Teen Patti |
| `fx.js` | Particles, lanterns, fireworks, banners |
| `poker.js`, `blackjack.js`, `rummy.js`, `callbreak.js` | One game each |
| `house.js` | The eight games played against the house |
| `patience.js` | Klondike, Spider, FreeCell |
| `peaks.js` | Pyramid, TriPeaks |
| `arcade.js` | Bubble pop, Jewels, Gem drop, Gravity blocks |
| `puzzle.js` | Sudoku, Mahjong 3D |
| `daily.js` | Daily challenge and wheel |
