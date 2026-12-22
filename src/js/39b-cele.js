/* ---------- celebrations: who does what, and what it looks like ---------- */
/* when the scorer stops running and strikes his pose (match seconds after the goal) */
const CELE_STOP = {
  hero: 1.5,
  ear: 1.3,
  robot: 1.2,
  bow: 1.3,
  shush: 1.2,
  flex: 1.4,
  sky: 1.6,
  pump: 1.0,
  wave: 1.6
};
/* each personality leans towards some celebrations: a show-off backflips or strikes a superhero pose,
   a shy lad gives a little wave or a fist pump, a hothead cups his ear to the away end */
function pickCele(p) {
  const s = p.ps || {},
    e = s.ego ?? 0.5,
    c = s.cnf ?? 0.5,
    t = s.tmp ?? 0.5,
    pr = s.pro ?? 0.5,
    cm = s.cmp ?? 0.5,
    w = s.wr ?? 0.5;
  const W = {
    flip: e * 1.2,
    hero: e * 0.8 + c * 0.6,
    flex: e * 0.8 + t * 0.4,
    shush: t * 0.8 + e * 0.4,
    ear: t * 0.9 + e * 0.3,
    robot: (1 - pr) * 0.6 + e * 0.4,
    plane: 0.3 + w * 0.5,
    slide: 0.55 + c * 0.3,
    dive: 0.2 + (1 - cm) * 0.6,
    wheel: 0.25 + e * 0.35,
    sky: (1 - e) * 0.8,
    wave: (1 - e) * (1 - c) * 1.5,
    pump: (1 - e) * 0.8,
    bow: (1 - t) * 0.5 + pr * 0.3
  };
  let tot = 0;
  for (const k in W) tot += W[k] = W[k] * W[k];
  let r = R() * tot;
  for (const k in W) if ((r -= W[k]) <= 0) return k;
  return 'slide';
}
/* the scorer's pose and frame, and team-mates piling on, during the goal pause */
function celeLook(m) {
  const C = M && M.cele;
  if (!C || M.pause <= 0) return null;
  const t = C.t || 0,
    F = (a, b) => clamp((t - a) / (b - a), 0, 1),
    f = m.face || 1;
  if (m === C.k && m.gk && m.ti !== C.ti && t > 0.2 && t < 4.2)
    return t < 1.5 ? { mode: 'fall', hop: 0, fr: 'ly' } : { mode: 0, hop: 0, fr: 'sit' };
  if (m !== C.m) {
    if (C.pile && m.ti === C.ti && !m.gk && t > 2.7 && t < 3.9 && d2(m, C.m) < 2.6)
      return { mode: (m.x < C.m.x ? 1 : -1) * 1.15, hop: 3, fr: 'c' + (((t * 4) | 0) % 2) };
    /* the side that let it in: hands on heads, bent over, or just looking at the grass */
    if (m.ti !== C.ti && !m.gk && t > 0.4) {
      const h = hashN(m.p.id + M.score.join());
      if (h < 0.3 && t < 2.6) return { mode: 0, hop: 0, fr: 'hh' };
      if (h > 0.75 && hyp(m.vx, m.vy) < 0.7) return { mode: 0, hop: 0, fr: 'hk' };
      return { mode: 0, hop: 0, fr: 'dn' };
    }
    return null;
  }
  switch (C.kind) {
    case 'flip':
      for (const s0 of [1.4, 2.9])
        if (t > s0 && t < s0 + 0.6) {
          const q = F(s0, s0 + 0.6);
          return { mode: -f * q * 6.283, hop: Math.round(Math.sin(Math.PI * q) * 9) };
        }
      return null;
    case 'wheel':
      if (t > 1.3 && t < 1.9) {
        const q = F(1.3, 1.9);
        return { mode: f * q * 6.283, hop: Math.round(Math.sin(Math.PI * q) * 4), fr: 'xa' };
      }
      return t >= 1.9 && t < 2.9 ? { mode: 'fall', hop: 0, fr: 'ly' } : null;
    case 'slide':
      /* the knee slide: down on both knees, leaning back, arms wide, then up in the air */
      return t > 1 && t < 2.8
        ? { mode: t < 1.9 ? -f * 0.22 : 0, hop: 0, fr: t < 1.9 ? 'xa|kn' : 'c0|kn', fx: t < 1.7 ? 2 : 0 }
        : null;
    case 'dive':
      return t > 1 && t < 2.6 ? { mode: f * 1.45, hop: 0, fr: 'xa' } : null;
    case 'plane':
      return { mode: Math.sin(t * 6) * 0.4, hop: 0, fr: 'xa' };
    case 'sky':
      return t > 1.6
        ? { mode: 0, hop: t < 2.2 ? Math.round(Math.sin(Math.PI * F(1.6, 2.2)) * 6) : 0, fr: 'p' }
        : null;
    case 'flex':
      return t > 1.4 ? { mode: 0, hop: ((t * 4) | 0) % 2, fr: 'xf' } : null;
    case 'wave':
      return t > 1.6 ? { mode: Math.sin(t * 5) * 0.12, hop: 0, fr: ((t * 3) | 0) % 2 ? 'p' : 'xe' } : null;
    case 'hero':
      return t > 1.5
        ? { mode: 0, hop: t < 1.85 ? Math.round(Math.sin(Math.PI * F(1.5, 1.85)) * 5) : 0, fr: 'xh' }
        : null;
    case 'ear':
      return t > 1.3 ? { mode: -f * (0.12 + Math.sin(t * 2) * 0.05), hop: 0, fr: 'xe' } : null;
    case 'shush':
      return t > 1.2 ? { mode: 0, hop: 0, fr: 'xs' } : null;
    case 'robot':
      return t > 1.2
        ? { mode: ((t * 4) | 0) % 2 ? 0.09 : -0.09, hop: 0, fr: 'xr' + (((t * 4) | 0) % 2) }
        : null;
    case 'bow':
      return t > 1.3 ? { mode: f * 0.55 * (t < 2.6 ? F(1.3, 1.6) : 1 - F(2.6, 2.9)), hop: 0, fr: 'i' } : null;
    case 'pump':
      return t > 1.0 ? { mode: 0, hop: ((t * 5) | 0) % 2, fr: ((t * 5) | 0) % 2 ? 'p' : 'i' } : null;
  }
  return null;
}
/* ---------- morale within a match: a goal lifts a side, conceding knocks it; it fades over the next minutes.
   Low-confidence players feel it most; a leader on the pitch steadies his team-mates ---------- */
