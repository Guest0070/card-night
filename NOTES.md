# Notes for whoever changes this next
- No build step. `K` is the shell, `K.S` the saved profile, `K.games[id]` the games, `S.fun` the levels and looks.
- A solo game that takes chips registers `K.stake(() => chips on the table)`. Set the round's state BEFORE `K.save()`, or the saved note misses the bet and a reload loses it.
- A round reports its end once with `K.over(id, true | false | null)`. Effects never count anything.
- A game with waits needs a round number that `reset()` raises, and every async call must be returned or awaited so a cancelled round ends quietly.
- Never parse a date key without checking for NaN, and expect the clock to jump both ways.
- Anything new in a table's `footer` must also fit the sideways phone layout (222 px wide at 740x360).
- Poker bots are loose on purpose. Do not tighten them, and measure with raises as well as calls: earlier fixes only looked at calls.
- The Android app can't download files, so an exported save is shown as text there (`inApp` in `saves.js`). Only `teenpatti-v1` is copied to the app's own storage; save slots live in the WebView.
- A new CSS function in a custom property breaks silently in an old WebView. Put it inside `@supports`.
- Drawings in `art.js` repeat attributes, which is fine in HTML. Serialise them before using one as an image.
- Lobby animations must stay few: 46 at once halved the frame rate on a slow phone.
- The dealer picks its spot on the far rim from free space, so new seat layouts need no extra CSS. `K.dealt(stage, target)` makes it flick a card, `K.deck(stage)` is where cards fly from.
- The rangoli reads the pot from `.potn`, or counts turns at tables without a pot. A layer that animates must be its own element, so only its transform or opacity changes.
- Page tests run with the clock near noon, so the night owl trophy can't change chip sums.

Tests: `node --test tests/*.test.js`, `python3 tests/page_test.py`, and in `card-night-android`: `npm test` and `cargo test` (in `src-tauri`).
