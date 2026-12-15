# Little Pitch FC: roadmap

What we have agreed to build, in order. Plans change as we play; update this file when they do.
Status: ✅ done · 🔨 in progress · 📋 agreed, not started · 💭 idea, still to discuss · ❔ parked

## Next 📋
From the audit (`AUDIT.md`), in the suggested order. Not yet chosen which comes first: sharing-ready (3, 4) or long-term play (1, 2).
1. **Money guardrails:** renewals respect the wage limit and red cash; debt has a real but gentle consequence;
   a board target that doesn't drop with a weakening squad. Money over many seasons is untested.
2. **A living league:** AI clubs renew, release, buy cheaply and promote youth; players retire (ours too).
3. **Saves:** a version number with step-by-step upgrades; export and import.
4. ✅ **First-time guidance / founding a club:** welcome screen, a starting story (Underdogs, Mid-table, Fallen giants: squad level, money, board target), name, colours and a badge editor, the league with every club's character, the chairman and his wish, three players worth knowing, then a one-time tip card per screen (the ? in the header shows them again). "Just throw me in" skips it all. Edit club on Club → Overview. Old saves keep their club, with a badge made from the name.
   - Open: the board's wish is shown but not yet judged at season end.
5. **Management tests in the repo** (only the UI smoke test, `npm run ui`, exists).

## Later 💭
- A cup alongside the league (midweek ties); friendlies on cup days once you're out.
- Promotion and relegation across a few divisions (needs the living league).
- Form and morale across matches; suspensions from cards.
- Loans; scouts who sometimes get it wrong.

## Match look 📋
From the owner's reference recordings: we take the broadcast feel only; art, HUD and screens stay our own.
- 📋 Stadium dressing: made-up sponsors on the boards, a crowd that stands and cheers on goals (a first cheer is in).
- 📋 Goal caption in our own style: minute, scorer, score and the kind of goal ("with a lob", "a header", "a free kick").
- ❔ Goal replays from a second camera beside or behind the goal (owner unsure).
- ❌ Brighter pitch: dropped, the owner likes the pitch as it is.

## Player brain 📋
From the step-back review (December 2026).
- ✅ Memory: a picture in his head (`34c-picture.js`). Players look up now and then and check their shoulder as the ball comes; sightings last a few seconds; runners are pictured further along their run. Passes are aimed at the pictured man, so a stale picture gives a misplaced ball.
- ✅ The on-ball decision preferences in one table (`PREF` in `33w-prefs.js`), each number under its own name. Still in their own files: carries, moments of magic, counters, crosses into the area and off-ball movement.
- Duel memory (separate item): a player remembers who beat him in this match; tackled twice by the same full-back makes a winger more careful against him, beating him makes him bolder.
- Shielding and hold-up play: finish the switched-off "hold" option, so strong strikers can keep the ball under pressure and wait for support.
- ✅ Preferences work the same for good and bad options (a style that likes something no longer makes a bad version of it look worse).

## Open points in the match 💭
Only worth doing if playing shows they matter.
- Few corners (about 1 a match): the ball rarely gets near the byline. About 30% of corners lead to a shot.
- Built-up attacks rarely score: most goals come from mistakes punished within seconds.
- Counter doesn't help an outmatched squad yet: the deep block concedes as many shots as any style.
- Wingers rarely curl one in.
- From the reference video: our players bunch more around the ball; worth measuring (players within 8 m of the ball).

## Done ✅
**The match**
- Players decide on their own: perception, habits and a soft choice between sensible options; carries that bend
  into space; passing with vision and risk; one-twos and third-man runs; build-up, switches and wing play.
- Tackling (standing, slide, shoulder), pressing, marking, fouls, cards, penalties, a referee.
- Moments of brilliance (burst, flair, killer pass, audacious shot), each a skill check that can go wrong.
- Natural positions with stat profiles and position ratings; strong foot; inverted wingers cutting inside.
- Nine formations including roles (holding midfielder, number 10); five styles (Tiki-taka, Direct, Wing play,
  Shoot on sight, Counter); mentality; touchline shouts; three substitutions.
- Set pieces: chosen takers, free-kick plan, corner routines, box runs, aerial duels.
- Stats: pace, shooting, passing, tackling, dribbling, technique, strength, stamina; keepers have reflexes,
  reach, handling and distribution.
- Morale within a match; assists.

**Presentation**
- Tilted broadcast camera following the ball, a close and a wide zoom, a stand with crowd and boards.
- Animations: kicks by type, headers, control, skill moves, keeper dives and distribution, tackles, falls,
  throw-ins, sprint lean, ball squash and streaks, net bulge; 14 celebrations by personality, pile-ons.
