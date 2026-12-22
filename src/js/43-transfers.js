/* ---------- transfers and scouting ----------
   Knowledge of a player (0..1) is kept for good: it never runs out or gets forgotten.
   Stat ranges always contain the true value; they only get narrower as you learn more. */
const SQUAD_MAX = 20,
  WATCH_MAX = 3;
/* the home crowd: a small lift for the home side, bigger with a full ground */
function crowdShare(home) {
  const C = G.club;
  if (home === 0 && C && C.sup) return clamp(crowd(false) / capNow(), 0.2, 1);
  return 0.6;
}
const homeLift = home => 0.008 + 0.022 * crowdShare(home);

/* how much the scout learns about a watched player per day (a week is about six days) */
const SCOUT_DAY = 0.06;
const winOpen = () => G.pre > 0 || G.week === 6 || G.week === 7;
const winKey = () => `${G.season}-${G.pre > 0 ? 'pre' : G.week < 6 ? 'early' : G.week <= 7 ? 'mid' : 'late'}`;
const knOf = id => (G.kn && G.kn[id]) || 0;
function learn(id, amt, notes, p) {
  G.kn = G.kn || {};
  const a = knOf(id),
    b = Math.min(1, a + amt);
  G.kn[id] = b;
  if (notes && p)
    for (const [t, txt] of [
      [0.5, 'first report in: traits are starting to show'],
      [0.85, 'full report ready: grades and traits known']
    ])
      if (a < t && b >= t) notes.push(`🔭 Scout on ${pName(p)}: ${txt}.`);
}
/* who's on the market: a few players from each club, free agents and a couple of young gems */
function genMarket() {
  const list = [],
    T = US(),
    r = Math.round(rating(T)),
    used = new Set();
  G.teams.forEach((X, i) => {
    if (!i) return;
    const pool = X.squad
      .slice(5)
      .filter(p => p.pos !== 'GK' || X.squad.filter(q => q.pos === 'GK').length > 1);
    const n = 1 + (R() < 0.5 ? 1 : 0);
    for (let k = 0; k < n && pool.length; k++) {
      const p = pool.splice(ri(0, pool.length - 1), 1)[0];
      list.push({ id: p.id, club: i, ask: Math.round(value(p) * (1.15 + 0.25 * hashN(p.id + 'ask'))) });
    }
    /* now and then a club will let a regular starter go, at a proper price */
    if (R() < 0.35) {
      const st = X.squad.slice(1, 11).filter(p => !list.some(e => e.id === p.id));
      if (st.length) {
        const p = st[ri(0, st.length - 1)];
        list.push({ id: p.id, club: i, ask: Math.round(value(p) * (1.4 + 0.3 * hashN(p.id + 'ask'))) });
      }
    }
  });
  const fa = [];
  /* players the league's clubs let go this summer come first */
  for (let k = 0; k < 7; k++) {
    /* nobody snapped them up: mostly older, and a good few levels below your squad */
    const p = mkPlayer(pick(['GK', 'DF', 'DF', 'MF', 'MF', 'FW', 'FW']), r - FA_GAP + ri(-4, 3), used);
    persona(p);
    p.age = ri(27, 34);
    /* now and then a veteran from higher up is looking for one last club */
    if (k === 0 && R() < PT_FA_VET) applyType(p, 'vet', r - FA_GAP);
    fa.push(p);
  }
  for (let k = 0; k < 2; k++) {
    const p = mkPlayer(pick(['DF', 'MF', 'FW']), r - ri(6, 12), used);
    persona(p);
    p.age = ri(17, 19);
    const ks = shuffle(STATS.filter(k => !GK_STATS.includes(k))).slice(0, 2);
    for (const s of ks) p.pot[s] = R() < 0.3 ? 'SSS' : R() < 0.6 ? 'SS' : 'S';
    p.gem = true;
    markProdigy(p);
    fa.push(p);
  }
  for (const p of fa) {
    p.wage = fairWage(p);
    p.con = 2;
    /* no fee, but a signing-on bonus of about a month's wages */
    list.push({ id: p.id, club: -1, p, ask: Math.round(buyWage(p, { club: -1 }) * 4) });
  }
  G.mkt = { key: winKey(), list };
  /* the scout points out one player for the thinnest line in your squad */
  /* a line is short when it has fewer players than a full squad wants there; two keepers is enough.
     With no line short, he looks where the starters are weakest */
  const WANT = { GK: 2, DF: 5, MF: 5, FW: 3 },
    cnt = k => T.squad.filter(p => p.pos === k).length,
    top = (k, n) =>
      T.squad
        .filter(p => p.pos === k)
        .map(best)
        .sort((a, b) => b - a)
        .slice(0, n),
    avg = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0),
    short = ['GK', 'DF', 'MF', 'FW']
      .filter(k => cnt(k) < WANT[k])
      .sort((a, b) => cnt(a) / WANT[a] - cnt(b) / WANT[b]),
    need = short.length
      ? short[0]
      : ['DF', 'MF', 'FW', 'GK'].sort(
          (a, b) =>
            avg(top(a, { GK: 1, DF: 4, MF: 4, FW: 2 }[a])) - avg(top(b, { GK: 1, DF: 4, MF: 4, FW: 2 }[b]))
        )[0];
  const tip = list
    .map(e => ({ e, p: mktPlayer(e) }))
    .filter(x => x.p && x.p.pos === need)
    .sort((a, b) => best(b.p) / (1 + b.e.ask / 3000) - best(a.p) / (1 + a.e.ask / 3000))[0];
  if (tip) {
    G.mkt.tip = { id: tip.e.id, need, short: short.length > 0 };
    learn(tip.e.id, 0.35);
  }
}
/* the pre-season market is drawn up before the summer; players the league's clubs let go
   this summer take the places of the first few unknown free agents */
