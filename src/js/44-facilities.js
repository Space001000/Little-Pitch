/* ---------- round C: supporters, facilities (with building work) and the youth academy ---------- */
const FAC = [
  {
    k: 'stad',
    n: 'Stadium',
    ic: '🏟️',
    d: 'More seats: bigger gates once you have the supporters.',
    bd: 'A stand is closed: lower capacity.',
    cost: [0, 800, 1500, 2500, 4000],
    wk: [0, 3, 4, 5, 6]
  },
  {
    k: 'fan',
    n: 'Fan facilities',
    ic: '🛍️',
    d: 'Bar, shop and kids club: more income per supporter, and supporters grow faster.',
    bd: 'The shop is shut: less shop income.',
    cost: [0, 300, 600, 1000, 1600],
    wk: [0, 2, 3, 4, 5]
  },
  {
    k: 'train',
    n: 'Training ground',
    ic: '🏋️',
    d: 'Players grow a bit faster in training, and hard sessions are a bit safer. Level 3 adds a 4th extra-work slot, level 5 a 5th.',
    bd: 'Pitches dug up: training works less well.',
    cost: [0, 400, 800, 1400, 2200],
    wk: [0, 3, 4, 5, 6]
  },
  {
    k: 'med',
    n: 'Medical room',
    ic: '🩺',
    d: 'Injured players are back sooner.',
    bd: 'Physios in a portakabin: injuries heal more slowly.',
    cost: [0, 300, 600, 1000, 1600],
    wk: [0, 2, 3, 4, 5]
  },
  {
    k: 'youth',
    n: 'Youth academy',
    ic: '🌱',
    d: 'Better youngsters on youth day, and more often a gem.',
    bd: 'The academy is in chaos: a weaker intake.',
    cost: [0, 400, 800, 1300, 2000],
    wk: [0, 3, 4, 5, 6]
  },
  {
    k: 'scout',
    n: 'Scouting network',
    ic: '🔭',
    d: 'Your scout learns faster and can watch more players.',
    bd: 'Scouts stuck in the office: they learn more slowly.',
    cost: [0, 250, 500, 900, 1400],
    wk: [0, 2, 3, 4, 5]
  }
];
const CAP = [0, 9000, 12000, 16000, 21000, 27000],
  SHOP = [0, 0.004, 0.006, 0.008, 0.01, 0.012],
  UPKEEP = 6; /* k per week per level above 1 */
const fl = k => (G.club && G.club.fac && G.club.fac[k]) || 1;
const building = k => !!(G.club && G.club.build && G.club.build.k === k);
/* what each facility does now, with the building work counted in */
const capNow = () => Math.round(CAP[fl('stad')] * (building('stad') ? 0.8 : 1));
const trainMul = () => [1, 1, 1.06, 1.12, 1.19, 1.25][fl('train')] * (building('train') ? 0.85 : 1);
/* extra-work slots: a bigger training ground has room for more one-to-one work */
const pfSlots = () => (fl('train') >= 5 ? 5 : fl('train') >= 3 ? 4 : 3);
const hardRisk = () => [1, 1, 0.9, 0.8, 0.7, 0.6][fl('train')];
const medDays = d =>
  Math.max(1, Math.round(d * [1, 1, 0.8, 0.65, 0.55, 0.45][fl('med')] * (building('med') ? 1.25 : 1)));
const scoutMul = () => [1, 1, 1.25, 1.5, 1.75, 2][fl('scout')] * (building('scout') ? 0.7 : 1);
const watchMax = () => [3, 3, 3, 4, 4, 5][fl('scout')];
const upkeep = () => FAC.reduce((a, f) => a + UPKEEP * (fl(f.k) - 1), 0);

