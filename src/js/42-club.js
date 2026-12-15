/* ---------- the club: money, wages, contracts, the board, fans and pre-season ----------
   All money is in thousands (k). No randomness here touches a match. */
const PRE_WEEKS = 3,
  TICKET = 0.03; /* k per fan */
const money = k =>
  (k < 0 ? '−' : '') +
  (Math.abs(k) >= 1000
    ? `£${(Math.abs(k) / 1000).toFixed(Math.abs(k) >= 10000 ? 0 : 1)}m`
    : `£${Math.round(Math.abs(k))}k`);
const best = p => ovrNP(p, p.np);
/* what a player is worth, and what he earns: both grow steeply with quality */
function value(p) {
  const o = best(p),
    a = p.age <= 21 ? 1.5 : p.age <= 25 ? 1.25 : p.age <= 29 ? 1 : p.age <= 32 ? 0.6 : 0.3;
  return Math.round(Math.pow(Math.max(0, o - 28), 2) * 0.9 * a);
}
/* a veteran from higher up still expects higher-up money */
const fairWage = p =>
  Math.max(1, Math.round((Math.pow(Math.max(0, best(p) - 24), 1.6) / 20) * (p.ptype === 'vet' ? 1.4 : 1)));
const wages = T => T.squad.reduce((a, p) => a + (p.wage || 0), 0);
const rankOf = T => [...G.teams].sort((a, b) => rating(b) - rating(a)).indexOf(T) + 1;
const ord = n => n + (['th', 'st', 'nd', 'rd'][n % 10 > 3 || Math.floor(n / 10) === 1 ? 0 : n % 10] || 'th');

