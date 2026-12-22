/* size the canvas to whole device pixels, placed on whole device pixels: a canvas stretched by a
   fraction of a pixel gets resampled by the browser, and moving pixel art then shimmers (seen at 125% and 150% scaling) */
function fitCanvas(cv) {
  const d = devicePixelRatio || 1,
    box = (cv.parentElement || cv).getBoundingClientRect(),
    x0 = Math.ceil(box.left * d - 0.01),
    y0 = Math.ceil(box.top * d - 0.01),
    w = Math.max(0, Math.floor(box.right * d + 0.01) - x0),
    h = Math.max(0, Math.floor(box.bottom * d + 0.01) - y0);
  if (cv.width !== w || cv.height !== h) {
    cv.width = w;
    cv.height = h;
  }
  const st = cv.style,
    css = [`${x0 / d - box.left}px`, `${y0 / d - box.top}px`, `${w / d}px`, `${h / d}px`];
  if (cv._css !== css.join()) {
    cv._css = css.join();
    [st.left, st.top, st.width, st.height] = css;
    st.right = st.bottom = 'auto';
  }
  return { W: w, H: h, d };
}

/* ---------- pixel art: sprites, pitch, camera ---------- */
const VY = 0.75,
  MG = 9,
  OUT = '#14201a';
const mixHex = (a, b, f) => {
  const ch = (h, k) => parseInt(h.slice(k, k + 2), 16);
  return (
    '#' +
    [1, 3, 5]
      .map(k =>
        Math.round(ch(a, k) * (1 - f) + ch(b, k) * f)
          .toString(16)
          .padStart(2, '0')
      )
      .join('')
  );
};
const tint = (hex, f) => {
  const n = parseInt(hex.slice(1), 16),
    t = f < 0 ? 0 : 255,
    p = Math.abs(f),
    c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round((t - v) * p + v));
  return `rgb(${c})`;
};
/* new styles go at the end: a player keeps the number of his */
const HS = [
    'short',
    'long',
    'mohawk',
    'bald',
    'afro',
    'curly',
    'band',
    'spiky',
    'buzz',
    'bun',
    'fringe',
    'flat',
    'dreads',
    'tail',
    'slick',
    'reced'
  ],
  HS_W = [5, 3, 1, 2, 2, 3, 1, 2, 4, 2, 3, 2, 2, 1, 3, 1],
  FACIAL = ['', 'beard', 'stubble', 'tache', 'goatee', 'full'],
  FACIAL_W = [62, 10, 14, 5, 6, 3],
  DYED = ['#e56aa8', '#4fb3e8', '#f4f0dc', '#e23c3c'],
  BOOTS = ['#f4f4f4', '#e8362e', '#ffd23a', '#2fc6e8', '#ff6fb5', '#b6f03c', '#ff8a2a'];
const byWeight = w => {
  let t = RV() * w.reduce((a, b) => a + b, 0);
  return Math.max(
    0,
    w.findIndex(x => (t -= x) < 0)
  );
};
function looks(p) {
  if (p.hs == null) {
    p.hs = byWeight(HS_W);
    /* hair thins with the years */
    if (p.age >= 31 && RV() < 0.25) p.hs = HS.indexOf('reced');
    p.fh = p.age <= 18 ? 0 : byWeight(FACIAL_W);
    if (RV() < 0.03) p.hair = DYED[Math.floor(RV() * DYED.length)];
    p.build = (p.str ?? p.tac) > p.pac + 8 ? 2 : p.pac > (p.str ?? p.tac) + 10 ? 0 : 1;
    if (p.tall == null) p.tall = RV() < 0.35 ? 1 : 0;
  }
}
/* what he wears, read from his id so it never changes: boots, sleeves and socks */
function wears(p) {
  const h = t => hashN(p.id + t);
  return {
    boots: h('boots') < 0.5 ? '#222' : BOOTS[Math.floor(h('colour') * BOOTS.length)],
    long: h('sleeves') < 0.25,
    low: h('socks') < 0.25
  };
}
/* going grey: 0 not yet, 1 greying, 2 grey. Some never do */
const greying = p =>
  p.grey != null
    ? p.grey
    : p.age >= 32
      ? Math.min(2, Math.max(0, Math.floor((p.age - 30 - hashN(p.id + 'grey') * 9) / 2) + 1))
      : 0;
