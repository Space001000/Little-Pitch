# Little Pitch FC: roadmap

What we have agreed to build, in order. Plans change as we play; update this file when they do.
Status: ✅ done · 🔨 in progress · 📋 agreed, not started · 💭 idea, still to discuss · ❔ parked · ❌ dropped

## Next 📋
Reviewed on 15 December 2026, after the engine upkeep. In order:
1. ✅ **A first session that isn't overwhelming.** First outside feedback (a colleague, 15 December): "the menu is
   overwhelming, but the footballers are amazing". Built as a guided tour by people at the club (screens unchanged),
   the ? explaining the screen you're on, and daily pointers on Today. See Done.
2. ✅ **Money and the board:** renewals respect the wage limit (and in the red only at his current wage or less),
   with a cheaper one-year deal; four weeks in the red and the chairman clears the debt once a season, after that the
   board lists the highest earner, and either way next season's budget shrinks; the target is the squad's rank with a
   place of slack in the top half, worded as a chairman would ("a top-half finish"); the wish ("Entertain the crowd"
   replaced "Play good football") is followed on the Overview and judged at season end; `npm run money`.
   The fallen giant starts with £1.8m and 8,500 supporters, so its first season is tight but usually stays out of
   the red. Open: without spending, cash
   grows by about £0.5–1m a season.
3. ✅ **A living league:** each summer players retire from 33 (keepers 35); yours tell you a season ahead. AI clubs let go one or two spare players, bring up academy youngsters, fill gaps from the released players or from outside, and now and then a bigger club buys a smaller club's best young player. Clubs drift back towards their level (signings when weak, players leaving for higher up when strong, slower growth above their level). An "Over the summer" card tells the news, and up to four released players join the pre-season market. `npm run league` checks ten seasons: squads 15–20, every line filled, level within reach, average age 22–30.
4. ✅ **Suspensions:** a red card means missing the next league match (a straight red two), and a third league booking one. Friendlies don't count, and everything is cleared each summer. Straight reds are rare (a foul that stops a man through on goal, or a late slide from behind), about one a team every eight matches. Banned players are left out like injured ones; the squad cards, player card, Today and "Needs attention" show it, and the assistant warns when a starter is one booking away. The other clubs' cards are rolled per player from their results.
5. ✅ **The County Cup:** sixteen clubs, four Wednesdays (weeks 2, 5, 9, 13), an open draw after every round, a level
   tie goes straight to penalties (`37b-shootout.js`). The outside clubs (`EXT_CLUBS` in `47-cup.js`) are fixed, with
   their own level: four from the divisions above and eight local sides, four of whom enter the cup. Friendlies and
   pre-season opponents are these same clubs, no longer built from our own rating. Cup bookings count separately.
6. The step back of 22 December, in this order:
   - ✅ **Names:** 1,113 surnames and 625 first names from 25 countries, so nobody shares a surname in a new game; a dice
     for the club name and the stadium name; every club has a stadium, named on Today and at kick-off.
   - ✅ **Game time:** growth, form and games go by the minutes played; the full-time card says who grew. A good player
     left out for about four matches asks for games; three more and he is unhappy: his form drops and he won't renew.
     Two matches of at least a half settle it (`37c-minutes.js`).
   - ✅ **Sprite variety:** 16 hairstyles, five kinds of facial hair, hair that suits the skin tone, dyed hair now and
     then, grey from 32 on, coloured boots, long or short sleeves, low socks, and an armband for the best leader.
   - ✅ **Animations:** every pose looked at. Redrawn: the run (six frames) and a separate walk, slide tackle, arms in
     the air, chip, knee slide, lying down and getting up. New: hands on the head or knees after a miss, keepers
     claiming, holding and smothering the ball, appeals, the conceding side, full time, and linked arms in a
     shoot-out. A frame can mix arms and legs ('hh|r2'); reactions run on `M.rt` and pick with `RV()`.
   - **Manager instructions**, for one match at a time:
     - ✅ Round 1: a Match plan before kick-off and a Game plan during it (beside the pitch on a wide screen): line, pressing
       and mentality, at most three jobs for our own players, subs on the second tab. The shouts are gone. Subs wait on the
       touchline for the next dead ball, and the line-up stays as it was. A hurt player stays down, limps under a red
       cross, and is out longer the longer he plays on. The assistant speaks up about twice a match, and for every injury.
     - ✅ Round 2: jobs on opponents (`33z-orders.js`): man-marking (a slower marker leaves more room) and doubling up, from
       "Their team" on the same screen; the assistant suggests it when somebody has had two good chances. Measured against
       Adeniyi in the owner's own team: 3.4 goals a match without orders, 2.1 man-marked, 2.9 doubled up on (about 48 matches each).
     - ✅ Round 3 (`38d-managers.js`): sharp managers react within minutes, steady ones later or at half-time, stubborn ones
       never; the club page says which. Sharp and steady ones mark a man who has scored all season from kick-off. Adeniyi:
       3.4 goals a match against a stubborn manager, 2.1 against the others. Goals overall unchanged (2.1).
   - ✅ **Tired legs** (`33v-legs.js`): what a player has left in a match (`m.fit`) is separate from how fresh he is in the
     week (`p.fit`). An average starter ends on about 47, low stamina on 33, Engine on 75; the weekly cost of a match stayed
     the same (about 14). Below 70 it costs pace, touch, passing, shooting, duels and marking, gradually. Supersub trait:
     about one player in 25. Goals unchanged within luck (2.35 → 2.15); no measurable rise in late goals.