function marketReleased() {
  if (!G.mkt || G.mkt.key !== `${G.season}-pre` || !G.released || G.released.s !== G.season) return;
  const rel = G.released.list.filter(p => !G.mkt.list.some(e => e.id === p.id)).slice(0, 4);
  const spots = G.mkt.list.filter(
    e => e.club < 0 && !e.p.gem && !e.p.relFrom && (!G.mkt.tip || G.mkt.tip.id !== e.id)
  );
  rel.forEach((p, i) => {
    if (!spots[i]) return;
    p.wage = fairWage(p);
    p.con = 2;
    const e = spots[i];
    e.id = p.id;
    e.p = p;
    e.ask = Math.round(buyWage(p, { club: -1 }) * 4);
  });
}
const mktPlayer = e =>
  e.club < 0 ? e.p : (cupT(e.club) && cupT(e.club).squad.find(p => p.id === e.id)) || null;
/* the window the scout is already hearing about: the week before mid-season, and the last week of the season */
const nextWinKey = () =>
  G.pre > 0 ? null : G.week === 5 ? `${G.season}-mid` : G.week === WEEKS - 1 ? `${G.season + 1}-pre` : null;
function ensureMarket() {
  if (winOpen() && (!G.mkt || G.mkt.key !== winKey())) {
    G.mkt = null;
    G.offers = [];
    genMarket();
    save();
  } else if (winOpen() && G.mkt.preview) {
    delete G.mkt.preview;
    save();
  } else if (!winOpen() && nextWinKey() && (!G.mkt || G.mkt.key !== nextWinKey())) {
    G.mkt = null;
    genMarket();
    G.mkt.key = nextWinKey();
    G.mkt.preview = true;
    save();
  }
}
/* a day passes: watched players get better known; in a window, offers come in for your listed players */
function scoutDays(n, notes) {
  if (!G.club) return;
  for (const id of G.watch || []) {
    const p = findAny(id);
    if (p) learn(id, SCOUT_DAY * n * scoutMul(), notes, p);
  }
  if (!winOpen()) return;
  const T = US();
  for (const p of T.squad) {
    const ch = p.list ? 0.09 : best(p) >= rating(T) + 6 ? 0.006 : 0;
    for (let d = 0; d < n; d++)
      if (R() < ch && !(G.offers || []).some(o => o.id === p.id)) {
        /* only a club that has a use for him and the money bids; for cover they pay less */
        const who = buyersFor(p).filter(b => p.list || b.use === 'start');
        if (!who.length) continue;
        const { club, use, amt } = pick(who),
          rate = !p.list ? 1.1 + 0.3 * R() : use === 'start' ? 0.85 + 0.3 * R() : 0.6 + 0.2 * R();
        if (!p.list && amt < value(p) * 1.1) continue;
        (G.offers = G.offers || []).push({
          id: p.id,
          club,
          use,
          fee: Math.round(Math.min(amt, value(p) * rate))
        });
        if (notes) notes.push(`📨 ${cupT(club).name} bid ${money(G.offers.at(-1).fee)} for ${pName(p)}.`);
      }
  }
}
function findAny(id) {
  for (const T of [...G.teams, ...(G.ext || [])]) {
    const p = T.squad.find(q => q.id === id);
    if (p) return p;
  }
  const e = G.mkt && G.mkt.list.find(x => x.id === id);
  return e ? mktPlayer(e) : null;
}
/* facing a team teaches you a little about everyone on the pitch */
function learnFromMatch() {
  if (!G.club || !M || !M.oppT) return;
  for (const m of M.ms) if (m.ti === 1) learn(m.p.id, 0.12);
}

