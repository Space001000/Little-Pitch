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
/* a frame is a pose, or 'arms|legs' to mix two: 'hh|r2' runs with his hands on his head */
const PADX = 6,
  PADY = 5; /* room around the 14 x 21 figure for thrown-out arms and legs; the standing pose stays 14 x 21 */
/* frames where he has the ball in his hands: they draw it themselves */
const BALL_FR = new Set(['h', 'gt', 'lb', 'cb', 'ca', 'tw0']);
function sprite(p, kit, frame) {
  const gr = greying(p),
    key = p.id + kit.shirt + kit.shorts + frame + gr + (kit.cap ? 'C' : '');
  let cv = SPR.get(key);
  if (cv) return cv;
  looks(p);
  const [fr, lf = fr] = frame.split('|'),
    px = frame === 'i' ? 0 : PADX,
    py = frame === 'i' ? 0 : PADY,
    W = 14 + 2 * px,
    H = 21 + py,
    g = Array.from({ length: H }, () => Array(W).fill(null));
  let ox = 0,
    oy = 0;
  const set = (x, y, c) => {
      x += 1 + ox + px;
      y += oy + py;
      if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c;
    },
    rect = (x, y, w, h, c) => {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c);
    };
  const L = 3 + p.tall,
    /* crouching, kneeling and sitting poses draw the body lower */
    y0 = 19 - (13 + L) + ({ gs: 1, gt: 1, gu: L - 1, cb: L - 1, kn: L - 1, sit: L }[lf] || 0),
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
    run = /^r\d$/.test(lf) ? +lf[1] : -1,
    walk = /^w\d$/.test(lf) ? +lf[1] : -1,
    swingArms = fr === lf ? (run >= 0 ? run : walk) : -1,
    low = fr === 'sl' || fr === 'lb',
    cheer = fr === 'c0' || fr === 'c1' || fr === 'd';
  /* head (nodding forward on a header) */
  ox = fr === 'hd' || fr === 'dn' || fr === 'hk' || run >= 0 ? 1 : 0;
  oy = fr === 'dn' || fr === 'hk' || fr === 'gt' ? 1 : 0;
  /* flat out on the grass, or sliding: the head comes down with the body */
  if (fr === 'sl') [ox, oy] = [-6, 8 - y0];
  if (fr === 'lb') [ox, oy] = [6, 12 - y0];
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
  ox = oy = 0;
  /* body */
  if (!low) {
    rect(tx, y0 + 6, tw, 5, SH);
    rect(tx + tw - 1, y0 + 6, 1, 5, SHd);
    rect(tx, y0 + 10, tw, 1, SHd);
    set(6, y0 + 6, SK);
  }
  const bare = g.map(r => r.slice());
  /* both arms, each a list of steps from the shoulder: mirrored left and right of the body */
  const both = (steps, hands = HAND) => {
    steps.forEach(([d, y], i) => {
      const end = i === steps.length - 1;
      set(tx - 1 - d, y0 + y, end ? hands : SHd);
      set(tx + tw + d, y0 + y, end ? hands : SH);
    });
  };
  const ballAt = (x, y) => {
    rect(x, y, 3, 3, '#ffffff');
    set(x + 1, y + 1, '#3a3a3a');
  };
  if (low) {
    /* drawn whole, further down */
  } else if (fr === 'dv') {
    /* full stretch: both arms reaching past the head */
    rect(tx - 1, y0 - 1, 1, 8, SHd);
    rect(tx - 1, y0 - 3, 2, 2, HAND);
    rect(tx + tw, y0 - 1, 1, 8, SH);
    rect(tx + tw - 1, y0 - 3, 2, 2, HAND);
  } else if (fr === 'ca') {
    /* claiming a high ball: both hands on it above his head */
    both([
      [0, 6],
      [0, 5],
      [0, 4],
      [0, 3],
      [0, 2],
      [0, 1],
      [0, 0]
    ]);
    rect(4, y0 - 2, 1, 2, HAND);
    rect(8, y0 - 2, 1, 2, HAND);
    ballAt(5, y0 - 3);
  } else if (fr === 'gt' || fr === 'cb' || fr === 'h') {
    /* the ball hugged to his chest */
    ballAt(6, y0 + 7);
    rect(tx - 1, y0 + 7, 1, 2, SHd);
    rect(tx, y0 + 9, 3, 1, SHd);
    set(tx + 2, y0 + 8, HAND);
    set(tx + 3, y0 + 10, HAND);
    rect(tx + tw, y0 + 7, 1, 2, SH);
    set(9, y0 + 9, SH);
    set(9, y0 + 8, HAND);
  } else if (fr === 'hh') {
    /* hands on his head */
    both([
      [0, 6],
      [1, 5],
      [1, 4],
      [1, 3],
      [0, 2]
    ]);
    rect(2, y0, 2, 2, HAND);
    rect(8, y0, 2, 2, HAND);
  } else if (fr === 'od') {
    /* arms out, palms up: "what have I done?" */
    both([
      [0, 7],
      [0, 8],
      [1, 8],
      [2, 8],
      [3, 7]
    ]);
  } else if (fr === 'hk') {
    /* bent over, hands on his knees */
    rect(tx, y0 + 7, 1, 4, SHd);
    set(tx, y0 + 11, HAND);
    rect(tx + tw, y0 + 7, 1, 4, SH);
    set(tx + tw, y0 + 11, HAND);
  } else if (fr === 'dn') {
    /* head down, arms hanging */
    rect(tx - 1, y0 + 7, 1, 3, SHd);
    set(tx - 1, y0 + 10, HAND);
    rect(tx + tw, y0 + 7, 1, 3, SH);
    set(tx + tw, y0 + 10, HAND);
  } else if (fr === 'lk') {
    /* arms round the shoulders of the men next to him */
    rect(tx - 3, y0 + 6, 3, 1, SHd);
    rect(tx + tw, y0 + 6, 3, 1, SH);
  } else if (fr === 'ti0') {
    /* throw-in: both hands up over his head, the ball between them */
    both([
      [0, 6],
      [0, 5],
      [0, 4],
      [0, 3],
      [0, 2],
      [0, 1],
      [0, 0]
    ]);
    set(3, y0 - 1, HAND);
    set(8, y0 - 1, HAND);
  } else if (fr === 'ly') {
    /* flat out: one arm flung up past his head, one by his side */
    rect(tx - 1, y0 + 7, 1, 3, SHd);
    set(tx - 2, y0 + 10, HAND);
    set(tx + tw, y0 + 6, SH);
    rect(tx + tw + 1, y0 + 3, 1, 3, SH);
    set(tx + tw + 1, y0 + 2, HAND);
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
    rect(tx + tw, y0 + 6, 2, 1, SH);
    set(tx + tw + 2, y0 + 5, HAND);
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
  } else if (fr === 'kf' || fr === 'kv' || fr === 'hd' || fr === 'k' || fr === 'kc' || fr === 'tk') {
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
  } else if (fr === 'gu') {
    /* pushing himself up: one hand on the knee, one on the grass */
    rect(tx - 1, y0 + 7, 1, 4, SHd);
    set(tx - 2, y0 + 11, HAND);
    rect(tx + tw, y0 + 8, 1, 3, SH);
    set(tx + tw + 1, y0 + 11, HAND);
  } else if (fr === 'p') {
    rect(tx - 1, y0 + 7, 1, 2, SHd);
    set(tx - 1, y0 + 9, HAND);
    set(tx + tw, y0 + 6, SH);
    rect(tx + tw + 1, y0 + 1, 1, 5, SH);
    rect(tx + tw + 1, y0 - 1, 1, 2, HAND);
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
    set(tx + tw, y0 + 6, SH);
    rect(tx + tw + 2, y0 + 4, 1, 2, SH);
    set(tx + tw + 1, y0 + 5, SH);
    rect(tx + tw + 1, y0 + 2, 1, 2, HAND);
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
    /* arms thrown up in a V, clear of the head */
    const u = fr === 'c1' ? 1 : 0;
    both([
      [0, 6],
      [1, 5],
      [1, 4],
      [2, 3],
      [2, 2 + u],
      [3, 1 + u],
      [3, u]
    ]);
  } else {
    if (run >= 0) {
      /* pumping: elbows bent, one forward as the other goes back */
      const k = [1, 1, 0, 2, 2, 2, 0, 1][run];
      set(tx - 1, y0 + 7, SHd);
      set(tx + tw, y0 + 7, SH);
      if (k === 0) {
        set(tx - 1, y0 + 8, SHd);
        set(tx - 1, y0 + 9, HAND);
        set(tx + tw, y0 + 8, SH);
        set(tx + tw + 1, y0 + 9, HAND);
      } else if (k === 1) {
        set(tx - 2, y0 + 8, SHd);
        set(tx - 3, y0 + 9, HAND);
        set(tx + tw + 1, y0 + 8, SH);
        set(tx + tw + 2, y0 + 7, HAND);
      } else {
        set(tx - 1, y0 + 8, SHd);
        set(tx - 2, y0 + 9, HAND);
        set(tx + tw - 2, y0 + 8, SHd);
        set(tx + tw - 1, y0 + 9, SHd);
        set(tx + tw, y0 + 9, SH);
        set(tx + tw + 1, y0 + 8, HAND);
      }
    } else {
      const sw = swingArms < 0 || swingArms % 2 ? 0 : swingArms === 0 ? 1 : -1;
      rect(tx - 1, y0 + 7, 1, 2, SHd);
      set(tx - 1 - (sw < 0 ? 1 : 0), y0 + 9, HAND);
      rect(tx + tw, y0 + 7, 1, 2, SH);
      set(tx + tw + (sw > 0 ? 1 : 0), y0 + 9, HAND);
    }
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
    const sh = [tx + tw + 1 + px, y0 + 7 + py],
      a = arm.filter(q => q[0] > tx + tw + px).sort((p, q) => near(p, sh) - near(q, sh))[0];
    if (a) g[a[1]][a[0]] = capBand(SH);
  }
  /* shorts */
  if (!low) {
    rect(tx, y0 + 11, tw, 2, SO);
    rect(tx + tw - 1, y0 + 11, 1, 2, SOd);
  }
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
  const SOCKd = tint(SOCK, -0.22),
    BOd = BO === '#222' ? BO : tint(BO, -0.22);
  /* one leg of the running stride, eight steps; the far leg is half a turn behind and a shade darker.
     On the ground the leg is one straight line from hip to ankle and the boot stays flat; in the air it bends
     once, at the knee. The boot never changes shape along the way: no curled toes */
  const stride = (x, q, far) => {
    const S = far ? SOCKd : SOCK,
      B = far ? BOd : BO,
      K = far ? SKd : SK,
      line = dx => {
        for (let r = 0; r < L; r++) rect(x + Math.round((r * dx) / L), ly + r, 2, 1, r ? S : K);
      };
    if (q < 3) {
      /* lands out in front, passes under him, trails behind */
      const dx = [L, 1, -1][q];
      line(dx);
      rect(x + dx, ly + L, 3, 1, B);
    } else if (q === 3) {
      /* pushes off */
      line(-L);
      rect(x - L - 1, ly + L - 1, 2, 2, B);
    } else if (q < 6) {
      /* heel up behind, then coming through */
      const n = 6 - q;
      rect(x, ly, 2, 2, K);
      rect(x - n, ly + q - 3, 2, 1, S);
      rect(x - n - 2, ly + q - 4, 2, 2, B);
    } else if (q === 6) {
      /* knee up */
      rect(x, ly, 4, 1, K);
      rect(x + 2, ly + 1, 2, L - 2, S);
      rect(x + 2, ly + L - 1, 3, 1, B);
    } else {
      /* reaches for the next step */
      rect(x, ly, 3, 1, K);
      for (let r = 1; r < L; r++) rect(x + r + 1, ly + r, 2, 1, S);
      rect(x + L, ly + L - 1, 3, 1, B);
    }
  };
  if (fr === 'sl') {
    /* slide tackle: leaning back on a hand, one leg straight out along the grass, the other folded under */
    rect(-3, 13, 5, 1, SH);
    rect(-3, 14, 6, 1, SH);
    rect(-2, 15, 6, 1, SH);
    rect(-1, 16, 5, 1, SHd);
    set(-4, 14, SHd);
    set(-4, 15, SHd);
    rect(-5, 16, 1, 2, SK);
    set(-5, 18, HAND);
    set(3, 13, SH);
    set(4, 12, SH);
    set(5, 11, HAND);
    rect(1, 16, 5, 1, SO);
    rect(0, 17, 6, 2, SO);
    rect(6, 17, 2, 2, SK);
    rect(8, 17, 4, 2, SOCK);
    rect(12, 15, 2, 4, BO);
    rect(3, 19, 3, 1, SKd);
    rect(6, 19, 2, 1, SOCKd);
    rect(8, 19, 2, 1, BOd);
  } else if (fr === 'lb') {
    /* keeper down on the ball, curled round it */
    ox = 2;
    rect(-1, 14, 9, 4, SH);
    rect(-1, 18, 9, 1, SHd);
    rect(-5, 15, 5, 4, SO);
    rect(-8, 16, 3, 2, SOCK);
    rect(-9, 15, 2, 3, BO);
    rect(-7, 18, 3, 1, SOCKd);
    rect(-9, 18, 2, 1, BOd);
    ballAt(3, 15);
    rect(1, 14, 5, 1, SHd);
    set(6, 14, HAND);
    set(6, 15, HAND);
    rect(1, 18, 4, 1, SHd);
    rect(5, 18, 2, 1, HAND);
    ox = 0;
  } else if (run >= 0) {
    stride(bl, (run + 4) % RUN_FR, 1);
    stride(fl - 1, run, 0);
  } else if (lf === 'kn') {
    /* on his knees */
    rect(bl - 1, ly, tw - 1, 1, SK);
    rect(bl - 2, ly + 1, tw - 1, 1, SOCK);
    rect(bl - 4, ly + 1, 2, 1, BO);
    rect(fl + 1, ly + 1, 1, 1, SK);
  } else if (lf === 'gu' || lf === 'cb') {
    /* on one knee, the other foot planted */
    rect(bl - 1, ly, 2, 1, SKd);
    rect(bl - 3, ly + 1, 3, 1, SOCKd);
    rect(bl - 5, ly + 1, 2, 1, BOd);
    rect(fl, ly, 3, 1, SK);
    set(fl + 2, ly, SOCK);
    rect(fl + 1, ly + 1, 3, 1, BO);
  } else if (lf === 'tk') {
    /* standing tackle: a long leg stuck in at the ball */
    leg(bl - 1, 0, 1);
    leg(fl + 4, 1, 1);
  } else if (lf === 'ti0' || lf === 'ti1') {
    /* throw-in: feet planted, one in front */
    leg(bl - 1, 0, 1);
    leg(fl + 1, 0, 1);
  } else if (lf === 'kp' || lf === 'sn') {
    /* a pass: a short, low swing of the front foot */
    leg(bl, 0, 1);
    leg(fl + (lf === 'sn' ? 3 : 2), 1, 1);
  } else if (lf === 'kf') {
    /* follow-through: the kicking leg carries on high */
    leg(bl, 0, 1);
    swing(fl, L, 1);
  } else if (lf === 'kc') {
    /* chip: a stab under the ball, toe up */
    leg(bl - 1, 0, 1);
    rect(fl + 1, ly, 2, 1, SK);
    rect(fl + 2, ly + 1, 2, 1, SOCK);
    rect(fl + 3, ly + 2, 3, 1, SOCK);
    rect(fl + 6, ly, 2, 2, BO);
  } else if (lf === 'ly') {
    leg(bl - 1, 0, 1);
    leg(fl + 1, 1, 1);
  } else if (lf === 'kv') {
    /* volley: side-on, the leg whipped through at waist height */
    leg(bl - 1, 0, 1);
    swing(fl, 2, 0);
  } else if (lf === 'st' || lf === 'sd0') {
    /* sole on the ball: front foot raised flat */
    leg(bl, 0, 1);
    leg(fl + 2, 2, 1);
  } else if (lf === 'sd1') {
    /* drag-back: the ball rolled back under the body */
    leg(bl - 1, 0, 1);
    leg(fl - 1, 1, 0);
  } else if (lf === 'hd' || lf === 'hj') {
    /* in the air: knees tucked, one leg folded back */
    leg(bl - 1, 2, 0);
    leg(fl, 1, 1);
  } else if (lf === 'dv') {
    /* a dive: legs straight together */
    leg(bl + 1, 0, 1);
    leg(fl - 1, 0, 1);
  } else if (lf === 'gs' || lf === 'gt') {
    /* set: knees bent, feet wide */
    leg(bl - 1, 1, 1);
    leg(fl + 1, 1, 1);
  } else if (lf === 'sit') {
    /* sat down, legs out in front along the grass */
    for (const x0 of [bl, fl]) {
      rect(x0, ly, 2, 1, SK);
      rect(x0 + 2, ly, L - 1, 1, SOCK);
      rect(x0 + 1 + L, ly - 1, 1, 2, BO);
    }
  } else if (lf === 'k') {
    leg(bl, 0, 1);
    rect(fl + 1, ly, 2, 1, SK);
    rect(fl + 3, ly, 3, 1, SOCK);
    rect(fl + 6, ly, 2, 2, BO);
  } else if (lf === 'g' || lf === 'xh') {
    leg(bl - 1, 0, 1);
    leg(fl + 1, 0, 1);
  } else if (lf === 's0') {
    /* step-over: the front foot swings out over the ball */
    leg(bl, 0, 1);
    leg(fl + 2, 2, 1);
  } else if (lf === 's1') {
    leg(bl + 2, 2, 1);
    leg(fl - 1, 0, 1);
  } else if (walk >= 0) {
    const o = [
      [-1, 2, 0, 0],
      [0, 0, 1, 0],
      [1, -1, 0, 0],
      [0, 0, 0, 1]
    ][walk];
    leg(bl + o[0], o[2], 1);
    leg(fl + o[1], o[3], 1);
  } else if (lf === 'hk' || lf === 'od' || lf === 'lk' || lf === 'hh') {
    leg(bl - 1, 0, 1);
    leg(fl + 1, 0, 1);
  } else {
    leg(bl, 0, 1);
    leg(fl, 0, 1);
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
  cv.ox = px;
  cv.oy = py;
  SPR.set(key, cv);
  return cv;
}
/* the outer pixels of a sprite, row by row, measured from between his feet */
function edgeOf(cv) {
  if (cv.edge) return cv.edge;
  const W = cv.width,
    H = cv.height,
    d = cv.getContext('2d').getImageData(0, 0, W, H).data,
    ox = -7 - (cv.ox || 0),
    oy = -20 - (cv.oy || 0),
    E = [];
  for (let y = 0; y < H; y++) {
    let a = -1,
      z = -1;
    for (let x = 0; x < W; x++)
      if (d[(y * W + x) * 4 + 3]) {
        if (a < 0) a = x;
        z = x;
      }
    if (a >= 0)
      E.push([a + ox, y + oy], [z + 1 + ox, y + oy], [a + ox, y + 1 + oy], [z + 1 + ox, y + 1 + oy]);
  }
  return (cv.edge = E);
}
/* how far down a sprite reaches when turned by a around his middle */
function lowest(cv, a, face) {
  const s = Math.sin(a),
    k = Math.cos(a);
  let m = -99;
  /* his body, not an outstretched arm */
  for (const [x, y] of edgeOf(cv)) m = Math.max(m, clamp(x, -6, 6) * face * s + (y + 9) * k);
  return m - 9;
}
/* a tilted man stays on the ground: a small lean turns around his feet, and the further he goes over, the more
   he turns around his middle and comes down until his body touches the grass. hop lifts him off it on purpose */
