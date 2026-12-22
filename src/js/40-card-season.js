/* ---------- player card ---------- */
function openCard(p) {
  persona(p);
  const T = US(),
    hl = p.hl || {};
  const KEY = {
    Reflexes: 'ref',
    Reach: 'rch',
    Handling: 'hnd',
    Distribution: 'dis',
    Pace: 'pac',
    Shooting: 'sho',
    Passing: 'pas',
    Tackling: 'tac',
    Dribbling: 'drb',
    Strength: 'str',
    Stamina: 'sta'
  };
  /* potential: known grade, a hint after some training, or a question mark */
  const potOf = k =>
    p.pk[k]
      ? `<em class="pot g${p.pot[k]}" title="Growth potential">${p.pot[k]}</em>`
      : (p.seen[k] || 0) >= hintAt(p, k)
        ? `<em class="pot" title="${gradeHint(p.pot[k])}">${GR[p.pot[k]] >= 1.8 ? '↑↑' : p.pot[k] === 'A' ? '↑' : p.pot[k] === 'B' ? '–' : '↓'}</em>`
        : `<em class="pot" title="Train this stat to find out how fast he grows">?</em>`;
  const bar = (l, v) =>
    `<div class="cstat"><span>${l}</span><div class="bar"><i style="width:${v}%"></i></div><b>${v}</b>${potOf(KEY[l])}</div>`;
  const st =
    p.pos === 'GK'
      ? [
          ['Reflexes', p.ref],
          ['Reach', p.rch],
          ['Handling', p.hnd],
          ['Distribution', p.dis],
          ['Pace', p.pac],
          ['Strength', p.str],
          ['Stamina', p.sta]
        ]
      : [
          ['Pace', p.pac],
          ['Shooting', p.sho],
          ['Passing', p.pas],
          ['Tackling', p.tac],
          ['Dribbling', p.drb],
          ['Technique', p.tec],
          ['Strength', p.str],
          ['Stamina', p.sta]
        ];
  const found = (p.tr || []).filter(t => t.found),
    form = p.form || 0,
    fm =
      form > 0.35
        ? ['In great form', '▲▲']
        : form > 0.1
          ? ['In good form', '▲']
          : form < -0.35
            ? ['Out of sorts', '▼▼']
            : form < -0.1
              ? ['Struggling a bit', '▼']
              : ['Steady form', '–'];
  const cn = (CELE.find(c => c[0] === p.cele) || CELE[0])[1];
  openModal(`<div class="pcard"><canvas id="cardSpr" width="84" height="126" aria-label="${esc(p.name)}"></canvas><div>
  <div class="rowl"><span>#${p.num} · ${NP_NAME[p.np] || p.pos}${p.np2 ? `, also ${NP_NAME[p.np2].toLowerCase()}` : ''} · age ${p.age}${p.nat ? ' · ' + (NATIONS.find(n => n.c === p.nat) || {}).n : ''} · ${FOOT_NAME[p.ft] || ''}${p.tall ? ' · tall' : ''}${T === US() && captainOf(T.squad.slice(0, 11)) === p ? ' · captain' : ''}</span><span>Ovr ${best(p)}</span></div>
  <h2 style="margin:2px 0 6px">${esc(p.first)} ${esc(p.name)}</h2>${p.lastYr ? '<p class="note" style="margin:0 0 6px">This is his last season. He retires in the summer.</p>' : ''}${p.ask ? `<p class="note" style="margin:0 0 6px">${askNote(p)}</p>` : ''}${p.note ? `<p class="note" style="margin:0 0 6px">${esc(p.note)}</p>` : ''}${lrnTxt(p) ? `<p class="note" style="margin:0 0 6px">${lrnTxt(p)}</p>` : ''}${typeKnown(p) && p.story ? `<p class="note" style="margin:0 0 6px">${esc(p.story)}</p>` : ''}
  <div class="tags">${descr(p)
    .map(([, l, t]) => `<span class="tag" title="${esc(t)}">${l}</span>`)
    .join('')}</div>
  <div class="note" style="margin:6px 0 0">${fm[1]} ${fm[0]} · fitness ${Math.round(p.fit)}${p.inj > 0 ? ` · 🩹 injured, ${p.inj} more days` : ''}${p.ban > 0 ? ` · 🟥 suspended for the next ${p.ban > 1 ? `${p.ban} league matches` : 'league match'}` : ''}${p.yc > 0 ? ` · 🟨 ${p.yc} booking${p.yc > 1 ? 's' : ''} (${BAN_YELLOWS} is a ban)` : ''}</div></div></div>
  ${st.map(([l, v]) => bar(l, v)).join('')}
  <h3>Traits</h3>${
    found.length
      ? found
          .map(t => {
            const d = TRAITS[t.id];
            return `<div class="res ${d.flaw ? 'flaw' : ''}"><b>${d.flaw ? '⚠ ' : '★ '}${d.n}</b> · ${d.d}<br><small>Discovered week ${t.found.wk}${t.found.s > 1 ? `, season ${t.found.s}` : ''} vs ${esc(t.found.vs)}, after ${d.how}.</small></div>`;
          })
          .join('')
      : ''
  }
  <p class="note">${found.length ? 'There may be more to him. ' : 'Nothing discovered yet. '}Watch him play to find out what makes him tick.</p>
  <h3>Off the pitch</h3><p class="note" style="margin-top:0">${p.goals ? `Celebrates with a ${cn}. ` : "Hasn't scored for us yet, so nobody knows how he celebrates. "}${p.sup ? `He ${p.sup}.` : ''}</p>
  ${p.mins ? `<p class="note" style="margin-top:0">${p.mins} minutes played this season.</p>` : ''}<h3>Career</h3><div class="hlg"><div><b>${p.apps}</b><span>Games</span></div><div><b>${p.goals}</b><span>Goals</span></div><div><b>${p.ast || 0}</b><span>Assists</span></div>${p.pos === 'GK' ? `<div><b>${hl.tip || 0}</b><span>Fingertip saves</span></div>` : `<div><b>${hl.bang || 0}</b><span>Bangers</span></div><div><b>${hl.head || 0}</b><span>Headers</span></div><div><b>${hl.magic || 0}</b><span>Moments of magic</span></div>`}</div>${p.best ? `<p class="note">⚽ Best goal: ${esc(p.best.desc)} v ${esc(p.best.opp)} (season ${p.best.se}, week ${p.best.wk}).</p>` : ''}
  <button class="go" id="cardX" style="margin-top:14px">Close</button>`);
  const cv = $('#cardSpr'),
    c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.drawImage(sprite(p, kitOf(T, null), 'i'), 0, 0, 84, 126);
}
const closeModal = () => $('#modal').classList.remove('on');
$('#mcard').addEventListener('click', e => {
  if (e.target.closest('#sumX')) {
    closeModal();
    return;
  }
  if (e.target.closest('#cardX')) {
    closeModal();
    return;
  }
  if (e.target.closest('#htGo')) {
    closeModal();
    M.state = 'play';
    M.teams[0].tactic = { ...US().tactic };
    $('#mStyle').textContent = styleChip();
    kickoff(1);
    lastTs = performance.now();
    return;
  }
  /* substitutions panel */
  const son = e.target.closest('[data-son]');
  if (son) {
    subSel = M.ms[+son.dataset.son];
    $('#mcard').innerHTML = subsHTML();
    return;
  }
  const sin = e.target.closest('[data-sin]');
  if (sin && subSel) {
    const p = benchOf(0).find(q => q.id === sin.dataset.sin);
    if (p) makeSub(subSel, p);
    subSel = null;
    $('#mcard').innerHTML = subsHTML();
    hud(true);
    return;
  }
  if (e.target.closest('#subX')) {
    if (M.state === 'ht') htModal();
    else {
      closeModal();
      M.paused = false;
      lastTs = performance.now();
      shoutUI();
    }
    return;
  }
  if (e.target.closest('#htSubs')) {
    subSel = null;
    $('#mcard').innerHTML = subsHTML();
    return;
  }
  const gl = e.target.closest('.gl');
  if (gl && gl.dataset.goty != null) {
    gotyPlay(+gl.dataset.goty, gl.dataset.back);
    return;
  }
  if (gl) {
    postReplay(+gl.dataset.g);
    return;
  }
  if (e.target.closest('#ftGo')) {
    closeModal();
    M = null;
    $('#match').style.display = 'none';
    $('#hub').style.display = 'block';
    if (G.week >= WEEKS) seasonEnd();
    renderHub();
    return;
  }
  if (e.target.closest('#nsGo')) {
    closeModal();
    newSeason();
    return;
  }
  if (e.target.closest('#rsYes')) {
    closeModal();
    openOnb();
    return;
  }
  if (e.target.closest('#nsRev')) {
    closeModal();
    goTo('club:con');
    return;
  }
  if (e.target.closest('#rsNo')) {
    closeModal();
    return;
  }
  if ($('#htT') && tacticClick(e)) {
    save();
    $('#htT').innerHTML = tacticsHTML(true);
  }
});
function seasonEnd() {
  const pos = table().findIndex(x => x.i === 0) + 1,
    r = US().row;
  if (!G.history.find(h => h.s === G.season)) G.history.push({ s: G.season, pos, pts: r.pts });
  G.champ = table()[0].i;
  save();
  const leaving = US().squad.filter(p => p.con <= 1 && p.renew !== 'yes' && !p.lastYr);
  openModal(`<div class="big">${pos === 1 ? '🏆' : pos + (['th', 'st', 'nd', 'rd'][pos] || 'th')}</div><h2 style="text-align:center">${pos === 1 ? 'Champions!' : pos <= 3 ? 'A fine season' : 'Season over'}</h2>
 <p style="text-align:center">${esc(US().name)} finished ${pos}${['th', 'st', 'nd', 'rd'][pos] || 'th'} with ${r.pts} points (${r.w}W ${r.d}D ${r.l}L).</p>${clubSeasonEnd(pos)}${gotyHTML(5, 'season')}${leaving.length ? `<div class="res bad">📝 Contracts not renewed: <b>${leaving.map(p => esc(p.name)).join(', ')}</b> will leave when the new season starts.</div><button id="nsRev">Review contracts first</button>` : ''}<button class="go" id="nsGo">Start season ${G.season + 1}</button>`);
}
function newSeason() {
  G.season++;
  gotyNewSeason(G.season - 1);
  G.week = 0;
  G.last = null;
  G.day = 0;
  G.dayLog = [];
  table().forEach((x, k) => (x.t.lp = k + 1));
  G.fix = roundRobin(8);
  ageSquads();
  G.teams.forEach(t => {
    t.row = blankRow();
    t.rs = [];
    t.squad.forEach(p => {
      p.goals = 0;
      p.ast = 0;
      p.fit = 100;
      p.inj = 0;
    });
  });
  namesInUse();
  const mgr = managersSummer(),
    news = leagueSummer();
  news.mgr = mgr;
  extSummer();
  clubNewSeason();
  marketReleased();
  save();
  renderHub();
  openModal(summerHTML(news));
}
const styleChip = () =>
  `${M.teams[0].tactic.form} · ${STYLES[M.teams[0].tactic.style].name} · ${MENT[M.teams[0].tactic.ment]}`;
