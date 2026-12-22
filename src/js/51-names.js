/* ---------- your players' names on the pitch: small, under their feet, looks only ----------
   The man on the ball has his own tag above his head. Where names would overlap, the one nearest the ball stays
   and the others fade out for a moment. In a replay only the scorer's name shows. */
const NAME_A = 0.8,
  NAME_FADE = 5; /* how much a name fades in or out per second */
let namesT = 0;
function drawNames(dc, at, k, sx, sy, d, W) {
  const now = performance.now(),
    dt = Math.min(0.1, (now - namesT) / 1000);
  namesT = now;
  const R_ = M.replay,
    b = M.ball,
    off = !NAMES || M.so || (!R_ && (M.cele || M.state !== 'play')),
    fs = Math.round((W / d < 600 ? 9 : 11) * d),
    put = [];
  dc.save();
  dc.textAlign = 'center';
  dc.textBaseline = 'middle';
  dc.lineJoin = 'round';
  dc.font = `700 ${fs}px Nunito, sans-serif`;
  const near = [...M.ms, ...(R_ ? [] : M.side || [])]
    .filter(m => (R_ ? m.p.name === R_.who : m.ti === 0))
    /* a name that's showing holds its place a little longer, so two close together don't take turns */
    .map(m => ({ m, ds: hyp(m.x - b.x, m.y - b.y) - (m._nm > 0.4 ? 4 : 0) }))
    .sort((p, q) => p.ds - q.ds);
  for (const { m } of near) {
    const [ax, ay] = at(m),
      x = ax * k + sx,
      y = ay * k + sy + fs * 0.95,
      w = dc.measureText(m.p.name).width,
      hide =
        off ||
        m === b.owner ||
        put.some(r => Math.abs(r[0] - x) < (r[2] + w) / 2 + 2 && Math.abs(r[1] - y) < fs);
    if (!hide) put.push([x, y, w]);
    m._nm = clamp((m._nm || 0) + (hide ? -1 : 1) * NAME_FADE * dt, 0, 1);
    if (m._nm <= 0) continue;
    dc.globalAlpha = NAME_A * m._nm;
    dc.lineWidth = fs * 0.28;
    dc.strokeStyle = 'rgba(12,38,20,.75)';
    dc.strokeText(m.p.name, x, y);
    dc.fillStyle = '#fff';
    dc.fillText(m.p.name, x, y);
  }
  dc.restore();
}
