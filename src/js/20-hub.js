/* ---------- hub preview ---------- */
const prev = $('#prev');
let prevPh = 0;
function drawPrev() {
  const L = lowres(prev);
  if (!L.W) return;
  const { LW, LH, c } = L;
  const ppm = Math.min(LW / (PW + 4), LH / ((PH + 6) * VY)),
    pt = makePitch(ppm),
    ox = Math.round(LW / 2 - (PW / 2 + MG) * ppm),
    oy = Math.round(LH / 2 - (PH / 2 + MG) * ppm * VY) + 3;
  c.fillStyle = '#3e9447';
  c.fillRect(0, 0, LW, LH);
  c.drawImage(pt, ox, oy);
  const X = x => ox + Math.round((x + MG) * ppm),
    Y = y => oy + Math.round((y + MG) * ppm * VY);
  drawGoal(c, 0, ppm, X, Y);
  drawGoal(c, 1, ppm, X, Y);
  const T = US(),
    sl = FORM[T.tactic.form];
  prevPh += 0.04;
  const xs = T.squad
    .slice(0, 11)
    .map((p, i) => ({ p, i, x: X(sl[i][0] * 1.25 * PW), y: Y(sl[i][1] * PH) }))
    .sort((a, b) => a.y - b.y);
  for (const o of xs) {
    const gk = sl[o.i][2] === 'GK';
    drawGuy(
      c,
      sprite(o.p, kitOf(T, gk ? { gk: 1, ti: 0 } : null), Math.sin(prevPh * 2 + o.i) > 0.85 ? 'c0' : 'i'),
      o.x,
      o.y - (Math.sin(prevPh + o.i) > 0.6 ? 1 : 0),
      1,
      false
    );
  }
  const dc = blit(prev, L);
  for (const o of xs)
    pxText(
      dc,
      o.p.name,
      o.x * L.k,
      (o.y + 6) * L.k + 12 * L.d,
      Math.round(11 * L.d),
      'rgba(14,32,26,.78)',
      '#fff'
    );
}
const roPrev = new ResizeObserver(drawPrev);
roPrev.observe(prev);
/* ---------- hub UI ---------- */
let tab = 'today',
  sel = null,
  insSel = null;
