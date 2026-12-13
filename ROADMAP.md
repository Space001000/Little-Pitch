# Little Pitch FC: roadmap

What we have agreed to build, in order. Plans change as we play; update this file when they do.
Status: ✅ done · 🔨 in progress · 📋 agreed, not started · 💭 idea, still to discuss

## The match (accepted as it is for now)
The simulation is in a good place. Further match work only when playing shows a clear problem.
- ✅ Human decisions (perception, habits, soft choice), carries, passing with vision, wing play, build-up
- ✅ Tackling, pressing, fouls, cards, free kicks, penalties, referee
- ✅ Moments of brilliance (burst, flair, killer pass, audacious shot)
- ✅ Natural positions (CB, FB, DM, CM, W, ST) with stat profiles and a comfort bonus
- ✅ Goal replays from the full-time card

## 1. Set pieces ✅
- Choose takers under Tactics: penalties, free kicks in shooting range, other free kicks and crosses, corners.
  Unset or not on the pitch: the best available player, as now.
- Free kick in shooting range: Shoot / Cross into the box / Taker decides.
- The taker plays from a dead ball: shoot, cross or pass. No dribbling off a free kick.
- Direct free kicks use shooting; crosses and corners use passing. New trait **Dead-ball specialist** makes both better.

## 2. The week, training and growth ✅
Done: the week strip (Mon/Wed/Sat, day by day), fitness carrying over, training sessions (focus, intensity, personal focus),
ages, hidden growth grades with discovery, learning traits in training, basic injuries (max 3 at once per squad).
Also done: friendlies (offers in weeks 3, 7 and 11, on the Wednesday), match-day management (subs, shouts, AI subs).
Later: friendlies on cup days once the cup exists.

**The week has three moments: Monday, Wednesday, Saturday.**
- Saturday is the league match. Monday and Wednesday are yours: training, rest, a friendly, or a cup match.
- Fitness carries over through the week: hard training before a match means tired legs on Saturday.
- Friendlies against lower-division clubs a couple of times a season: on cup days once you are out of the cup,
  and on a few fixed days ("Bridge Rovers fancy a kickabout on Wednesday!"). You can accept or rest instead.
  Good for morale and minutes for the bench; you watch them like a real match.

**Training (no cards, but customisable and with discovery).**
- Squad session: a focus (shooting, passing, defending, fitness, set pieces, a tactic) and an intensity
  (light / normal / hard: more growth, more fatigue, small injury risk).
- Personal focus for up to three players.
- Small "+1" pops after a session; growth also shown on the player card.
- Some traits can be learned when the right focus meets the right player (e.g. Dead-ball specialist from set-piece work).

**Potential per stat: hidden growth grades SSS, SS, S, A, B, C, D.**
- The grade sets how fast a stat grows in training, not where it starts. B is average; most are B or C; S+ is rare; SSS maybe one in a league.
- Age: young players grow fast, peak around 26–29, decline after about 31 (pace and stamina first). Professionalism speeds growth.
- Discovered gradually through training ("seems to pick this up quickly", then a certain grade), through breakthrough
  moments in sessions, and later through scouting (fuzzy at first: "A–SS").
- The dream case: a centre-back with SSS shooting, trained for a season, who becomes the club's free-kick legend.

**Match-day management** (fits here, once rotation matters): three substitutions, touchline shouts
("push up", "calm it down", "get it wide", "shoot more"), tired and out-of-position players visible on the bench screen.

