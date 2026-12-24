# Little Pitch FC: how we work

An original football-manager-lite game (inspired by the feel of handheld pocket football games, but its own name, art and screens). Built in a back-and-forth with the owner.

## Way of working
- **Talk first.** When the owner describes a problem or an idea, discuss it and propose options. Only build once they say go ("do it", "go", "lets do X").
- **Push back.** The owner shares every idea and not all are good, by their own words. Judge an idea first: what it adds, what it costs, and whether a smaller version or nothing is better. Say it plainly, and don't invent objections to good ones.
- **Small steps.** One topic per round. Ask about real design choices; pick sensible defaults for the rest and say so.
- After a change: build, run the checks below, publish the artifact, commit and push to `main`.
- **Keep `tools/ui/smoke.cjs` in step with the UI.** Whenever a screen, id or `data-` attribute changes, update the smoke test in the same commit, and run `npm run ui` before shipping. Throwaway test scripts that click through the UI go stale the moment the layout changes; the one in the repo must not.
- Report honestly: what was measured, what was only seen in screenshots, what wasn't checked.

## Plans
`ROADMAP.md` holds what we've agreed to build, in order, with a status per item. Read it at the start of a session, and update it when a plan changes or an item is done. `AUDIT.md` is a dated snapshot of the whole game; don't rewrite it, add a status note.

## Layout
- `src/js/*.js`: the game, as plain scripts that share one scope. `build.mjs` joins them **in file-name order**, so a file can use what earlier files define. Prefix numbers group them: `0x` data, players and league, `1x` sprites and the broadcast camera, `2x` hub UI, `3x` match engine, `4x` club life (player card and season, the week, club and money, transfers, facilities, goal of the season, the cup and the clubs outside our league), `5x` match rendering, `60-main.js` start-up.
- `src/style.css`, `src/index.template.html`: page and styles.
- `index.html`: **built output**, committed so the game is one file to open or publish. Never edit it by hand: edit `src/`, then `npm run build`.
- `tools/sim/`: headless runner (`headless.mjs` runs the real source in Node with a stand-in DOM), `check.mjs` and `baseline.txt`, `browser-check.cjs`.
- `tools/match-lab/`: match statistics over many seeded matches.
- `tools/ui/smoke.cjs`: UI smoke test (screenshots in `tools/ui/out/`, not committed).

## Commands
```bash
npm install          # once: prettier
npm run build        # src/ -> index.html
npm run format       # prettier on src/
npm run check        # build, then replay 30 seeded matches and compare with tools/sim/baseline.txt
npm run lab          # 3 seasons (36 matches) with statistics; args: seasons, formation or -, first seed
npm run browser-check  # same seeded matches in Chromium; must equal the Node baseline
npm run money        # ten seasons of club money per founding story, from quick results; args: seasons, runs
npm run league       # ten seasons of the AI clubs: squad shape, level and age stay within bounds
npm run ui           # UI smoke test, phone and desktop: every tab and Club section, a swap, a match; fails on page errors or overflow
```

## Determinism rules (the checks depend on them)
- The match engine draws randomness **only** from `R()` (and `rnd`, `ri`, `pick`, `shuffle`, which use it). `startMatch` seeds it, so a seed replays a match exactly, in Node and in the browser.
- `step()` rounds positions and speeds to single precision (`steady`), because Node and the browsers can differ in the last digit of a sine. Keep it.
- A new player's name costs one `R()` draw whatever the lists hold (`pickName`), but his strong foot and technique are read from the name, so a longer list still needs a new baseline.
- Anything visual or cosmetic that must not change a match (looks, animation) uses `RV()`.
- Looks: `HS` and `FACIAL` are stored on players by number, so add new ones at the end. Boots, sleeves and socks come from the player's id (`wears`).
- Never sort with a random comparator (`sort(() => R() - .5)` or `R()` inside a comparator): sort order then differs between JS engines. Use `shuffle`, or draw scores first and then pick.
- Skipping must follow the same simulation path as watching. `M.skip` may only switch off things that don't touch the simulation (recording for the replay).
- Engine events (`emit(type, data)`) are for tools; a listener must never call `R()`.
- Commentary: `say()` sets the chat timer that `chat()` reads, and `chat()` gates some of the engine's dice. So a new
  engine line keeps the same `R()` calls (extend a `pick()` list, or choose the words with `vp()`, which uses `RV()`),
  and colour lines that aren't part of play pass `quiet` (`say(text, big, true)`) so they leave the timer alone.