function renderTop() {
  const r = US().row;
  $('#clubBadge').innerHTML = badgeH(US());
  $('#clubName').textContent = US().name;
  $('#clubSub').textContent = G.div || 'Little Pitch FC';
  $('#chipSeason').textContent = `Season ${G.season}`;
  $('#chipWeek').textContent =
    G.pre > 0
      ? `Pre-season ${PRE_WEEKS - G.pre + 1} of ${PRE_WEEKS}`
      : G.week < WEEKS
        ? `Week ${G.week + 1} of ${WEEKS}`
        : 'Season over';
  $('#chipRec').textContent = `${r.w}W ${r.d}D ${r.l}L`;
  const nOff = (G.offers || []).filter(o => US().squad.some(p => p.id === o.id)).length,
    tb = document.querySelector('#tabs [data-t="club"] span');
  if (tb) tb.innerHTML = `Club${nOff ? `<sup>${nOff}</sup>` : ''}`;
}
function renderNext() {
  const el = $('#next');
  if (G.pre > 0) {
    if (youthToday()) youthDay(el);
    else if (G.day < 2) renderDay(el);
    else preDay(el);
    return;
  }
  if (G.week < WEEKS && cupToday()) {
    cupDay(el);
    return;
  }
  if (G.week < WEEKS && G.day === 1 && frToday()) {
    friendlyDay(el);
    return;
  }
  if (G.week < WEEKS && G.day < 2) {
    renderDay(el);
    return;
  }
  if (G.week >= WEEKS) {
    el.innerHTML = `<h2>Season complete</h2><p>See the final table under League.</p><button class="go" id="newSeason">Start season ${G.season + 1}</button>`;
    return;
  }
  const [h, a] = myFixture(),
    opp = G.teams[h === 0 ? a : h];
  autoPick(opp);
  const ro = rating(opp),
    ru = rating(US());
  const pos = table().findIndex(x => x.i !== 0 && x.t === opp) + 1;
  const tag = opp === champOf() ? "Last season's champions. " : opp === rivalOf() ? 'Your rivals. ' : '';
  const inj = US().squad.filter(p => p.inj > 0).length,
    ban = US().squad.filter(p => p.ban > 0).length,
    /* one of their regulars sitting this one out */
    oppBan = [...opp.squad]
      .sort((a, b) => best(b) - best(a))
      .slice(0, 11)
      .find(p => p.ban > 0);
  el.innerHTML = `${weekStrip()}<div class="rowl"><span>Saturday · ${h === 0 ? 'Home' : 'Away'}</span><span>${[inj ? `🩹 ${inj} injured` : '', ban ? `🟥 ${ban} suspended` : ''].filter(Boolean).join(' · ')}</span></div>
 <div class="vs">${clubBtn(opp, `${badgeH(opp)}<h2>${esc(opp.name)}</h2><i>›</i>`)}</div>
 <div class="rowl"><span>${pos}${['th', 'st', 'nd', 'rd'][pos] || 'th'} in the table · ${opp.tactic.form}, ${STYLES[opp.tactic.style].name}</span></div>
 <p class="note" style="margin:0 0 6px">${h === 0 ? `At ${esc(groundOf(US()))}, about ${crowd(rankOf(opp) <= 3).toLocaleString('en-GB')} fans expected.` : `At ${esc(groundOf(opp))}.`} ${tag}${clubLine(opp, null)}</p>${oppStory(opp)}${exLine(opp)}${oppBan ? `<p class="note" style="margin:0 0 6px">🟥 ${esc(oppBan.name)} is suspended for them.</p>` : ''}
 <div class="rowl"><span>Your XI</span><span>${ru.toFixed(0)}</span></div><div class="bar"><i style="width:${ru}%"></i></div>
 <div class="rowl"><span>Their XI</span><span>${ro.toFixed(0)}</span></div><div class="bar"><i style="width:${ro}%;background:${opp.col === '#eef3f7' ? '#9fb3c8' : opp.col}"></i></div>
 <div class="rowl"><span>Plan: ${US().tactic.form}, ${STYLES[US().tactic.style].name}</span><span>Familiarity ${Math.round(US().fam[US().tactic.style])}</span></div>
 ${planBtn(opp)}<button class="go" id="kick">Kick off ▶</button>${dayResultHTML((G.dayLog || [])[G.day - 1])}`;
}
const fitCol = f => (f > 75 ? '#2fb35a' : f > 50 ? '#e9b42d' : '#e2574c');
/* growth potential as a badge: the grade once known, an arrow once hinted, else a question mark */
function potBadge(p, k) {
  const g = p.pot && p.pot[k],
    s = (p.seen && p.seen[k]) || 0;
  if (!g) return '';
  if (s >= knowAt(p, k)) return `<em class="pot g${g}" title="Growth potential ${g}">${g}</em>`;
  if (s >= hintAt(p, k))
    return `<em class="pot${GR[g] >= 1.8 ? ' gS' : g === 'A' ? ' gA' : ''}" title="${gradeHint(g)}">${GR[g] >= 1.8 ? '↑↑' : g === 'A' ? '↑' : g === 'B' ? '–' : '↓'}</em>`;
  return `<em class="pot" title="Train this stat to find out how fast he grows">?</em>`;
}
/* the three numbers that matter most for a natural position */
const KEY_STATS = {
  GK: ['ref', 'rch', 'hnd'],
  CB: ['tac', 'str', 'pac'],
  FB: ['pac', 'tac', 'sta'],
  DM: ['tac', 'pas', 'sta'],
  CM: ['pas', 'sta', 'drb'],
  W: ['pac', 'drb', 'tec'],
  ST: ['sho', 'pac', 'str']
};
const AB = {
  pac: 'PAC',
  sho: 'SHO',
  pas: 'PAS',
  tac: 'TAC',
  sta: 'STA',
  drb: 'DRB',
  tec: 'TEC',
  str: 'STR',
  gk: 'GK',
  ref: 'REF',
  rch: 'RCH',
  hnd: 'HND',
  dis: 'DIS'
};
const Cap = s => s[0].toUpperCase() + s.slice(1);
let sqF = 'all',
  sqS = 'ovr';
