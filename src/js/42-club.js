/* ---------- the club: money, wages, contracts, the board, fans and pre-season ----------
   All money is in thousands (k). No randomness here touches a match. */
const PRE_WEEKS = 3,
  TICKET = 0.03; /* k per fan */
const money = k =>
  (k < 0 ? '−' : '') +
  (Math.abs(k) >= 1000
    ? `£${(Math.abs(k) / 1000).toFixed(Math.abs(k) >= 10000 ? 0 : 1)}m`
    : `£${Math.round(Math.abs(k))}k`);
const best = p => ovr(p, p.pos);
/* what a player is worth, and what he earns: both grow steeply with quality */
function value(p) {
  const o = best(p),
    a = p.age <= 21 ? 1.5 : p.age <= 25 ? 1.25 : p.age <= 29 ? 1 : p.age <= 32 ? 0.6 : 0.3;
  return Math.round(Math.pow(Math.max(0, o - 28), 2) * 0.9 * a);
}
const fairWage = p => Math.max(1, Math.round(Math.pow(Math.max(0, best(p) - 24), 1.6) / 20));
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
  C.left = gone.map(p => `${p.first[0]}. ${p.name}`);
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
function renderClub() {
  const C = G.club,
    T = US(),
    w = wages(T),
    last = T.squad.filter(p => p.con <= 1 || p.renew === 'yes').sort((a, b) => best(b) - best(a));
  return `<div class="clubg">
 <div class="kpi"><span>Cash</span><b>${money(C.cash)}</b></div>
 <div class="kpi"><span>Wages / week</span><b>${money(w)}</b><small>limit ${money(C.wageCap)}${w > C.wageCap ? ' · <span style="color:#e2574c">over!</span>' : ''}</small></div>
 <div class="kpi"><span>Transfer budget</span><b>${money(C.budget)}</b><small>${winOpen() ? 'window open: see Transfers' : 'window closed'}</small></div>
 <div class="kpi"><span>Supporters</span><b>${(C.sup || 0).toLocaleString('en-GB')}</b><small>mood ${C.fans}% · ${C.att ? `last gate ${C.att.toLocaleString('en-GB')} of ${capNow().toLocaleString('en-GB')}` : `stadium ${capNow().toLocaleString('en-GB')}`}</small></div>
 </div>
 ${C.left && C.left.length && G.pre > 0 ? `<div class="res">👋 Left when their contracts ran out: ${C.left.map(esc).join(', ')}.</div>` : ''}
${C.cash < 0 ? `<div class="res" style="background:#fde2df">⚠️ You're in the red. The board has frozen transfers and building work until the club is back above zero.</div>` : ''}
 <h3>The board</h3><p class="note">Target this season: finish <b>${ord(C.target)}</b> or better. ${C.verdict ? esc(C.verdict) : ''}</p>
 ${facHTML()}
 <h3>Contracts</h3>${
   last.length
     ? `<p class="note">These players are in the last season of their contract. Agree a new deal or they leave when the season ends.</p>${last
         .map(p => {
           const a = askWage(p);
           return `<div class="ctr"><span><b>${esc(p.first[0])}. ${esc(p.name)}</b> ${p.np} · age ${p.age} · Ovr ${best(p)} · now ${money(p.wage)}/wk${p.trial ? ' · trialist' : ''}</span>${
             p.renew === 'yes'
               ? `<span class="ok">✓ Signed, ${money(p.wage)}/wk</span>`
               : p.renew === 'no'
                 ? `<span class="no">Leaving <button class="lnk" data-ren="${p.id}" data-y="0">undo</button></span>`
                 : `<span><button class="opt" data-ren="${p.id}" data-y="2">2 yrs · ${money(a)}/wk</button><button class="opt" data-ren="${p.id}" data-y="3">3 yrs · ${money(Math.round(a * 1.1))}/wk</button><button class="opt" data-ren="${p.id}" data-y="-1">Let go</button></span>`
           }</div>`;
         })
         .join('')}`
     : '<p class="note">Nobody is in the last season of his contract.</p>'
 }
 <h3>Squad wages</h3><div class="scroll"><table><thead><tr><th>Player</th><th>Ovr</th><th>Age</th><th>Wage</th><th>Contract</th><th>Value</th></tr></thead><tbody>${[
   ...T.squad
 ]
   .sort((a, b) => b.wage - a.wage)
   .map(
     p =>
       `<tr><td>${esc(p.first[0])}. ${esc(p.name)}</td><td>${best(p)}</td><td>${p.age}</td><td>${money(p.wage)}</td><td>${p.con} season${p.con === 1 ? '' : 's'}</td><td>${money(value(p))}</td></tr>`
   )
   .join('')}</tbody></table></div>
 <h3>Money in and out</h3>${C.log.length ? C.log.map(l => `<div class="rowl"><span>${l.wk} · ${esc(l.txt)}</span><span style="color:${l.amt < 0 ? '#e2574c' : '#2fb35a'}">${l.amt < 0 ? '' : '+'}${money(l.amt)}</span></div>`).join('') : '<p class="note">Nothing yet.</p>'}`;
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