## Writing in-game text
The docs can be plain and explanatory; the game should sound like people at a little club, not like a manual.
- Let people talk: the chairman (proud, careful with money), the scout (keen, sometimes wrong),
  the groundsman (practical), the youth coach (protective of his kids), the commentator.
- Short sentences. Concrete things over summaries: "the minibus", "the far post", "Tuesday's session".
- No lists of three, no colon-then-list taglines, no "X, Y, then Z" descriptions of what the game is.
- Names and places over general words. Numbers can sit underneath in small print, the voice goes on top.
- No jokes, quips or punchlines. People say ordinary things plainly, the way someone at a small club would.
  Character comes from details (who they are, what they worry about), not from a witty last clause.
- When touching an existing line that reads like a manual, rewrite it in this voice.

## Club identity
`03c-identity.js`: every squad is built for one kind of football (`KINDS`) and suits at least one formation. The manager
(`T.mgr`) is rolled apart from it (`FIT_ODDS`), so his plan can fit well, half, or not at all. `G.prev` is the manager
before the player. New signings for other clubs go through `wantNP` and `shapeTo`, so a club keeps its identity.
What a club likes to play depends on its strength (`TIER`), and `twoDeep` keeps two of the top three from both sitting deep.

## Positions
Eight natural positions: GK, CB, FB, DM, CM, AM, W, ST. Lists filter and count by `GROUPS` (`inGroup`), never by `p.pos`, which is only the line a player was made for.
A player's own position is `p.np`, the one he had before it `p.np2`. Ask `fitAt(p, slot)` or `comfAt(p, slot)`, never `npFit`
on `p.np` alone. `showAt` is the rating to show in a spot (it includes the cost of being out of position); `rateAt` is the
plain one. He learns a position by playing there (`37d-positions.js`).

## Decision preferences
How much players lean towards each choice lives in `PREF` (`src/js/33w-prefs.js`), one named entry per number.
Never merge two entries because they share a value: they mean different things. Add new preferences there, not as bare numbers in the decision code.

## Match orders
`38c-gameplan.js`: the dials (line, press, mentality), at most three jobs, the assistant's remarks. They count for one
match: `G.plan` before kick-off, `M.plan` during it. Never write them to the club's tactics or to `p.ins`; ask `insOf(m)` what
a man on the pitch is told to do. Everything on normal must leave a match unchanged. Each choice shows its price, and the price has to be real.
Orders on an opponent (`33z-orders.js`: `giveOrder`, `dropOrders`) work for either team.
The other manager uses them in `38d-managers.js`; `mgrKind(T)` (sharp, steady, stubborn) follows from his name and needs no save data.
Two kinds of tired (`33v-legs.js`): `m.fit` is what is left in his legs this match, `p.fit` how fresh he is in the week. Never copy one to the other.
Substitutions (`38b-matchday.js`) are asked for (`askSub`), wait in `M.wait` and happen at a dead ball (`subTick`). The squad
list is never swapped. `M.side` holds men beside the pitch, who are only drawn.

## Match time
A match is about 6.5 minutes of football (45 match minutes pass in about 195 seconds of play). Shots are few and
go in often, so goals react strongly to finishing changes and one seed set swings by ±0.5. Judge a goal change
on four seed sets (`npm run lab` with first seeds 1–4, in parallel), not one or two.
Headless probes: code passed as `extra` to `createSim` runs in the game's own scope, so it can call engine
functions and read `M` and `G` directly.

## Keep checks quick
A headless match takes about 1.5 s; the machine has 4 cores. Match the checks to the change:
- Drawing or UI only: `npm run check` (must say same), `npm run ui`, and one targeted screenshot.
- Engine change: lab runs before and after, **in parallel** (`&` and `wait`; four seed sets when goals may move), then check, browser-check, ui.
- Screenshot tests that need a moment (a goal, a replay): step the match at full speed in the page
  (`__lp.step()` in a loop inside `page.evaluate`) up to that moment, then watch only that part.
- No extra probes unless something is unexplained.

## After changing the engine
- Refactor or cleanup: `npm run check` must say **same**. If not, something changed behaviour.
- Intended change: `npm run check` shows which seeds changed. Run `npm run lab` before and after to see what moved (goals, shots, pass completion and so on), then accept with `node tools/sim/check.mjs --update` and commit the new baseline with the change.
- Occasionally run `npm run browser-check` to confirm the browser still matches Node.

## Publishing
The game is published as a claude.ai artifact from the built `index.html` (same link every time).
It is also on GitHub Pages: `.github/workflows/pages.yml` rebuilds from `src/` and publishes only `index.html` on every push to `main` (https://space001000.github.io/Little-Pitch/).
