/* ---------- the game plan: three dials for the team and at most three jobs for single players ----------
   Set before kick-off (G.plan) or during the match (M.plan). It counts for one match: the club's own
   tactics and line-up are never touched. With everything on normal the match plays out as if it weren't there. */
const GP_JOBS = 3;
const GP_DIALS = [
  {
    k: 'line',
    n: 'Line',
    o: [
      [-1, 'Drop back', 'No room behind us. Their midfield gets more space.'],
      [0, 'Normal', ''],
      [1, 'Push up', 'We win it higher up. A quick striker can get in behind.']
    ]
  },
  {
    k: 'press',
    n: 'Pressing',
    o: [
      [-1, 'Sit off', 'Saves our legs. They get time on the ball.'],
      [0, 'Normal', ''],
      [1, 'Press high', 'They get no time on the ball. Our lads tire sooner.']
    ]
  },
  {
    k: 'ment',
    n: 'Mentality',
    o: [
      [0, 'Defensive', 'Hard to break down. Few men forward.'],
      [1, 'Balanced', ''],
      [2, 'Attacking', 'More men forward. More room for their counter.']
    ]
  }
];
/* what can be asked of a man, by the instruction it uses (33y-instructions.js) */
const GP_ASK = {
  st: [
    [1, 'Run in behind', 'Stretches their back line. He sees less of the ball.'],
    [-1, 'Drop deep', 'Helps us build up. Nobody stays up front.']
  ],
  wing: [
    [-1, 'Stay wide and cross', 'Pulls them apart. Fewer shots from him.'],
    [1, 'Cut inside', 'More shots from him. Less width.']
  ],
  pas: [
    [1, 'Look for the killer ball', 'More chances. More passes lost.'],
    [-1, 'Keep it simple', 'We keep the ball. Fewer surprises.']
  ],
  cb: [
    [-1, 'Hold the line', 'No gaps behind. His man gets time to turn.'],
    [1, 'Step out to his man', 'Wins it early. Leaves a hole if he misses.']
  ],
  fb: [
    [1, 'Overlap', 'An extra man out wide. Room behind him.'],
    [-1, 'Stay back', 'Safe at the back. Less help for the winger.']
  ]
};
const gpAskKey = sl => ['st', 'wing', 'fb', 'cb'].find(k => insFits(k, sl)) || 'pas';
const GP_ON = {
  mark: ['Man-mark him', 'One of ours follows him everywhere and leaves his own spot.'],
  double: ['Double up on him', 'A midfielder drops in to help. One man fewer going forward.']
};
const gpJobName = j => ((GP_ASK[j.k] || []).find(a => a[0] === j.v) || [])[1] || '';
/* what the screen has open: the tab, the player tapped, the dial touched last */
const GPV = { tab: 'plan', view: 'us', sel: null, last: null, opp: null };
let ASST = true;
try {
  ASST = localStorage.getItem('littlepitch.asst') !== 'off';
} catch (e) {}

const gpBlank = () => ({ line: 0, press: 0, ment: null, jobs: [] });
const gpNow = () => (M ? M.plan : G.plan || (G.plan = gpBlank()));
const gpMent = P => P.ment ?? US().tactic.ment;
const gpSet = P =>
  !!P && (P.line || P.press || P.jobs.length || (P.ment != null && P.ment !== US().tactic.ment));