/* ----- what you can see of a player ----- */
const baseKn = e => (e && e.club >= 0 ? 0.25 : 0.15);
function seen(p, e) {
  return Math.max(knOf(p.id), baseKn(e));
}
function statRange(p, k, kn) {
  const v = p[k],
    w = Math.round(2 + 16 * (1 - kn)),
    o = Math.round((hashN(p.id + k) - 0.5) * w);
  return kn >= 0.95 ? [v, v] : [clamp(v - w + o, 1, 99), clamp(v + w + o, 1, 99)];
}
const rangeTxt = ([a, b]) => (a === b ? `${a}` : `${a}–${b}`);
function ovrRange(p, kn) {
  const v = best(p),
    w = Math.round(1 + 10 * (1 - kn)),
    o = Math.round((hashN(p.id + 'o') - 0.5) * w);
  return kn >= 0.95 ? [v, v] : [v - w + o, v + w + o];
}
function scoutHTML(p, e) {
  const kn = seen(p, e),
    trs = p.tr || [];
  const traitTxt =
    kn >= 0.85
      ? trs.length
        ? trs
            .map(
              t =>
                `<span class="tb${TRAITS[t.id].flaw ? ' fl' : ''}">${TRAITS[t.id].flaw ? '⚠' : '★'} ${TRAITS[t.id].n}</span>`
            )
            .join(' ')
        : 'No standout traits.'
      : kn >= 0.5
        ? trs.filter(t => !TRAITS[t.id].flaw).length
          ? `Looks like: ${trs
              .filter(t => !TRAITS[t.id].flaw)
              .slice(0, 1)
              .map(t => `<span class="tb">★ ${TRAITS[t.id].n}</span>`)
              .join('')} (more to learn)`
          : 'Nothing special spotted yet.'
        : '?';
  return `<div class="scg">${statsOf(p)
    .map(k => {
      const g = kn >= 0.85 ? p.pot[k] : kn >= 0.55 ? gradeHint(p.pot[k]) : '?';
      return `<div><span>${AB[k]}</span><b>${rangeTxt(statRange(p, k, kn))}</b><small>${esc(g)}</small></div>`;
    })
    .join('')}</div>
 <div class="rowl" style="margin-top:6px"><span>Traits</span><span>${traitTxt}</span></div>
 <div class="rowl"><span>Known</span><span class="fit" style="width:120px"><i style="width:${Math.round(kn * 100)}%;background:#5b8def"></i></span></div>`;
}

