/* ---------- counter-attacks: win the ball while the other side is upfield, and break before they get back ---------- */
/* a team that wins the ball in open play with few opponents between it and goal switches to "counter" for a few seconds:
   runners go at once, the carrier looks forward first, the other side sprints back. Direct and defensive sides look for it more. */
const onCounter = ti => !!M.counter && M.counter.ti === ti;
const isCounter = ti => M.teams[ti].tactic.style === 'counter';
/* a Counter side leaves its quickest forward up the pitch as the out-ball */
function outletOf(ti) {
  if (!isCounter(ti)) return null;
  let best = null;
  for (const m of M.ms)
    if (m.ti === ti && m.sl && m.sl[2] === 'FW' && (!best || m.p.pac > best.p.pac)) best = m;
  return best;
}
function counterTick() {
  const b = M.ball,
    o = b.owner;
  if (M.counter && (M.t > M.counter.until || (o && o.ti !== M.counter.ti) || M.rs || M.dead))
    M.counter = null;
  if (!o) return;
  const ti = o.ti,
    prev = M.possTi;
  M.possTi = ti;
  if (prev == null || prev === ti || M.rs || M.dead) return;
  const T = M.teams[ti],
    gx = oppGX(ti);
  if (fx(b.x, ti) > PW * 0.7) return;
  let behind = 0;
  for (const q of M.ms) if (q.ti !== ti && !q.gk && Math.abs(q.x - gx) < Math.abs(b.x - gx)) behind++;
  const lim =
    4 + (T.tactic.style === 'direct' ? 1 : 0) + (T.tactic.ment === 0 ? 1 : 0) + (isCounter(ti) ? 2 : 0);
  if (behind > lim) return;
  /* someone has to see it: aware players spot the chance more often */
  if (R() > (isCounter(ti) ? 0.75 + 0.25 * o.p.aw : 0.5 + 0.45 * o.p.aw)) return;
  M.counter = { ti, until: M.t + rnd(6, 8) };
  emit('counter', { ti, behind });
  if (o.gk && M.hands === o) o.cd = Math.min(o.cd, rnd(0.35, 0.7));
  else o.cd = Math.min(o.cd, rnd(0.05, 0.2));
  const ll = lastLine(ti);
  for (const m of M.ms) {
    if (m === o || m.gk || m.stun > 0) continue;
    if (m.ti !== ti) {
      /* caught upfield: turn and get back, the hard workers first */
      m.rt = Math.min(m.rt, R() * 0.5 * (1.5 - m.p.wr));
      continue;
    }
    const r = m.sl[2],
      ahead = fx(m.x, ti) > fx(b.x, ti) - 8;
    if (r === 'FW' || (r === 'MF' && m.sl[3] !== 'DM' && ahead && R() < 0.25 + 0.5 * m.p.wr)) {
      const px = clamp(ll + rnd(8, 18), 10, PW - 4);
      m.run = rnd(2.5, 3.8);
      m.box = null;
      m.rx = ti ? PW - px : px;
      m.ry = clamp(m.y * 0.65 + (PH / 2) * 0.35 + rnd(-5, 5), 3, PH - 3);
      m.rt = 0;
      emit('run', { m });
    } else m.rt = Math.min(m.rt, R() * 0.3);
  }
  if (chat() || R() < 0.5)
    say(
      pick([
        `${T.name} break!`,
        `${o.p.name} wins it and they're away!`,
        `Counter-attack! ${o.p.name} looks up.`,
        `They've caught them upfield!`
      ]),
      '⚡'
    );
}
/* after a player has picked where to go: on a counter everybody runs harder */
function counterPace(m) {
  if (!M.counter || m.gk) return;
  const b = M.ball;
  if (m.ti === M.counter.ti) {
    if (m.sl[2] !== 'DF') m.spd = Math.max(m.spd, 0.85);
  } else if (Math.abs(m.x - ownGX(m.ti)) > Math.abs(b.x - ownGX(m.ti)) - 2)
    m.spd = Math.max(m.spd, 0.75 + 0.25 * m.p.wr);
}