/* ----- in the match ----- */
function planStart() {
  const P = { ...gpBlank(), ...(G.plan || {}) },
    xi = new Set(
      US()
        .squad.slice(0, 11)
        .map(p => p.id)
    );
  const their = new Set(M.oppT.squad.slice(0, 11).map(p => p.id));
  P.jobs = P.jobs.filter(j => xi.has(j.id) && (!j.on || their.has(j.on)));
  M.plan = { ...P, ment: gpMent(P), jobs: P.jobs.map(j => ({ ...j, at: 0 })) };
  if (gpSet(P)) G.planLast = { ...P, jobs: P.jobs.filter(j => !j.on).map(({ id, k, v }) => ({ id, k, v })) };
  G.plan = null;
  M.wait = [];
  M.side = [];
  M.chances = {};
  Object.assign(GPV, { tab: 'plan', view: 'us', sel: null, last: null });
  planApply();
}
function planApply() {
  const { line, press, ment } = M.plan;
  Object.assign(M.teams[0].tactic, { line, press, ment });
}
function planDial(k, v) {
  gpNow()[k] = v;
  GPV.last = k;
  if (M) planApply();
  else save();
}
/* a job reaches him in a few seconds, sooner if he has his eyes open */
function gpFree(j) {
  const P = gpNow();
  if (!P.jobs.includes(j)) return;
  P.jobs.splice(P.jobs.indexOf(j), 1);
  if (M) for (const m of M.ms) if (m.ti === 0 && m.p.id === j.id) m.ins = m.man = m.dbl = null;
}
/* a job on one of theirs. The same choice again takes it back */
function planOn(id, k, on) {
  const P = gpNow(),
    old = P.jobs.find(j => j.on === on),
    same = old && old.k === k && old.id === id;
  if (old) gpFree(old);
  const his = P.jobs.find(j => j.id === id);
  if (his && !same) gpFree(his);
  if (!same && P.jobs.length < GP_JOBS) P.jobs.push({ id, k, on, at: null });
  if (!M) save();
}
function planJob(id, k, v) {
  const P = gpNow(),
    old = P.jobs.find(j => j.id === id);
  if (old) gpFree(old);
  if (!(old && old.k === k && old.v === v) && k && P.jobs.length < GP_JOBS)
    P.jobs.push({ id, k, v, at: null });
  if (!M) save();
}
function planTick() {
  for (const j of M.plan.jobs) {
    if (j.set) continue;
    const m = M.ms.find(q => q.ti === 0 && q.p.id === j.id);
    if (!m) continue;
    if (j.at == null) j.at = M.t + 2 + 4 * (1 - m.p.aw);
    if (M.t < j.at) continue;
    j.set = true;
    if (!j.on) {
      m.ins = { ...(m.p.ins || {}), [j.k]: j.v };
      continue;
    }
    const q = M.ms.find(x => x.ti === 1 && x.p.id === j.on);
    if (!q) continue;
    giveOrder(m, q, j.k);
    if (j.k === 'mark') say(`${m.p.name} is sticking close to ${q.p.name}.`, false, true);
  }
  tipTick();
}
/* a man who goes off takes his job with him; if he was the one being marked, our man is free again */
function planSubbed(p) {
  if (M.plan) M.plan.jobs = M.plan.jobs.filter(j => j.id !== p.id && j.on !== p.id);
  if (GPV.sel === p.id) GPV.sel = null;
}

/* ----- the assistant: speaks up now and then, never decides anything ----- */
const TIP_MAX = 2,
  TIP_GAP = 10,
  TIP_SHOW = 22000;
