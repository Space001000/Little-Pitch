/* ---------- legs: two different kinds of tired ----------
   p.fit is how fresh a player is through the week: training and matches take it down, rest brings it back.
   m.fit is what he has left in his legs in this match. Everyone who is rested starts near 100 and runs down
   towards the end; a player who isn't fresh starts lower and empties faster. */
const legsAt = p => Math.min(100, PREF.legs.start + (100 - PREF.legs.start) * (p.fit / 100));
/* how much he uses each moment: running, stamina, a tired week, and more in the last half hour */
function legsUse(m, run) {
  const X = PREF.legs,
    mn = M.t * MPS;
  return (
    ((DT * MPS) / 0.5) *
    X.use *
    (has(m.p, 'engine') ? 0.5 : 1) *
    (1 + (M.teams[m.ti].tactic.press || 0) * PREF.plan.pressLegs) *
    (0.045 + run * 0.1) *
    (1.45 - m.p.sta / 100) *
    (1 + (100 - m.p.fit) / X.stale) *
    (m.gk ? 0.5 : 1) *
    (1 + X.late * clamp((mn - 55) / 35, 0, 1))
  );
}
/* 0 while he still has legs, then slowly up to 1: it costs him pace, touch, passing, shooting and duels */
const tiredOf = m => clamp((PREF.legs.from - m.fit) / PREF.legs.from, 0, 1);
const legsPace = m => 1 - (0.04 * (100 - m.fit)) / 100 - PREF.legs.pace * tiredOf(m);
/* what a match takes out of his week. Running himself empty hurts today, not on Monday: most of it is
   the same for everyone who played as long */
const weekCost = (from, to, min) => (PREF.legs.weekBase * min) / 90 + PREF.legs.week * Math.max(0, from - to);
/* a supersub: fresh against tired legs after the hour, he's a better player than he is from the start */
const superOn = (p, mn) => (mn >= 60 && has(p, 'super') ? PREF.legs.super : 0);
