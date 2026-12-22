/* ---------- match render: camera follows the ball ---------- */
const pc = $('#pitch');
/* the trail behind a hard-struck ball: how many dots, and metres between them */
const TRAIL_N = 16,
  TRAIL_GAP = 0.6;
function draw() {
  if (!M) return;
  const { W, H, d } = fitCanvas(pc);
  if (!W) return;
  /* zoom = how chunky the pixels are; the world scale stays the same */
  const ppm = 6,
    k = Math.max(
      1,
      Math.round(W / (W / d < 600 ? (ZOOM === 'close' ? 170 : 235) : ZOOM === 'close' ? 230 : 290))
    ),
    LW = Math.ceil(W / k) + 2,
    LH = Math.ceil(H / k) + 2;
  if (!pc._b) pc._b = document.createElement('canvas');
  const bf = pc._b;
  if (bf.width !== LW || bf.height !== LH) {
    bf.width = LW;
    bf.height = LH;
  }
  let c = bf.getContext('2d');
  c.imageSmoothingEnabled = false;
  /* draw between simulation steps so motion is smooth */
  if (M.replay) applyReplay();
  const A = M.replay
      ? clamp(M.replay.acc / (M.replay.dt || DT), 0, 1)
      : M.state === 'play' && (M.pause <= 0 || M.cele || M.walk || M.walkOff)
        ? clamp(acc / DT, 0, 1)
        : 1,
    ix = o => (o.px == null ? o.x : o.px + (o.x - o.px) * A),
    iy = o => (o.py == null ? o.y : o.py + (o.y - o.py) * A);
  const b = M.ball,
    bX = ix(b),
    bY = iy(b),
    bH = heldH() ?? (b.ph == null ? b.h : b.ph + (b.h - b.ph) * A),
    tex = makePitch(ppm, true);
  const now = performance.now(),
    dt = Math.min(0.1, (now - (M.camT || now)) / 1000);
  M.camT = now;
  const cm = M.replay ? M.replay.cm || null : M.cele && M.pause < 4.1 ? M.cele.m : null,
    tx = cm ? ix(cm) : bX + b.vx * 0.35,
    ty = cm ? iy(cm) : bY + b.vy * 0.35;
  if (M.cx == null) {
    M.cx = tx;
    M.cy = ty;
  }
  M.cx += (tx - M.cx) * Math.min(1, dt * 2.4);
  M.cy += (ty - M.cy) * Math.min(1, dt * 2.4);
  /* snap the camera to whole buffer pixels and slide the final picture by the rest, so scrolling stays smooth */
  const [cx, cy] = camClamp(LW, LH, ppm, M.cx, M.cy),
    gx0 = Math.floor(cx * ppm) / ppm,
    gy0 = Math.floor(cy * ppm * CAM_T) / (ppm * CAM_T),
    rx = (cx - gx0) * ppm,
    ry = (cy - gy0) * ppm * CAM_T,
    cam = camera(LW, LH, ppm, gx0, gy0),
    PJ = cam.P;
  c.fillStyle = '#2f7a38';
  c.fillRect(0, 0, LW, LH);
  drawFloor(c, cam, tex);
  drawLines(c, cam);
  drawStand(c, cam, M.replay ? !!M.replay.cm : !!(M.cele && M.pause > 0));
  /* the grass, lines and stand are chunky buffer pixels, slid smoothly by the camera's remainder.
     Everything that moves is drawn straight onto the screen in the same units, placed to the screen pixel:
     snapped to the buffer grid, the man the camera follows would flick back and forth by a whole chunky pixel */
  const dc = pc.getContext('2d');
  dc.imageSmoothingEnabled = false;
  const sx = Math.round((-rx - 1) * k),
    sy = Math.round((-ry - 1) * k),
    sp = v => Math.round(v * k) / k;
  dc.setTransform(1, 0, 0, 1, 0, 0);
  dc.drawImage(bf, sx, sy, LW * k, LH * k);
  c = dc;
  c.save();
  c.setTransform(k, 0, 0, k, sx, sy);
  const [bx0, byg0, bs] = PJ(bX, bY),
    bx = sp(bx0),
    byg = sp(byg0),
    bh = Math.round(bH * CAM_UP * ppm * bs);
  if (!(b.owner && BALL_FR.has(pixFrame(b.owner, M).split('|')[0]))) {
    c.fillStyle = 'rgba(10,30,15,.4)';
    c.fillRect(bx - 1, byg, 3, 1);
  }
  /* how the ball moves on screen: a squash as it lands, a streak behind a rocket */
  const bv = M._bp && dt > 0 ? hyp(bX - M._bp[0], bY - M._bp[1]) / dt : 0;
  const trail = (M._tr = M._tr || []),
    hop1 = M._bp ? hyp(bX - M._bp[0], bY - M._bp[1]) : 0;
  if (hop1 > 5) trail.length = 0;
  else if (bv > 13 && !(M.pause > 0 && !M.replay)) {
    if (!trail.length || hyp(bX - trail[0][0], bY - trail[0][1]) > TRAIL_GAP) trail.unshift([bX, bY, bH]);
    if (trail.length > TRAIL_N) trail.pop();
  } else if (dt > 0) trail.pop();
  if (M._bp && M._bp[2] > 0.35 && bH < 0.15) M._sq = 2;
  M._bp = [bX, bY, bH];
  /* in a keeper's hands: his pose draws it */
  const inHands = b.owner && BALL_FR.has(pixFrame(b.owner, M).split('|')[0]);
  const drawBall = () => {
    if (inHands) return;
    const y = byg - bh - 2;
    /* a hard-struck ball leaves a trail along the path it really took, so a curler shows its bend */
    for (let i = 1; i < trail.length; i++) {
      const [qx, qy, qs] = PJ(trail[i][0], trail[i][1]);
      c.fillStyle = `rgba(255,255,255,${0.55 * (1 - i / TRAIL_N)})`;
      c.fillRect(sp(qx) - 1, sp(qy) - Math.round(trail[i][2] * CAM_UP * ppm * qs) - 1, 2, 2);
    }
    if (M._sq > 0) {
      M._sq--;
      c.fillStyle = OUT;
      c.fillRect(bx - 2, y, 5, 1);
      c.fillRect(bx - 2, y + 3, 5, 1);
      c.fillRect(bx - 3, y + 1, 1, 2);
      c.fillRect(bx + 3, y + 1, 1, 2);
      c.fillStyle = '#fff';
      c.fillRect(bx - 2, y + 1, 5, 2);
      return;
    }
    c.fillStyle = OUT;
    c.fillRect(bx - 1, y - 1, 3, 1);
    c.fillRect(bx - 1, y + 3, 3, 1);
    c.fillRect(bx - 2, y, 1, 3);
    c.fillRect(bx + 2, y, 1, 3);
    c.fillStyle = '#fff';
    c.fillRect(bx - 1, y, 3, 3);
    c.fillStyle = '#3a3a3a';
    const r = Math.floor(b.rot * 2) % 4;
    c.fillRect(bx - 1 + (r === 1 || r === 2 ? 1 : 0), y + (r > 1 ? 1 : 0), 1, 1);
  };
  const items = [...M.ms, ...(M.replay ? [] : M.side || []), ...(M.ref && !M.replay ? [M.ref] : [])].sort(
    (a, q) => iy(a) - iy(q)
  );
  let drawn = false;
  drawGoalBack(c, cam, 0, bX, bY, bH);
  drawGoalBack(c, cam, 1, bX, bY, bH);
  /* where a man stands on screen, and how big he is there */
  const at = m => {
    const [x, y, s] = PJ(ix(m), iy(m));
    return [sp(x), sp(y), camQ(s)];
  };
  for (const m of items) {
    const my = iy(m);
    if (!drawn && my > bY) {
      drawBall();
      drawn = true;
    }
    const [gx2, gy2, q] = at(m);
    if (gx2 < -30 || gx2 > LW + 30 || gy2 < -10 || gy2 > LH + 40) continue;
    c.save();
    c.translate(gx2, gy2);
    c.scale(q, q);
    if (m === M.ref) {
      drawRef(c, 0, 0);
      c.restore();
      continue;
    }
    const T = M.teams[m.ti];
    const fr = pixFrame(m, M);
    let mode = m.stun > 0 && !(m.stag > 0) && !/^(gu|sit|sl|lb|cb)/.test(fr) ? 'fall' : 0,
      hop = 0,
      flip = 1;
    if (m.gk && m.dive > 0) {
      const pr = 1 - m.dive / 0.55;
      mode = (m.diveDir || 1) * -m.face * 1.45 * Math.min(1, pr * 3);
      hop = Math.round(Math.sin(pr * Math.PI) * 6);
    }
    const an = M.replay ? m.rAn : (l => (l ? [l.mode, l.hop, l.flip ? 1 : 0, l.fx || 0] : null))(animLook(m));
    if (an && !(m.gk && m.dive > 0)) {
      mode = an[0];
      hop = an[1];
      if (an[2]) flip = -1;
    }
    /* a skid (1) or a slide's grass spray (2), thrown up ahead of / behind his feet */
    if (an && an[3]) {
      const fw = m.face * flip,
        ph = Math.floor((M.replay ? M.replay.i : M.t * 30) / 3) % 3;
      if (an[3] === 2) {
        c.fillStyle = 'rgba(120,190,90,.9)';
        c.fillRect(fw * (8 + ph), -3 - ph, 1, 1);
        c.fillRect(fw * (10 + ph * 2), -5 + ph, 1, 1);
        c.fillStyle = 'rgba(150,120,80,.8)';
        c.fillRect(fw * (6 + ph), -1, 2, 1);
        c.fillRect(fw * (12 - ph), -2 - (ph & 1), 1, 1);
      } else {
        c.fillStyle = 'rgba(214,196,150,.8)';
        c.fillRect(-fw * (4 + ph), -1, 2, 1);
        c.fillRect(-fw * (6 + ph), -2 - (ph & 1), 1, 1);
      }
    }
    const lk = M.replay ? null : celeLook(m);
    if (lk || (M.replay && m.rCel)) {
      const Pz = M.replay ? m.rCel : [lk.mode, lk.hop];
      if (Pz) {
        mode = Pz[0];
        hop = Pz[1];
      }
    }
    /* a burst kicks up a little dust behind him */
    if (M.replay ? m.rBurst : sparkOn(m, 'burst') && hyp(m.vx, m.vy) > 3) {
      const back = m.vx >= 0 ? -1 : 1,
        f = Math.floor((M.replay ? M.replay.i * DT : M.t) * 12) % 3;
      c.fillStyle = 'rgba(214,196,150,.85)';
      c.fillRect(back * (5 + f), -1, 2, 2);
      c.fillStyle = 'rgba(214,196,150,.55)';
      c.fillRect(back * (8 + f * 2), -2 + (f & 1), 2, 1);
      c.fillRect(back * (10 + f), f & 1, 1, 1);
    }
    drawGuy(c, sprite(m.p, kitOf(T, m), fr), 0, 0, m.face * flip, mode, hop);
    /* the spark: a little glint above his head as inspiration strikes */
    const glint = M.replay ? m.rGlint : m.spark && M.t - m.spark.t0 < 0.7 ? M.t - m.spark.t0 : -1;
    if (glint >= 0) {
      const tw = Math.floor(glint * 10) % 2;
      c.fillStyle = '#fff6a8';
      c.fillRect(4, -29 - tw, 1, 5 + tw * 2);
      c.fillRect(2 - tw, -27, 5 + tw * 2, 1);
      c.fillStyle = '#fff';
      c.fillRect(4, -27, 1, 1);
    }
    c.restore();
  }
  if (!drawn) drawBall();
  drawGoalFront(c, cam, 0);
  drawGoalFront(c, cam, 1);
  /* a hurt player keeps a small red cross over his head until he goes off */
  if (!M.replay && !M.cele)
    for (const m of M.ms) {
      if (!m.inj) continue;
      const [gx, gy, q] = at(m),
        hy = gy - Math.round((m.stun > 0 ? 16 : 34) * q);
      c.fillStyle = OUT;
      c.fillRect(gx - 4, hy - 4, 9, 9);
      c.fillStyle = '#fff';
      c.fillRect(gx - 3, hy - 3, 7, 7);
      c.fillStyle = '#d92f2f';
      c.fillRect(gx - 1, hy - 3, 3, 7);
      c.fillRect(gx - 3, hy - 1, 7, 3);
    }
  /* the referee's card, held up over the player for a moment */
  if (M.card && M.card.t > M.t && !M.replay && !(M.ref && refPose() === 'p')) {
    const [gx, gy, q] = at(M.card.m),
      cx2 = gx + Math.round(4 * q),
      cy2 = gy - Math.round(32 * q);
    c.fillStyle = OUT;
    c.fillRect(cx2 - 1, cy2 - 1, 6, 8);
    c.fillStyle = M.card.red ? '#e23b3b' : '#ffd23a';
    c.fillRect(cx2, cy2, 4, 6);
  }
  const o = b.owner;
  let oName = null;
  if (o) {
    const [ox2, oy3, q] = at(o),
      oy2 = oy3 - Math.round(26 * q) + 26;
    c.fillStyle = OUT;
    c.fillRect(ox2 - 2, oy2 - 26, 5, 1);
    c.fillRect(ox2 - 1, oy2 - 25, 3, 1);
    c.fillStyle = o.ti ? '#ff8fa3' : '#ffd27a';
    c.fillRect(ox2 - 1, oy2 - 26, 3, 1);
    c.fillRect(ox2, oy2 - 25, 1, 1);
    oName = [ox2, oy2 - 27];
  }
  c.restore();
  if (M.replay) {
    const g = dc.createRadialGradient(
      W / 2,
      H / 2,
      Math.min(W, H) * 0.3,
      W / 2,
      H / 2,
      Math.max(W, H) * 0.72
    );
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,.5)');
    dc.fillStyle = g;
    dc.fillRect(0, 0, W, H);
    const fs = Math.round(15 * d);
    if (Math.floor(performance.now() / 450) % 2)
      pxText(dc, '● REPLAY', fs * 4, fs * 2.6, fs, 'rgba(170,20,30,.9)', '#fff');
    if (M.replay.lbl) pxText(dc, M.replay.lbl, fs * 4, fs * 4.4, fs, 'rgba(0,0,0,.55)', '#fff');
    pxText(dc, 'tap to skip', W / 2, H - fs * 0.8, Math.round(11 * d), 'rgba(0,0,0,.55)', '#fff');
  }
  drawNames(dc, at, k, sx, sy, d, W);
  /* mini-map, drawn straight onto the screen in chunky units so it never wobbles */
  const u = Math.max(2, Math.round(2 * d)),
    mw = Math.round(Math.min(64, (W / u) * 0.2)),
    mh = Math.round((mw * PH) / PW),
    mx = Math.floor(W / u) - mw - 3,
    my = 3,
    P = (x, y, w, h) => dc.fillRect(x * u, y * u, w * u, h * u),
    MX = x => mx + Math.round((x / PW) * (mw - 1)),
    MY = y => my + Math.round((y / PH) * (mh - 1));
  dc.fillStyle = 'rgba(14,32,26,.85)';
  P(mx - 2, my - 2, mw + 4, mh + 4);
  dc.fillStyle = 'rgba(255,255,255,.35)';
  P(mx, my, mw, 1);
  P(mx, my + mh - 1, mw, 1);
  P(mx, my, 1, mh);
  P(mx + mw - 1, my, 1, mh);
  P(MX(PW / 2), my, 1, mh);
  for (const m of M.ms) {
    dc.fillStyle = m.gk ? kitOf(null, m).shirt : M.teams[m.ti].col;
    P(MX(ix(m)), MY(iy(m)), 2, 2);
  }
  dc.fillStyle = '#fff';
  P(MX(bX), MY(bY), 2, 2);
  dc.fillStyle = 'rgba(255,255,255,.6)';
  const vw = LW / ppm,
    v0 = Math.max(mx, MX(cx - vw / 2)),
    v1 = Math.min(mx + mw, MX(cx + vw / 2)),
    w0 = Math.max(my, MY(cy + cam.dOfRow(0))),
    w1 = Math.min(my + mh - 1, MY(cy + cam.dOfRow(LH)));
  P(v0, w0, v1 - v0, 1);
  P(v0, w1, v1 - v0, 1);
  if (oName)
    pxText(
      dc,
      o.p.name,
      oName[0] * k + sx,
      oName[1] * k + sy,
      Math.round(12 * d),
      o.ti ? 'rgba(70,14,30,.85)' : 'rgba(29,42,68,.88)',
      '#fff'
    );
  if (M.banner && M.banner.t > 0) {
    const a = Math.min(1, M.banner.t);
    dc.globalAlpha = a;
    dc.font = `700 ${Math.round(Math.min(W / 6, 96 * d))}px "Pixelify Sans",sans-serif`;
    dc.textAlign = 'center';
    dc.textBaseline = 'middle';
    dc.lineWidth = 10 * d;
    dc.strokeStyle = OUT;
    dc.lineJoin = 'round';
    dc.strokeText(M.banner.txt, W / 2, H / 2);
    dc.fillStyle = M.banner.col === '#eef3f7' ? '#fff' : M.banner.col;
    dc.fillText(M.banner.txt, W / 2, H / 2);
    dc.globalAlpha = 1;
  }
}
const roPitch = new ResizeObserver(() => M && draw());
roPitch.observe(pc);
pc.addEventListener('click', () => {
  if (M && M.replay) endReplay();
});
let hudT = 0,
  hudS = '';