listeners.push((type, d) => {
  if (type === 'shot' && M && M.chances && d.m.ti === 1 && !d.m.pen && d.D < 20)
    M.chances[d.m.p.id] = (M.chances[d.m.p.id] || 0) + 1;
});
function tip(id, t, b, hurt) {
  M.tips = M.tips || { n: 0, at: -99, seen: {} };
  M.tips.seen[id] = true;
  if (!hurt) {
    M.tips.n++;
    M.tips.at = M.t * MPS;
  }
  M.tip = { t, b, hurt, until: performance.now() + TIP_SHOW };
}
/* a choice made: say what happens now, with a way back for a moment */
function tipDone(t, undo) {
  M.tip = {
    t,
    b: undo ? [['Undo', () => (undo(), (M.tip = null))]] : [],
    done: true,
    until: performance.now() + 7000
  };
}
function tipSub(m, p) {
  return () => {
    if (!M.ms.includes(m) || !askSub(m, p)) return tipDone('Too late for that one.');
    const w = M.wait[M.wait.length - 1];
    tipDone(`${p.name} is getting ready. He comes on at the next stoppage.`, () => {
      if (M.wait.includes(w)) dropSub(w);
    });
  };
}
function tipDials(o, t) {
  return () => {
    const was = Object.fromEntries(Object.keys(o).map(k => [k, M.plan[k]]));
    for (const k in o) planDial(k, o[k]);
    tipDone(t, () => {
      for (const k in was) planDial(k, was[k]);
    });
  };
}
const tipLeave = l => [l, () => (M.tip = null)];
function tipTick() {
  if (M.skip || M.so || !ASST || (M.tipT && M.t < M.tipT)) return;
  M.tipT = M.t + 0.5;
  const S = M.tips || { n: 0, at: -99, seen: {} },
    P = M.plan,
    mn = M.t * MPS,
    us = M.ms.filter(m => m.ti === 0 && !m.gk && !waiting(0).some(w => w.m === m)),
    can = subsLeft(0) > 0;
  const hurt = us.find(m => m.inj && M.t > m.injAt + 2.5 && !S.seen['inj' + m.p.id]);
  if (hurt) {
    const p = can && subFor(hurt);
    tip(
      'inj' + hurt.p.id,
      `<b>${esc(hurt.p.name)} is hurt.</b> He can barely run, and the longer he stays on, the longer he'll be out.${p ? '' : ' We have nobody left to bring on.'}`,
      p ? [[`Bring on ${p.name}`, tipSub(hurt, p)], tipLeave('Let him play on')] : [tipLeave('All right')],
      true
    );
    return;
  }
  if (M.tip || S.n >= TIP_MAX || mn < S.at + TIP_GAP || mn < 12) return;
  const diff = M.score[0] - M.score[1],
    left = Math.max(1, Math.round(90 - mn));
  const dm = M.ms.find(m => m.ti === 1 && (M.chances[m.p.id] || 0) >= 2 && !S.seen['dng' + m.p.id]);
  const free = dm && P.jobs.length < GP_JOBS && !P.jobs.some(j => j.on === dm.p.id),
    mk =
      free &&
      markersFor(
        us.filter(m => !m.inj && !P.jobs.some(j => j.id === m.p.id)),
        dm
      )[0];
  if (dm && (P.line > -1 || mk)) {
    tip(
      'dng' + dm.p.id,
      `<b>${esc(dm.p.name)} gets too much room near our goal.</b> That's two good chances already.`,
      [
        ...(mk
          ? [
              [
                'Mark him',
                () => {
                  planOn(mk.p.id, 'mark', dm.p.id);
                  const j = M.plan.jobs.find(x => x.on === dm.p.id);
                  tipDone(
                    `${esc(mk.p.name)} follows him everywhere now. Watch the gap he leaves.`,
                    () => j && gpFree(j)
                  );
                }
              ]
            ]
          : []),
        ...(P.line > -1
          ? [
              [
                'Drop back',
                tipDials({ line: -1 }, 'The back line drops off. Their midfield will see more of the ball.')
              ]
            ]
          : []),
        tipLeave('Leave it')
      ]
    );
    return;
  }
  if (mn > 72 && mn < 88 && diff < 0 && diff > -3 && P.ment < 2 && !S.seen.chase) {
    tip('chase', `<b>We're behind with ${left} minutes left.</b> Shall we send more men forward?`, [
      ['Go for it', tipDials({ ment: 2 }, "We're going for it. Watch their counter.")],
      tipLeave('Stay as we are')
    ]);
    return;
  }
  if (mn > 78 && mn < 89 && diff === 1 && P.ment > 0 && !S.seen.hold) {
    tip('hold', `<b>One goal up, ${left} minutes to go.</b> Shall we protect it?`, [
      ['Sit deeper', tipDials({ ment: 0, line: -1 }, 'Everyone back behind the ball.')],
      tipLeave('Carry on')
    ]);
    return;
  }
  if (mn > 58 && mn < 85 && can && !S.seen.tired) {
    const m = us.filter(q => q.fit < 45).sort((a, c) => a.fit - c.fit)[0],
      p = m && subFor(m);
    if (p)
      tip('tired', `<b>${esc(m.p.name)} has no legs left.</b> He's walking back every time we lose it.`, [
        [`Bring on ${p.name}`, tipSub(m, p)],
        tipLeave('Leave him on')
      ]);
  }
}
function tipUI() {
  const side = $('#tipSide'),
    /* on a wide screen he speaks from above the plan, on a phone from under the button */
    el = side && side.offsetParent !== null ? side : $('#tip');
  if (!el) return;
  const T = M && M.tip;
  if (T && (performance.now() > T.until || M.skip || M.state !== 'play')) M.tip = null;
  const h =
    M && M.tip
      ? `<img src="${staffFace('asst')}" alt=""><div><p>${M.tip.t}</p>${M.tip.b.length ? `<div class="atipb">${M.tip.b.map(([t], i) => `<button data-tip="${i}"${i === 0 && !M.tip.done ? ' class="go"' : ''}>${esc(t)}</button>`).join('')}</div>` : ''}</div>`
      : '';
  if (h === tipUI.h) return;
  tipUI.h = h;
  el.innerHTML = h && `<div class="atip${M.tip.hurt ? ' hurt' : ''}">${h}</div>`;
}

