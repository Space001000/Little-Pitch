# Little Pitch FC: audit, December 2026

> **Status (15 December 2026):** this is a snapshot. Since then the phone UI (section 1) has been rebuilt,
> the expiring-contract warning (section 4) added and founding a club built (section 4). Sections 2, 3, 5 and 6
> still stand; `ROADMAP.md` tracks them. A review of the match engine follows at the end of this file.

A look at the whole game after phases 1–3. Nothing in the game was changed for this.
Everything below was checked by playing the real game in a browser (iPhone 13 size for the UI,
six-season runs for club life) or by reading the code. Where something is my judgement, it says so.

## 1. Phone (the biggest problem)

Measured at iPhone 13 size (390 px wide):

| Screen | What happens |
|---|---|
| Hub | The pitch preview fills the whole first screen. Train / Rest are below it. |
| Tabs | Six tabs in a sideways-scrolling strip: **Transfers and Club are off-screen** at first. |
| Squad | 13 columns; only Slot, #, Player, Age, Ovr, PAC and SHO fit. The rest sits behind a sideways scroll. 15 tap targets under 32 px (the round "i" buttons). Swapping players is "tap one, tap another", with no hint while doing it. |
| Tactics | About 2,700 px tall (3.2 phone screens): each formation is a big card with its own mini pitch. |
| Transfers | About 3,360 px tall. The market table loses its right-hand columns (rating, price). |
| Club | About 3,900 px tall (4.6 screens): KPIs, board, six facility cards, contracts, wage table, money log in one scroll. Contract buttons stack in tall columns. |
| Youth day | Shown in the narrow side panel: each player's stat grid wraps into a tall, cramped block. |
| Match | Header plus scoreboard take a third of the screen; the pitch is cropped; 9 control buttons sit below it, and the commentary is below the fold. |
| Full-time card | Long, but scrolls fine; it's the most phone-friendly screen. |

There are two CSS breakpoints (860 px and 700 px), but the layout is a desktop layout that stacks.

## 2. Club life over six seasons

Two extreme managers, six seasons each, every match skipped, no transfers:

**Hands-off** (signs one youngster a year, never renews contracts):

| Season | Finish | Points | Cash | Supporters | Wages/wk |
|---|---|---|---|---|---|
| 1 | 3rd | 25 | £2.9m | 7,400 | £196k |
| 2 | 7th | 16 | £3.8m | 8,000 | £153k |
| 3 | 6th | 10 | £5.1m | 7,850 | £139k |
| 4 | 8th | 2 | £6.3m | 6,660 | £86k |
| 5 | 8th | 0 | £8.2m | 5,450 | £17k |
| 6 | 8th | 0 | £9.9m | 4,470 | £15k |

The squad quietly dies: contracts run out, cheap trialists replace them, and by season 5 the team loses
every match while cash piles up with nothing to spend it on automatically. The board was "pleased:
target met" in season 3 at 6th, because its target follows the squad's own (falling) rating.

**Renews everyone** (every 2-year renewal offered):

| Season | Finish | Points | Cash | Wages/wk | Squad |
|---|---|---|---|---|---|
| 1 | 6th | 16 | £1.6m | £200k | 16 |
| 2 | 6th | 13 | £1.0m | £219k | 17 |
| 3 | 8th | 13 | −£0.8m | £257k | 18 |
| 4 | 7th | 9 | −£3.0m | £291k | 19 |
| 5 | 6th | 14 | −£5.6m | £323k | 20 |
| 6 | 3rd | 22 | −£7.4m | £338k | 20 |

Renewals ignore the wage limit and the red-cash freeze, and wages climb every renewal, so debt grows
without limit. Being £7m in the red costs nothing except frozen transfers and building.

A sensible manager (the earlier two-season test) stayed around £1.8–2.1m, so the middle works.
The problem is the edges: neglect isn't flagged, and overspending isn't stopped.

## 3. The rest of the league

- AI clubs renew every player forever, never buy, sell, retire anyone or bring in youth. Each season
  their players age a year and grow a bit; from 31 they decline. Over many seasons the whole league
  grows old together and never refreshes.
- Players never retire, ours included.
- The board's target is "your squad's rating rank", so a weakening squad gets an easier target.

## 4. A newcomer's view (judgement)

- The first screen of a new club is youth day: deciding on 16-year-olds before you've seen your squad.
- No help or explanation anywhere for: Ovr, familiarity, growth grades (SSS–D), natural position colours,
  shouts, set-piece settings, scouting knowledge, facilities' downsides. Most are explained in a
  sentence on their own screen, but there's no "how to play" and nothing tells you what matters first.
- A week is about 4 taps plus a match. Watching every match at 1× is about 5 minutes, so a season of
  17 weeks is roughly 1½ hours. Fine for you; for friends trying it, the first fun moment (a goal they
  feel responsible for) may be far away.
- Contracts expiring is the biggest silent trap (see the hands-off run): nothing warns you during the
  season that half your squad is about to leave.

## 5. Saves

- One save key (`littlepitch.v1`), version 1 since the start. Every change since has been patched in at
  load time in a few places (persona, club, facilities). There's no migration step and no way to
  export or back up a save. A crash while loading would leave a player stuck with no way back short of
  "Start a new club".
- Today you start a new club after big changes. That won't work once friends play.

## 6. Code and tests

- 30 source files, about 8,600 lines. The match engine (31–39) is the biggest part and the best
  tested: seeded matches, browser check, match lab.
