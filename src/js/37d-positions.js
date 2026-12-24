/* ---------- learning a position: play somewhere often enough and it becomes yours ----------
   p.lrn: matches played per position he is learning. When he has enough, that becomes his natural position
   (p.np) and the old one stays with him (p.np2). */
const SPOT_AT = {
  CB: 'at centre-back',
  FB: 'at full-back',
  DM: 'in front of the back four',
  CM: 'in central midfield',
  AM: 'behind the strikers',
  W: 'on the wing',
  ST: 'up front'
};
/* how far a position that isn't next to his own is from him */
const FAR_SPOT = 2.5;
/* full matches it takes: 10 at 21, 20 at 28, and past 30 it hardly happens */
function lrnNeed(p, np) {
  const a = p.age,
    n = a <= 21 ? 10 : a <= 28 ? 10 + ((a - 21) * 10) / 7 : a <= 30 ? 20 + (a - 28) * 5 : 30 + (a - 30) * 10;
  return Math.round(
    n * ((NP_NEAR[p.np] || []).includes(np) || (NP_NEAR[p.np2] || []).includes(np) ? 1 : FAR_SPOT)
  );
}
function learnSpot(p, np, f) {
  if (p.pos === 'GK' || np === 'GK' || np === p.np || np === p.np2) return;
  p.lrn = p.lrn || {};
  p.lrn[np] = +((p.lrn[np] || 0) + f).toFixed(2);
  if (p.lrn[np] >= lrnNeed(p, np)) {
    becomes(p, np);
    p.newNP = np;
    G.npDone = { id: p.id, s: G.season };
    if (G.ptr) delete G.ptr.newnp;
  }
}
function becomes(p, np) {
  p.np2 = p.np;
  p.np = np;
  if (np === 'CB' || np === 'FB') p.pos = 'DF';
  else if (np === 'DM' || np === 'CM' || np === 'AM') p.pos = 'MF';
  else if (np === 'ST') p.pos = 'FW';
  else if (p.pos === 'DF') p.pos = 'MF';
  delete p.lrn;
}
/* on his card: the position he is furthest along with */
function lrnTxt(p) {
  const l = Object.entries(p.lrn || {}).sort((a, b) => b[1] / lrnNeed(p, b[0]) - a[1] / lrnNeed(p, a[0]))[0];
  if (!l || l[1] < 1) return '';
  return `Learning ${NP_NAME[l[0]].toLowerCase()}: ${Math.floor(l[1])} of ${lrnNeed(p, l[0])} matches.`;
}
/* other clubs, once a summer: a man who spent the season in another position may have become that */
function aiLearns(T) {
  const sl = FORM[T.tactic.form];
  T.squad.slice(0, 11).forEach((p, i) => {
    if (p.pos === 'GK' || sl[i][2] === 'GK' || fitAt(p, sl[i]) !== 0.5) return;
    if (R() < (p.age <= 23 ? 0.5 : p.age <= 28 ? 0.25 : 0.05)) becomes(p, slotNP(sl[i]));
  });
}

/* ----- the assistant sees a player who might suit another position -----
   Only when a trait and his ratings both point there, once per player, and not more than one every few weeks */
const SPOT_TR = {
  inside: ['W'],
  crosser: ['W', 'FB'],
  show: ['W'],
  poacher: ['ST'],
  play: ['CM', 'AM'],
  wall: ['CB', 'DM'],
  aerial: ['CB', 'ST']
};
/* these traits only come alive out wide, so he may be a touch weaker there on paper */
const SPOT_WIDE = ['inside', 'crosser'];
const HINT_SESS = 6,
  HINT_GAP = 3;
const weekNo = () => (G.season - 1) * 20 + G.week + (G.pre ? 0 : 3);
function hintSpot(T) {
  if (G.npTry && weekNo() - G.npTry.wk < HINT_GAP) return;
  const c = [];
  for (const p of T.squad) {
    if (p.npH || p.pos === 'GK' || p.age > 29 || (p.sess || 0) < HINT_SESS || p.lastYr) continue;
    for (const t of p.tr || [])
      for (const np of SPOT_TR[t.id] || []) {
        if (np === p.np || np === p.np2 || !(NP_NEAR[p.np] || []).includes(np)) continue;
        if (((p.lrn || {})[np] || 0) >= 1) continue;
        const d = ovrNP(p, np) - ovrNP(p, p.np);
        if (d >= (SPOT_WIDE.includes(t.id) ? -2 : 1)) c.push({ p, np, tr: t.id, d });
      }
  }
  if (!c.length) return;
  const b = c.sort((x, y) => y.d - x.d)[0];
  b.p.npH = 1;
  G.npTry = { id: b.p.id, np: b.np, tr: b.tr, wk: weekNo(), s: G.season };
  if (G.ptr) delete G.ptr.tryspot;
}
function spotHint(p, h) {
  /* who cuts in starts on the side of his weaker foot, who crosses on the side of his stronger one */
  const side = (p.ft === 'L') === (h.tr === 'inside') ? 'right' : 'left',
    n = esc(p.name);
  return {
    W: `${n} keeps drifting out to the ${side} in training. Might be worth trying him there.`,
    FB: `${n} is always overlapping down the ${side} in training. He might make a full-back.`,
    ST: `${n} keeps turning up in front of goal in training. Might be worth trying him up front.`,
    CM: `${n} sees passes in training that the others don't. I'd like to see him in central midfield.`,
    AM: `${n} always finds a gap between the lines in training. I'd like to see him behind the strikers.`,
    DM: `${n} wins the ball back all session long. He might do well in front of the back four.`,
    CB: `Nobody gets past ${n} in training. Might be worth trying him at centre-back.`
  }[h.np];
}