/* ----- buying and selling ----- */
function canBuy(e, p, fee, wage) {
  const C = G.club,
    T = US();
  if (!winOpen()) return 'The transfer window is closed.';
  if (C.cash < 0) return "You're in the red: the board has frozen transfers.";
  if (T.squad.length >= SQUAD_MAX) return `Your squad is full (${SQUAD_MAX}). Sell or release someone first.`;
  if (fee > C.budget) return `That's more than your transfer budget (${money(C.budget)}).`;
  if (fee > C.cash) return `You don't have the cash (${money(C.cash)}).`;
  if (wages(T) + wage > C.wageCap)
    return `His wages would take you over the board's limit (${money(C.wageCap)}/wk).`;
  return '';
}
function buyWage(p, e) {
  return Math.round(fairWage(p) * (e.club < 0 ? 1.15 : 1.05) * (p.gem ? 1.2 : 1));
}
function buy(e, fee) {
  const T = US(),
    p = mktPlayer(e),
    C = G.club;
  if (!p) return;
  if (e.club >= 0) {
    const X = cupT(e.club);
    X.squad = X.squad.filter(q => q !== p);
    bankOf(X).amt += fee;
    p.from = X.name;
    refill(X);
    autoPick(X);
  }
  p.wage = buyWage(p, e);
  p.con = 3;
  p.num = Math.max(0, ...T.squad.map(q => q.num || 0)) + 1;
  p.inj = 0;
  p.list = false;
  delete p.relFrom;
  delete p.ex;
  /* what your scout saw is now known for sure */
  if (seen(p, e) >= 0.85) for (const t of p.tr || []) t.found = true;
  (G.kn = G.kn || {})[p.id] = 1;
  T.squad.push(p);
  C.budget -= fee;
  if (fee) book(e.club < 0 ? `Signing-on bonus for ${nm(p)}` : `Signed ${nm(p)}`, -fee);
  G.mkt.list = G.mkt.list.filter(x => x !== e);
  G.watch = (G.watch || []).filter(id => id !== p.id);
  save();
}
function refill(X) {
  const used = new Set(X.squad.map(p => p.name));
  while (X.squad.length < 15) {
    const need =
      ['GK', 'DF', 'MF', 'FW'].find(
        r => X.squad.filter(p => p.pos === r).length < { GK: 2, DF: 5, MF: 5, FW: 3 }[r]
      ) || 'MF';
    const p = shapeTo(mkPlayer(need, X.lvl || 48, used, wantNP(X, need)), X.kind);
    persona(p);
    p.wage = fairWage(p);
    p.con = 2;
    X.squad.push(p);
  }
}
function sell(o) {
  const T = US(),
    p = T.squad.find(q => q.id === o.id);
  G.offers = (G.offers || []).filter(x => x !== o);
  if (!p || T.squad.length <= 14) return;
  const xi0 = T.squad.slice(0, 11);
  T.squad = T.squad.filter(q => q !== p);
  keepXI(T, xi0);
  const X = cupT(o.club);
  p.list = false;
  /* a clean start there, but we remember him, and know him well */
  for (const k of ['ask', 'out', 'renew', 'lastYr', 'trial', 'from']) delete p[k];
  p.ex = G.season;
  p.num = Math.max(0, ...X.squad.map(q => q.num || 0)) + 1;
  p.wage = fairWage(p);
  p.con = 3;
  (G.kn = G.kn || {})[p.id] = 1;
  bankOf(X).amt -= o.fee;
  X.squad.push(p);
  book(`Sold ${nm(p)} to ${X.name}`, o.fee);
  G.club.budget += Math.round(o.fee * 0.5);
  autoPick(X);
  save();
}

/* ----- the Transfers tab ----- */
/* free agents train in a plain grey kit */
/* how far below your squad's level free agents are made */
const FA_GAP = 15;
const FREE_KIT = { col: '#9aa3a8', col2: '#5b6266', name: '' };
let mktSel = null,
  mktF = 'all',
  mktS = 'ovr',
  mktAff = false,
  mktWat = false;
