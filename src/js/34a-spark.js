/* ---------- moments of brilliance: now and then a player is inspired for a few seconds.
   What he does with it depends on who he is: a burst of pace, a piece of skill, a pass
   nobody else saw, or a shot from nowhere. It gives him a chance at the moment, not the moment. ---------- */
const sparkOn = (m, kind) => m.spark && m.spark.kind === kind && m.spark.t > M.t;
/* is there an opponent in front of him, between him and goal, close enough to take on? */
function manAhead(m, r) {
  let best = null,
    bd = r;
  for (const o of M.ms) {
    if (o.ti === m.ti || o.gk || o.stun > 0) continue;
    const d = d2(o, m);
    if (d < bd && (o.x - m.x) * dir(m.ti) > 0.3) {
      bd = d;
      best = o;
    }
  }
  return best;
}
/* called when a player on the ball is about to decide: does inspiration strike? */
function sparkCheck(m, D, press) {
  if (m.gk || m.sl[2] === 'DF' || M.gkTake || M.hands === m || M.rs) return;
  if ((m.sparkCD || 0) > M.t || m.fit < 35) return;
  const ti = m.ti,
    b = M.ball,
    p = m.p,
    ps = p.ps;
  if (fx(b.x, ti) < PW * 0.52 && !onCounter(ti)) return;
  const mn = M.t * MPS,
    behind = M.score[1 - ti] - M.score[ti],
    need = behind > 0 && mn > 60 ? 1.6 : behind > 0 ? 1.2 : 1;
  const chance =
    0.11 *
    (m.sl[2] === 'FW' || m.sl[3] === 'AM' ? 1 : 0.6) *
    (0.55 + 0.6 * ps.cnf + 0.35 * ps.ego) *
    (1 + 0.35 * (p.form || 0)) *
    (1 - 0.4 * (1 - ps.cmp) * (press < 2 ? 1 : 0)) *
    need;
  if (R() >= chance) return;
  /* which kind of brilliance fits him, and this moment */
  const man = manAhead(m, 6),
    free = !manAhead(m, 9),
    runner = M.ms.some(t => t.ti === ti && t !== m && t.run > 0 && (t.x - b.x) * dir(ti) > 3);
  const w = {
    burst: free ? p.pac / 100 + (has(p, 'speed') ? 0.35 : 0) : 0,
    /* a trick is for one man to beat, in the final third, with no second defender right behind him */
    flair:
      man && fx(b.x, ti) > PW * 0.6 && !M.ms.some(o => o.ti !== ti && o !== man && !o.gk && d2(o, man) < 4.5)
        ? (0.4 * p.drb + 0.6 * tecOf(p)) / 100 + (has(p, 'show') ? 0.35 : 0)
        : 0,
    pass: runner ? 0.85 * (p.pas / 100 + 0.2 * p.aw) + (has(p, 'play') ? 0.35 : 0) : 0,
    shot: D < 30 ? 1.1 * (p.sho / 100) + (has(p, 'rocket') || has(p, 'finesse') ? 0.4 : 0) : 0
  };
  let tot = 0;
  for (const k in w) tot += w[k] = Math.pow(w[k], 4);
  if (tot <= 0) return;
  let r = R() * tot,
    kind = 'burst';
  for (const k in w)
    if ((r -= w[k]) <= 0) {
      kind = k;
      break;
    }
  m.spark = { kind, t: M.t + (kind === 'burst' ? rnd(1.8, 2.6) : 1.6), t0: M.t };
  m.sparkCD = M.t + rnd(8, 14) / MPS;
  m.fit = Math.max(15, m.fit - (kind === 'burst' ? 4 : 2));
  emit('spark', { m, kind });
  if (kind === 'burst') {
    evid(m, 'speed', 0.5);
    if (chat() || R() < 0.35)
      say(
        pick([`${p.name} just takes off!`, `${p.name} puts his foot down!`, `Look at ${p.name} go!`]),
        '⚡'
      );
  }
  if (kind === 'flair' && man) startSkill(m, man);
}
/* a piece of skill against the man in front: step-over, nutmeg, spin or drag-back */
const SKILLS = ['step', 'nutmeg', 'spin', 'drag'];
function startSkill(m, opp) {
  const mv = SKILLS[Math.floor(R() * SKILLS.length)];
  m.skill = { mv, opp, t0: M.t, res: M.t + (mv === 'nutmeg' ? 0.3 : 0.45) };
  m.cd = 9;
  m.cx = null;
}
/* resolves the skill move once it has played out */
function sparkTick() {
  const b = M.ball;
  for (const m of M.ms) {
    const s = m.skill;
    if (!s || s.done) continue;
    if (b.owner !== m || m.stun > 0) {
      m.skill = null;
      m.cd = Math.min(m.cd, 0.2);
      continue;
    }
    if (M.t < s.res) continue;
    const o = s.opp,
      p = m.p,
      ok =
        R() <
        clamp(
          0.55 +
            (0.5 * p.drb + 0.5 * tecOf(p) - o.p.tac) / 110 +
            (has(p, 'show') ? 0.1 : 0) +
            0.06 * (p.form || 0) +
            (o.stun > 0 ? 0.3 : 0),
          0.15,
          0.88
        );
    s.done = true;
    s.end = M.t + 0.5;
    emit('skill', { m, opp: o, mv: s.mv, ok });
    if (ok) {
      /* past him: the defender is left for dead, the carrier goes round the side away from him */
      const side = m.y >= o.y ? 1 : -1;
      knock(o, rnd(0.6, 1), s.mv === 'spin' && R() < 0.35);
      o.tcd = 1;
      m.cx = clamp(o.x + dir(m.ti) * 4.5, 1, PW - 1);
      m.cy = clamp(o.y + side * 2.5, 2, PH - 2);
      m.cd = rnd(0.35, 0.6);
      /* and he's away: a short burst to make the most of it */
      m.spark = { kind: 'burst', t: M.t + 1.3, t0: M.t };
      if (s.mv === 'nutmeg') {
        /* through his legs: the ball rolls between his feet and the carrier runs round to collect */
        b.vx = dir(m.ti) * 6;
        b.vy = (o.y - b.y) * 0.5;
        b.x = m.x;
        b.y = m.y;
      }
      evid(m, 'show', 1);
      p.hl = p.hl || { bang: 0, head: 0, tip: 0, big: 0 };
      p.hl.magic = (p.hl.magic || 0) + 1;
      m.beat = (m.beat || 0) + 1;
      say(
        {
          step: `Step-over from ${p.name}, and ${o.p.name} is gone!`,
          nutmeg: `Nutmeg! ${p.name} puts it through ${o.p.name}'s legs!`,
          spin: `${p.name} spins away from ${o.p.name}. Lovely!`,
          drag: `${p.name} drags it back and leaves ${o.p.name} standing.`
        }[s.mv],
        '✨'
      );
    } else {
      /* it goes wrong. A clumsy player trips over his own trick; otherwise the defender reads it */
      if (R() < 0.15 + 0.5 * (1 - tecOf(p) / 100)) {
        m.err = (m.err || 0) + 1;
        knock(m, rnd(0.7, 1.1), true);
        looseBall(m, 1.5, 3.5);
        say(
          pick([`${p.name} tries the flick... and stumbles over it!`, `${p.name} gets his feet in a twist!`])
        );
      } else {
        knock(m, rnd(0.3, 0.5), false);
        takeBall(o);
        o.tcd = 0.5;
        if (chat() || R() < 0.5)
          say(
            pick([
              `${p.name} tries to be clever... ${o.p.name} isn't having it.`,
              `Too much from ${p.name}, ${o.p.name} takes it off him.`
            ])
          );
      }
    }
  }
}
/* the skill-move pose for this moment, or null */
function skillFrame(m) {
  const s = m.skill;
  if (!s) return null;
  const tt = M.t - s.t0;
  if (s.done) return null;
  if (s.mv === 'step') return 's' + (Math.floor(tt * 9) % 2);
  if (s.mv === 'nutmeg') return tt < 0.18 ? 'sn' : 'kp';
  if (s.mv === 'drag') return tt < 0.22 ? 'sd0' : 'sd1';
  return 'xa';
}
