/* ---------- the broadcast camera: a tilted view of the flat match world ----------
   Purely visual. The engine still lives on a flat pitch; this only decides where things land
   on screen. A point (x, y) in metres projects with a perspective factor s that grows towards
   the near touchline, so far players look smaller and near ones bigger. */
const CAM_D = 38, // distance from camera to the point it looks at, in metres
  CAM_A = 0.45, // how strongly depth changes size
  CAM_T = 0.62, // vertical squash of the ground (the tilt)
  CAM_UP = 1.7; // upright things (goals, the ball in the air) match the chunky player sprites
function camera(LW, LH, ppm, cx, cy) {
  const u0 = LW / 2,
    v0 = LH * 0.56,
    sOf = d => CAM_D / Math.max(6, CAM_D - CAM_A * d),
    P = (x, y) => {
      const d = y - cy,
        s = sOf(d);
      return [u0 + (x - cx) * ppm * s, v0 + d * ppm * CAM_T * s, s];
    },
    /* screen row -> depth: the inverse of P's vertical part */
    dOfRow = v => {
      const q = (v - v0) / (ppm * CAM_T);
      return (q * CAM_D) / (CAM_D + q * CAM_A);
    };
  return { u0, v0, P, sOf, dOfRow, ppm, cx, cy, LW, LH };
}
/* the camera centre, kept so the view never shows much beyond the pitch */
function camClamp(LW, LH, ppm, tx, ty) {
  const c0 = camera(LW, LH, ppm, 0, 0),
    dTop = c0.dOfRow(0),
    dBot = c0.dOfRow(LH),
    lo = -MG - 12 - dTop, // room at the top for the far stand
    hi = PH + MG - 2 - dBot,
    hw = LW / 2 / ppm;
  const cy = lo > hi ? (lo + hi) / 2 : clamp(ty, lo, hi),
    cx = hw * 2 >= PW + 2 * MG ? PW / 2 : clamp(tx, hw - MG, PW + MG - hw);
  return [cx, cy];
}
/* the grass, one screen row at a time, from a flat texture */
function drawFloor(c, cam, tex) {
  const { ppm, cx, cy, u0, LW, LH } = cam,
    top = -MG;
  for (let v = 0; v < LH; v++) {
    const d = cam.dOfRow(v + 0.5),
      y = cy + d;
    if (y < top) continue;
    const s = cam.sOf(d),
      ty = Math.floor((y + MG) * ppm * VY);
    if (ty >= tex.height) {
      c.fillStyle = '#2f7a38';
      c.fillRect(0, v, LW, 1);
      continue;
    }
    const x0 = u0 - (cx + MG) * ppm * s;
    c.drawImage(tex, 0, ty, tex.width, 1, x0, v, tex.width * s, 1);
  }
}
/* pitch markings as world-space lines, drawn as dots along each one so they stay one pixel thick */
let PLINES = null;
function pitchLines() {
  if (PLINES) return PLINES;
  const L = [],
    seg = (x1, y1, x2, y2) =>
      L.push([
        [x1, y1],
        [x2, y2]
      ]),
    arc = (cx, cy, r, a0, a1, keep = () => true) => {
      const pts = [];
      for (let a = a0; a <= a1 + 1e-6; a += 0.05) {
        const x = cx + Math.cos(a) * r,
          y = cy + Math.sin(a) * r;
        if (keep(x, y)) pts.push([x, y]);
        else if (pts.length) {
          L.push(pts.splice(0));
        }
      }
      if (pts.length > 1) L.push(pts);
    };
  seg(0, 0, PW, 0);
  seg(0, PH, PW, PH);
  seg(0, 0, 0, PH);
  seg(PW, 0, PW, PH);
  seg(PW / 2, 0, PW / 2, PH);
  arc(PW / 2, PH / 2, 9.15, 0, 6.3);
  for (const sd of [0, 1]) {
    const gx = sd ? PW : 0,
      d = sd ? -1 : 1,
      x16 = gx + d * 16.5,
      x5 = gx + d * 5.5;
    seg(gx, PH / 2 - 20.16, x16, PH / 2 - 20.16);
    seg(gx, PH / 2 + 20.16, x16, PH / 2 + 20.16);
    seg(x16, PH / 2 - 20.16, x16, PH / 2 + 20.16);
    seg(gx, PH / 2 - 9.16, x5, PH / 2 - 9.16);
    seg(gx, PH / 2 + 9.16, x5, PH / 2 + 9.16);
    seg(x5, PH / 2 - 9.16, x5, PH / 2 + 9.16);
    arc(gx + d * 11, PH / 2, 9.15, 0, 6.3, x => (x - x16) * d > 0);
    arc(gx, 0, 1, 0, 6.3, (x, y) => y > 0 && (x - gx) * d > 0);
    arc(gx, PH, 1, 0, 6.3, (x, y) => y < PH && (x - gx) * d > 0);
  }
  return (PLINES = L);
}
function drawLines(c, cam) {
  c.fillStyle = '#f4f8f2';
  const { P, LW, LH } = cam;
  for (const pts of pitchLines())
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [P(...pts[i - 1]), P(...pts[i])],
        n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))));
      for (let j = 0; j <= n; j++) {
        const x = Math.round(a[0] + ((b[0] - a[0]) * j) / n),
          y = Math.round(a[1] + ((b[1] - a[1]) * j) / n);
        if (x >= 0 && y >= 0 && x < LW && y < LH) c.fillRect(x, y, 1, 1);
      }
    }
  const [sx, sy] = P(PW / 2, PH / 2);
  c.fillRect(Math.round(sx) - 1, Math.round(sy), 2, 1);
  for (const gx of [11, PW - 11]) {
    const [px, py] = P(gx, PH / 2);
    c.fillRect(Math.round(px), Math.round(py), 2, 1);
  }
}
/* the far side: a stand with a crowd, and advertising boards standing up behind the touchline */
const crowdHash = (i, j) => {
  let h = (i * 374761393 + j * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const CROWD = [
  '#e8c39e',
  '#c68e5d',
  '#8d5a3b',
  '#f2d8b5',
  '#d9534f',
  '#3b6fb6',
  '#f0c419',
  '#ffffff',
  '#2f2f3a',
  '#7a4fa0'
];
function drawStand(c, cam, cheer) {
  const { P, LW, ppm } = cam,
    yb = -4.2,
    [, gy, s] = P(PW / 2, yb),
    bh = Math.max(4, Math.round(1.1 * ppm * s)),
    topB = Math.round(gy - bh);
  if (topB <= 0) return;
  /* the stand: rows of little heads above the boards */
  c.fillStyle = '#3b4552';
  c.fillRect(0, 0, LW, topB);
  const rowH = Math.max(3, Math.round(3 * s)),
    step = Math.max(3, Math.round(3 * s));
  for (let r = 0, y = topB - rowH; y > -rowH; r++, y -= rowH) {
    c.fillStyle = r % 2 ? '#4a5563' : '#424c59';
    c.fillRect(0, y + rowH - 1, LW, 1);
    const off = (cam.cx * ppm * s * 0.92) % step;
    for (let x = -off - step, i = 0; x < LW + step; x += step, i++) {
      const wi = Math.floor((x + cam.cx * ppm * s * 0.92) / step),
        hsh = crowdHash(wi, r);
      if (hsh < 0.12) continue;
      const jump =
        cheer && crowdHash(wi, r + 99) < 0.6 ? Math.floor(performance.now() / 160 + hsh * 7) % 2 : 0;
      c.fillStyle = CROWD[Math.floor(hsh * 37) % CROWD.length];
      c.fillRect(Math.round(x), y + 1 - jump, Math.max(2, step - 1), Math.max(2, rowH - 2));
    }
  }
  /* boards, in the league's club colours */
  let ci = 0;
  const bw = 9;
  for (let bx = -MG - 6; bx < PW + MG + 6; bx += bw) {
    const T = G.teams[ci++ % G.teams.length],
      [x1] = P(bx, yb),
      [x2] = P(bx + bw, yb);
    if (x2 < 0 || x1 > LW) continue;
    const l = Math.round(x1),
      w = Math.round(x2) - l;
    c.fillStyle = OUT;
    c.fillRect(l, topB - 1, w, bh + 2);
    c.fillStyle = T.col;
    c.fillRect(l + 1, topB, w - 2, bh);
    c.fillStyle = T.col2;
    c.fillRect(l + 3, topB + Math.floor(bh / 2) - 1, w - 6, Math.max(1, Math.round(2 * s)));
  }
}
/* a goal standing up: back net and far post behind the players, near post and crossbar in front */
function goalPts(cam, side) {
  const gx = side ? PW : 0,
    d = side ? 1 : -1,
    y1 = PH / 2 - 3.66,
    y2 = PH / 2 + 3.66,
    { P, ppm } = cam,
    up = (p, h) => [p[0], p[1] - h * CAM_UP * ppm * p[2]];
  const f1 = P(gx, y1),
    f2 = P(gx, y2),
    b1 = P(gx + d * 2, y1),
    b2 = P(gx + d * 2, y2);
  return { f1, f2, b1, b2, t1: up(f1, 2.44), t2: up(f2, 2.44), u1: up(b1, 1.6), u2: up(b2, 1.6) };
}
function netFill(c, poly) {
  c.save();
  c.beginPath();
  poly.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.clip();
  let x0 = Infinity,
    x1 = -Infinity,
    y0 = Infinity,
    y1 = -Infinity;
  for (const [x, y] of poly) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  c.fillStyle = 'rgba(255,255,255,.16)';
  c.fillRect(x0, y0, x1 - x0, y1 - y0);
  c.fillStyle = 'rgba(255,255,255,.5)';
  for (let y = Math.floor(y0); y < y1; y += 2)
    for (let x = Math.floor(x0) + ((y >> 1) & 1); x < x1; x += 2) c.fillRect(x, y, 1, 1);
  c.restore();
}
const bar = (c, a, b, w = 1) => {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))));
  for (let j = 0; j <= n; j++)
    c.fillRect(Math.round(a[0] + ((b[0] - a[0]) * j) / n), Math.round(a[1] + ((b[1] - a[1]) * j) / n), w, w);
};
function drawGoalBack(c, cam, side, bx, by, bh) {
  const g = goalPts(cam, side);
  netFill(c, [g.t1, g.u1, g.b1, g.b2, g.u2, g.t2]);
  /* the net bulges where the ball hits it */
  const gx = side ? PW : 0,
    d = side ? 1 : -1;
  if (bx != null && (bx - gx) * d > 1.3 && Math.abs(by - PH / 2) < 3.66) {
    const up = (p, h) => [p[0], p[1] - h * CAM_UP * cam.ppm * p[2]],
      h = clamp(bh, 0.3, 1.4),
      q = (x, y, z) => up(cam.P(x, y), z);
    netFill(c, [
      q(gx + d * 2, by - 1.6, 0),
      q(gx + d * 2, by - 1.6, h + 0.6),
      q(gx + d * 2.9, by - 0.6, h + 0.3),
      q(gx + d * 2.9, by + 0.6, h + 0.3),
      q(gx + d * 2, by + 1.6, h + 0.6),
      q(gx + d * 2, by + 1.6, 0)
    ]);
  }
  c.fillStyle = 'rgba(255,255,255,.75)';
  bar(c, g.u1, g.b1);
  bar(c, g.u2, g.b2);
  bar(c, g.u1, g.u2);
  bar(c, g.t1, g.u1);
  c.fillStyle = '#fff';
  bar(c, g.f1, g.t1, 2);
}
function drawGoalFront(c, cam, side) {
  const g = goalPts(cam, side);
  c.fillStyle = OUT;
  bar(c, [g.f2[0] + 1, g.f2[1]], [g.t2[0] + 1, g.t2[1]], 1);
  c.fillStyle = '#fff';
  bar(c, g.f2, g.t2, 2);
  bar(c, g.t1, g.t2, 2);
  c.fillStyle = 'rgba(255,255,255,.75)';
  bar(c, g.t2, g.u2);
}
/* sprites keep their exact pixel size at every depth: scaling pixel art by fractions smudges it */
const camQ = () => 1;
