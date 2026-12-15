/* ---------- animations: short poses for kicks, headers, first touches and keeper work.
   Drawing only: the engine's events set a pose and a start time on the player; nothing here draws from R
   or changes where anyone goes, so matches play out exactly the same ---------- */
const LOFT = { long: 1, cross: 1, clear: 1, switch: 1, line: 1 };
function anim(m, k, dur, x) {
  m.an = { k, t: M.t, dur, ...(x || {}) };
}
listeners.push((type, d) => {
  if (!M || !d || !d.m) return;
  const m = d.m,
    b = M.ball;
  if (type === 'receive') {
    m.rcvH = b.h;
    if (m.head || m.gk) return;
    if (d.mine && b.h > 0.9) anim(m, 'ch', 0.32);
    else if (hyp(b.vx, b.vy) > 12 && b.h < 0.3) anim(m, 'st', 0.22);
  } else if (type === 'pass') {
    if (m.head || d.kind === 'head') anim(m, 'hd', 0.4, { dive: m.rcvH != null && m.rcvH < 1.25 });
    else if (m.gk && M.hands === m)
      anim(
        m,
        LOFT[d.kind] || hyp(d.tx - m.x, d.ty - m.y) > 30
          ? 'dk'
          : hyp(d.tx - m.x, d.ty - m.y) > 14
            ? 'tw'
            : 'ro',
        0.45
      );
    else anim(m, LOFT[d.kind] ? 'lf' : 'ps', LOFT[d.kind] ? 0.38 : 0.2);
  } else if (type === 'shot') {
    if (d.kind === 'head') anim(m, 'hd', 0.45, { dive: m.rcvH != null && m.rcvH < 1.25 });
    else if (d.kind === 'chip') anim(m, 'cp', 0.38);
    else if (m.rcvH != null && m.rcvH > 0.6 && M.t - (m.rcvT || -9) < 0.3) anim(m, 'vo', 0.4);
    else anim(m, 'sh', 0.42);
  } else if (type === 'tackle') {
    if (d.kind === 'slide' && (d.result === 'win' || d.result === 'miss')) anim(m, 'sl', 0.75);
    else if (d.kind === 'stand') anim(m, 'tk', 0.3);
    else if (d.kind === 'shoulder') anim(m, 'sb', 0.3);
  } else if (type === 'skill') {
    if (d.mv === 'spin') anim(m, 'spin', 0.36);
  } else if (type === 'aerial') {
    /* everyone under a high ball goes up for it */
    for (const o of M.ms) if (o !== m && !o.gk && d2(o, b) < 2.6 && !(o.stun > 0)) anim(o, 'jp', 0.42);
    if (!m.gk) anim(m, 'jp', 0.42);
  }
});
/* the pose now: a frame, plus a tilt (mode), a lift (hop) and sometimes a turn (flip) */
function animLook(m) {
  if (!M || M.replay) return null;
  const a = m.an || { k: '', t: -99, dur: 0 };
  let t = M.t - a.t;
  const f0 = m.face || 1,
    down = m.stun > 0 && !(m.stag > 0) && !m.gk;
  if (t < 0 || t > a.dur || (down && !DOWNK[a.k])) {
    if (down) return null;
    return idleLook(m, f0);
  }
  const q = t / a.dur,
    arc = h => Math.round(Math.sin(Math.PI * q) * h),
    f = m.face || 1;
  switch (a.k) {
    case 'ps':
      return { fr: 'kp', mode: 0, hop: 0 };
    case 'lf':
      return { fr: t < 0.1 ? 'k' : 'kf', mode: t < 0.1 ? 0 : -f * 0.12, hop: 0 };
    case 'sh':
      return { fr: t < 0.09 ? 'k' : 'kf', mode: t < 0.09 ? 0 : -f * 0.18, hop: t < 0.09 ? 0 : arc(2) };
    case 'cp':
      return { fr: 'kc', mode: -f * 0.2, hop: 0 };
    case 'vo':
      return { fr: 'kv', mode: -f * 0.45, hop: arc(2) };
    case 'hd':
      return a.dive
        ? { fr: 'hd', mode: f * (t < 0.12 ? 0.8 : 1.45), hop: t < 0.3 ? 2 : 0 }
        : { fr: t < 0.12 ? 'hj' : 'hd', mode: 0, hop: arc(5) };
    case 'jp':
      return { fr: 'hj', mode: 0, hop: arc(4) };
    case 'ch':
      return { fr: 'ch', mode: -f * 0.18, hop: 0 };
    case 'st':
      return { fr: 'st', mode: 0, hop: 0 };
    case 'tw':
      return { fr: t < 0.18 ? 'tw0' : 'tw1', mode: t < 0.18 ? -f * 0.12 : f * 0.1, hop: 0 };
    case 'ro':
      return { fr: 'ro', mode: f * 0.35, hop: 0 };
    case 'dk':
      return { fr: t < 0.1 ? 'k' : 'kf', mode: -f * 0.15, hop: t < 0.1 ? 0 : arc(3) };
    case 'pu':
      return { fr: 'pu', mode: 0, hop: arc(4) };
    case 'sl':
      /* slide tackle: down on the hip, leg out, a spray of grass */
      return { fr: 'sl', mode: -f * 1.25, hop: 0, fx: t < 0.45 ? 2 : 0 };
    case 'tk':
      return { fr: 'tk', mode: f * 0.15, hop: 0 };
    case 'sb':
      return { fr: 'i', mode: f * 0.28, hop: 0 };
    case 'fl': {
      /* a real fall: thrown forward, a roll on the hard ones, then flat out; up on a knee at the end */
      if (m.stun > 0 && m.stun < 0.25) return { fr: 'gu', mode: 0, hop: 0 };
      if (t < 0.22)
        return { fr: 'xa', mode: f * (t / 0.22) * 1.57, hop: Math.round(Math.sin((t / 0.22) * Math.PI) * 3) };
      if (a.roll && t < 0.5) return { fr: 'i', mode: f * (1.57 + ((t - 0.22) / 0.28) * 6.283), hop: 1 };
      return { mode: 'fall', hop: 0 };
    }
    case 'sg':
      return { mode: f * Math.sin(t * 22) * 0.18, hop: 0 };
    case 'ti':
      return { fr: 'ti1', mode: f * 0.12, hop: 0 };
    case 'spin':
      return { fr: 'xa', mode: 0, hop: 0, flip: Math.floor(t * 8) % 2 === 1 };
  }
  return null;
}
const DOWNK = { fl: 1, sl: 1 };
/* when nothing else is going on: lean into a sprint, skid on a sharp turn, sway a little standing still */
function idleLook(m, f) {
  const sp = hyp(m.vx, m.vy);
  if (m._fc != null && m._fc !== f && sp > 5) m._skid = M.t;
  m._fc = f;
  if (m._skid != null && M.t - m._skid < 0.22) return { mode: -f * 0.2, hop: 0, fx: 1 };
  /* taking a throw: ball held up over the head */
  const rs = M.rs;
  if (rs && rs.taker === m && rs.carry) {
    if (rs.type === 'throw') return { fr: 'ti0', mode: 0, hop: 0 };
    if (rs.type === 'corner' || rs.type === 'free') return { fr: 'p', mode: 0, hop: 0 };
  }
  if (sp > 5.6) return { mode: f * 0.14, hop: 0 };
  if (sp < 0.3 && !m.gk) {
    const q = (M.t * 0.6 + (m.ph || 0) * 0.37) % 1;
    if (q < 0.25) return { mode: Math.sin(q * 4 * Math.PI) * 0.07 * f, hop: 0 };
  }
  return null;
}
/* a throw-in taker holds the ball up over his head (drawing only) */
const heldH = () => (M && !M.replay && M.rs && M.rs.type === 'throw' && M.rs.carry ? 2.1 : null);
