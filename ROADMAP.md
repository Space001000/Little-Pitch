# Little Pitch FC: roadmap

What we have agreed to build, in order. Plans change as we play; update this file when they do.
Status: ✅ done · 🔨 in progress · 📋 agreed, not started · 💭 idea, still to discuss · ❔ parked · ❌ dropped

## Next 📋
From the audit (`AUDIT.md`). Not yet chosen which comes first: sharing-ready (3) or long-term play (1, 2).
1. **Money guardrails:** renewals respect the wage limit and red cash; debt has a real but gentle consequence;
   a board target that doesn't drop with a weakening squad. Money over many seasons is untested.
2. **A living league:** AI clubs renew, release, buy cheaply and promote youth; players retire (ours too).
3. **Saves:** a version number with step-by-step upgrades; export and import.
4. **Management tests in the repo** (only the UI smoke test, `npm run ui`, exists).
5. **The board's wish** (shown since founding a club) judged at season end.

## Match engine upkeep 🔧
Done on 15 December 2026 (see the Done list); what's left, for when it's worth it:
- Split the other long functions (`ballStep`, `offBall`, `shoot`, `think`) the way `decide` was split.
- Move the choice numbers of shooting, counters and wing play into `PREF` (carries, moments of magic,
  clearances and goal kicks are done).
- Moments of magic, first-time clearances and set pieces still choose on their own. That's deliberate for now:
  magic is meant to be special, a clearance has no team-mate to pick, and set pieces follow the manager's routine.
- Goals drifted down with this round (2.81 → 2.41 on four seed sets). Inside 1.5–3; watch it in play.

## Player brain 📋
- Duel memory: a player remembers who beat him in this match; tackled twice by the same full-back makes a
  winger more careful against him, beating him makes him bolder.
- Shielding and hold-up play: finish the switched-off "hold" option, so strong strikers can keep the ball under
  pressure and wait for support.

## Match look 📋
From the owner's reference recordings: we take the broadcast feel only; art, HUD and screens stay our own.
- 📋 Stadium dressing: made-up sponsors on the boards, a crowd that stands and cheers on goals (a first cheer is in).
- 📋 Goal caption in our own style: minute, scorer, score and the kind of goal ("with a lob", "a header", "a free kick").
- ❔ Goal replays from a second camera beside or behind the goal (owner unsure).
- ❌ Brighter pitch: dropped, the owner likes the pitch as it is.

## Later 💭
- A cup alongside the league (midweek ties); friendlies on cup days once you're out.
- Promotion and relegation across a few divisions (needs the living league).
- Form and morale across matches; suspensions from cards.
- Loans; scouts who sometimes get it wrong.

## Open points in the match 💭
Only worth doing if playing shows they matter. A match is about 6.5 minutes of football (45 match minutes
pass in about 195 seconds of play), so restarts are few by design: about 3 throw-ins, 2 goal kicks and
0.5 corners a match is in proportion. To reach football scorelines in that time, shots are few (5–6 a
match) and go in often (about 40%).
- Built-up attacks rarely score: most goals come from mistakes punished within seconds.
- Counter doesn't help an outmatched squad yet: the deep block concedes as many shots as any style.
- From the reference video: our players bunch more around the ball; worth measuring (players within 8 m of the ball).

## Done ✅
- ✅ Engine upkeep (15 Dec): `decide` split into option builders (136 lines instead of 375), dead hold option
  removed, choice numbers of carries, moments of magic, clearances and goal kicks in `PREF` (with a guard against two
  groups of the same name), and the lab's keeper spells fixed. Headers to a team-mate, knock-downs and throw-ins now
  choose through the same chooser as open play (`sideChoose`): only team-mates he has noticed, aimed where he
  pictures them, with instructions, form and the soft choice. Headers kept 51% → 64%, throw-ins kept 54% → 64%.
  The ball forgets the last pass when a shot is struck or play restarts (`forgetPass`).
**The match**
- Players decide on their own: perception and a picture in their head (`34c-picture.js`), habits, and a soft
  choice between sensible options; all on-ball preferences in `PREF` (`33w-prefs.js`).
- Carries that bend into space and play the ball off the front foot; cutting inside opens the shot (repeated
  cuts are worth much less, and after a cut the shot gets a lift from room, foot, shooting and technique).
- Passing with vision and risk; one-twos and third-man runs; build-up, switches and wing play.
- Curl is a choice: floated, whipped or driven crosses; passes bent round a defender; curled shots to the far corner.
- Headers in open play (`34d-headers.js`): flick-ons, knock-downs, headed passes, headers back across goal,
  defenders heading to a team-mate.
- Tackling (standing, slide, shoulder), pressing, marking, fouls, cards, penalties, a referee.
- Moments of brilliance (burst, flair, killer pass, audacious shot), each a skill check that can go wrong.
- Natural positions with stat profiles and position ratings; strong foot; inverted wingers.
- Nine formations with roles; five styles (Tiki-taka, Direct, Wing play, Shoot on sight, Counter); mentality;
  touchline shouts; three substitutions; up to two instructions per player (`33y-instructions.js`).
- Set pieces: chosen takers, free-kick plan, corner routines, box runs, aerial duels. Throw-ins by the rules
  (the thrower can't play it again first); keepers get a second go at a back pass.
- Keepers dive when the ball is nearly on them.
- Stats: pace, shooting, passing, tackling, dribbling, technique, strength, stamina; keepers have reflexes,
  reach, handling and distribution, and show and train only what they use.
- Morale within a match; assists.

**Players**
- Ages, growth and decline; hidden growth grades (SSS–D); personality; hidden traits and flaws; height.
- Player types on top of the normal spread (`03b-types.js`): veteran who came down, local prodigy, specialist,
  club legend, fallen talent, each with a backstory on the card once known.

**Presentation**
- Tilted broadcast camera following the ball, a close and a wide zoom, a stand with crowd and boards.
- Animations: kicks by type, headers, control, skill moves, keeper dives and distribution, tackles, falls,
  throw-ins, sprint lean, ball squash and streaks, net bulge; 14 celebrations by personality, pile-ons.
- Goal replays (in step with their commentary), replays from the full-time card, goal of the season (top 5 kept).
- Commentary with variety, goal context, form lines and match situations; big moments highlighted.
- Smooth on high-refresh and scaled screens.

**The club**
- Founding a club: a starting story, name, colours, badge editor, away kit, the league with every club's
  character, the chairman and his wish, three players worth knowing, tip cards. "Just throw me in" skips it.
- The week: Monday and Wednesday train or rest, Saturday the match; fitness carries over.
- Training: drills, intensity, extra work for 3–5 players, traits learned in training, a training report card.
- Injuries (at most 3 at once), a medical room that shortens them.
- Money: cash, wages and wage limit, gates, shop, prize money; a board with a target; contracts and renewals.
- Transfers in pre-season and weeks 7–8; scouting (with an early list of the next window's players), a watch
  list and a scout's tip; free agents a level below your squad; selling with bids.
- Supporters; six facilities built one at a time; youth day in pre-season.
- Pre-season of three weeks with friendlies; friendlies during the season.

**Interface**
- Phone first: bottom tabs (Today, Squad, Training, Tactics, Club), two columns on desktop, dark mode.
- Today with "needs attention" warnings and how the next opponent plays; Squad as a pitch with tap-to-swap;
  player cards with portraits; Training as drill cards with filters; Club with sub-tabs and a cash forecast;
  transfer market with filters and sorting; full-time card with team columns.
- Published as a claude.ai artifact and on GitHub Pages.