## 3. Money, contracts, transfers, scouting ✅
Done (round A): Club tab with cash, wages and wage limit, transfer budget, fans; gates and wages per week; prize money;
board target and verdict (no sacking); contracts with renewals and players leaving; trialists when the squad gets thin;
3-week pre-season with training and friendlies; a bench that covers every line.
Done (round B): transfer market in pre-season and weeks 7–8 (club players, free agents, young gems), scouting with a
watch list of 3 (knowledge never lost, stat ranges always contain the truth, traits and grades show as it grows),
a scout's tip for your thinnest line, buying (full price or a lower bid), listing and selling with bids,
and a home-crowd lift that grows with attendance.
Done (round C): supporters that grow with results and drive gates and shop income; six facilities (stadium, fan
facilities, training ground, medical room, youth academy, scouting network), one project at a time, each taking weeks
and making its own area a bit worse while it's built, with upkeep per level; base injuries unchanged, the medical room
shortens them from level 2; youth day in pre-season (2–3 academy players) plus an occasional midseason standout;
in the red, the board freezes transfers and building.
Open: loans; scouts who sometimes get it wrong; money balance over many seasons not yet tested.

A middle ground: about five numbers to watch, real trade-offs, no ticket prices or catering.
- Income: home gates (attendance moves with results and fan mood), league prize money, cup runs and friendlies, player sales.
- Costs: weekly wages; contracts of a few seasons that need renewing (a player doing well wants a raise); transfer fees.
- Big club decisions that cost money over time: expand the stadium, youth set-up, a scout, a coach.
- Owner idea: a supporter count that grows with results and drives income (gates and shop sales); club upgrades such as
  training facilities (faster growth), fan facilities (more income per fan), stadium size, youth set-up, scouting.
- The board sets a transfer budget and wage limit each season from expectations.
- Scouting: fuzzy stats and potential grades that sharpen the longer you watch; scouts can hint at hidden traits, and sometimes get it wrong.
- Buying, selling, loans; youngsters coming through each season.

## Next: after the audit (see AUDIT.md) 📋
Order suggested by the audit, to settle after the owner's test season:
1. ✅ Phone-first UI pass, from the mockups (https://claude.ai/artifact/3QJ2v1fRrtMfxJJK87gboL):
   bottom tabs on phone (Today · Squad · Training · Tactics · Club), two columns on desktop; Today with
   "needs attention" warnings (cash runway, contracts, injuries, bids); Squad as a pitch with tap-to-swap,
   bench tiles and player cards; Training as drill cards (X+++ · Y+), growth badges per player and an
   extra-work sheet; Club with sub-tabs (Overview with cash trend and forecast, Transfers, League,
   Facilities, Contracts, Money); season-end card warns who leaves; compact match screen and bottom-sheet
   modals on phone. Covered by `npm run ui`.
2. Money guardrails: renewals respect the wage limit and red cash, debt has a consequence. (The expiring-contract warning is done.)
3. A living league: AI clubs renew, release, buy and promote youth; players retire.
4. Saves: version number with upgrades, export and import.
5. First-time guidance: how to play, a better first screen.
6. Management tests in the repo. (A UI smoke test is in: `tools/ui/smoke.cjs`.)

## 4. Cup, divisions, the long climb 📋
- A cup alongside the league (midweek ties).
- Promotion and relegation across a few divisions.
- Morale and form across matches, injuries, suspensions from cards.

## Smaller items 💭
- 📋 Formation variants (engine work): 4-4-2 diamond, 4-3-3 with a holding midfielder, 4-2-3-1, 4-1-4-1, 3-4-3. Each needs slots, roles, pressing and runs in the engine; the Tactics screen already has room for a swipeable row.
- ✅ Set pieces in the box: corner routine (near post, far post, short), box runs while a cross is in the air, aerial duels (height, strength, Aerial threat, keepers coming for it).
- 💭 Still few corners (~1 a match): the ball rarely gets near the byline. About 30% of corners lead to a shot, which is realistic.
- 💭 Built-up attacks: most goals come from mistakes punished within seconds. Revisit only if it still feels stale after playing.
- Keeper stat split: reflexes, reach (with height), handling, distribution.
- A Counter play style (sits deep, breaks fast).
- Save the best goals: goal of the season, highlights on the player card.
- More animations (throw-in poses, headers, a keeper's kick).
- Personality in celebrations; morale within a match feeding into form.