function facInit() {
  const C = G.club;
  if (!C || C.fac) return;
  C.fac = { stad: 1, fan: 1, train: 1, med: 1, youth: 1, scout: 1 };
  C.sup = 6000;
  C.cap = CAP[1];
}
/* the crowd for a home game: supporters who turn up, depending on the mood, up to the seats there are */
function crowd(bigGame) {
  const C = G.club;
  return Math.min(
    capNow(),
    Math.round(C.sup * clamp(0.6 + (0.5 * C.fans) / 100 + (bigGame ? 0.1 : 0), 0.3, 1.2))
  );
}
/* every week: shop income, upkeep, building work, and supporters coming and going */
function facWeek(us, them, league) {
  const C = G.club;
  if (!C || !C.fac) return [];
  facInit();
  const out = [];
  const shop = Math.round(C.sup * SHOP[fl('fan')] * (building('fan') ? 0.5 : 1));
  if (shop) book('Shop and bar', shop);
  if (upkeep()) book('Facilities upkeep', -upkeep());
  if (league) {
    const g = (us > them ? 0.02 : us < them ? -0.012 : 0.004) + 0.003 * us,
      grow = 1 + 0.1 * (fl('fan') - 1);
    C.sup = Math.max(1500, Math.round(C.sup * (1 + (g > 0 ? g * grow : g))));
  }
  if (C.build) {
    C.build.left--;
    if (C.build.left <= 0) {
      const f = FAC.find(x => x.k === C.build.k);
      C.fac[f.k]++;
      if (f.k === 'stad') C.cap = CAP[C.fac.stad];
      out.push(`🏗️ ${f.n} level ${C.fac[f.k]} is finished!`);
      C.build = null;
    }
  }
  return out;
}
function startBuild(k) {
  const C = G.club,
    f = FAC.find(x => x.k === k),
    lv = fl(k);
  if (C.build || lv >= 5 || C.cash < f.cost[lv] || C.cash < 0) return;
  book(`Building: ${f.n} level ${lv + 1}`, -f.cost[lv]);
  C.build = { k, left: f.wk[lv] };
  save();
}
function facHTML() {
  const C = G.club;
  facInit();
  return `<h3>Facilities</h3><p class="note">One building project at a time. While it's being built, the thing it improves gets a little worse. Each level above 1 costs ${money(UPKEEP)} a week to run.</p>
 <div class="facg">${FAC.map(f => {
   const lv = fl(f.k),
     b = building(f.k),
     cost = f.cost[lv];
   return `<div class="fac${b ? ' bld' : ''}"><div class="rowl"><b>${f.ic} ${f.n}</b><span>Level ${lv}${'★'.repeat(lv)}</span></div><small>${f.d}</small>${
     b
       ? `<div class="note" style="color:#c77d00">🏗️ Building level ${lv + 1}: ${C.build.left} week${C.build.left > 1 ? 's' : ''} left. ${f.bd}</div>`
       : lv >= 5
         ? '<div class="note">Fully built.</div>'
         : `<button class="opt" data-bld="${f.k}" ${C.build || C.cash < cost || C.cash < 0 ? 'disabled' : ''}>Build level ${lv + 1} · ${money(cost)} · ${f.wk[lv]} weeks</button>`
   }</div>`;
 }).join('')}</div>`;
}

/* ----- youth day: once a year in pre-season, the academy shows you its best ----- */
function youthIntake() {
  const T = US(),
    lv = fl('youth') - (building('youth') ? 1 : 0),
    r = Math.round(rating(T)),
    n = 2 + (R() < 0.3 + 0.1 * lv ? 1 : 0),
    used = new Set(T.squad.map(p => p.name)),
    list = [];
  for (let i = 0; i < n; i++) {
    const p = mkPlayer(pick(['GK', 'DF', 'DF', 'MF', 'MF', 'FW', 'FW']), r - 16 + 3 * lv + ri(-4, 4), used);
    persona(p);
    p.age = ri(16, 17);
    if (R() < 0.1 + 0.08 * lv) {
      for (const s of shuffle([...STATS]).slice(0, ri(1, 2)))
        p.pot[s] = R() < 0.25 ? 'SSS' : R() < 0.6 ? 'SS' : 'S';
      p.gem = true;
      markProdigy(p);
    }
    p.acad = true;
    p.wage = Math.max(1, Math.round(fairWage(p) * 0.5));
    p.con = 3;
    (G.kn = G.kn || {})[p.id] = 0.6;
    list.push(p);
  }
  G.youth = { s: G.season, list, done: false };
  save();
}
const youthToday = () =>
  G.pre === PRE_WEEKS && G.day === 0 && G.club && (!G.youth || G.youth.s !== G.season || !G.youth.done);
