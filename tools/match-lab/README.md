# Match lab

Checks how the match engine behaves over many matches, instead of judging it from one game.

`lab.mjs` plays whole seasons of seeded matches headless in Node, using the game's own source from `src/js` (through `../sim/headless.mjs`). `hooks.js` is added to the game's scope and listens to the engine's events (`emit('pass', …)`, `'shot'`, `'tackle'`, `'tick'` and so on) to record every pass, shot, duel, possession and decision. `crunch.py` then prints a summary: goals, shots by distance and kind, pass completion by direction and cover, tackles, possession length, team shape and running.

```bash
node tools/match-lab/lab.mjs 3
```

```bash
node tools/match-lab/lab.mjs 3 3-5-2
```

Arguments: number of seasons (12 matches each, default 3), our formation (or `-` to keep the default), first seed (default 1). The same arguments always play the same matches, so you can compare before and after an engine change; use a few different first seeds to see how much is luck.

Needs Node and Python 3. A match takes about 1.5 s, so 36 matches take about a minute. Two runs side by side (before and after a change) fit on the machine's cores.

The listeners must only read the match. Calling `R()` from a hook would change the matches it is measuring.