const MKT_SORTS = [
  ['ovr', 'Best first'],
  ['fee', 'Cheapest first'],
  ['age', 'Youngest first'],
  ['known', 'Best scouted first']
];
/* fee and wages both fit what the board allows right now */
const affordable = (e, p) => {
  const C = G.club,
    fee = e.ask;
  return fee <= C.budget && fee <= C.cash && wages(US()) + buyWage(p, e) <= C.wageCap;
};
function renderTransfers() {
  clubInit();
  ensureMarket();
  youthStandout();
  const C = G.club,
    T = US(),
    open = winOpen(),
    nextWin = G.week < 6 ? `week 7` : 'pre-season';
  const all = (G.mkt ? G.mkt.list : []).map(e => ({ e, p: mktPlayer(e) })).filter(x => x.p),
    key = {
      ovr: x => -ovrRange(x.p, seen(x.p, x.e))[1],
      fee: x => x.e.ask,
      age: x => x.p.age,
      known: x => -seen(x.p, x.e)
    }[mktS],
    list = all
      .filter(
        x =>
          (mktF === 'all' || x.p.pos === mktF) &&
          (!mktAff || affordable(x.e, x.p)) &&
          (!mktWat || (G.watch || []).includes(x.p.id))
      )
      .map(x => ({ ...x, k: key(x) }))
      .sort((a, b) => a.k - b.k);
  const offers = (G.offers || []).filter(o => T.squad.some(p => p.id === o.id));
  const watch = (G.watch || []).map(findAny).filter(Boolean);
  return `<div class="clubg">
 <div class="kpi"><span>Window</span><b>${open ? 'Open' : 'Closed'}</b><small>${open ? (G.pre > 0 ? 'until the season starts' : 'until week 9') : `opens in ${nextWin}`}</small></div>
 <div class="kpi"><span>Transfer budget</span><b>${money(C.budget)}</b><small>cash ${money(C.cash)}</small></div>
 <div class="kpi"><span>Wage room</span><b>${money(Math.max(0, C.wageCap - wages(T)))}</b><small>per week, under the limit</small></div>
 <div class="kpi"><span>Squad</span><b>${T.squad.length} / ${SQUAD_MAX}</b><small>at least 14</small></div></div>
 ${standoutHTML()}${
   offers.length
     ? `<h3>Offers for your players</h3>${offers
         .map(o => {
           const p = T.squad.find(q => q.id === o.id);
           return `<div class="ctr"><span>${clubBtn(cupT(o.club), `<b>${esc(cupT(o.club).name)}</b>`)} offer <b>${money(o.fee)}</b> for ${pName(p)} (value ${money(value(p))}).${o.use ? ` ${bidWhy(p, o.use)}` : ''}</span><span><button class="opt" data-acc="${o.id}">Accept</button><button class="opt" data-dec="${o.id}">Decline</button></span></div>`;
         })
         .join('')}`
     : ''
 }
 <h3>Scouting</h3><p class="note">Your scout watches up to ${watchMax()} players at a time. Every day he learns more: stat ranges get narrower, then traits and growth grades show. What he learns is never lost. You also learn a little about every opponent you play.</p>
 ${watch.length ? watch.map(p => `<div class="ctr"><span>🔭 <b>${pName(p)}</b> ${p.np} · age ${p.age}</span><span class="fit" style="width:120px"><i style="width:${Math.round(seen(p) * 100)}%;background:#5b8def"></i></span><button class="lnk" data-unw="${p.id}">stop</button></div>`).join('') : '<p class="note">Nobody on the watch list yet. Tap "Scout" next to a player below.</p>'}
 ${G.mkt && G.mkt.tip ? `<div class="res">💡 Scout's tip: ${G.mkt.tip.short ? `we're light on ${{ GK: 'keepers', DF: 'defenders', MF: 'midfielders', FW: 'forwards' }[G.mkt.tip.need]}` : `we could do with a better ${{ GK: 'keeper', DF: 'defender', MF: 'midfielder', FW: 'forward' }[G.mkt.tip.need]}`}. Have a look at <b>${esc((findAny(G.mkt.tip.id) || { name: '?' }).name)}</b>. <button class="lnk" data-mshow="1">Show me</button></div>` : ''}
 <h3>${G.mkt && G.mkt.preview ? "Players we've heard about" : 'On the market'}</h3>${G.mkt && G.mkt.preview ? `<p class="note">The window opens ${G.week === 5 ? 'next week' : 'in pre-season'}. These are the players likely to be available, so you can start scouting them now.</p>` : ''}${
   !G.mkt
     ? `<p class="note">The market fills up when the window opens (${nextWin}). You can still scout players at other clubs: tap a club in the League table to see its squad.</p>`
     : `<div class="mfil"><div class="segs">${['all', 'GK', 'DF', 'MF', 'FW'].map(f => `<button data-mf="${f}" aria-pressed="${mktF === f}">${f === 'all' ? 'All' : f}</button>`).join('')}</div>
 <select id="mkS" aria-label="Sort by">${MKT_SORTS.map(([k, n]) => `<option value="${k}"${mktS === k ? ' selected' : ''}>${n}</option>`).join('')}</select>
 <div class="segs"><button data-mt="aff" aria-pressed="${mktAff}">Can afford</button><button data-mt="wat" aria-pressed="${mktWat}">Watching</button></div></div>
 <p class="note">${list.length} of ${all.length} players</p>
 <div class="mlist"><div class="mhead"><span></span><span>Player</span><span>Club</span><span>Rating</span><span>Fee</span><span></span></div>${
   list.length
     ? list
         .map(({ e, p }) => {
           const kn = seen(p, e),
             w = (G.watch || []).includes(p.id),
             club = e.club < 0 ? null : cupT(e.club),
             ok = affordable(e, p);
           return `<div class="mrow${mktSel === p.id ? ' sel' : ''}"><button class="mmain" data-mk="${p.id}"><img src="${sprURL(club || FREE_KIT, p)}" alt=""><span class="mnm"><b>${pName(p)}${p.gem && kn >= 0.5 ? ' 💎' : ''}${G.mkt.tip && G.mkt.tip.id === p.id ? ' 💡' : ''}</b><small>${p.np} · age ${p.age}</small></span><span class="mcl">${club ? esc(club.name) : p.relFrom ? `<i>Released by ${esc(p.relFrom)}</i>` : '<i>Free agent</i>'}</span><span class="mov"><b>${rangeTxt(ovrRange(p, kn))}</b><small class="fit" title="Scouted ${Math.round(kn * 100)}%"><i style="width:${Math.round(kn * 100)}%;background:#5b8def"></i></small></span><span class="mfee${ok ? '' : ' neg'}">${club ? money(e.ask) : `${money(e.ask)}<small> to sign</small>`}</span></button>${w ? '<span class="mwat">🔭</span>' : `<button class="opt" data-wat="${p.id}">Scout</button>`}${mktSel === p.id ? `<div class="mdet">${detailHTML(e, p)}</div>` : ''}</div>`;
         })
         .join('')
     : '<p class="note">Nobody on the market fits these filters.</p>'
 }</div>`
 }
 <h3>Sell</h3><p class="note">List a player and other clubs start bidding during a window. Good players sometimes get bids even when not listed. Sales add half the fee to your transfer budget.</p>
 <div class="seg" style="flex-wrap:wrap">${T.squad.map(p => `<button class="opt${p.list ? ' on' : ''}" data-lst="${p.id}" aria-pressed="${!!p.list}">${pName(p)} · ${best(p)}</button>`).join('')}</div>`;
}
function detailHTML(e, p) {
  const fee = e.ask,
    wage = buyWage(p, e),
    why = canBuy(e, p, fee, wage),
    /* a lower offer can fit the budget when the full price doesn't */
    whyLow = canBuy(e, p, Math.round(fee * 0.8), wage);
  return `<div class="mkd">${scoutHTML(p, e)}${typeKnown(p) && p.story ? `<p class="note">${esc(p.story)}</p>` : ''}<div class="rowl"><span>Wants ${money(wage)}/wk on a 3-season deal</span><span>${p.np} · ${NP_NAME[p.np]} · ${NATIONS.find(n => n.c === p.nat)?.n || ''}</span></div>
 ${why ? `<p class="note" style="color:#e2574c">${esc(why)}</p>` : ''}
 <div class="seg"><button class="go" data-buy="${p.id}" ${why ? 'disabled' : ''}>${e.club < 0 ? `Sign him · ${money(fee)} bonus` : `Pay ${money(fee)}`}</button>${e.club >= 0 ? `<button class="opt" data-low="${p.id}" ${whyLow ? 'disabled' : ''}>Offer ${money(Math.round(fee * 0.8))}</button>` : ''}</div></div>`;
}
function transfersClick(e) {
  if (standoutClick(e)) return true;
  const t = e.target.closest(
    '[data-mk],[data-wat],[data-unw],[data-buy],[data-low],[data-acc],[data-dec],[data-lst],[data-mf],[data-mt],[data-mshow]'
  );
  if (!t) return false;
  const d = t.dataset;
  if (d.mf) mktF = d.mf;
  if (d.mt === 'aff') mktAff = !mktAff;
  if (d.mt === 'wat') mktWat = !mktWat;
  if (d.mshow && G.mkt && G.mkt.tip) {
    mktF = G.mkt.tip.need;
    mktAff = mktWat = false;
    mktSel = G.mkt.tip.id;
  }
  if (d.mk) mktSel = mktSel === d.mk ? null : d.mk;
  if (d.wat) {
    G.watch = G.watch || [];
    if (G.watch.length >= watchMax()) G.watch.shift();
    G.watch.push(d.wat);
  }
  if (d.unw) G.watch = (G.watch || []).filter(id => id !== d.unw);
  if (d.buy || d.low) {
    const en = G.mkt.list.find(x => x.id === (d.buy || d.low)),
      p = en && mktPlayer(en);
    if (p) {
      if (d.buy) buy(en, en.ask);
      else {
        /* a lower bid: the club takes it about half the time, more if they don't need him */
        const yes = hashN(p.id + 'low' + G.season) < 0.5;
        if (yes) buy(en, Math.round(en.ask * 0.8));
        else {
          en.ask = Math.round(en.ask * 1.05);
          toast(`${cupT(en.club).name} turn it down, and raise the price a little.`);
        }
      }
      mktSel = null;
    }
  }
  if (d.acc) {
    const o = (G.offers || []).find(x => x.id === d.acc);
    if (o) {
      if (US().squad.length <= 14) toast('You need at least 14 players.');
      else sell(o);
    }
  }
  if (d.dec) G.offers = (G.offers || []).filter(x => x.id !== d.dec);
  if (d.lst) {
    const p = US().squad.find(q => q.id === d.lst);
    if (p) p.list = !p.list;
  }
  save();
  renderPanel();
  renderTop();
  return true;
}
function toast(t) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = t;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}
