# Match lab

Tools for checking how the match engine behaves over many matches, instead of judging it from one game.

- `lab.py` builds `dbg.html`: a copy of `../../index.html` with recording hooks (`dbhooks.js`) for every pass, shot, duel, possession and decision. The real game is not touched.
- `run-matches.js` plays batches of 12 matches headless in Playwright and writes `db_<formation>.json`.
- `crunch.py` turns that file into a summary: goals, shots by distance and kind, pass completion by direction and cover, tackles, possession length, team shape and running.
- `smoke.js` plays a few matches of the real game through the UI and reports goals per match and any page errors.

```bash
./run.sh 3
```

```bash
./run.sh 2 3-5-2
```

```bash
node smoke.js 4
```

Needs Python 3, Node and Playwright with Chromium.

`lab.py` inserts its hooks by finding exact pieces of the game's code. When the engine changes, an insertion point may no longer match: `lab.py` then stops with an `AssertionError` that shows the missing text, and that line in `lab.py` needs updating.