/* a player's pixel sprite in our kit, as an image for the line-up */
const SPR_URL = new Map();
function sprURL(T, p) {
  const kit = kitOf(T, p.pos === 'GK' ? { gk: 1, ti: 0 } : null),
    key = p.id + kit.shirt + kit.shorts + greying(p);
  if (!SPR_URL.has(key)) SPR_URL.set(key, sprite(p, kit, 'i').toDataURL());
  return SPR_URL.get(key);
}
function renderSquad() {
  const T = US(),
    sl = FORM[T.tactic.form],
    fitC = i => ['bad', 'near', 'ok'][fitAt(T.squad[i], sl[i]) * 2],
    dots = T.squad
      .slice(0, 11)
      .map((p, i) => {
        const top = clamp(91 - ((sl[i][0] - 0.04) / 0.7) * 80, 10, 91),
          left = clamp(sl[i][1] * 100, 10, 90),
          want = slotNP(sl[i]),
          role = sl[i][3] === 'AM' ? 'AM' : want,
          f = fitC(i),
          pos = p.np === role || p.np2 === role ? role : `${p.np}<i>→</i>${role}`;
        return `<button class="dot ${f}${sel === i ? ' sel' : ''}" data-i="${i}" style="top:${top}%;left:${left}%" aria-label="${esc(p.name)}, ${NP_NAME[p.np]} playing ${role}, rating ${showAt(p, sl[i])}"><img src="${sprURL(T, p)}" alt=""><span class="nm">${esc(p.name)}${p.inj > 0 ? ' 🩹' : ''}${insOn(p) ? INS_MARK : ''}</span><span class="ps"><b>${showAt(p, sl[i])}</b>${pos}</span></button>`;
      })
      .join(''),
    bench = T.squad
      .slice(11)
      .map(
        (p, j) =>
          `<button class="btile${sel === j + 11 ? ' sel' : ''}" data-i="${j + 11}"><img src="${sprURL(T, p)}" alt=""><span class="bt"><b>${esc(p.name)}</b><small><span class="np">${p.np}</span> OVR ${best(p)}${p.inj > 0 ? ' · 🩹' : ''}</small></span></button>`
      )
      .join(''),
    hint =
      sel === null
        ? 'Tap a player, on the pitch or the bench, then another to swap them.'
        : `<b>${esc(T.squad[sel].name)}</b> picked: tap another player to swap, or tap him again to cancel.${sel < 11 ? ' <button id="insGo" class="sm">Instructions</button>' : ''}`;
  const list = T.squad
    .map((p, i) => ({ p, i }))
    .filter(
      ({ p }) =>
        sqF === 'all' ||
        (sqF === 'GK'
          ? p.np === 'GK'
          : sqF === 'DF'
            ? ['CB', 'FB'].includes(p.np)
            : sqF === 'MF'
              ? ['DM', 'CM', 'W'].includes(p.np)
              : p.np === 'ST')
    )
    .sort((a, b) =>
      sqS === 'ovr'
        ? best(b.p) - best(a.p)
        : sqS === 'age'
          ? a.p.age - b.p.age
          : sqS === 'fit'
            ? a.p.fit - b.p.fit
            : a.i - b.i
    );
  return `<div class="phead"><h3>Line-up · ${T.tactic.form}</h3><button id="auto">Auto-pick best XI</button></div>
 <div class="sqtop"><div class="lpitch"><i class="box b1"></i><i class="box b2"></i><i class="half"></i>${dots}</div>
 <div class="bwrap"><p class="note hintl">${hint}</p><h3 class="sm">Bench</h3><div class="bench">${bench}</div>
 <p class="note">Under each name: his rating in that spot, then his natural position, with an arrow to the spot he plays when it differs. Green fits, amber is close, red is out of position. Playing away from his position costs him a little, and the rating includes that. He learns a position by playing there.</p></div></div>
 <div class="phead" style="margin-top:16px"><h3>Squad · ${T.squad.length}</h3><span class="sp"></span>
 <div class="segs">${['all', 'GK', 'DF', 'MF', 'FW'].map(f => `<button data-sqf="${f}" aria-pressed="${sqF === f}">${f === 'all' ? 'All' : f}</button>`).join('')}</div>
 <select id="sqS" aria-label="Sort by">${[
   ['ovr', 'Best first'],
   ['num', 'Line-up order'],
   ['age', 'Youngest first'],
   ['fit', 'Most tired first']
 ]
   .map(([k, n]) => `<option value="${k}"${sqS === k ? ' selected' : ''}>${n}</option>`)
   .join('')}</select></div>
 <div class="pcards">${list
   .map(({ p, i }) => {
     const nf = i < 11 ? fitAt(p, sl[i]) : 1,
       tags = [
         i < 11 ? `<span class="tg">${sl[i][2]}</span>` : '<span class="tg mute">bench</span>',
         nf === 0 ? '<span class="tg bad">off position</span>' : '',
         p.inj > 0 ? `<span class="tg bad">injured ${p.inj}d</span>` : '',
         p.ban > 0
           ? `<span class="tg bad">suspended</span>`
           : p.cban > 0 && ourTie()
             ? '<span class="tg warn">misses cup tie</span>'
             : p.yc === BAN_YELLOWS - 1
               ? '<span class="tg warn">on 2 yellows</span>'
               : '',
         unhappy(p)
           ? '<span class="tg bad">unhappy</span>'
           : p.ask
             ? '<span class="tg warn">wants games</span>'
             : '',
         p.con <= 1 && p.renew !== 'yes' && !p.lastYr ? '<span class="tg warn">contract ends</span>' : '',
         ...(p.tr || [])
           .filter(t => t.found)
           .map(
             t =>
               `<span class="tg ${TRAITS[t.id].flaw ? 'warn' : 'star'}">${TRAITS[t.id].flaw ? '⚠' : '★'} ${TRAITS[t.id].n}</span>`
           )
       ].join('');
     return `<button class="pc" data-card="${i}"><span class="por"><img src="${sprURL(T, p)}" alt=""><b class="tier ${best(p) >= 65 ? 't3' : best(p) >= 55 ? 't2' : 't1'}">${best(p)}</b><small>${p.np}</small></span><span class="pcm"><span class="pcn"><b>${pName(p)}</b> <small>#${p.num} · ${p.age}</small></span><span class="ks">${KEY_STATS[p.np].map(k => `<span>${AB[k]} <b>${p[k]}</b></span>`).join('')}</span><span class="tgs">${tags}</span><span class="fit" title="Fitness ${Math.round(p.fit)}"><i style="width:${p.fit}%;background:${fitCol(p.fit)}"></i></span></span></button>`;
   })
   .join('')}</div>`;
}
/* how strongly a drill trains a stat */
const plus = w => (w >= 1 ? '+++' : w >= 0.5 ? '++' : '+');
/* the training list's filters: a position, a sort and Extra-work-only; kept while you switch drills */
let trF = 'all',
  trS = 'pos',
  trX = false;
function renderTrain() {
  const T = US(),
    plan = trainPlan(T),
    fo = FOCI.find(f => f.id === plan.focus),
    ks = Object.keys(fo.st).sort((a, b) => fo.st[b] - fo.st[a]),
    pf = id => plan.pf.find(x => x.id === id);
  /* best learners: the highest grades he has shown in this drill's stats */
  const score = (p, k) => {
    if (p.pos === 'GK' && !GK_OUT.includes(k)) return 0;
    const s = (p.seen && p.seen[k]) || 0;
    return s >= hintAt(p, k) ? GR[p.pot[k]] : 0;
  };
  const learners = ks.length
    ? T.squad
        .flatMap(p => ks.map(k => ({ p, k, g: score(p, k) })))
        .filter(x => x.g >= 1.35)
        .sort((a, b) => b.g - a.g)
        .slice(0, 4)
    : [];
  return `<div class="phead"><h3>Squad drill</h3><span class="note" style="margin:0">Mon and Wed are training days</span></div>
 <div class="drills">${FOCI.map(
   f =>
     `<button class="drill" data-fo="${f.id}" aria-pressed="${plan.focus === f.id}"><b>${f.n}</b><span>${
       Object.entries(f.st)
         .sort((a, b) => b[1] - a[1])
         .map(([k, w]) => `${Cap(SN[k])} <em>${plus(w)}</em>`)
         .join('<br>') || 'Style familiarity <em>+++</em>'
     }</span></button>`
 ).join('')}</div>
 ${
   plan.focus === 'tac'
     ? `<div class="segs wide">${Object.entries(STYLES)
         .map(
           ([k, st]) =>
             `<button data-sty="${k}" aria-pressed="${plan.style === k}">${st.name} <small>${Math.round(T.fam[k])}</small></button>`
         )
         .join('')}</div>`
     : ''
 }
 <div class="segs wide">${INTENS.map(
   ([k, n, mul, cost]) =>
     `<button data-int="${k}" aria-pressed="${plan.int === k}">${n} <small>${mul}× · −${cost} fit${k === 'hard' ? ' · risk' : ''}</small></button>`
 ).join('')}</div>
 ${learners.length ? `<div class="res">⭐ Best learners here: ${learners.map(x => `<b>${esc(x.p.name)}</b> ${SN[x.k].toLowerCase()} ${potBadge(x.p, x.k)}`).join(' · ')}</div>` : ''}
 <div class="phead" style="margin-top:12px"><h3 class="sm">Players</h3><span class="note" style="margin:0">Extra work: ${plan.pf.length} of ${pfSlots()} used</span></div>
 <div class="mfil"><div class="segs">${['all', 'GK', 'DF', 'MF', 'FW'].map(f => `<button data-trf="${f}" aria-pressed="${trF === f}">${f === 'all' ? 'All' : f}</button>`).join('')}</div>
 <select id="trS" aria-label="Sort by">${[
   ['pos', 'By position'],
   ...(ks.length
     ? [
         ['stat', `Best ${SN[ks[0]].toLowerCase()} first`],
         ['grow', 'Quickest learners first']
       ]
     : []),
   ['age', 'Youngest first']
 ]
   .map(([k, n]) => `<option value="${k}"${trS === k ? ' selected' : ''}>${n}</option>`)
   .join('')}</select>
 <div class="segs"><button data-trx="1" aria-pressed="${trX}">Extra work</button></div></div>
 <div class="trows">${
   (() => {
     const by = !ks.length && (trS === 'stat' || trS === 'grow') ? 'pos' : trS,
       key = {
         pos: p => T.squad.indexOf(p),
         stat: p => (p.pos === 'GK' && !GK_OUT.includes(ks[0]) ? 1 : -p[ks[0]]),
         grow: p => -Math.max(...ks.map(k => score(p, k))) * 1000 - p[ks[0]] / 1000,
         age: p => p.age * 1000 + T.squad.indexOf(p)
       }[by],
       rows = T.squad
         .filter(p => (trF === 'all' || p.pos === trF) && (!trX || pf(p.id)))
         .sort((a, b) => key(a) - key(b));
     return rows.length ? rows : null;
   })()
     ?.map(p => {
       const x = pf(p.id);
       return `<div class="trow"><span class="tn"><span class="np">${p.np}</span><b>${pName(p)}</b><small>${p.age}${p.inj > 0 ? ' · 🩹' : ''}</small></span>${(ks.length
         ? ks
         : []
       )
         .slice(0, 2)
         .map(k =>
           p.pos === 'GK' && !GK_OUT.includes(k)
             ? `<span class="ts"><small>${AB[k]}</small><b>–</b></span>`
             : `<span class="ts"><small>${AB[k]}</small><b>${p[k]}</b>${potBadge(p, k)}</span>`
         )
         .join(
           ''
         )}<button class="xbtn${x ? ' on' : ''}" data-pf="${p.id}" ${!x && plan.pf.length >= pfSlots() ? 'disabled' : ''}>${x ? `+ ${Cap(SN[x.k])}` : '+ Extra'}</button></div>`;
     })
     .join('') ?? '<p class="note">Nobody fits these filters.</p>'
 }</div>
 <p class="note">How fast a player grows depends on his age, his professionalism and a hidden potential per stat. Badges: ? not seen yet, ↓ – ↑ ↑↑ early signs, a letter (D to SSS) once known.</p>`;
}
/* the extra-work sheet for one player: every stat with its value and growth badge */
function pfSheet(id) {
  const T = US(),
    p = T.squad.find(q => q.id === id),
    plan = trainPlan(T),
    x = plan.pf.find(q => q.id === id);
  if (!p) return;
  const ks = p.pos === 'GK' ? [...GK_STATS, ...GK_OUT] : PF_STATS;
  openModal(`<div class="phead"><h2>${pName(p)}</h2><button id="cardX" aria-label="Close">✕</button></div>
 <p class="note">${NP_NAME[p.np]} · age ${p.age} · extra work on one stat, on top of the squad drill. A little more tiring for him. ${plan.pf.length - (x ? 1 : 0)} of ${pfSlots() - 1} other slots in use.</p>
 <div class="pfl">${ks
   .map(
     k =>
       `<button data-pfset="${k}" data-pid="${id}" aria-pressed="${!!x && x.k === k}"><span>${Cap(SN[k])}</span><span class="bar"><i style="width:${p[k]}%"></i></span><b>${p[k]}</b>${potBadge(p, k)}</button>`
   )
   .join('')}</div>
 <button data-pfset="" data-pid="${id}"${x ? '' : ' disabled'}>No extra work</button>`);
}
function miniForm(f, on) {
  return `<svg class="mini" viewBox="0 0 105 50" preserveAspectRatio="none"><rect x="1" y="1" width="103" height="48" fill="none" stroke="rgba(255,255,255,.6)"/><line x1="52.5" y1="1" x2="52.5" y2="49" stroke="rgba(255,255,255,.6)"/>${FORM[f].map(([x, y]) => `<circle cx="${x * 1.3 * 105}" cy="${y * 44 + 3}" r="3.2" fill="${on ? '#f2a93b' : '#fff'}" stroke="#1d2a44"/>`).join('')}</svg>`;
}
function tacticsHTML(lockForm) {
  const T = US();
  return `${
    lockForm
      ? ''
      : `<h3 style="margin-top:0">Formation</h3>${G.prev && G.season === 1 ? `<p class="note">${esc(G.prev.n)} played ${G.prev.form} and ${STYLES[G.prev.style].name} before you came.</p>` : ''}<div class="forms">${Object.keys(
          FORM
        )
          .map(
            f =>
              `<button class="opt" data-f="${f}" aria-pressed="${T.tactic.form === f}"><b>${f}</b>${miniForm(f, T.tactic.form === f)}</button>`
          )
          .join('')}</div>`
  }
 <h3>Playing style</h3><div class="stys">${Object.entries(STYLES)
   .map(
     ([k, s]) =>
       `<button class="opt" data-s="${k}" aria-pressed="${T.tactic.style === k}"><b>${s.name}</b><span>${s.desc}</span><span>Familiarity ${Math.round(T.fam[k])}</span><div class="bar"><i style="width:${T.fam[k]}%"></i></div></button>`
   )
   .join('')}</div>
 <h3>Mentality</h3><div class="segs wide">${MENT.map((m, i) => `<button data-m="${i}" aria-pressed="${T.tactic.ment === i}">${m}</button>`).join('')}</div>
 ${insHTML()}
 ${setPiecesHTML()}`;
}
/* player instructions: a line-up of its own, so tapping a player here never swaps anyone */
const insOn = p => !!(p.ins && Object.keys(p.ins).length);
const INS_MARK = '<i class="insm" title="Has instructions">✎</i>';
function insHTML() {
  const T = US(),
    sl = FORM[T.tactic.form],
    xi = T.squad.slice(0, 11);
  if (insSel != null && !xi[insSel]) insSel = null;
  const dots = xi
    .map((p, i) => {
      const top = clamp(91 - ((sl[i][0] - 0.04) / 0.7) * 80, 10, 91),
        left = clamp(sl[i][1] * 100, 10, 90);
      return `<button class="dot ok${insSel === i ? ' sel' : ''}" data-ins="${i}" style="top:${top}%;left:${left}%" aria-label="Instructions for ${esc(p.name)}"><img src="${sprURL(T, p)}" alt=""><span class="nm">${esc(p.name)}${insOn(p) ? INS_MARK : ''}</span></button>`;
    })
    .join('');
  let ed = '<p class="note">Tap a player to ask him to do more or less of something.</p>';
  const p = insSel != null ? xi[insSel] : null;
  if (p && p.pos === 'GK')
    ed = `<p class="note"><b>${pName(p)}</b> is the keeper. He plays his own game.</p>`;
  else if (p) {
    const s = sl[insSel],
      ins = p.ins || {},
      n = Object.keys(ins).length,
      fol = insFollow(p, 'none', 1),
      rows = Object.entries(INS)
        .filter(([k]) => insFits(k, s) || ins[k])
        .map(([k, d]) => {
          const v = ins[k] || 0,
            off = !insFits(k, s),
            full = n >= INS_MAX && !v;
          return `<div class="insr${off ? ' off' : ''}"><span>${d.n}${off ? ' <small>not in this position</small>' : ''}</span><div class="segs">${[
            [-1, d.less],
            [0, 'As he likes'],
            [1, d.more]
          ]
            .map(
              ([x, l]) =>
                `<button data-insk="${k}" data-insv="${x}" aria-pressed="${v === x}"${full && x ? ' disabled' : ''}>${l}</button>`
            )
            .join('')}</div></div>`;
        })
        .join('');
    ed = `<div class="insh"><b>${pName(p)}</b> <small>${s[3] || s[2]} · ${n} of ${INS_MAX}</small></div>
 <p class="note" style="margin:2px 0 8px">${fol >= 0.8 ? 'He does what he is told.' : fol >= 0.55 ? 'He will mostly stick to it.' : "He has his own ideas. Don't count on it."}${n >= INS_MAX ? ' Two is plenty. Set one back to "As he likes" to change it.' : ''}</p>${rows}`;
  }
  return `<h3>Player instructions</h3><div class="insw"><div class="lpitch sm"><i class="box b1"></i><i class="box b2"></i><i class="half"></i>${dots}</div><div class="ined" id="insEd">${ed}</div></div>`;
}
/* who takes the dead balls. Unset, or not on the pitch: the best man available picks it up */
const SP_ROLES = [
  ['pen', 'Penalties'],
  ['fk', 'Free kicks in shooting range'],
  ['cross', 'Free kicks out wide'],
  ['corner', 'Corners']
];
const CRN_MODES = [
  ['auto', 'Taker decides'],
  ['near', 'Near post'],
  ['far', 'Far post'],
  ['short', 'Short corner']
];
const FK_MODES = [
  ['auto', 'Taker decides'],
  ['shoot', 'Shoot'],
  ['cross', 'Cross it in']
];
function setPiecesHTML() {
  const T = US(),
    sp = (T.sp = T.sp || {}),
    sel = k =>
      `<select data-sp="${k}" aria-label="${SP_ROLES.find(r => r[0] === k)[1]} taker"><option value="">Auto (best on the pitch)</option>${T.squad
        .filter(p => p.pos !== 'GK')
        .map(
          (p, i) =>
            `<option value="${p.id}"${sp[k] === p.id ? ' selected' : ''}>${pName(p)} · ${p.np} · SHO ${p.sho} PAS ${p.pas}${T.squad.indexOf(p) > 10 ? ' (bench)' : ''}</option>`
        )
        .join('')}</select>`;
  return `<h3>Set pieces</h3><div class="spk">${SP_ROLES.map(([k, n]) => `<label><span>${n}</span>${sel(k)}</label>`).join('')}</div>
 <div class="rowl" style="margin-top:10px"><span>Free kick in shooting range</span></div><div class="segs wide">${FK_MODES.map(([k, n]) => `<button data-fkm="${k}" aria-pressed="${(sp.fkMode || 'auto') === k}">${n}</button>`).join('')}</div>
 <div class="rowl" style="margin-top:10px"><span>Corner routine</span></div><div class="segs wide">${CRN_MODES.map(([k, n]) => `<button data-crn="${k}" aria-pressed="${(sp.crn || 'auto') === k}">${n}</button>`).join('')}</div>`;
}
/* our top scorers and top assisters this season */
function ourPoints() {
  const sq = US().squad,
    top = (k, n) =>
      sq
        .filter(p => p[k] > 0)
        .sort((a, b) => b[k] - a[k] || b.goals + (b.ast || 0) - a.goals - (a.ast || 0))
        .slice(0, 5)
        .map(p => `<div class="rowl"><span>${pName(p)}</span><span><b>${p[k]}</b> ${n}</span></div>`)
        .join('') || '<p class="note" style="margin:0">None yet.</p>';
  return `<div class="pts2"><div><h3>Our scorers</h3>${top('goals', 'goals')}</div><div><h3>Our assists</h3>${top('ast', 'assists')}</div></div>`;
}
function renderLeague() {
  const rows = table(),
    ch = champOf(),
    rv = rivalOf();
  return `<div class="scroll"><table><thead><tr><th>#</th><th>Club</th><th></th><th>P</th><th>W</th><th>D</th><th>L</th><th>GF</th><th>GA</th><th>GD</th><th>Pts</th></tr></thead><tbody>
 ${rows
   .map((x, k) => {
     const r = x.t.row;
     return `<tr class="${x.i === 0 ? 'me' : ''}"><td>${k + 1}</td><td>${x.i ? `<button class="lnk" data-clb="${x.i}">${badgeH(x.t, 'badge sm')}${esc(x.t.name)}</button>` : `${badgeH(x.t, 'badge sm')}${esc(x.t.name)}`}</td><td>${x.t === ch ? '<span class="lgt">CHAMPIONS</span>' : x.t === rv ? '<span class="lgt">RIVALS</span>' : ''}</td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.gf}</td><td>${r.ga}</td><td>${r.gf - r.ga > 0 ? '+' : ''}${r.gf - r.ga}</td><td><b>${r.pts}</b></td></tr>`;
   })
   .join('')}</tbody></table></div>
 <p class="note">Tap a club to see its squad.</p>
 ${ourPoints()}
 ${G.last ? `<h3>Week ${G.last.week} results</h3>${resultsList(G.last.res)}` : '<p class="note" style="margin-top:12px">No matches played yet this season.</p>'}
 ${G.history.length ? `<h3>Past seasons</h3>${G.history.map(h => `<div class="rowl"><span>Season ${h.s}</span><span>${h.pos}${['th', 'st', 'nd', 'rd'][h.pos] || 'th'} · ${h.pts} pts</span></div>`).join('')}` : ''}`;
}
const resultsList = res =>
  res
    .map(
      ([h, a, gh, ga]) =>
        `<div class="rowl" style="color:var(--ink);${h === 0 || a === 0 ? 'font-weight:800' : ''}"><span style="flex:1">${esc(G.teams[h].name)}</span><span>${gh} – ${ga}</span><span style="flex:1;text-align:right">${esc(G.teams[a].name)}</span></div>`
    )
    .join('');
const wide = () => typeof matchMedia === 'function' && matchMedia('(min-width: 900px)').matches;
function renderPanel() {
  if (tab === 'today' && wide()) tab = 'squad';
  $('#hub').dataset.tab = tab;
  document
    .querySelectorAll('#tabs button')
    .forEach(b => b.setAttribute('aria-selected', b.dataset.t === tab));
  $('#panel').innerHTML =
    tab === 'squad'
      ? renderSquad()
      : tab === 'train'
        ? renderTrain()
        : tab === 'tactics'
          ? tacticsHTML(false)
          : tab === 'club'
            ? renderClub()
            : '';
  renderAttn();
}
function goTo(t) {
  const [a, b] = t.split(':');
  tab = a;
  if (b) clubSub = b;
  sel = null;
  renderPanel();
  if (!wide() || a !== 'today') window.scrollTo({ top: 0 });
}
function renderHub() {
  clubInit();
  cupReady();
  renderTop();
  renderNext();
  renderPanel();
  drawPrev();
}
function tacticClick(e) {
  const b = e.target.closest('button');
  if (!b) return false;
  const T = US();
  if (b.dataset.f) {
    T.tactic.form = b.dataset.f;
    return true;
  }
  if (b.dataset.s) {
    T.tactic.style = b.dataset.s;
    return true;
  }
  if (b.dataset.m) {
    T.tactic.ment = +b.dataset.m;
    return true;
  }
  if (b.dataset.crn) {
    (T.sp = T.sp || {}).crn = b.dataset.crn;
    return true;
  }
  if (b.dataset.fkm) {
    (T.sp = T.sp || {}).fkMode = b.dataset.fkm;
    return true;
  }
  if (b.dataset.ins != null) {
    insSel = insSel === +b.dataset.ins ? null : +b.dataset.ins;
    return true;
  }
  if (b.dataset.insk && insSel != null) {
    const p = T.squad[insSel],
      v = +b.dataset.insv;
    p.ins = p.ins || {};
    if (v) p.ins[b.dataset.insk] = v;
    else delete p.ins[b.dataset.insk];
    if (!Object.keys(p.ins).length) delete p.ins;
    return true;
  }
  return false;
}
/* set-piece taker dropdowns */
document.addEventListener('change', e => {
  const s = e.target.closest && e.target.closest('select[data-sp]');
  if (!s) return;
  const T = US();
  (T.sp = T.sp || {})[s.dataset.sp] = s.value || null;
  save();
});
$('#tabs').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  goTo(b.dataset.t);
});
$('#attn').addEventListener('click', e => {
  if (pointerClick(e)) return;
  const b = e.target.closest('[data-go]');
  if (b) goTo(b.dataset.go);
});
if (typeof addEventListener === 'function')
  addEventListener('resize', () => {
    if (tab === 'today' && wide()) renderPanel();
  });
$('#panel').addEventListener('click', e => {
  /* a club's name opens its page (48-clubs.js) */
  if (e.target.closest('[data-clb]')) return;
  const tf = e.target.closest('[data-trf],[data-trx]');
  if (tf) {
    if (tf.dataset.trf) trF = tf.dataset.trf;
    else trX = !trX;
    renderPanel();
    return;
  }
  if (e.target.closest('[data-o="edit"]')) {
    openOnb('edit');
    return;
  }
  const T = US();
  const gb = e.target.closest('[data-goty]');
  if (gb) {
    gotyPlay(+gb.dataset.goty, gb.dataset.back);
    return;
  }
  if (tab === 'club') {
    const cs = e.target.closest('[data-cs]');
    if (cs) {
      clubSub = cs.dataset.cs;
      renderPanel();
      return;
    }
    if (clubSub === 'mkt' && transfersClick(e)) return;
    clubClick(e);
    return;
  }
  if (tab === 'squad') {
    const f = e.target.closest('[data-sqf]');
    if (f) {
      sqF = f.dataset.sqf;
      renderPanel();
      return;
    }
    const ib = e.target.closest('[data-card]');
    if (ib) {
      openCard(T.squad[+ib.dataset.card]);
      return;
    }
    const tr = e.target.closest('[data-i]');
    /* instructions end the swap in progress, so the next tap can't swap him by accident */
    if (e.target.closest('#insGo') && sel !== null) {
      insSel = sel;
      sel = null;
      tab = 'tactics';
      renderHub();
      const ed = $('#insEd');
      if (ed) ed.closest('.insw').scrollIntoView({ block: 'center' });
      return;
    }
    if (e.target.closest('#auto')) {
      autoPick(T);
      sel = null;
      save();
      renderHub();
      return;
    }
    if (tr) {
      const i = +tr.dataset.i;
      if (sel === null) sel = i;
      else {
        if (sel !== i) {
          [T.squad[sel], T.squad[i]] = [T.squad[i], T.squad[sel]];
          save();
        }
        sel = null;
      }
      renderHub();
    }
    return;
  }
  if (tab === 'train') {
    const b = e.target.closest('button'),
      plan = trainPlan(US());
    if (!b) return;
    if (b.dataset.pf) {
      pfSheet(b.dataset.pf);
      return;
    }
    if (b.dataset.fo) plan.focus = b.dataset.fo;
    else if (b.dataset.int) plan.int = b.dataset.int;
    else if (b.dataset.sty) plan.style = b.dataset.sty;
    else return;
    save();
    renderHub();
    return;
  }
  if (tab === 'tactics' && tacticClick(e)) {
    save();
    renderHub();
  }
});
$('#panel').addEventListener('change', e => {
  if (e.target.id === 'mkS') {
    mktS = e.target.value;
    renderPanel();
    return;
  }
  if (e.target.id === 'trS') {
    trS = e.target.value;
    renderPanel();
    return;
  }
  if (e.target.id === 'sqS') {
    sqS = e.target.value;
    renderPanel();
  }
});
/* the extra-work sheet */
$('#mcard').addEventListener('click', e => {
  const b = e.target.closest('[data-pfset]');
  if (!b) return;
  const plan = trainPlan(US()),
    id = b.dataset.pid,
    k = b.dataset.pfset;
  plan.pf = plan.pf.filter(x => x.id !== id);
  if (k && plan.pf.length < pfSlots()) plan.pf.push({ id, k });
  save();
  closeModal();
  renderHub();
});
$('#next').addEventListener('click', e => {
  /* a player chip in the training report opens his card */
  const rc = e.target.closest('[data-pid]');
  if (rc) {
    const p = US().squad.find(q => String(q.id) === rc.dataset.pid);
    if (p) openCard(p);
    return;
  }
  if (G.youth && !G.youth.done && youthClick(e)) return;
  if (e.target.closest('#kick')) startMatch();
  if (e.target.closest('#kickF')) startMatch(frTeam(G.fr));
  if (e.target.closest('#kickC')) startCup();
  const go = e.target.closest('[data-go]');
  if (go) goTo(go.dataset.go);
  if (e.target.closest('#kickP')) startMatch(preOpp());
  if (e.target.closest('#preSkip')) {
    preOver(false);
    renderHub();
  }
  if (e.target.closest('#frYes') || e.target.closest('#frNo')) {
    G.fr.state = e.target.closest('#frYes') ? 'yes' : 'no';
    save();
    renderHub();
  }
  if (e.target.closest('#frSkip')) {
    G.fr.state = 'no';
    dayAction('rest');
  }
  if (e.target.closest('#dTrain')) dayAction('train');
  if (e.target.closest('#dRest')) dayAction('rest');
  if (e.target.closest('#newSeason')) newSeason();
});