/* a new board target and budgets, from how strong the squad is next to the rest */
function boardTarget() {
  const T = US(),
    rk = rankOf(T),
    C = G.club;
  C.target = clamp(rk, 1, 7);
  C.budget = Math.round((350 + (8 - C.target) * 90) * (C.mood || 1));
  C.wageCap = Math.round((wages(T) * 1.25) / 5) * 5;
}
/* first time a save sees the club: wages, contracts, cash. Old saves are filled in too */
function clubInit() {
  if (G.club) {
    facInit();
    return;
  }
  const fresh = G.week === 0 && G.day === 0 && G.season === 1 && !G.last;
  for (const T of G.teams)
    for (const p of T.squad) {
      if (p.wage == null) p.wage = fairWage(p);
      if (p.con == null) p.con = 1 + Math.floor(hashN(p.id + 'con') * 4);
    }
  G.club = { cash: 2000, fans: 50, cap: 9000, log: [], mood: 1 };
  G.pre = fresh ? PRE_WEEKS : 0;
  facInit();
  boardTarget();
  save();
}
function book(txt, amt) {
  const C = G.club;
  C.cash += amt;
  C.log.unshift({ s: G.season, wk: G.pre > 0 ? `Pre ${PRE_WEEKS - G.pre + 1}` : `Wk ${G.week}`, txt, amt });
  C.log.length = Math.min(C.log.length, 14);
  /* one cash snapshot per week, for the trend on the Club page */
  const h = (C.hist = C.hist || []),
    k = G.season + C.log[0].wk;
  if (h.length && h[h.length - 1].k === k) h[h.length - 1].c = C.cash;
  else h.push({ k, c: C.cash });
  if (h.length > 12) h.shift();
}
/* after a league match: the gate if at home, the wage bill every week, and the fans' mood */
function clubWeek(home, us, them, opp) {
  const C = G.club;
  if (!C) return null;
  const f0 = C.fans;
  C.fans = clamp(C.fans + (us > them ? 5 : us < them ? -4 : 0) + Math.max(0, us - 1), 0, 100);
  let gate = 0,
    att = 0;
  if (home) {
    att = crowd(opp && rankOf(opp) <= 3);
    gate = Math.round(att * TICKET);
    C.att = att;
    book(`Gate: ${att.toLocaleString('en-GB')} fans`, gate);
  }
  const w = wages(US());
  book('Wages', -w);
  /* a goal from one of your own academy lads: the fans love it */
  for (const s of (M && M.scorers) || [])
    if (s.ti === 0 && US().squad.some(p => p.acad && p.name === s.name)) C.sup = Math.round(C.sup * 1.01);
  const notes = facWeek(us, them, true);
  return { gate, att, w, notes };
}
/* season end: prize money and the board's verdict */
function clubSeasonEnd(pos) {
  const C = G.club;
  if (!C || C.doneS === G.season) return '';
  C.doneS = G.season;
  const prize = 3000 - (pos - 1) * 300;
  if (C.sup) C.sup = Math.round(C.sup * (pos <= 3 ? 1.05 : pos >= 7 ? 0.96 : 1));
  book(`Prize money (${ord(pos)})`, prize);
  const d = pos - C.target;
  const [face, txt, m] =
    d <= -2
      ? ['😄', 'The board are delighted. More money to spend next season.', 1.4]
      : d <= 0
        ? ['🙂', 'The board are pleased: target met.', 1.1]
        : d <= 2
          ? ['😐', 'The board are disappointed. The budget will be tighter.', 0.8]
          : ['😠', 'The board are furious. Expect a much smaller budget.', 0.6];
  C.mood = m;
  C.verdict = `${face} Target: ${ord(C.target)}. You finished ${ord(pos)}. ${txt}`;
  save();
  return `<div class="res"><b>Prize money: ${money(prize)}</b><div>${C.verdict}</div></div>`;
}
/* the start of a new season: contracts run down, those not renewed leave, a new target */
function clubNewSeason() {
  const C = G.club;
  if (!C) return;
  const T = US(),
    gone = [];
  for (const X of G.teams)
    for (const p of X.squad) {
      p.con = (p.con || 1) - 1;
      if (p.con > 0) continue;
      if (X === T && p.renew !== 'yes') gone.push(p);
      else p.con = X === T ? p.con : 1 + Math.floor(hashN(p.id + G.season) * 3);
    }
  for (const p of T.squad) delete p.renew;
  T.squad = T.squad.filter(p => !gone.includes(p));
  C.left = gone.map(nm);
  /* never fewer than 14: the club takes on cheap trialists */
  const lvl = Math.round(rating(T)) - 8,
    used = new Set(T.squad.map(p => p.name));
  while (T.squad.length < 14) {
    const need =
      ['GK', 'DF', 'MF', 'FW'].find(
        r => T.squad.filter(p => p.pos === r).length < { GK: 2, DF: 4, MF: 4, FW: 2 }[r]
      ) || 'MF';
    const p = mkPlayer(need, lvl, used);
    persona(p);
    p.wage = Math.max(1, Math.round(fairWage(p) * 0.7));
    p.con = 1;
    p.num = Math.max(...T.squad.map(q => q.num || 0)) + 1;
    p.trial = true;
    T.squad.push(p);
  }
  autoPick(T);
  G.pre = PRE_WEEKS;
  boardTarget();
}
/* contract talks: what he asks for a new deal */
function askWage(p) {
  return Math.max(
    1,
    Math.round(fairWage(p) * (1 + 0.25 * p.ps.ego + 0.25 * (p.form || 0)) * (p.trial ? 0.8 : 1))
  );
}
function renew(p, yrs) {
  p.wage = Math.round(askWage(p) * (yrs === 3 ? 1.1 : 1));
  p.con = yrs + 1;
  p.renew = 'yes';
  p.trial = false;
}