- Goal replays (in step with their commentary), replays from the full-time card, goal of the season (top 5 kept).
- Commentary with variety, goal context, form lines and match situations; big moments highlighted.
- Smooth on high-refresh and scaled screens (moving things drawn at screen-pixel precision).

**The club**
- The week: Monday and Wednesday train or rest, Saturday the match; fitness carries over.
- Training: drills, intensity, extra work for 3–5 players (more slots with a better training ground),
  hidden growth grades (SSS–D) discovered through training, traits learned in training, a training report card.
- Ages, growth and decline; injuries (at most 3 at once), a medical room that shortens them.
- Money: cash, wages and wage limit, gates, shop, prize money; a board with a target; contracts and renewals.
- Transfers in pre-season and weeks 7–8; scouting with a watch list and a scout's tip; selling with bids.
- Supporters; six facilities built one at a time with downsides while building; youth day in pre-season.
- Pre-season of three weeks with friendlies (the last one is the hard test); friendlies during the season.

**Interface**
- Phone first: bottom tabs (Today, Squad, Training, Tactics, Club), two columns on desktop.
- Today with "needs attention" warnings; Squad as a pitch with kit sprites and tap-to-swap; player cards with
  portraits; Training as drill cards; Club with sub-tabs and a cash forecast; full-time card with team columns.
- Dark mode.
- Published as a claude.ai artifact and on GitHub Pages.
- ✅ Transfer market: position chips, sort (best, cheapest, youngest, best scouted), Can afford and Watching toggles; cards on the phone, rows on desktop. The scout's tip has a Show me button and now points at a line that is really short, otherwise at the weakest starters.
- ✅ Free agents: built about 7 below your squad (FA_GAP), aged 27–34, with a signing-on bonus of about four weeks' wages. Clubs now and then sell a regular starter at a higher price.
- ✅ Away kits: every club has one (picked in Edit club, or made from its second colour); the away side changes when the shirts look alike, and both fall back to plain white or black.
- ✅ Training list: position chips, sort (by position, best in the drill's main stat, quickest learners, youngest) and an Extra work toggle.
- ✅ Keepers show and train only what they use: the four keeper stats plus pace, strength and stamina (GK_OUT). Their other stats stay in the save, hidden.
- ✅ Scouting about 1.75× faster (SCOUT_DAY), and the scout names the next window's players a week early (the week before mid-season and the last week of the season), with a nudge under Needs attention.
- ✅ Familiarity also grows from matches: +2 for the style played, +1 more if kept from kick-off (FAM_MATCH, FAM_KEPT).
- ✅ Founding info stays: how a club plays on the Today match card and when tapping a club in the League table (with CHAMPIONS and RIVALS labels; champions update each season), and the three Meet-your-squad notes on those players' cards.
- ✅ Player instructions: up to two per player (shooting, passing, dribbling for everyone; wing, full-back, striker and centre-back ones by position), set on Tactics and at half-time from a line-up of their own; Squad's swap bar has an Instructions button that ends the swap. How closely he follows them comes from professionalism, ego and traits (PREF.ins). The commentator mentions an instructed moment at most once per player per half, three a match. Height (tall) now shows on the player card.
- ✅ Curl is a choice: crosses are floated, whipped (bent between keeper and back line, harder to claim) or driven to the near post depending on the box; long and driven passes bend only round a defender on the line, for good technicians. Shots curl for the far corner as before. Keeper dives when the ball is nearly on him; carries end at the line.
- ✅ Dribbling: the ball is played off the front foot, so it no longer trails the dribbler (fast players: ball level or behind 35% → 9% of the time). Goals about 2.2 a match after this, down from 2.7; not tuned yet.
- ✅ Player types, on top of the normal spread (`03b-types.js`): veteran who came down, local prodigy, specialist, club legend, fallen talent. Each club rolls for each (at most 2; about 6–7 per league), weighted by the club's story. Veterans fade fast, cost more and help young players in their position grow; legends lift the home side; fallen talents swing in form and carry a flaw. Backstory shows on the card once known, and an opponent's known one on Today. Existing saves get them only through new arrivals.
- ✅ Headers in open play (`34d-headers.js`, `PREF.head`): flick-ons into a runner's path, knock-downs to a team-mate close by, headed passes under pressure, strikers heading a cross back across goal from a poor angle, and calm defenders heading a cross to a team-mate. About 3 a match; goals down about 0.4 (2.8 → 2.4), not tuned.
- ✅ Back passes: a keeper who doesn't take a back pass cleanly gets another go at it (weak-passer test: 3 own goals in 160 matches before, 0 after).
- ✅ Cut inside: one cut opens the shot, repeated cuts are worth much less (PREF.drib.recut); after a cut the shot gets a lift scaled by room in front, foot, shooting and technique, for as long as the move lasts. Repeated cuts 49% → 3% of decisions after a cut; goals about 2.5 → 2.8 over four test sets.