const SPR = new Map();
function sprite(p, kit, fr) {
  const gr = greying(p),
    key = p.id + kit.shirt + kit.shorts + fr + gr + (kit.cap ? 'C' : '');
  let cv = SPR.get(key);
  if (cv) return cv;
  looks(p);
  const W = 14,
    H = 21,
    g = Array.from({ length: H }, () => Array(W).fill(null));
  let ox = 0;
  const set = (x, y, c) => {
      x += 1 + ox;
      if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c;
    },
    rect = (x, y, w, h, c) => {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c);
    };
  const L = 3 + p.tall,
    /* crouching, kneeling and sitting poses draw the body lower */
    y0 = 19 - (13 + L) + (fr === 'gs' ? 1 : fr === 'gu' ? 2 : fr === 'sit' ? L : 0),
    SK = p.skin,
    SKd = tint(SK, -0.2),
    HR = gr ? mixHex(p.hair, '#b9bcc0', gr * 0.4) : p.hair,
    SH = kit.shirt,
    SHd = tint(SH, -0.28),
    SO = kit.shorts,
    SOd = tint(SO, -0.28),
    SOCK = kit.sock,
    w = kit.plain ? { boots: '#222', long: true, low: false } : wears(p),
    BO = w.boots,
    HAND = kit.gk ? '#f2f2f2' : SK;
  const tx = [4, 3, 3][p.build],
    tw = [5, 6, 7][p.build],
    run = /^r\d$/.test(fr) ? +fr[1] : -1,
    cheer = fr[0] === 'c' || fr === 'd' || fr === 'ti0';
  /* head (nodding forward on a header) */
  ox = fr === 'hd' ? 1 : 0;
  rect(3, y0, 6, 5, SK);
  rect(4, y0 + 5, 4, 1, SKd);
  set(7, y0 + 2, '#1a1a1a');
  set(4, y0 + 2, '#1a1a1a');
  const hs = HS[p.hs];
  if (hs === 'short' || hs === 'band' || hs === 'long') {
    rect(3, y0, 6, 1, HR);
    rect(3, y0 + 1, 2, 1, HR);
    set(3, y0 + 2, HR);
  }
  if (hs === 'long') {
    rect(2, y0 + 1, 1, 4, HR);
    set(3, y0 + 3, HR);
  }
  if (hs === 'band') rect(3, y0 + 1, 6, 1, '#f5f5f5');
  if (hs === 'mohawk') rect(5, y0 - 1, 2, 2, HR);
  if (hs === 'bald') set(5, y0, tint(SK, 0.3));
  if (hs === 'afro') {
    rect(2, y0 - 1, 8, 2, HR);
    rect(2, y0 + 1, 2, 2, HR);
  }
  if (hs === 'curly') {
    for (let i = 3; i < 9; i += 2) set(i, y0 - 1, HR);
    rect(2, y0, 8, 1, HR);
    rect(2, y0 + 1, 2, 1, HR);
  }
  if (hs === 'spiky') {
    for (let i = 3; i < 9; i += 2) set(i, y0 - 1, HR);
    rect(3, y0, 6, 1, HR);
    set(3, y0 + 1, HR);
  }
  if (hs === 'buzz') {
    const bz = mixHex(SK, HR, 0.6);
    rect(3, y0, 6, 1, bz);
    set(3, y0 + 1, bz);
  }
  if (hs === 'bun') {
    rect(3, y0, 6, 1, HR);
    rect(3, y0 + 1, 1, 2, HR);
    rect(2, y0 - 1, 2, 2, HR);
  }
  if (hs === 'fringe') {
    rect(3, y0 - 1, 6, 1, HR);
    rect(3, y0, 6, 2, HR);
    rect(2, y0, 1, 3, HR);
    set(8, y0 + 1, SK);
  }
  if (hs === 'flat') {
    rect(3, y0 - 1, 6, 2, HR);
    set(8, y0 + 1, HR);
    set(3, y0 + 1, tint(SK, -0.12));
  }
  if (hs === 'dreads') {
    rect(3, y0 - 1, 5, 1, HR);
    rect(2, y0, 7, 1, HR);
    rect(2, y0 + 1, 2, 1, HR);
    rect(1, y0 + 2, 1, 4, HR);
    rect(3, y0 + 2, 1, 2, HR);
    rect(2, y0 + 2, 1, 5, tint(HR, 0.12));
  }
  if (hs === 'tail') {
    rect(3, y0, 6, 1, HR);
    rect(3, y0 + 1, 2, 1, HR);
    rect(1, y0 + 1, 2, 1, HR);
    rect(1, y0 + 2, 1, 3, HR);
  }
  if (hs === 'slick') {
    rect(4, y0 - 1, 5, 1, HR);
    rect(3, y0, 5, 1, HR);
    rect(2, y0, 1, 3, HR);
    set(3, y0 + 1, HR);
  }
  if (hs === 'reced') {
    rect(3, y0, 2, 1, HR);
    rect(3, y0 + 1, 1, 2, HR);
    set(6, y0, tint(SK, 0.25));
  }
  const fh = FACIAL[p.fh] || (p.beard ? 'beard' : '');
  if (fh === 'beard' || fh === 'full') {
    rect(5, y0 + 4, 3, 1, HR);
    rect(4, y0 + 5, 4, 1, HR);
  }
  if (fh === 'full') {
    rect(4, y0 + 4, 5, 1, HR);
    set(4, y0 + 3, HR);
  }
  if (fh === 'stubble') {
    const sb = mixHex(SK, HR, 0.32);
    rect(4, y0 + 4, 5, 1, sb);
    set(4, y0 + 3, sb);
  }
  if (fh === 'tache') rect(5, y0 + 3, 4, 1, HR);
  if (fh === 'goatee') {
    set(7, y0 + 4, HR);
    set(6, y0 + 4, HR);
    rect(6, y0 + 5, 2, 1, HR);
  }
  ox = 0;
  /* body */
  rect(tx, y0 + 6, tw, 5, SH);
  rect(tx + tw - 1, y0 + 6, 1, 5, SHd);
  rect(tx, y0 + 10, tw, 1, SHd);
  set(6, y0 + 6, SK);
  const bare = g.map(r => r.slice());
  if (fr === 'dv') {
    /* full stretch: both arms reaching past the head */
    rect(tx - 1, y0 + 1, 1, 6, SHd);
    set(tx - 1, y0, HAND);
    rect(tx + tw, y0 + 1, 1, 6, SH);
    set(tx + tw, y0, HAND);
  } else if (fr === 'pu') {
    /* punch: the front arm thrown up and forward */
    rect(tx - 1, y0 + 7, 1, 2, SHd);
    set(tx - 1, y0 + 9, HAND);
    rect(tx + tw, y0 + 5, 1, 2, SH);
    set(tx + tw + 1, y0 + 4, SH);
    rect(tx + tw + 2, y0 + 2, 2, 2, HAND);
  } else if (fr === 'tw0') {
    /* throw, wound up: ball held back behind the head */
    rect(tx - 1, y0 + 4, 1, 3, SHd);
    rect(tx - 3, y0 + 2, 2, 2, '#ffffff');
    set(tx - 1, y0 + 3, HAND);
    rect(tx + tw, y0 + 7, 1, 2, SH);
    set(tx + tw, y0 + 9, HAND);
  } else if (fr === 'tw1' || fr === 'ti1') {
    /* ...and released: the arm comes over the top */
    rect(tx - 1, y0 + 7, 1, 2, SHd);
    set(tx - 1, y0 + 9, HAND);
    rect(tx + tw, y0 + 5, 1, 2, SH);
    rect(tx + tw + 1, y0 + 4, 1, 1, SH);
    set(tx + tw + 2, y0 + 3, HAND);
  } else if (fr === 'ro') {
    /* rolling it out: bent over, the arm swept low and forward */
    rect(tx - 1, y0 + 7, 1, 2, SHd);
    set(tx - 1, y0 + 9, HAND);
    rect(tx + tw, y0 + 7, 1, 4, SH);
    set(tx + tw + 1, y0 + 11, HAND);
  } else if (fr === 'kf' || fr === 'kv' || fr === 'hd' || fr === 'gu' || fr === 'sl' || fr === 'tk') {
    /* balance: arms flung out */
    rect(tx - 2, y0 + 6, 2, 1, SHd);
    set(tx - 3, y0 + 5, HAND);
    rect(tx + tw, y0 + 8, 2, 1, SH);
    set(tx + tw + 2, y0 + 9, HAND);
  } else if (fr === 'ch') {
    /* chest control: arms back and low, chest out */
    rect(tx - 2, y0 + 8, 2, 1, SHd);
    set(tx - 3, y0 + 9, HAND);
    rect(tx + tw, y0 + 8, 1, 2, SH);
    set(tx + tw + 1, y0 + 10, HAND);
  } else if (fr === 'hj') {
    /* going up for it: arms raised for lift */
    rect(tx - 1, y0 + 4, 1, 3, SHd);
    set(tx - 1, y0 + 3, HAND);
    rect(tx + tw, y0 + 5, 1, 2, SH);
    set(tx + tw + 1, y0 + 4, HAND);
  } else if (fr === 'sit') {
    /* sat on the grass, leaning back on a hand */
    rect(tx - 1, y0 + 7, 1, 3, SHd);
    set(tx - 2, y0 + 10, HAND);
    rect(tx + tw, y0 + 8, 1, 2, SH);
    set(tx + tw, y0 + 10, HAND);
  } else if (fr === 'g' || fr === 'gs' || fr[0] === 's') {
    rect(tx - 2, y0 + 7, 2, 1, SH);
    set(tx - 2, y0 + 8, HAND);
    rect(tx + tw, y0 + 7, 2, 1, SH);
    set(tx + tw + 1, y0 + 8, HAND);
  } else if (fr === 'h') {
    rect(tx + tw, y0 + 7, 2, 1, SH);
    rect(tx + tw + 1, y0 + 8, 2, 2, '#ffffff');
    set(tx + tw + 3, y0 + 8, HAND);
    set(tx + tw, y0 + 9, HAND);
  } else if (fr === 'p') {
    rect(tx - 1, y0 + 7, 1, 2, SHd);
    set(tx - 1, y0 + 9, HAND);
    rect(tx + tw, y0 + 3, 1, 4, SH);
    set(tx + tw, y0 + 2, HAND);
  } else if (fr === 'q') {
    rect(tx - 1, y0 + 7, 1, 2, SHd);
    set(tx - 1, y0 + 9, HAND);
    rect(tx + tw, y0 + 7, 3, 1, SH);
    set(tx + tw + 3, y0 + 7, HAND);
  } else if (fr === 'xh') {
    /* superhero: fists on hips, elbows out */
    rect(tx - 2, y0 + 7, 2, 1, SH);
    set(tx - 2, y0 + 8, SH);
    set(tx - 1, y0 + 9, HAND);
    rect(tx + tw, y0 + 7, 2, 1, SH);
    set(tx + tw + 1, y0 + 8, SH);
    set(tx + tw, y0 + 9, HAND);
  } else if (fr === 'xe') {
    /* a hand cupped to the ear (or waving by the head) */
    rect(tx - 1, y0 + 7, 1, 2, SHd);
    set(tx - 1, y0 + 9, HAND);
    rect(tx + tw, y0 + 4, 1, 3, SH);
    set(tx + tw, y0 + 3, HAND);
  } else if (fr === 'xs') {
    /* finger to the lips */
    rect(tx - 1, y0 + 7, 1, 2, SHd);
    set(tx - 1, y0 + 9, HAND);
    rect(tx + tw, y0 + 6, 1, 2, SH);
    set(tx + tw - 1, y0 + 5, SH);
    set(8, y0 + 4, HAND);
  } else if (fr === 'xf') {
    /* flexing both biceps */
    rect(tx - 2, y0 + 7, 2, 1, SH);
    rect(tx - 2, y0 + 5, 1, 2, SH);
    set(tx - 2, y0 + 4, HAND);
    rect(tx + tw, y0 + 7, 2, 1, SH);
    rect(tx + tw + 1, y0 + 5, 1, 2, SH);
    set(tx + tw + 1, y0 + 4, HAND);
  } else if (fr === 'xa') {
    /* arms out wide */
    rect(tx - 3, y0 + 7, 3, 1, SH);
    set(tx - 4, y0 + 7, HAND);
    rect(tx + tw, y0 + 7, 3, 1, SH);
    set(tx + tw + 3, y0 + 7, HAND);
  } else if (fr === 'xr0' || fr === 'xr1') {
    /* the robot: stiff arms, one up, one out */
    const up = fr === 'xr0';
    if (up) {
      rect(tx - 1, y0 + 4, 1, 3, SH);
      set(tx - 1, y0 + 3, HAND);
      rect(tx + tw, y0 + 7, 3, 1, SH);
      set(tx + tw + 3, y0 + 7, HAND);
    } else {
      rect(tx - 3, y0 + 7, 3, 1, SH);
      set(tx - 4, y0 + 7, HAND);
      rect(tx + tw, y0 + 4, 1, 3, SH);
      set(tx + tw, y0 + 3, HAND);
    }
  } else if (cheer) {
    const u = fr[1] === '1' ? 1 : 0;
    rect(tx - 1, y0 + 3 + u, 1, 4, SH);
    set(tx - 1, y0 + 2 + u, HAND);
    rect(tx + tw, y0 + 3 + u, 1, 4, SH);
    set(tx + tw, y0 + 2 + u, HAND);
  } else {
    const sw = run < 0 ? 0 : run % 2 ? 0 : run === 0 ? 1 : -1;
    rect(tx - 1, y0 + 7, 1, 2, SHd);
    set(tx - 1, y0 + 9 - sw, HAND);
    rect(tx + tw, y0 + 7, 1, 2, SH);
    set(tx + tw + (sw > 0 ? 1 : 0), y0 + 9 + sw * 0, HAND);
  }
  /* the arms just drawn: bare forearms with short sleeves, and the captain's armband */
  const arm = [],
    hand = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (g[y][x] !== bare[y][x]) (g[y][x] === SH || g[y][x] === SHd ? arm : hand).push([x, y]);
  const near = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
  /* the hand sits at the end of the arm, a step or a corner away */
  if (!w.long && !kit.gk)
    for (const h of hand)
      if (g[h[1]][h[0]] === HAND) {
        const e = arm.filter(a => near(a, h) <= 2).sort((a, b) => near(a, h) - near(b, h))[0];
        if (e) g[e[1]][e[0]] = g[e[1]][e[0]] === SHd ? SKd : SK;
      }
  if (kit.cap) {
    const sh = [tx + tw + 1, y0 + 7],
      a = arm.filter(q => q[0] > tx + tw).sort((p, q) => near(p, sh) - near(q, sh))[0];
    if (a) g[a[1]][a[0]] = capBand(SH);
  }
  /* shorts */
  rect(tx, y0 + 11, tw, 2, SO);
  rect(tx + tw - 1, y0 + 11, 1, 2, SOd);
  /* legs: back leg then front leg */
  const bl = tx + 1,
    fl = tx + tw - 3,
    ly = y0 + 13;
  const leg = (x, lift, fwd) => {
    set(x, ly, SK);
    set(x + 1, ly, SK);
    rect(x, ly + 1, 2, L - 1 - lift, SOCK);
    if (w.low && L - 1 - lift > 1) rect(x, ly + 1, 2, 1, SK);
    rect(x + (fwd ? 0 : -1), ly + L - lift, 3, 1, BO);
  };
  /* a leg angled up and forward from the hip: n steps, each one across and one up */
  const swing = (x, n, up) => {
    set(x, ly, SK);
    set(x + 1, ly, SK);
    for (let i = 1; i <= n; i++) rect(x + 1 + i, ly - i * up, 2, 1, SOCK);
    rect(x + 2 + n, ly - n * up - up, 2, 1, BO);
  };
  if (fr === 'sl') {
    /* slide: the tackling leg straight out along the grass, the other folded */
    leg(bl - 1, 2, 0);
    rect(fl + 1, ly, 2, 1, SK);
    rect(fl + 3, ly, L, 1, SOCK);
    rect(fl + 3 + L, ly - 1, 2, 2, BO);
  } else if (fr === 'tk') {
    /* standing tackle: a long leg stuck in at the ball */
    leg(bl - 1, 0, 1);
    leg(fl + 4, 1, 1);
  } else if (fr === 'ti0' || fr === 'ti1') {
    /* throw-in: feet planted, one in front */
    leg(bl - 1, 0, 1);
    leg(fl + 1, 0, 1);
  } else if (fr === 'kp' || fr === 'sn') {
    /* a pass: a short, low swing of the front foot */
    leg(bl, 0, 1);
    leg(fl + (fr === 'sn' ? 3 : 2), 1, 1);
  } else if (fr === 'kf') {
    /* follow-through: the kicking leg carries on high */
    leg(bl, 0, 1);
    swing(fl, L, 1);
  } else if (fr === 'kc') {
    /* chip: the foot slides under the ball, toe up */
    leg(bl - 1, 0, 1);
    set(fl + 1, ly, SK);
    set(fl + 2, ly, SK);
    rect(fl + 2, ly + 1, 3, 1, SOCK);
    rect(fl + 4, ly + 2, 1, 1, SOCK);
    rect(fl + 5, ly + 1, 1, 2, BO);
  } else if (fr === 'kv') {
    /* volley: side-on, the leg whipped through at waist height */
    leg(bl - 1, 0, 1);
    swing(fl, 2, 0);
  } else if (fr === 'st' || fr === 'sd0') {
    /* sole on the ball: front foot raised flat */
    leg(bl, 0, 1);
    leg(fl + 2, 2, 1);
  } else if (fr === 'sd1') {
    /* drag-back: the ball rolled back under the body */
    leg(bl - 1, 0, 1);
    leg(fl - 1, 1, 0);
  } else if (fr === 'hd' || fr === 'hj') {
    /* in the air: knees tucked, one leg folded back */
    leg(bl - 1, 2, 0);
    leg(fl, 1, 1);
  } else if (fr === 'dv') {
    /* a dive: legs straight together */
    leg(bl + 1, 0, 1);
    leg(fl - 1, 0, 1);
  } else if (fr === 'gs') {
    /* set: knees bent, feet wide */
    leg(bl - 1, 1, 1);
    leg(fl + 1, 1, 1);
  } else if (fr === 'gu') {
    /* getting up: on one knee */
    leg(bl - 1, 2, 0);
    leg(fl + 1, 2, 1);
  } else if (fr === 'sit') {
    /* sat down, legs out in front along the grass */
    for (const x0 of [bl, fl]) {
      rect(x0, ly, 2, 1, SK);
      rect(x0 + 2, ly, L - 1, 1, SOCK);
      rect(x0 + 1 + L, ly - 1, 1, 2, BO);
    }
  } else if (fr === 'k') {
    leg(bl, 0, 1);
    rect(fl + 1, ly, 2, 1, SK);
    rect(fl + 3, ly, 3, 1, SOCK);
    rect(fl + 6, ly, 2, 2, BO);
  } else if (fr === 'g' || fr === 'xh') {
    leg(bl - 1, 0, 1);
    leg(fl + 1, 0, 1);
  } else if (fr === 's0') {
    /* step-over: the front foot swings out over the ball */
    leg(bl, 0, 1);
    leg(fl + 2, 2, 1);
  } else if (fr === 's1') {
    leg(bl + 2, 2, 1);
    leg(fl - 1, 0, 1);
  } else if (run < 0 || cheer || fr === 'h') {
    leg(bl, 0, 1);
    leg(fl, 0, 1);
  } else {
    const o = [
      [-2, 2, 0, 0],
      [0, 1, 1, 0],
      [2, -2, 0, 0],
      [1, 0, 0, 1]
    ][run];
    leg(bl + o[0], o[2], 1);
    leg(fl + o[1], o[3], 1);
  }
  /* outline */
  const o2 = g.map(r => r.slice());
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (!g[y][x] && ((g[y - 1] || [])[x] || (g[y + 1] || [])[x] || g[y][x - 1] || g[y][x + 1]))
        o2[y][x] = OUT;
  cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const c = cv.getContext('2d');
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (o2[y][x]) {
        c.fillStyle = o2[y][x];
        c.fillRect(x, y, 1, 1);
      }
  SPR.set(key, cv);
  return cv;
}
function drawGuy(c, cv, x, y, face, mode, hop) {
  x = Math.round(x);
  y = Math.round(y);
  c.fillStyle = 'rgba(10,30,15,.35)';
  c.fillRect(x - 4, y, 8, 1);
  c.fillRect(x - 3, y + 1, 6, 1);
  c.save();
  c.translate(x, y - (hop | 0));
  if (mode === 'fall') {
    c.rotate(face > 0 ? -Math.PI / 2 : Math.PI / 2);
    c.translate(0, 7);
  } else if (typeof mode === 'number') {
    c.translate(0, -9);
    c.rotate(mode);
    c.translate(0, 9);
  }
  if (face < 0) c.scale(-1, 1);
  c.drawImage(cv, -7, -20);
  c.restore();
}
const PCACHE = new Map();
function makePitch(ppm, bare) {
  const k = ppm.toFixed(2) + (bare ? 'b' : '');
  if (PCACHE.has(k)) return PCACHE.get(k);
  const W = Math.ceil((PW + 2 * MG) * ppm),
    H = Math.ceil((PH + 2 * MG) * ppm * VY),
    cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const c = cv.getContext('2d');
  const X = x => Math.round((x + MG) * ppm),
    Y = y => Math.round((y + MG) * ppm * VY);
  const sw = PW / 18;
  for (let i = -3; i < 22; i++) {
    c.fillStyle = i % 2 ? '#46a04f' : '#3e9447';
    c.fillRect(X(i * sw), 0, X((i + 1) * sw) - X(i * sw), H);
  }
  let sd = 7;
  const rr = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < W * H * 0.03; i++) {
    c.fillStyle = rr() < 0.5 ? 'rgba(20,70,25,.35)' : 'rgba(170,230,150,.25)';
    c.fillRect(Math.floor(rr() * W), Math.floor(rr() * H), 1, 1);
  }
  c.fillStyle = 'rgba(15,50,20,.25)';
  c.fillRect(0, 0, W, Y(-1.5));
  c.fillRect(0, Y(PH + 1.5), W, H);
  c.fillRect(0, 0, X(-1.5), H);
  c.fillRect(X(PW + 1.5), 0, W, H);
  if (bare) {
    PCACHE.set(k, cv);
    return cv;
  }
  /* advertising boards in club colours */
  const by = Y(-5),
    bh = Math.max(4, Math.round(1.3 * ppm));
  let bx = 0,
    ci = 0;
  while (bx < W) {
    const T = G.teams[ci++ % G.teams.length],
      w = Math.round(9 * ppm);
    c.fillStyle = OUT;
    c.fillRect(bx, by - 1, w, bh + 2);
    c.fillStyle = T.col;
    c.fillRect(bx + 1, by, w - 2, bh);
    c.fillStyle = T.col2;
    c.fillRect(bx + 3, by + Math.floor(bh / 2) - 1, w - 6, 2);
    bx += w;
  }
  c.fillStyle = '#f4f8f2';
  const hl = (x1, x2, y) => c.fillRect(X(x1), Y(y), X(x2) - X(x1) + 1, 1),
    vl = (x, y1, y2) => c.fillRect(X(x), Y(y1), 1, Y(y2) - Y(y1) + 1);
  const ring = (cx, cy, r, a0 = 0, a1 = 6.3, keep = () => true) => {
    for (let a = a0; a < a1; a += 0.6 / (r * ppm)) {
      const x = cx + Math.cos(a) * r,
        y = cy + Math.sin(a) * r;
      if (keep(x, y)) c.fillRect(X(x), Y(y), 1, 1);
    }
  };
  hl(0, PW, 0);
  hl(0, PW, PH);
  vl(0, 0, PH);
  vl(PW, 0, PH);
  vl(PW / 2, 0, PH);
  ring(PW / 2, PH / 2, 9.15);
  c.fillRect(X(PW / 2) - 1, Y(PH / 2) - 1, 2, 2);
  for (const s of [0, 1]) {
    const gx = s ? PW : 0,
      d = s ? -1 : 1,
      x16 = gx + d * 16.5,
      x5 = gx + d * 5.5;
    hl(Math.min(gx, x16), Math.max(gx, x16), PH / 2 - 20.16);
    hl(Math.min(gx, x16), Math.max(gx, x16), PH / 2 + 20.16);
    vl(x16, PH / 2 - 20.16, PH / 2 + 20.16);
    hl(Math.min(gx, x5), Math.max(gx, x5), PH / 2 - 9.16);
    hl(Math.min(gx, x5), Math.max(gx, x5), PH / 2 + 9.16);
    vl(x5, PH / 2 - 9.16, PH / 2 + 9.16);
    c.fillRect(X(gx + d * 11), Y(PH / 2), 2, 1);
    ring(gx + d * 11, PH / 2, 9.15, 0, 6.3, x => (x - x16) * d > 0);
    ring(gx, 0, 1, 0, 6.3, (x, y) => y > 0 && (x - gx) * d > 0);
    ring(gx, PH, 1, 0, 6.3, (x, y) => y < PH && (x - gx) * d > 0);
  }
  PCACHE.set(k, cv);
  return cv;
}
function drawGoal(c, side, ppm, X, Y) {
  const gx = side ? PW : 0,
    d = side ? 1 : -1,
    y1 = PH / 2 - 3.66,
    y2 = PH / 2 + 3.66,
    hp = Math.round(2.44 * ppm),
    xa = X(gx),
    xb = X(gx + d * 2);
  const l = Math.min(xa, xb),
    r = Math.max(xa, xb);
  c.fillStyle = 'rgba(255,255,255,.18)';
  c.fillRect(l, Y(y1) - hp, r - l, Y(y2) - Y(y1) + hp);
  c.fillStyle = 'rgba(255,255,255,.45)';
  for (let y = Y(y1) - hp; y < Y(y2); y += 2)
    for (let x = l + ((y >> 1) & 1); x < r; x += 2) c.fillRect(x, y, 1, 1);
  c.fillStyle = OUT;
  c.fillRect(xb - (side ? 0 : 1), Y(y1) - hp, 1, Y(y2) - Y(y1) + hp);
  c.fillStyle = '#ffffff';
  c.fillRect(xa - 1, Y(y1) - hp, 2, Y(y2) - Y(y1) + hp + 1);
  c.fillRect(l, Y(y1) - hp, r - l, 1);
  c.fillRect(l, Y(y2), r - l, 1);
}
function pixFrame(m, M2) {
  if (M2 && M2.replay && m.rf) return m.rf;
  if (M2 && M2.cele && M2.pause > 0 && !M2.replay) {
    const cl = celeLook(m);
    if (cl && cl.fr) return cl.fr;
    if (m.ti === M2.cele.ti) return 'c' + (Math.floor(M2.pause * 4) % 2);
  }
  const al = M2 && !M2.replay && animLook(m);
  if (al && al.fr) return al.fr;
  if (m.gk && M2) {
    if (m.dive > 0) return 'dv';
    if (m.stun > 0 && m.stun < 0.22) return 'gu';
    if (M2.ball.owner === m) return M2.t - (m.kickT || -9) < 0.18 ? 'k' : M2.hands === m ? 'h' : 'i';
    const o = M2.ball.owner;
    /* set: crouched and still as a shooter comes into range */
    if (o && o.ti !== m.ti && hyp(m.vx, m.vy) <= 1.5 && Math.abs(o.x - ownGX(m.ti)) < 28) return 'gs';
    if (hyp(m.vx, m.vy) <= 0.7 && Math.abs(M2.ball.x - ownGX(m.ti)) < 40)
      return Math.floor(M2.t * 1.5 + m.ph) % 3 ? 'g' : 'i';
  }
  const sf = M2 && !M2.replay && skillFrame(m);
  if (sf) return sf;
  if (M2 && M2.t - (m.kickT || -9) < 0.18) return 'k';
  const sp = hyp(m.vx, m.vy);
  return sp > 0.7 ? 'r' + (Math.floor(m.ph * 0.6) % 4) : 'i';
}
/* an armband that shows up on the shirt */
const capBand = shirt => {
  const lum = [1, 3, 5].reduce(
      (a, k, i) => a + parseInt(shirt.slice(k, k + 2), 16) * [0.3, 0.59, 0.11][i],
      0
    ),
    yellow = parseInt(shirt.slice(1, 3), 16) > 200 && parseInt(shirt.slice(5, 7), 16) < 110 && lum > 120;
  return yellow ? '#1c2b6b' : lum > 170 ? '#d62839' : '#ffe14a';
};
/* the best leader of those picked wears it */
const captainOf = ps => ps.reduce((a, p) => (!a || p.ps.ldr > a.ps.ldr ? p : a), null);
/* at kick-off, and when the captain goes off, the armband finds an arm */
function giveArmband() {
  for (const ti of [0, 1]) {
    const on = M.ms.filter(m => m.ti === ti);
    if (on.some(m => m.cap)) continue;
    const c = captainOf(on.map(m => m.p)),
      m = on.find(q => q.p === c);
    if (m) m.cap = true;
  }
}
const kitOf = (T, m) => (m && m.cap ? { ...kitBase(T, m), cap: true } : kitBase(T, m));
const kitBase = (T, m) =>
  m && m.gk
    ? { shirt: m.ti ? '#e0457b' : '#6c5ce7', shorts: '#1d1d2b', sock: m.ti ? '#e0457b' : '#6c5ce7', gk: true }
    : { shirt: T.col, shorts: T.col2, sock: T.col };
function lowres(cv) {
  const { W, H, d } = fitCanvas(cv);
  const css = W / d,
    k = Math.max(2, Math.round(css / 340)) * d;
  const LW = Math.ceil(W / k),
    LH = Math.ceil(H / k);
  if (!cv._b) cv._b = document.createElement('canvas');
  const b = cv._b;
  if (b.width !== LW || b.height !== LH) {
    b.width = LW;
    b.height = LH;
  }
  return { W, H, d, k, LW, LH, b, c: b.getContext('2d') };
}
function blit(cv, L) {
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.drawImage(L.b, 0, 0, L.LW * L.k, L.LH * L.k);
  return c;
}
function pxText(c, txt, x, y, size, bg, fg) {
  c.font = `700 ${size}px "Pixelify Sans",sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'bottom';
  const w = c.measureText(txt).width + size * 0.8;
  c.fillStyle = bg;
  c.fillRect(Math.round(x - w / 2), Math.round(y - size * 1.25), Math.round(w), Math.round(size * 1.3));
  c.fillStyle = fg;
  c.fillText(txt, x, y);
}