/* ----- pre-season: three weeks of training and a friendly every Saturday ----- */
function preOpp() {
  if (G.preFr && G.preFr.pre === G.pre && G.preFr.s === G.season) return G.preFr.team;
  const T = US(),
    r = Math.round(rating(T)),
    lvl = [r - 10, r - 3, r + 4][PRE_WEEKS - G.pre] || r,
    [name, col, col2] = FR_CLUBS[(G.season * 3 + G.pre) % FR_CLUBS.length],
    team = {
      name,
      col,
      col2,
      squad: mkSquad(Math.max(25, lvl)),
      tactic: { form: '4-4-2', style: Object.keys(STYLES)[G.pre % 4], ment: 1 }
    };
  team.fam = { short: 45, direct: 45, wing: 45, shoot: 45 };
  for (const p of team.squad) persona(p);
  autoPick(team);
  G.preFr = { pre: G.pre, s: G.season, team };
  return team;
}
function preDay(el) {
  const t = preOpp(),
    lab = ['An easy warm-up', 'A fair test', 'A tough one'][PRE_WEEKS - G.pre] || 'A friendly';
  el.innerHTML = `${weekStrip()}<div class="rowl"><span>Saturday · Pre-season friendly</span><span>${lab}</span></div>
 <div class="vs">${badgeH(t)}<h2>${esc(t.name)}</h2></div>
 <p class="note" style="margin:6px 0">Try new players and formations: it doesn't count. Playing your style here also builds familiarity. Five substitutions allowed.</p>
 <div class="seg"><button class="go" id="kickP" style="flex:2">Kick off ▶</button><button id="preSkip" style="flex:1">Skip it, rest</button></div>
 ${dayResultHTML((G.dayLog || [])[G.day - 1])}`;
}
function preOver(played) {
  const T = US();
  if (played) {
    const st = T.tactic.style;
    T.fam[st] = Math.min(100, T.fam[st] + 4);
    book('Friendly gate', 60);
  } else for (const p of T.squad) p.fit = Math.min(100, p.fit + 12);
  book('Wages', -wages(T));
  facWeek(0, 0, false);
  otherClubsTrain();
  passDays(2);
  G.pre--;
  G.day = 0;
  G.dayLog = [];
  G.wkInj = false;
  save();
}

