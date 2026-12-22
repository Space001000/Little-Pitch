/* ---------- player instructions: what the manager asks one player to do more or less of ----------
   Stored on the player (p.ins = { key: -1 | 1 }), at most two. An instruction only counts in a position
   where it makes sense, and how closely he sticks to it comes from his personality and his traits.
   With no instructions every hook below returns 0 or 1 and draws no dice, so matches without them play out as before. */
const INS_MAX = 2;
const INS = {
  sho: { n: 'Shooting', less: 'Work it closer', more: 'Shoot when he can', fits: () => true },
  pas: { n: 'Passing', less: 'Keep it simple', more: 'Look for the killer ball', fits: () => true },
  drb: { n: 'Dribbling', less: 'Move it on quickly', more: 'Take his man on', fits: () => true },
  wing: {
    n: 'On the wing',
    less: 'Stay wide and cross',
    more: 'Cut inside',
    fits: s => wideS(s) && s[2] !== 'DF'
  },
  fb: { n: 'Going forward', less: 'Stay back', more: 'Overlap', fits: s => wideS(s) && s[2] === 'DF' },
  st: { n: 'Movement', less: 'Drop deep', more: 'Run in behind', fits: s => s[2] === 'FW' },
  cb: {
    n: 'Defending',
    less: 'Hold the line',
    more: 'Step out to his man',
    fits: s => !wideS(s) && s[2] === 'DF'
  }
};
/* what he is asked in this match: a job from the game plan goes over his standing instructions */
const insOf = m => m.ins || m.p.ins;
const wideS = s => Math.abs(s[1] - 0.5) > 0.25;
/* traits that make an instruction come naturally (+) or go against the grain (−) */
const INS_FIT = {
  sho: { 1: ['rocket', 'poacher'], '-1': ['rocket'] },
  pas: { 1: ['play'], '-1': ['play'] },
  drb: { 1: ['show'], '-1': ['show'] },
  wing: { 1: ['inside'], '-1': ['crosser'] },
  st: { 1: ['poacher', 'speed'], '-1': ['play'] }
};
const insFits = (key, s) => !!s && s[2] !== 'GK' && INS[key].fits(s);
/* how closely he follows it, 0.2 to 1: professionals do as they're told, big egos do their own thing */
function insFollow(p, key, lv) {
  const ps = p.ps,
    f = INS_FIT[key] || {},
    likes = (f[lv] || []).some(t => has(p, t)),
    against = (f[-lv] || []).some(t => has(p, t)) && lv === -1;
  return clamp(
    PREF.ins.followBase +
      PREF.ins.followPro * ps.pro -
      PREF.ins.followEgo * ps.ego +
      (likes ? PREF.ins.followTrait : 0) -
      (against ? PREF.ins.followTrait : 0),
    0.2,
    1
  );
}
/* the instruction's pull for this player where he is playing: −1..1, 0 when he has none or it doesn't fit */
function insK(m, key) {
  const lv = insOf(m)?.[key];
  if (!lv || m.gk || !insFits(key, m.sl)) return 0;
  return lv * insFollow(m.p, key, lv);
}
/* a chance scaled by the instruction: more → up to (1 + amt)×, less → down to (1 − amt)× */
const insMul = (m, key, amt) => Math.max(0.1, 1 + amt * insK(m, key));
/* added to an option's value next to his habits */
function insBias(m, o, D) {
  if (!insOf(m)) return 0;
  let v = 0;
  const P = PREF.ins;
  const s = insK(m, 'sho');
  /* shooting scales the shot's own value, like a Shoot on sight team does, so it tells at range too */
  if (s && o.k === 'shoot' && (s < 0 || D < 30))
    v += tilt(o.v, s > 0 ? 1 + P.shoot * s : 1 + P.shootLess * s * (D > 16 ? 1 : 0.4)) - o.v;
  const pa = insK(m, 'pas');
  if (pa && o.k === 'pass') {
    if (o.kind === 'through' || o.kind === 'long' || o.line) v += pa * P.passBold;
    else if (o.kind === 'pass') v -= pa * P.passSafe;
  }
  const d = insK(m, 'drb');
  if (d && o.k === 'drib') v += d * P.drib;
  const w = insK(m, 'wing');
  if (w) {
    if (o.k === 'drib' && o.cut) v += w * P.cutIn;
    else if (o.k === 'drib' && fx(o.px, m.ti) > fx(M.ball.x, m.ti) + 1) v -= w * P.line;
    if (o.kind === 'cross') v -= w * P.cross;
  }
  const fb = insK(m, 'fb');
  if (fb && o.k === 'drib' && fx(o.px, m.ti) > fx(M.ball.x, m.ti) + 1) v += fb * P.fbCarry;
  return v;
}
/* the commentator notices now and then: once per player per half, three a match, never the same line twice */
const INS_LINES = {
  sho: [
    n => `${n} has a go again. He's been told to shoot when he sees the goal.`,
    n => `Another one from ${n}. The bench wants him shooting.`,
    n => `${n} doesn't think twice and shoots.`
  ],
  pas: [
    n => `${n} looks for the killer ball, like he's been asked to.`,
    n => `Ambitious from ${n}, trying to split them open.`,
    n => `${n} goes for the difficult pass again.`
  ],
  drb: [
    n => `${n} runs at his man. He's been told to.`,
    n => `${n} takes him on again.`,
    n => `The manager wants ${n} running at them, and he is.`
  ],
  wing: [
    n => `${n} comes inside onto his good foot, as planned.`,
    n => `${n} cuts in from the flank again.`,
    n => `In off the wing comes ${n}.`
  ],
  wingL: [n => `${n} stays wide and gets the cross in.`, n => `${n} hugs the touchline and whips it in.`],
  fb: [
    n => `${n} gets forward on the overlap again.`,
    n => `${n} is up and down that flank all day.`,
    n => `Off goes ${n} down the outside.`
  ],
  st: [
    n => `${n} spins in behind, he's been doing that all game.`,
    n => `${n} makes the run in behind again.`,
    n => `${n} is on the shoulder of the last man, waiting.`
  ]
};
function insSay(m, key) {
  if (m.ti !== 0 || M.skip || !insOf(m) || RV() > PREF.ins.sayChance) return;
  const c = (M.insSaid = M.insSaid || { n: 0, who: {}, used: {} }),
    id = m.p.id + ':' + M.half;
  if (c.n >= 3 || c.who[id]) return;
  const lines = (INS_LINES[key] || []).map((f, i) => [key + i, f]).filter(([k]) => !c.used[k]);
  if (!lines.length) return;
  const [k, f] = lines[Math.floor(RV() * lines.length)];
  c.n++;
  c.who[id] = c.used[k] = true;
  say(f(m.p.name), false, true);
}
/* after a choice: was this the instructed thing, at a moment worth a line? */
function insNotice(m, o, D) {
  if (!insOf(m) || m.ti !== 0) return;
  if (o.k === 'shoot' && insK(m, 'sho') > 0 && D > 18) insSay(m, 'sho');
  else if (o.k === 'pass' && (o.kind === 'through' || o.line) && insK(m, 'pas') > 0) insSay(m, 'pas');
  else if (o.k === 'drib' && o.cut && insK(m, 'wing') > 0) insSay(m, 'wing');
  else if (o.kind === 'cross' && insK(m, 'wing') < 0) insSay(m, 'wingL');
  else if (
    o.k === 'drib' &&
    insK(m, 'drb') > 0 &&
    nearOpp(m) &&
    hyp(nearOpp(m).x - m.x, nearOpp(m).y - m.y) < 4
  )
    insSay(m, 'drb');
}
