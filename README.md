# Little Pitch FC

A tiny football-manager game that runs as one HTML file. You train your squad, set the tactics, then watch your little pixel players try to carry out the plan.

To play, open `index.html` in a browser. Nothing to install; your club is saved in the browser's local storage.

## What's in it

- **League:** 8 clubs play a 14-week double round-robin, with a table and the other weekly results.
- **Training:** one drill a week. Style drills raise how well the squad knows that way of playing.
- **Tactics:** pick a formation (4-4-2, 4-3-3, 3-5-2 or 5-3-2), a playing style and a mentality.
- **Match engine:** each player decides on his own:
  - He weighs passing against dribbling and shooting, based on risk.
  - Players offer support, make runs into the box and run in behind while staying onside.
  - The ball has real physics, and there are offside, throw-ins, corners and goal kicks.
  - Shots are aimed at a spot, and the keeper has to actually reach the ball.
- **Players:** each has 7 personality sliders, hidden traits and flaws that you discover by watching matches, form, a celebration of his own and sometimes a superstition. Tap the **i** next to a player in Squad to open his card.
- **Presentation:** pixel art, a camera that follows the ball, a zoom setting, goal celebrations with an instant replay, and walk-offs at half-time and full-time.

## Development

The source is in `src/`; `index.html` is built from it. See `CLAUDE.md` for the layout, commands and the rules that keep matches reproducible.

```bash
npm install
```

```bash
npm run build
```

```bash
npm run check
```

Every match runs from a seed, so the same seed plays the same match, in the browser and headless in Node. `npm run check` replays 30 seeded matches and compares them with a stored baseline; `npm run lab` measures the engine over whole seasons (see `tools/match-lab`).