const moodOf = m => (M.mood ? M.mood[m.ti] * (1.25 - (m.p.ps ? m.p.ps.cnf : 0.5)) * 0.7 : 0);
function moodGoal(ti) {
  M.mood = M.mood || [0, 0];
  const ct = 1 - ti,
    ldr = M.ms.find(q => q.ti === ct && q.p.ps && q.p.ps.ldr > 0.6 && q.stun <= 0),
    late = M.half === 2 && M.t * MPS > 70;
  M.mood[ti] = clamp(M.mood[ti] + 0.35 + (late ? 0.15 : 0), -1, 1);
  M.mood[ct] = clamp(M.mood[ct] - (0.3 + (late ? 0.1 : 0)) * (ldr ? 0.6 : 1), -1, 1);
  M.moodLdr = ldr && M.mood[ct] < -0.2 ? ldr : null;
}
function moodTick() {
  if (!M.mood) return;
  const k = Math.pow(0.5, (DT * MPS) / 12);
  M.mood[0] *= k;
  M.mood[1] *= k;
  M.moodSaid = M.moodSaid || [0, 0];
  for (const ti of [0, 1]) {
    const v = M.mood[ti],
      st = v < -0.45 ? -1 : v > 0.5 ? 1 : 0;
    if (st && st !== M.moodSaid[ti] && M.pause <= 0) {
      M.moodSaid[ti] = st;
      say(st < 0 ? `Heads have gone down at ${M.teams[ti].name}.` : `${M.teams[ti].name} are flying now!`);
    } else if (!st && Math.abs(v) < 0.2) M.moodSaid[ti] = 0;
  }
}