7. **A transfer market worth using** (before the divisions; measured 22 December: 0.3 club players per window who
   improve the team are affordable, against 2.8 free agents):
   - ✅ **Club pages** (`48-clubs.js`): every club's squad, form and way of playing, from the table, Today, cup ties and
     offers; watch a player or ask his price. Sold players are marked, named on Today and in the commentary. Clubs
     have their own transfer money and only bid when they have a use for him. Signing, selling and summer departures
     no longer reshuffle our line-up (`keepXI`).
   - 📋 **Deals:** a budget that follows the cash, 80% of sales into it, paying in two parts, counter-offers, reasons a
     player is available. The money test gets a manager who buys.
   - 📋 **Later:** loans, swaps, rivals for the same player, a busier end of the window. Loans after the divisions.
   - 📋 **The team you inherit:** a previous manager with a formation and style the squad was built for (now 3.3
     starters are out of position in the opening 4-4-2, and no formation fits well in six out of ten new clubs).
8. **Promotion and relegation** across a few divisions (needs 3), with a stadium that grows on screen.
9. **Saves that survive updates:** a version number with step-by-step upgrades; export and import. Not urgent
   for the owner; matters once other people keep a club going.
- **Scouts who are sometimes wrong:** an early read can be a grade off and corrects itself as he keeps watching.
- Tests come with each item (for example the money test above), not as a separate item.

## Player brain 📋
- Duel memory: a player remembers who beat him in this match; tackled twice by the same full-back makes a
  winger more careful against him, beating him makes him bolder.
- Shielding and hold-up play, so strong strikers can keep the ball under pressure and wait for support.

## Match look 📋
From the owner's reference recordings: we take the broadcast feel only; art, HUD and screens stay our own.
- 📋 Stadium dressing: made-up sponsors on the boards, a crowd that stands and cheers on goals (a first cheer is in).
- 📋 Goal caption in our own style: minute, scorer, score and the kind of goal ("with a lob", "a header", "a free kick").
- ❔ Goal replays from a second camera beside or behind the goal (owner unsure).
- ❌ Brighter pitch: dropped, the owner likes the pitch as it is.

## Match engine upkeep ❔
Parked: do these only when working in that code anyway.
- Split the other long functions (`ballStep`, `offBall`, `shoot`, `think`) the way `decide` was split.
- Move the choice numbers of shooting, counters and wing play into `PREF`.
- Moments of magic, first-time clearances and set pieces choose on their own, deliberately: magic is meant to be
  special, a clearance has no team-mate to pick, and set pieces follow the manager's routine.

