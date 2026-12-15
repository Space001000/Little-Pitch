# Little Pitch FC

A small football-manager game that runs as one HTML file. You train your squad, pick the tactics, then watch your little pixel players try to carry out the plan.

Play it at https://space001000.github.io/Little-Pitch/, or open `index.html` in a browser. Nothing to install; your club is saved in the browser.

## What's in it

- **Your club:** found it with a starting story, a name, colours and a badge; or just get thrown in.
- **The people at the club:** the chairman, your assistant, the scout and the groundsman show you round after founding, explain any screen when you press ?, and drop the odd suggestion on Today.
- **The week:** train or rest on Monday and Wednesday, play on Saturday. Fitness carries over.
- **Training:** drills that each train a couple of stats, extra work for a few players, and hidden growth grades (SSS to D) that you discover as they train.
- **Tactics:** nine formations, five playing styles, a mentality, instructions for single players, set-piece takers and routines, touchline shouts and substitutions during the match.
- **Match engine:** each player decides for himself what he sees and what he tends to do, from his stats, his personality and the situation. The ball has real physics; there are fouls, cards, offside, set pieces and a referee.
- **Players:** ages and growth, natural positions, a strong foot, personality, hidden traits and flaws, their own celebrations, and now and then a player with a story: a veteran who came down, a local prodigy, a specialist, a club legend or a fallen talent.
- **The club:** money, contracts, transfers and scouting, supporters, facilities and a youth academy.
- **Presentation:** pixel art from a tilted broadcast camera, animations, commentary, goal replays and a goal of the season.

## Development

The source is in `src/`; `index.html` is built from it. See `CLAUDE.md` for the layout, the commands and the rules that keep matches reproducible, and `ROADMAP.md` for what's done and what's next.

```bash
npm install
```

```bash
npm run build
```

```bash
npm run check
```

Every match runs from a seed, so the same seed plays the same match, in the browser and headless in Node. `npm run check` replays 30 seeded matches and compares them with a stored baseline; `npm run lab` measures the engine over whole seasons (see `tools/match-lab`); `npm run ui` clicks through every screen on a phone and a desktop size.