/* ----- the Club tab ----- */
/* ---------- Today: what needs your attention ---------- */
/* weekly cash snapshots, kept by book() */
function cashTrend() {
  const h = (G.club && G.club.hist) || [],
    d = h
      .slice(-5)
      .map((x, i, a) => (i ? x.c - a[i - 1].c : null))
      .filter(x => x != null),
    perWk = d.length ? d.reduce((a, b) => a + b, 0) / d.length : 0;
  return { pts: h.map(x => x.c), perWk };
}
function attention() {
  const T = US(),
    C = G.club,
    out = [];
  if (!C) return out;
  const { perWk } = cashTrend();
  if (C.cash < 0) out.push(['bad', '💸', 'In the red: transfers and building are frozen', 'club:money']);
  else if (perWk < 0 && C.cash / -perWk < 10)
    out.push([
      'warn',
      '💸',
      `Cash runs out in about ${Math.max(1, Math.round(C.cash / -perWk))} weeks at this rate`,
      'club:money'
    ]);
  if (!winOpen() && nextWinKey() && !(G.mkt && G.mkt.key === nextWinKey() && G.watch && G.watch.length))
    out.push(['', '🔭', 'The scout has names for the next transfer window', 'club:mkt']);
  const ending = T.squad.filter(p => p.con <= 1 && !p.renew);
  if (ending.length && (G.week >= 8 || G.week >= WEEKS))
    out.push([
      'warn',
      '📝',
      `${ending.length} contract${ending.length > 1 ? 's end' : ' ends'} this season: ${ending
        .slice(0, 3)
        .map(p => esc(p.name))
        .join(', ')}${ending.length > 3 ? '…' : ''}`,
      'club:contracts'
    ]);
  const inj = T.squad.filter(p => p.inj > 0);
  if (inj.length)
    out.push(['bad', '🩹', `Injured: ${inj.map(p => `${esc(p.name)} (${p.inj}d)`).join(', ')}`, 'squad']);
  const bids = (G.offers || []).filter(o => T.squad.some(p => p.id === o.id)).length;
  if (bids) out.push(['ok', '📨', `${bids} bid${bids > 1 ? 's' : ''} for your players`, 'club:mkt']);
  else if (winOpen()) out.push(['ok', '🔁', 'The transfer window is open', 'club:mkt']);
  if (G.youth && !G.youth.done && G.pre > 0) out.push(['ok', '🌱', 'Youth day: meet the academy', 'today']);
  const tired = T.squad.slice(0, 11).filter(p => p.fit < 60).length;
  if (tired >= 3) out.push(['warn', '😮‍💨', `${tired} of your XI are below 60 fitness`, 'squad']);
  return out;
}
function renderAttn() {
  const a = attention();
  $('#attn').innerHTML =
    tipHTML('today') +
    (a.length
      ? `<h3 class="sm">Needs attention</h3>${a.map(([c, ic, t, go]) => `<button class="att ${c}" data-go="${go}"><i>${ic}</i><span>${t}</span><em>›</em></button>`).join('')}`
      : '');
}
/* ---------- Club: sub-sections ---------- */
let clubSub = 'over';
const CLUB_SUBS = [
  ['over', 'Overview'],
  ['mkt', 'Transfers'],
  ['league', 'League'],
  ['fac', 'Facilities'],
  ['con', 'Contracts'],
  ['money', 'Money']
];
function spark(pts) {
  if (pts.length < 2) return '';
  const lo = Math.min(...pts, 0),
    hi = Math.max(...pts, 1),
    X = i => (i / (pts.length - 1)) * 200,
    Y = v => 36 - ((v - lo) / (hi - lo || 1)) * 32;
  return `<svg class="spark" viewBox="0 0 200 40" preserveAspectRatio="none"><line x1="0" x2="200" y1="${Y(0)}" y2="${Y(0)}" stroke="currentColor" stroke-opacity=".25" stroke-dasharray="3 3"/><polyline fill="none" stroke="var(--acc)" stroke-width="2.5" points="${pts.map((v, i) => `${X(i)},${Y(v)}`).join(' ')}"/></svg>`;
}
function renderClubTabs() {
  const T = US(),
    bids = (G.offers || []).filter(o => T.squad.some(p => p.id === o.id)).length,
    ending = T.squad.filter(p => p.con <= 1 && !p.renew).length,
    badge = { mkt: bids || (winOpen() ? '•' : 0), con: G.week >= 8 ? ending : 0 };
  return `<div class="subtabs">${CLUB_SUBS.map(([k, n]) => `<button data-cs="${k}" aria-pressed="${clubSub === k}">${n}${badge[k] ? `<sup>${badge[k]}</sup>` : ''}</button>`).join('')}</div>`;
}
function clubOverview() {
  const C = G.club,
    B = G.board,
    T = US(),
    w = wages(T),
    { pts, perWk } = cashTrend(),
    runway = perWk < 0 && C.cash > 0 ? Math.round(C.cash / -perWk) : null,
    pos = table().findIndex(x => x.i === 0) + 1,
    b = C.build && FAC.find(f => f.k === C.build.k),
    ending = T.squad.filter(p => p.con <= 1 && !p.renew);
  return `${C.cash < 0 ? `<div class="res bad">⚠️ You're in the red. The board has frozen transfers and building work until the club is back above zero.</div>` : ''}
 ${C.left && C.left.length && G.pre > 0 ? `<div class="res">👋 Left when their contracts ran out: ${C.left.map(esc).join(', ')}.</div>` : ''}
 <div class="cashc"><div><span class="lbl">Cash</span><b class="px">${money(C.cash)}</b>
 <small>${pts.length > 1 ? `${perWk >= 0 ? '+' : ''}${money(Math.round(perWk))} a week lately${runway != null ? ` · <span class="${runway < 6 ? 'neg' : ''}">in the red in about ${runway} weeks at this rate</span>` : ''}` : 'The trend shows after a few weeks.'}</small></div>${spark(pts)}</div>
 <div class="clubg">
 <div class="kpi"><span>Wages / week</span><b>${money(w)}</b><div class="bar"><i style="width:${clamp((w / C.wageCap) * 100, 0, 100)}%;${w > C.wageCap ? 'background:var(--bad)' : ''}"></i></div><small>limit ${money(C.wageCap)}${w > C.wageCap ? ' · over!' : ''}</small></div>
 <div class="kpi"><span>Transfer budget</span><b>${money(C.budget)}</b><small>${winOpen() ? 'window open' : 'window closed'}</small></div>
 <div class="kpi"><span>Supporters</span><b>${(C.sup || 0).toLocaleString('en-GB')}</b><small>mood ${C.fans}% · stadium ${capNow().toLocaleString('en-GB')}</small></div>
 <div class="kpi"><span>The board</span><b>${pos && US().row.p ? ord(pos) : '–'} <small>target ${ord(C.target)}</small></b><small>${C.verdict ? esc(C.verdict) : !US().row.p ? 'No matches yet.' : pos <= C.target ? 'On track.' : 'Below target so far.'}</small></div>
 </div>
 ${B ? `<div class="res">${esc(B.name)}, chairman: "${esc(WISHES[B.wish][1])}"</div>` : ''}
 ${b ? `<button class="att warn" data-cs="fac"><i>🏗️</i><span>Building ${b.n} level ${fl(b.k) + 1}: ${C.build.left} week${C.build.left > 1 ? 's' : ''} left. ${b.bd}</span><em>›</em></button>` : ''}
 ${ending.length ? `<button class="att warn" data-cs="con"><i>📝</i><span>Last season of contract: ${ending.map(p => esc(p.name)).join(', ')}. Renew them or they leave at season end.</span><em>›</em></button>` : ''}
 <div class="orow" style="margin-top:12px"><button class="opt" data-o="edit">Edit club name, colours and badge</button></div>`;
}
function clubContracts() {
  const T = US(),
    last = T.squad.filter(p => p.con <= 1 || p.renew === 'yes').sort((a, b) => best(b) - best(a));
  return `${
    last.length
      ? `<p class="note">These players are in the last season of their contract. Agree a new deal or they leave when the season ends.</p>${last
          .map(p => {
            const a = askWage(p);
            return `<div class="ctr"><span><b>${pName(p)}</b> ${p.np} · age ${p.age} · Ovr ${best(p)} · now ${money(p.wage)}/wk${p.trial ? ' · trialist' : ''}</span>${
              p.renew === 'yes'
                ? `<span class="ok">✓ Signed, ${money(p.wage)}/wk</span>`
                : p.renew === 'no'
                  ? `<span class="no">Leaving <button class="lnk" data-ren="${p.id}" data-y="0">undo</button></span>`
                  : `<span class="cbtn"><button class="opt" data-ren="${p.id}" data-y="2">2 yrs · ${money(a)}/wk</button><button class="opt" data-ren="${p.id}" data-y="3">3 yrs · ${money(Math.round(a * 1.1))}/wk</button><button class="opt" data-ren="${p.id}" data-y="-1">Let go</button></span>`
            }</div>`;
          })
          .join('')}`
      : '<p class="note">Nobody is in the last season of his contract.</p>'
  }
 <h3>Squad wages</h3><div class="wl">${[...T.squad]
   .sort((a, b) => b.wage - a.wage)
   .map(
     p =>
       `<div class="rowl"><span><b style="color:var(--ink)">${pName(p)}</b> · ${best(p)} · age ${p.age}</span><span>${money(p.wage)}/wk · ${p.con} season${p.con === 1 ? '' : 's'} · value ${money(value(p))}</span></div>`
   )
   .join('')}</div>`;
}
function clubMoney() {
  const C = G.club;
  return `<h3 class="sm">Money in and out</h3>${C.log.length ? C.log.map(l => `<div class="rowl"><span>${l.wk} · ${esc(l.txt)}</span><span style="color:${l.amt < 0 ? 'var(--bad)' : 'var(--good)'}">${l.amt < 0 ? '' : '+'}${money(l.amt)}</span></div>`).join('') : '<p class="note">Nothing yet.</p>'}`;
}
function renderClub() {
  clubInit();
  const body =
    clubSub === 'mkt'
      ? renderTransfers()
      : clubSub === 'league'
        ? renderLeague()
        : clubSub === 'fac'
          ? facHTML()
          : clubSub === 'con'
            ? clubContracts()
            : clubSub === 'money'
              ? clubMoney()
              : clubOverview() + gotyHTML(3, 'hub');
  return renderClubTabs() + body;
}
function clubClick(e) {
  const bb = e.target.closest('[data-bld]');
  if (bb) {
    startBuild(bb.dataset.bld);
    renderPanel();
    return true;
  }
  const b = e.target.closest('[data-ren]');
  if (!b) return false;
  const p = US().squad.find(q => q.id === b.dataset.ren),
    y = +b.dataset.y;
  if (!p) return true;
  if (y > 0) renew(p, y);
  else if (y < 0) p.renew = 'no';
  else delete p.renew;
  save();
  renderPanel();
  return true;
}