function hud(force) {
  const now = performance.now();
  if (!force && now - hudT < 250) return;
  hudT = now;
  const sc = `${M.score[0]}|${M.score[1]}|${M.state}|${clock()}|${M.so ? M.so.kicks.join('/') : ''}`;
  if (sc !== hudS) {
    hudS = sc;
    $('#mScore').innerHTML =
      (M.so ? `<span class="sos">${soDots(0)}${soDots(1)}</span>` : '') +
      `${M.score[0]}–${M.score[1]}<small>${M.so ? `${soScore(0)}–${soScore(1)} pens` : M.state === 'ft' ? 'FT' : M.state === 'ht' ? 'HT' : clock()}</small>`;
  }
  /* during a replay the log shows what was said in those seconds, line by line as they come round again */
  const R_ = M.replay,
    upTo = R_ && R_.log ? ((R_.fr[Math.min(R_.i, R_.fr.length - 1)] || {}).l ?? Infinity) : null,
    tk = R_ ? `r${upTo}` : 'live';
  if (M.dirty || tk !== hud.tk) {
    hud.tk = tk;
    const lines = R_ ? (R_.log || []).filter(l => l.n <= upTo).reverse() : M.log;
    $('#tick').innerHTML = (R_ ? '<li class="rpl"><b>▶</b>Replay</li>' : '') + lines.map(logLine).join('');
    M.dirty = false;
  }
  planUI();
  const st = statsHTML();
  if (st !== hud.st) {
    hud.st = st;
    $('#mStats').innerHTML = st;
  }
  const sy = styleChip();
  if (sy !== hud.sy) {
    hud.sy = sy;
    $('#mStyle').textContent = sy;
  }
}
/* goals stand out most; big moments get a colour and their icon; normal play is a plain line */
const logLine = l =>
  l.big === 'goal'
    ? `<li class="hot"><b>${l.c}</b>⚽ ${esc(l.t)}</li>`
    : l.big
      ? `<li class="hl"><b>${l.c}</b>${l.big === '🟨' ? '<span class="crd"></span> ' : l.big === '🟥' ? '<span class="crd red"></span> ' : typeof l.big === 'string' ? `${l.big} ` : ''}${esc(l.t)}</li>`
      : `<li><b>${l.c}</b>${esc(l.t)}</li>`;
function frame(ts) {
  if (!M) return;
  const dt = Math.min(0.1, (ts - lastTs) / 1000);
  lastTs = ts;
  if (M.replay) {
    const R_ = M.replay;
    R_.acc += dt;
    while (R_.acc >= (R_.dt || DT)) {
      R_.acc -= R_.dt || DT;
      R_.i++;
    }
    if (R_.i >= R_.fr.length - 1) endReplay();
  } else if (M.state === 'play' && !M.paused) {
    acc += dt * (M.cele || M.walk || M.walkOff ? 1 : speed * TEMPO);
    let n = 0;
    while (acc >= DT && n++ < 40) {
      step();
      acc -= DT;
      if (M.state !== 'play') break;
    }
  }
  if (!M) return;
  draw();
  hud(M.state !== 'play');
  if (M.state !== 'ft' || M.replay) raf = requestAnimationFrame(frame);
}