## Open points in the match 💭
To measure again, not to build. A match is about 6.5 minutes of football (45 match minutes pass in about 195
seconds of play), so restarts are few by design (about 3 throw-ins, 2 goal kicks and 0.5 corners a match), and
shots are few (5–6 a match) and go in often (about 40%).
- Goals drifted from 2.81 to 2.41 with the engine upkeep (four seed sets). Inside 1.5–3; watch it in play.
- Built-up attacks used to rarely score; build-up play, cutting inside and headers have changed that since.
- Counter used to not help an outmatched squad; written before the Counter style was built.
- Our players may bunch more around the ball than in the reference video (players within 8 m of the ball).

## Dropped ❌
- Loans: a lot of system for little fun at this size.
- "Form and morale across matches": form already carries over between matches; only suspensions were missing.

## Done ✅
- ✅ Guided tour and pointers (15 Dec, `23-tour.js`): after founding a club, seven steps from the chairman, assistant
  manager, scout and groundsman, each pointing at the real part of the screen (skippable). The ? in the header
  explains only the screen you're on. On Today, at most one pointer a day from the same people (for example building
  work in pre-season, a style the players don't know yet, nobody on extra work), each once a season, with Show me.
  Replaces the old one-off tip cards. Staff get a name and a pixel portrait per club.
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
- ✅ Tour covers each screen properly (2–5 steps): bench, intensity, extra work, mentality, player instructions, set pieces, club money, scout's tip, selling.
- ✅ Advantage: a foul on a player who keeps the ball high up the pitch is waved on, with any booking at the next stoppage. A better dribbler beating his man cleanly is fouled less often, unless the defender lunges from behind, is the last man or is a hothead (PREF.foul).
- ✅ Previous manager and club identity: squads built for a kind of football, managers who fit it well, half or not at
  all (about 40/35/25 for a mid-table club), an inherited plan, a favourite and a man he never used, dice on the squad
  screen, managers on club pages who can be sacked after a poor season. Auto-pick swaps players until the eleven can't
  get better, and only uses a keeper outfield when there is nobody else.
- ✅ Learning positions: enough matches in another position and it becomes his own (10 at 21, 20 at 28, hardly past 30),
  the old one stays as a second. Match growth follows the position played. The assistant now and then suggests one, when
  a trait and his ratings both point there. The rating on the pitch includes the cost of being out of position.
- ✅ Club styles follow strength: strong clubs mostly have the ball, weak ones mostly sit deep or go long.
- ✅ Running redrawn: eight frames, straight legs with one bend at the knee, stiff boots, a soft bounce.
- ✅ Names on the pitch: your players' surnames under their feet, with a Names button to switch them off. Goal lines now fit how the goal went in.
- ✅ Shots and keepers: each shot's flight is worked out with the real ball physics (strikeFor/flight in 33-shooting.js) and the keeper has to reach that path in time (keeperMeet). Low shots skid along the grass, curlers bend about twice as much, chips need a keeper well off his line, and a hard-struck ball leaves a trail along its real path.
- ✅ Keepers stay in front of their goal line (GK_LINE), so a catch can't end up behind it and turn into an own goal when he passes.
- ✅ Throw-ins are thrown: from both hands over the head, in an arc to a team-mate's knees (kind 'throw' in 32-ball.js).
- ✅ Tilted poses stay on the ground (drawGuy in 10-sprites.js): small leans turn around the feet, big ones come down until the body touches the grass.
- ✅ Parries go away from goal (pushAway in 33-shooting.js). Now and then a hard shot or poor handling still lets one squirm in (squirms, PREF.squirm).
- ✅ Finishing and saving (PREF.keeper): keepers fill more of the goal the better their reach, block more when they are close to the shooter, and poor finishers hit it at them more often up close. Goals 2.05 → 1.88 a match.
- ✅ One-on-ones with the keeper (`gkDuel`, `roundsKeeper` in 35a-duels.js): dribbling, technique and pace against reflexes and reach. He smothers it, spills it, or is left on the ground. Men who can't dribble shoot sooner.
- ✅ Attacking mid is a natural position (AM). Central mids fill in at DM, AM and W, no longer up front. Lists filter by GK, DF, MF, W, ST, and the scout's tip counts that way for your formation. Older saves: `findAMs`.
- 💬 Ratings: shift weight per position towards what wins matches (a winger's stamina and passing weigh a lot now). Waits until the new keepers have been played with.