function drawGuy(c, cv, x, y, face, mode, hop) {
  x = Math.round(x);
  y = Math.round(y);
  const a = mode === 'fall' ? (face > 0 ? -Math.PI / 2 : Math.PI / 2) : typeof mode === 'number' ? mode : 0,
    flat = Math.abs(Math.sin(a)),
    sw = Math.round(4 + 5 * flat * flat);
  c.fillStyle = 'rgba(10,30,15,.35)';
  c.fillRect(x - sw, y, 2 * sw, 1);
  c.fillRect(x - sw + 1, y + 1, 2 * sw - 2, 1);
  c.save();
  c.translate(x, y - (hop | 0));
  if (a) {
    const lean = Math.cos(a) > 0 ? clamp((1.1 - flat * 1.2) / 0.5, 0, 1) : 0;
    c.translate(9 * Math.sin(a) * lean, Math.round(Math.max(0, lowest(cv, 0, face)) - lowest(cv, a, face)));
    c.translate(0, -9);
    c.rotate(a);
    c.translate(0, 9);
  }
  if (face < 0) c.scale(-1, 1);
  c.drawImage(cv, -7 - (cv.ox || 0), -20 - (cv.oy || 0));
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
/* where he is in the running stride */
const RUN_FR = 8,
  runStep = m => Math.floor((m.ph || 0) * 1.1) % RUN_FR;
/* the legs of a moving man: a walk, or the full running stride */
function legFrame(m) {
  const sp = hyp(m.vx, m.vy);
  return sp <= 0.7 ? '' : sp < 2.4 ? 'w' + (Math.floor(m.ph * 0.6) % 4) : 'r' + runStep(m);
}
/* poses that are only arms: the legs keep walking or running underneath */
const ARMS_ONLY = new Set([
  'c0',
  'c1',
  'hh',
  'od',
  'dn',
  'p',
  'q',
  'h',
  'xa',
  'xe',
  'xs',
  'xf',
  'xh',
  'ch',
  'ti1'
]);
function pixFrame(m, M2) {
  if (M2 && M2.replay && m.rf) return m.rf;
  const f = poseFrame(m, M2),
    l = ARMS_ONLY.has(f) ? legFrame(m) : '';
  return l ? f + '|' + l : f;
}
function poseFrame(m, M2) {
  if (M2 && M2.cele && M2.pause > 0) {
    const cl = celeLook(m);
    if (cl && cl.fr) return cl.fr;
    if (m.ti === M2.cele.ti) return 'c' + (Math.floor(M2.pause * 4) % 2);
  }
  const al = M2 && !M2.replay && animLook(m);
  if (al && al.fr) return al.fr;
  if (m.gk && M2) {
    if (m.dive > 0) return 'dv';
    if (M2.so && m === M2.so.k && /ready|run/.test(M2.so.ph)) return 'gs';
    if (m.stun > 0 && m.stun < 0.22) return 'gu';
    if (M2.ball.owner === m) {
      if (M2.t - (m.kickT || -9) < 0.18) return 'k';
      if (M2.hands === m) return 'h';
    }
    const o = M2.ball.owner;
    /* set: crouched and still as a shooter comes into range */
    if (o && o.ti !== m.ti && hyp(m.vx, m.vy) <= 1.5 && Math.abs(o.x - ownGX(m.ti)) < 28) return 'gs';
    if (hyp(m.vx, m.vy) <= 0.7 && Math.abs(M2.ball.x - ownGX(m.ti)) < 40)
      return Math.floor(M2.t * 1.5 + m.ph) % 3 ? 'g' : 'i';
  }
  if (m.stun > 0 && !(m.stag > 0)) return 'ly';
  const sf = M2 && !M2.replay && skillFrame(m);
  if (sf) return sf;
  if (M2 && M2.t - (m.kickT || -9) < 0.18) return 'k';
  /* in a shoot-out the two lines stand with their arms round each other */
  if (M2 && M2.so && !M2.so.end && m !== M2.so.m && !m.gk && hyp(m.vx, m.vy) < 0.4) return 'lk';
  return legFrame(m) || 'i';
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