function youthDay(el) {
  if (!G.youth || G.youth.s !== G.season) youthIntake();
  const T = US(),
    full = T.squad.length >= SQUAD_MAX;
  el.innerHTML = `<h2>🌱 Youth day</h2><p class="note">The academy's best are ready for a chance. Sign them on a cheap three-season deal, or let them go. You know them fairly well already: they're your own.</p>
 ${G.youth.list
   .map(
     p => `<div class="mkd"><div class="rowl"><b>${esc(p.first)} ${esc(p.name)}</b><span>${p.np} · age ${p.age}${p.gem ? ' · 💎 the coaches are excited' : ''}</span></div>${scoutHTML(p, null)}
 <div class="seg">${p.yd ? `<span class="note">${p.yd === 'in' ? '✓ Signed' : 'Let go'}</span>` : `<button class="go" data-yin="${p.id}" ${full ? 'disabled' : ''}>Sign · ${money(p.wage)}/wk</button><button class="opt" data-yout="${p.id}">Let him go</button>`}</div></div>`
   )
   .join('')}
 ${full ? `<p class="note" style="color:#e2574c">Your squad is full (${SQUAD_MAX}).</p>` : ''}
 <button class="go" id="youthDone" style="margin-top:8px">Done ▶</button>`;
}
function youthClick(e) {
  const a = e.target.closest('[data-yin],[data-yout]');
  if (a) {
    const p = G.youth.list.find(q => q.id === (a.dataset.yin || a.dataset.yout));
    if (p && !p.yd) {
      if (a.dataset.yin && US().squad.length < SQUAD_MAX) {
        p.yd = 'in';
        p.num = Math.max(0, ...US().squad.map(q => q.num || 0)) + 1;
        US().squad.push(p);
        G.club.sup += 60;
        autoPick(US());
      } else if (a.dataset.yout) p.yd = 'out';
    }
    save();
    renderHub();
    return true;
  }
  if (e.target.closest('#youthDone')) {
    G.youth.done = true;
    G.youth.list = G.youth.list.filter(p => p.yd === 'in').map(p => ({ id: p.id }));
    save();
    renderHub();
    return true;
  }
  return false;
}
/* midseason: now and then the youth coach spots one more */
function youthStandout() {
  const C = G.club;
  if (!C || G.week !== 6 || (G.ystand && G.ystand.s === G.season)) return;
  G.ystand = { s: G.season, p: null };
  if (R() < 0.2 + 0.1 * fl('youth')) {
    const used = new Set(US().squad.map(p => p.name)),
      p = mkPlayer(pick(['DF', 'MF', 'FW']), Math.round(rating(US())) - 12 + 2 * fl('youth'), used);
    persona(p);
    p.age = 16;
    p.pot[pick(STATS.filter(s => !GK_STATS.includes(s)))] = R() < 0.4 ? 'SS' : 'S';
    p.gem = p.acad = true;
    markProdigy(p);
    p.wage = Math.max(1, Math.round(fairWage(p) * 0.5));
    p.con = 3;
    (G.kn = G.kn || {})[p.id] = 0.6;
    G.ystand.p = p;
  }
  save();
}
function standoutHTML() {
  const y = G.ystand;
  if (!y || y.s !== G.season || !y.p || y.p.yd) return '';
  const p = y.p;
  return `<div class="mkd"><b>🌱 Youth coach: "You should see this lad..."</b><div class="rowl"><span>${esc(p.first)} ${esc(p.name)} · ${p.np} · age ${p.age}</span></div>${scoutHTML(p, null)}
 <div class="seg"><button class="go" data-ysin="1" ${US().squad.length >= SQUAD_MAX ? 'disabled' : ''}>Sign · ${money(p.wage)}/wk</button><button class="opt" data-ysout="1">Not now</button></div></div>`;
}
function standoutClick(e) {
  const y = G.ystand;
  if (!y || !y.p) return false;
  if (e.target.closest('[data-ysin]') && US().squad.length < SQUAD_MAX) {
    y.p.yd = 'in';
    y.p.num = Math.max(0, ...US().squad.map(q => q.num || 0)) + 1;
    US().squad.push(y.p);
    autoPick(US());
    G.ystand.p = { yd: 'in' };
  } else if (e.target.closest('[data-ysout]')) G.ystand.p = { yd: 'out' };
  else return false;
  save();
  renderPanel();
  return true;
}