/* ----- the screen ----- */
/* who is worth watching, in a scout's words */
const GP_WORDS = {
  pac: 'quick',
  sho: 'a good finisher',
  pas: 'a good passer',
  drb: 'hard to stop with the ball',
  tec: 'neat on the ball',
  str: 'strong'
};
const gpDanger = o =>
  o.squad
    .filter(p => ['ST', 'W', 'AM'].includes(p.np) && !(p.inj > 0))
    .sort((a, c) => best(c) + (c.goals || 0) * 2 - best(a) - (a.goals || 0) * 2)[0];
const gpWords = p =>
  Object.keys(GP_WORDS)
    .sort((a, c) => p[c] - p[a])
    .slice(0, 2)
    .map(k => GP_WORDS[k]);
function gpScout(o) {
  const p = gpDanger(o);
  if (!p) return '';
  const w = gpWords(p);
  return `<p class="gpnote"><b>Your scout:</b> they play ${o.tactic.form}. Watch ${esc(p.name)} up front, he's ${w.join(' and ')}.${p.goals ? ` ${p.goals} ${p.goals === 1 ? 'goal' : 'goals'} so far.` : ''}</p>`;
}
/* an eleven: in the match the men on the pitch, before it the line-up */
function gpMen(ti = 0) {
  if (M) return M.ms.filter(m => m.ti === ti).map(m => ({ p: m.p, sl: m.sl, m }));
  const T = ti ? GPV.opp : US();
  if (!T) return [];
  const sl = FORM[T.tactic.form];
  return T.squad.slice(0, 11).map((p, i) => ({ p, sl: sl[i], m: null }));
}
const gpTog = (on, d, t, x = '') => `<button ${d} aria-pressed="${on}"${x}>${t}</button>`;
/* where a man stands on the little pitch: ours attack upwards, theirs down */
const gpXY = (sl, them, back = 0) => {
  const t = 91 - ((sl[0] - 0.04) / 0.7) * 80 + back,
    l = sl[1] * 100;
  return [clamp(them ? (sl[2] === 'GK' ? 8 : 102 - t) : t, 8, 93), clamp(them ? 100 - l : l, 10, 90)];
};
/* theirs: tap one to give somebody a job on him */
function gpTheirs(P, men, us) {
  const T = M ? M.oppT : GPV.opp,
    kit = M ? M.teams[1] : T,
    dg = gpDanger(T),
    lines = [],
    ours = [];
  for (const j of P.jobs) {
    const q = j.on && men.find(x => x.p.id === j.on),
      m = q && us.find(x => x.p.id === j.id);
    if (!m) continue;
    const a = gpXY(q.sl, true),
      /* our man is drawn beside the one he is after, on the emptier side */
      room = l =>
        l < 8 || l > 92
          ? -1
          : Math.min(
              ...men
                .filter(x => x !== q)
                .map(x => (([t, k]) => hyp((t - a[0]) * 0.8, k - l))(gpXY(x.sl, true)))
            ),
      c = [Math.min(a[0] + 5, 93), room(a[1] + 18) >= room(a[1] - 18) ? a[1] + 18 : a[1] - 18];
    lines.push(`M${a[1]} ${a[0] - 2}L${c[1]} ${c[0] - 2}`);
    ours.push(
      `<span class="dot gpd ours" style="top:${c[0]}%;left:${c[1]}%"><img src="${sprURL(US(), m.p)}" alt=""><span class="nm">${esc(m.p.name)}</span></span>`
    );
  }
  return `<div class="lpitch gpp"><i class="box b1"></i><i class="box b2"></i><i class="half"></i><svg class="gpln" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${lines.join('') || 'M0 0'}" vector-effect="non-scaling-stroke"/></svg>${men
    .map(({ p, sl }) => {
      const [top, left] = gpXY(sl, true);
      return `<button class="dot gpd${GPV.sel === p.id ? ' sel' : ''}${p === dg ? ' dng' : ''}${P.jobs.some(j => j.on === p.id) ? ' job' : ''}" data-gpp="${p.id}" style="top:${top}%;left:${left}%"><img src="${sprURL(kit, p)}" alt=""><span class="nm">${esc(p.name)}</span></button>`;
    })
    .join('')}${ours.join('')}</div>`;
}
function gpPitch(P, men, subs) {
  const dots = men
    .map(({ p, sl, m }) => {
      const back = sl[2] === 'DF' && !subs ? -P.line * 6 : 0,
        [top, left] = gpXY(sl, false, back),
        job = P.jobs.some(j => j.id === p.id),
        w = m && waiting(0).find(x => x.m === m),
        f = m ? m.fit : legsAt(p);
      return `<button class="dot gpd${GPV.sel === p.id ? ' sel' : ''}${job && !subs ? ' job' : ''}" data-gpp="${p.id}" style="top:${top}%;left:${left}%"><img src="${sprURL(US(), p)}" alt=""><span class="nm">${m && m.inj ? '🩹 ' : ''}${esc(p.name)}</span>${subs ? (w ? `<span class="gpw">${esc(w.p.name)} on</span>` : `<span class="gpf"><i style="width:${Math.round(f / 5) * 5}%;background:${fitCol(f)}"></i></span>`) : ''}</button>`;
    })
    .join('');
  const df = men.filter(q => q.sl[2] === 'DF').map(q => 91 - ((q.sl[0] - 0.04) / 0.7) * 80),
    ly = clamp(Math.min(...(df.length ? df : [75])) - P.line * 6 - 9, 20, 90);
  return `<div class="lpitch gpp"><i class="box b1"></i><i class="box b2"></i><i class="half"></i>${subs ? '' : `<i class="gpl${P.line ? ' on' : ''}" style="top:${ly}%"></i>`}${dots}</div>`;
}
function planHTML(where) {
  const P = gpNow(),
    men = gpMen(),
    opp = gpMen(1),
    pre = !M,
    subs = !pre && GPV.tab === 'subs',
    them = !subs && GPV.view === 'them',
    sel = (them ? opp : men).find(q => q.p.id === GPV.sel) || null,
    left = pre ? 0 : subsLeft(0);
  /* a man who is no longer in the side has no job */
  P.jobs = P.jobs.filter(j => men.some(q => q.p.id === j.id) && (!j.on || opp.some(q => q.p.id === j.on)));
  const head = pre
    ? `<div class="phead"><h2>Match plan</h2><button data-gpc aria-label="Close">✕</button></div>${GPV.opp ? gpScout(GPV.opp) : ''}`
    : where === 'side'
      ? ''
      : `<div class="phead"><h2>${where === 'ht' ? 'Half-time' : 'Game plan'}</h2><span class="note">${where === 'ht' ? '' : `${clock()} · `}${M.score[0]}–${M.score[1]}</span></div>`;
  const tabs = pre
    ? ''
    : `<div class="segs wide gpt">${gpTog(!subs, 'data-gpt="plan"', 'Game plan')}${gpTog(subs, 'data-gpt="subs"', `Subs (${left} left)`)}</div>`;
  let body = '',
    view = '';
  if (subs) {
    const w = waiting(0),
      m = sel && sel.m,
      wm = m && w.find(x => x.m === m),
      when = where === 'ht' ? 'for the second half' : 'at the next stoppage';
    const note =
      left <= 0
        ? 'No more changes left.'
        : m && !wm
          ? `<b>${esc(m.p.name)}</b> comes off${m.inj ? ' (hurt)' : ''}. Tap who comes on.`
          : 'Tap who comes off. The bars show how much he has left in his legs. After the match your line-up goes back to normal.';
    body = `<p class="gpnote">${note}</p>${w.map((x, i) => `<div class="gpq"><span><b>${esc(x.p.name)}</b> for ${esc(x.m.p.name)}, ${when}</span><button data-gpx="${i}">Call it off</button></div>`).join('')}
 <div class="gpb">${
   benchOf(0)
     .map(p => [p, m && !wm ? showAt(p, m.sl) : best(p)])
     .sort((a, c) => (m && !wm ? c[1] - a[1] : 0))
     .map(
       ([p, r]) =>
         `<button data-gpin="${p.id}"${m && !wm && left > 0 ? '' : ' disabled'}><span class="np">${p.np}</span><span><b>${esc(p.name)}</b><small>Rated ${r} · legs ${Math.round(legsAt(p))}%${p.tr.some(t => t.id === 'super' && t.found) ? ' · Supersub' : ''}</small></span></button>`
     )
     .join('') || '<p class="note">Nobody left on the bench.</p>'
 }</div>`;
  } else {
    const slots = [0, 1, 2]
      .map(i => {
        const j = P.jobs[i],
          q = j && men.find(x => x.p.id === j.id),
          o = j && j.on && opp.find(x => x.p.id === j.on);
        if (o)
          return `<button data-gpj="${j.id}" aria-label="Remove: ${esc(q.p.name)} ${j.k === 'mark' ? 'marks' : 'helps against'} ${esc(o.p.name)}"><b>${j.k === 'mark' ? esc(q.p.name) : 'Two'}</b> on ${esc(o.p.name)} ×</button>`;
        return q
          ? `<button data-gpj="${j.id}" aria-label="Remove: ${esc(q.p.name)}, ${gpJobName(j)}"><b>${esc(q.p.name)}</b> ${gpJobName(j).toLowerCase()} ×</button>`
          : '<span>Free job</span>';
      })
      .join('');
    let ed;
    if (sel && them) {
      const cur = P.jobs.find(j => j.on === sel.p.id),
        full = !cur && P.jobs.length >= GP_JOBS,
        mks = markersFor(men, sel).slice(0, 3),
        /* a man without another job first */
        mk = mks.find(m => !P.jobs.some(j => j.id === m.p.id)) || mks[0],
        hp = helperFor(men.filter(m => !P.jobs.some(j => j.id === m.p.id && j !== cur))),
        btn = (k, id) =>
          id
            ? `<button class="gpa" data-gpon="${k}:${id}" aria-pressed="${!!cur && cur.k === k}"><b>${GP_ON[k][0]}</b><small>${k === 'double' ? GP_ON[k][1].replace('A midfielder', esc(men.find(m => m.p.id === id).p.name)) : GP_ON[k][1]}</small></button>`
            : '';
      ed = `<div class="gpman"><span><b>${esc(sel.p.name)}</b><small>${Cap(NP_NAME[slotNP(sel.sl)])}${sel.sl[2] === 'GK' ? '' : ` · ${gpWords(sel.p).join(', ')}`}</small></span><button data-gpp="${sel.p.id}">Done</button></div>${
        sel.sl[2] === 'GK'
          ? '<p class="gpnote">No need to mark their keeper.</p>'
          : full
            ? '<p class="gpnote">All three jobs are taken. Tap one above to free it.</p>'
            : `${btn('mark', cur && cur.k === 'mark' ? cur.id : mk && mk.p.id)}${cur && cur.k === 'mark' ? `<div class="gpk">${mks.map(m => `<button data-gpon="mark:${m.p.id}" aria-pressed="${cur.id === m.p.id}"${cur.id === m.p.id ? ' disabled' : ''}>${esc(m.p.name)}<small>tackling ${m.p.tac} · pace ${m.p.pac}</small></button>`).join('')}</div>` : ''}${btn('double', cur && cur.k === 'double' ? cur.id : hp && hp.p.id)}`
      }`;
    } else if (sel) {
      const k = gpAskKey(sel.sl),
        cur = P.jobs.find(j => j.id === sel.p.id),
        full = !cur && P.jobs.length >= GP_JOBS,
        std = Object.entries(sel.p.ins || {})
          .filter(([q]) => insFits(q, sel.sl))
          .map(([q, v]) => INS[q][v > 0 ? 'more' : 'less'].toLowerCase());
      ed = `<div class="gpman"><span><b>${esc(sel.p.name)}</b><small>${Cap(NP_NAME[slotNP(sel.sl)])}${std.length ? ` · always asked to: ${std.join(', ')}` : ''}</small></span><button data-gpp="${sel.p.id}">Done</button></div>${
        sel.sl[2] === 'GK'
          ? '<p class="gpnote">The keeper plays his own game.</p>'
          : full
            ? '<p class="gpnote">All three jobs are taken. Tap one above to free it.</p>'
            : GP_ASK[k]
                .map(
                  ([v, t, c]) =>
                    `<button class="gpa" data-gpa="${k}:${v}" aria-pressed="${!!cur && cur.k === k && cur.v === v}"><b>${t}</b><small>${c}</small></button>`
                )
                .join('')
      }`;
    } else {
      const val = d => (d.k === 'ment' ? gpMent(P) : P[d.k]),
        ld = GP_DIALS.find(d => d.k === GPV.last),
        txt = ld && ld.o.find(o => o[0] === val(ld))[2];
      ed = `${GP_DIALS.map(d => `<div class="gpr"><span>${d.n}</span><div class="segs">${d.o.map(([v, t]) => gpTog(val(d) === v, `data-gpd="${d.k}:${v}"`, t)).join('')}</div></div>`).join('')}
 ${
   where === 'ht'
     ? `<div class="gpr"><span>Style</span><select data-gpst aria-label="Playing style">${Object.entries(
         STYLES
       )
         .map(
           ([k, s]) =>
             `<option value="${k}"${M.teams[0].tactic.style === k ? ' selected' : ''}>${s.name}</option>`
         )
         .join('')}</select></div>`
     : ''
 }
 <p class="gpnote">${txt || (them ? 'Tap one of theirs to give somebody a job on him.' : 'Tap a player to ask something of him. All of this is for this match only.')}</p>`;
    }
    body = `<div class="gps">${slots}</div>${ed}`;
    if (opp.length)
      view = `<div class="segs wide gpv">${gpTog(!them, 'data-gpv="us"', 'Our team')}${gpTog(them, 'data-gpv="them"', 'Their team')}</div>`;
  }
  const foot = pre
    ? `${G.planLast && !gpSet(P) ? '<button data-gplast>Same as last match</button>' : ''}<button class="go" data-gpgo>Kick off ▶</button>`
    : `${subs ? '' : `<button class="gpas" data-gpas aria-pressed="${ASST}">Assistant's remarks: ${ASST ? 'on' : 'off'}</button>`}${where === 'side' ? '' : `<button class="go" data-gpgo>${where === 'ht' ? 'Back out there ▶' : 'Back to the match ▶'}</button>`}`;
  return `<div class="gp">${head}${tabs}${view}${them ? gpTheirs(P, opp, men) : gpPitch(P, men, subs)}${body}<div class="gpgo">${foot}</div></div>`;
}
const gpWhere = () => (!M ? 'pre' : M.state === 'ht' ? 'ht' : 'live');
function openPlan() {
  if (M && M.state === 'ht') GPV.tab = 'plan';
  if (M && (M.state === 'ft' || M.replay || M.so)) return;
  GPV.sel = null;
  if (M) M.paused = true;
  else {
    GPV.view = 'us';
    if (GPV.opp) autoPick(GPV.opp, cupToday() ? 'cup' : G.pre > 0 || frToday() ? 'fr' : 'lg');
  }
  openModal(planHTML(gpWhere()));
}
/* the summary on the button: what differs from normal */
function gpSum(P) {
  const o = GP_DIALS.filter(d => d.k !== 'ment' && P[d.k]).map(d => d.o.find(x => x[0] === P[d.k])[1]);
  if (P.jobs.length) o.push(P.jobs.length === 1 ? '1 job' : `${P.jobs.length} jobs`);
  return o;
}
/* the button on the match card */
function planBtn(o) {
  GPV.opp = o;
  const P = G.plan,
    s = P ? [...(P.ment != null && P.ment !== US().tactic.ment ? [MENT[P.ment]] : []), ...gpSum(P)] : [];
  return `<button class="mpb" data-gpo><b>Match plan</b><small>${s.length ? s.join(' · ') : 'Nothing special set'}</small></button>`;
}
/* the match screen: the button on a phone, the whole plan beside the pitch on a wide screen */
function planUI(force) {
  tipUI();
  const b = $('#planBtn'),
    el = $('#planSide');
  if (!b || !M || !M.plan) return;
  const off = M.state === 'ft' || !!M.so,
    w = waiting(0),
    s = off
      ? 'No more changes'
      : [
          ...gpSum(M.plan),
          w.length ? `${w.map(x => x.p.name).join(' and ')} coming on` : `${subsLeft(0)} subs left`
        ].join(' · '),
    h = `<b>Game plan</b><small>${esc(s)}</small>`;
  if (h !== planUI.b) b.innerHTML = planUI.b = h;
  b.disabled = off;
  if (!el || !el.offsetParent) return;
  const sh = off ? '' : planHTML('side');
  if (force || sh !== planUI.s) el.innerHTML = planUI.s = sh;
}
/* redraw wherever the plan is showing */
function planDraw() {
  if ($('#mcard .gp')) {
    const y = $('#mcard').scrollTop;
    $('#mcard').innerHTML = planHTML(gpWhere());
    $('#mcard').scrollTop = y;
  }
  if (M) planUI();
  else renderNext();
}
function planGo() {
  closeModal();
  if (!M) {
    const k = ['#kick', '#kickC', '#kickF', '#kickP'].map(q => $(q)).find(Boolean);
    if (k) k.click();
    return;
  }
  M.paused = false;
  if (M.state === 'ht') {
    subsAtBreak();
    M.state = 'play';
    kickoff(1);
  }
  lastTs = performance.now();
  hud(true);
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (b.id === 'planBtn' || 'gpo' in d) {
    GPV.tab = 'plan';
    openPlan();
    return;
  }
  if ('gpgo' in d) return planGo();
  if ('gpc' in d) return closeModal();
  if ('tip' in d) {
    if (M && M.tip) M.tip.b[+d.tip][1]();
    planUI();
    return;
  }
  if ('gpt' in d) {
    GPV.tab = d.gpt;
    GPV.sel = null;
  } else if ('gpv' in d) {
    GPV.view = d.gpv;
    GPV.sel = null;
  } else if ('gpon' in d) {
    const [k, id] = d.gpon.split(':');
    planOn(id, k, GPV.sel);
  } else if ('gpp' in d) GPV.sel = GPV.sel === d.gpp ? null : d.gpp;
  else if ('gpd' in d) {
    const [k, v] = d.gpd.split(':');
    planDial(k, +v);
  } else if ('gpj' in d) planJob(d.gpj);
  else if ('gpa' in d) {
    const [k, v] = d.gpa.split(':');
    planJob(GPV.sel, k, +v);
  } else if ('gpin' in d) {
    const m = M.ms.find(q => q.ti === 0 && q.p.id === GPV.sel),
      p = benchOf(0).find(q => q.id === d.gpin);
    if (m && p) askSub(m, p);
    GPV.sel = null;
  } else if ('gpx' in d) {
    const w = waiting(0)[+d.gpx];
    if (w) dropSub(w);
  } else if ('gplast' in d) {
    const xi = new Set(
      US()
        .squad.slice(0, 11)
        .map(p => p.id)
    );
    G.plan = { ...G.planLast, jobs: G.planLast.jobs.filter(j => xi.has(j.id)).map(j => ({ ...j })) };
    save();
  } else if ('gpas' in d) {
    ASST = !ASST;
    if (M && !ASST) M.tip = null;
    try {
      localStorage.setItem('littlepitch.asst', ASST ? 'on' : 'off');
    } catch (er) {}
  } else return;
  planDraw();
});
document.addEventListener('change', e => {
  const s = e.target.closest && e.target.closest('select[data-gpst]');
  if (s && M) M.teams[0].tactic.style = s.value;
});
