# Card night

24 single player card, table, arcade and puzzle games in the browser. Play chips only, no real money.

**Indian favourites:** Teen Patti (14 variations), Rummy, Call break, Andar Bahar, Dragon Tiger, 7 up 7 down

**Casino:** Texas Hold'em, Blackjack, Roulette, Baccarat, Three card poker, Video poker, Hi-lo

**Solitaire:** Klondike, Spider, FreeCell, Pyramid, TriPeaks

**Arcade and puzzles:** Bubble pop, Jewels, Sudoku, Gravity blocks, Gem drop, Mahjong 3D

There is also a daily challenge and a daily wheel.

Play it: https://guest0070.github.io/card-night/


**Fun stuff:** 15 win shows, things to throw at other players, talkative bots, surprise visitors, levels, 23 trophies, 21 room themes, 27 card styles and 6 table cloths. Turn it down or off on the Fun stuff page. The code is in `fun.js`, the drawings in `art.js`, themes and card styles in `looks.js`.

## Play with friends

Teen Patti, poker, rummy and call break work on separate phones or browsers. Each person sees only their own cards.

- **Over the internet:** open Play with friends on the website or in the app, host a table and share the code. Game messages pass through a small relay (`card-night-relay/`, a Cloudflare Worker), so it works across different networks, mobile data included. If the relay is down, the devices try to connect to each other directly.
- **In the Android app:** host on the same Wi-Fi or a phone hotspot with no internet. Friends scan the QR code and can join from any browser.

The Android app is in `card-night-android/`, written in Rust. [Download the APK](https://guest0070.github.io/card-night/download/card-night-6.0.0.apk) (Android 7.0 or newer).

Open the file on your phone, allow installs from your browser when Android asks, then tap Install. It has not been tested on a real phone yet, so please open an issue if something breaks.

## Run it

Plain HTML, CSS and JavaScript, with no build step. Serve the folder and open `index.html`:

```
python3 -m http.server
```

Chips, stats and unfinished games are saved in the browser you play in.

## Tests

`node --test tests/*.test.js` checks the rules. `python3 tests/page_test.py` checks the pages in Chrome (needs `pip install playwright`). What changed is in [CHANGELOG.md](CHANGELOG.md).

## Files

| File | What it holds |
| --- | --- |
| `index.html`, `core.css` | The page itself and the shared styles |
| `core.js`, `shell.js`, `room.js` | Shared tools and saved profile, moving between games, shared tables |
| `tp-engine.js`, `teenpatti.js` | Teen Patti: rules and computer players, and its table |
| `fx.js` | Particles, lanterns, fireworks, banners |
| `poker.js`, `blackjack.js`, `rummy.js`, `callbreak.js` | One game each |
| `house.js` | The eight games played against the house |
| `patience.js` | Klondike, Spider, FreeCell |
| `peaks.js` | Pyramid, TriPeaks |
| `arcade.js` | Bubble pop, Jewels, Gem drop, Gravity blocks |
| `puzzle.js` | Sudoku, Mahjong 3D |
| `mini.js` | Four in a Row, Tic Tac Toe, Super Tic Tac Toe, Sliding Tiles, Minefield, Light the Diyas |
| `night-plus.js` | Memory pairs, game search, favourites, recent games |
| `deals.js` | Solitaire deals with a checked solution, and the hint coach |
| `saves.js` | Saved games: six slots, export, import |
| `club.js` | Styles for the coach, power-ups, theme picker and the added pages |
| `dealer.js` | The dealer at the card tables and the rangoli on the cloth |
| `simple.js` | The phone menu, the short start screen, tap to hurry and the small buzz |
| `diwali.js` | The look: colours, frames, buttons, home page and the background of each game. Loaded last |
| `daily.js` | Daily challenge and wheel |
| `mp.js` | Play with friends: rooms, codes, connections |
| `peerjs.min.js` | PeerJS library, MIT licence |