- The management side (20-hub, 40, 41, 42, 43, 44) has **no tests in the repo**. My browser scripts
  (UI click-through, season runs) live in a temporary folder and disappear with the session.
- UI code builds HTML strings in long functions, and click handling is spread over several files
  (40-card-season handles modal clicks for many features). Workable, but it'll get harder with every screen.

## 7. The match (known, for completeness)

- Goals about 1.9–2.1 a match. Your team, from its starting level, scores about 0.7 and concedes about 1.25
  in the lab (the lab never rests players, so it's pessimistic).
- Most goals come from mistakes punished within seconds; set pieces give about 10%; about one corner a match.
  You accepted this for now.

## 8. Suggested order (judgement)

1. **Phone-first UI pass**: the hub, tabs, squad and match screen first; then Club, Transfers and Tactics
   split into smaller sections.
2. **Economy guardrails**: renewals respect the wage limit and red cash; a real but gentle consequence for
   debt; a warning for expiring contracts; a board target that doesn't drop with your squad.
3. **A living league**: AI clubs renew, release, buy cheaply and promote youth; players retire.
   This also matters for phase 4 (divisions only work if clubs change).
4. **Saves**: a version number with step-by-step upgrades, plus export/import.
5. **First-time guidance**: a short how-to-play and a sensible first screen.
6. **Tests in the repo** for the management side (the browser scripts I already have).
7. Then phase 4, with the vision page written after your season.

---

# Match engine review, 15 December 2026

After a day of fixes made as they came up (curl, dribbling, player types, throw-ins, headers, back passes,
cutting inside), a step back over the match code. Nothing was changed for this review. Numbers come from the
lab (`npm run lab`, 36 matches per seed set, four seed sets); the rest is from reading the code and is judgement.

## What a match is
- **About 6.5 minutes of football.** 45 match minutes pass in about 195 seconds of play
  (`MPS = 0.3 / TEMPO`), and players and ball move at real speeds.
- So there are few restarts, and that's in proportion: per match about 3 throw-ins, 2 goal kicks and
  0.5 corners (a real 90 minutes has about 40, 15 and 10).
- To end up with football scorelines in that time, shots are few and go in often: 5–6 shots a match,
  about **40% scored** (real football: about 10%). From 12–18 m nearly 60% go in.
- Consequence: every change that touches finishing moves goals by 0.3–0.5, and one seed set of 36 matches
  swings by ±0.5 on its own (today, the same change measured 3.36 on one set and 2.33 on another).
  Two seed sets are not enough to judge a goal change.

## How a choice gets made
The main road is `decide()` (`34-decisions.js`): he looks up (his picture of team-mates), the options are
built (shot, passes, through balls, balls down the line, crosses, carries, clearance), habits and
instructions are added, dribbles are narrowed to his best two, and a soft choice picks one, fuzzier for
unaware or unsettled players.

Next to it are about ten side doors that choose on their own:
first-time clearances, headers (`headPlay`, `headToMate`), moments of magic (`sparkCheck`), the first touch
forward (`touchForward`), throw-ins (`throwBall`), corners, free kicks, goal kicks, and off-ball runs in
counters and wing play.

- The side doors use **true positions**: a header or a throw-in sees everyone perfectly, while a pass in
  open play only finds team-mates he has noticed.
- They don't use the player's **instructions or form**, or the soft choice: each has its own dice.
- That's how today's fixes kept landing: each door was tuned on its own, and the doors don't know about
  each other (the cut-inside shot needed a probe to see why it lost to another cut).

## How easy the code is to follow
- The longest functions: `decide` (375 lines), `ballStep` (264), `offBall` (227), `shoot` (202),
  `think` (176), `contests` (163). Each has natural seams.
- A shot's appeal comes from seven places: shot value, habits (ego, cut inside, rocket, close range,
  style), instructions, a moment of magic, form, morale, and the curl choice. Each makes sense; together
  they're hard to predict.
- `PREF` holds the on-ball preferences, but choice-like numbers are still bare in carries (about 100),
  shooting (about 120), moments of magic (about 60), counters and wing play. Physics and distances can stay
  in the code; choices belong in `PREF`.

## Leftovers
- The "hold" option is switched off with `if (false && …)` (shielding is on the roadmap).
- The ball's flags aren't reset in one place: `b.land`, `b.pq` and `b.whip` can carry over past a tackle or
  a restart. Nothing wrong was seen from it, but it's the kind of thing that causes an odd moment.
- A player's short-lived flags (carry, cut inside, lay-off plan, moment of magic, header) are cleared in
  different places.
- The lab shows a negative spell duration for keepers (a lab bug, not a game bug).

## Suggested order (judgement)
1. **Tidy-ups that change nothing** (`npm run check` must say same): one ball-reset helper, split the
   longest functions, move choice numbers into `PREF`. Cheap, and makes the rest easier.
2. **One way into a decision:** let the side doors offer their options to the same chooser, through the same
   picture, with instructions and form. This changes matches and needs measuring.
3. **Measure on four seed sets** for anything that touches goals.

**Status, 15 December 2026 (later):** suggestions 1 and 2 above are largely done. `decide` is split, the hold option
is gone, carries, magic, clearances and goal kicks have their numbers in `PREF`, and headers, knock-downs and
throw-ins choose through `sideChoose`. The ball resets with `forgetPass`. Still open: the other long functions,
shooting's numbers, and magic, clearances and set pieces choosing on their own (deliberately, for now).
