/* ---------- wing play: width, overlaps, crosses and cutbacks ---------- */
const wideSlot = m => Math.abs(m.sl[1] - 0.5) > 0.25;
/* wide areas in the final third are worth more than their shooting angle suggests: you can cross or cut it back from there */
function wingV(x, y, ti) {
  const p = fx(x, ti),
    w = Math.abs(y - PH / 2);
  if (p < 60 || w < 9) return 0;
  return (
    0.07 *
    clamp((p - 60) / 30, 0, 1) *
    clamp((w - 9) / 16, 0, 1) *
    (M.teams[ti].tactic.style === 'wing' ? 1.3 : 1)
  );
}
/* in possession, wide players keep the pitch wide; a fullback sometimes overlaps the winger on his side */
function wingMove(m, poss) {
  if (m.gk || poss !== m.ti || !wideSlot(m)) return;
  const b = M.ball,
    own = b.owner,
    T = M.teams[m.ti],
    side = m.sl[1] < 0.5 ? -1 : 1,
    lineY = side < 0 ? 0 : PH;
  if (m.sl[2] === 'DF') {
    if (
      m.run <= 0 &&
      own &&
      own !== m &&
      own.ti === m.ti &&
      Math.sign(own.y - PH / 2) === side &&
      Math.abs(own.y - PH / 2) > 12 &&
      fx(own.x, m.ti) > fx(m.x, m.ti) + 3 &&
      fx(own.x, m.ti) > PW * 0.45 &&
      R() < (0.08 + 0.16 * m.p.wr) * (T.tactic.style === 'wing' ? 1.8 : 1) * (T.tactic.ment === 2 ? 1.3 : 1)
    ) {
      m.run = rnd(2.4, 3.4);
      m.box = null;
      m.ovl = true;
      m.rx = clamp(own.x + dir(m.ti) * rnd(8, 14), 3, PW - 3);
      m.ry = lineY - side * rnd(2.5, 5);
      m.tx = onside(m, m.rx);
      m.ty = m.ry;
      m.spd = 1;
      emit('run', { m });
      if (chat() && R() < 0.4) say(`${m.p.name} bombs on down the outside.`);
    }
    return;
  }
  /* wingers: stay near the touchline unless making a run into the box or coming short to help */
  if (m.run > 0 || m.sup) return;
  const lim =
    (T.tactic.style === 'wing' ? 4 : 7) + (has(m.p, 'inside') ? 4 : 0) - (has(m.p, 'crosser') ? 2 : 0);
  m.ty = side < 0 ? Math.min(m.ty, lim) : Math.max(m.ty, PH - lim);
}
/* cross options: aim for where a team-mate is (or is arriving), weigh who is likely to win it */
function crossOptions(m, opts, here, noise) {
  const b = M.ball,
    ti = m.ti,
    T = M.teams[ti],
    st = T.tactic.style,
    f = T.fam[st] / 100;
  if (m.gk || fx(b.x, ti) < PW * 0.6 || Math.abs(b.y - PH / 2) < 12) return;
  for (const t of M.ms) {
    if (t.ti !== ti || t === m || t.gk || t.stun > 0) continue;
    /* where he will be when the ball comes down: his run's end if he can make it in time, else where he is */
    const fl = hyp(t.x - b.x, t.y - b.y) / 18 + 0.7,
      reach = t.run > 0 && hyp(t.rx - t.x, t.ry - t.y) < runSpd(t.p) * fl + 1.5,
      ax = reach ? t.rx : t.x,
      ay = reach ? t.ry : t.y;
    if (fx(ax, ti) < PW - 20 || Math.abs(ay - PH / 2) > 13) continue;
    let dd = 9;
    for (const o of M.ms) if (o.ti !== ti) dd = Math.min(dd, hyp(o.x - ax, o.y - ay) * (o.gk ? 0.7 : 1));
    const pWin = clamp(
      0.22 +
        (dd - 1.5) * 0.1 +
        (t.p.tall ? 0.12 : 0) +
        (has(t.p, 'aerial') ? 0.15 : 0) +
        (m.p.pas - 50) / 250 +
        (has(m.p, 'crosser') ? 0.1 : 0),
      0.05,
      0.75
    );
    const v =
      (pWin * threat(ax, ay, ti) * 0.5 - (1 - pWin) * (loss(ax, ay, ti) + 0.02)) *
      (st === 'wing' ? 1 + 0.7 * f : 1) *
      (has(m.p, 'crosser') ? 1.3 : has(m.p, 'inside') ? 0.75 : 1) *
      noise();
    opts.push({ k: 'pass', kind: 'cross', t, tx: ax + rnd(-1, 1), ty: ay + rnd(-1, 1), v });
  }
}
/* a low ball pulled back from near the byline into the area: the receiver hits it first time */
const isCutback = (b, ti, tx, ty) =>
  fx(b.x, ti) > PW - 16 &&
  Math.abs(b.y - PH / 2) > 9 &&
  fx(tx, ti) > PW - 24 &&
  fx(tx, ti) < PW - 6 &&
  Math.abs(ty - PH / 2) < 12;
