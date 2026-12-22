/* ---------- founding a club: the first screens a new player sees ----------
   Welcome, where the club starts from, its name, colours and badge, the league, the board and the squad.
   "Just throw me in" skips all of it with a random club. Also reused as the "Edit club" screen. */
const DIVISION = 'County League Three';
const SWATCHES = [
  '#b23a2c',
  '#e07a5f',
  '#f2a93b',
  '#ffd23f',
  '#2a9d8f',
  '#1f8a3a',
  '#7fb3d5',
  '#2e5aa8',
  '#1d2a44',
  '#6a3d9a',
  '#13261a',
  '#f4f1de'
];
const TOWNS = [
  'Ashcombe',
  'Fernley',
  'Holloway',
  'Kettlewick',
  'Lowmoor',
  'Pennick',
  'Redbrook',
  'Stanmere',
  'Thornby',
  'Wexley',
  'Aldbourne',
  'Barrowby',
  'Beckford',
  'Birchwood',
  'Blackmere',
  'Brackley',
  'Brindleford',
  'Calderby',
  'Castlebridge',
  'Chilworth',
  'Cobham Green',
  'Coldbrook',
  'Cranmoor',
  'Dalesworth',
  'Deepdale',
  'Eastmarsh',
  'Elmbridge',
  'Eskdale',
  'Fallowfield',
  'Farnby',
  'Gorsley',
  'Greystoke',
  'Hadleigh',
  'Harrowgate',
  'Hartsmere',
  'Hawkridge',
  'Heathcote',
  'Hollinford',
  'Ivybridge',
  'Kelham',
  'Kirkmoor',
  'Langthwaite',
  'Larkfield',
  'Linford',
  'Marlow Bridge',
  'Medbury',
  'Netherby',
  'Newbiggin',
  'Norbury',
  'Oakhampton',
  'Otterburn',
  'Pebworth',
  'Ridgeway',
  'Roxham',
  'Sandiford',
  'Selby Moor',
  'Shepley',
  'Silverdale',
  'Southwold',
  'Stokesley',
  'Tarnbrook',
  'Tideswell',
  'Uppingham',
  'Westerby',
  'Whitcombe',
  'Winterbourne',
  'Woolston',
  'Wychford',
  'Yarnfield'
];
const SUFFIX = [
  'Town',
  'United',
  'Athletic',
  'Rovers',
  'FC',
  'Albion',
  'Wanderers',
  'City',
  'County',
  'Rangers',
  'Villa',
  'Harriers',
  'Borough',
  'Hotspur',
  'Swifts',
  'Olympic',
  'Vale',
  'Victoria'
];
const GROUNDS = [
  'The Allotments',
  'Mill Lane',
  'Station Road',
  'The Rec',
  'Brewery Field',
  'Church Meadow',
  'Canal Side',
  'Railway Terrace',
  'Gasworks Lane',
  'The Old Showground',
  'Priory Park',
  'Victoria Road',
  'Market Street',
  'Windmill Hill',
  'The Paddock',
  'Orchard Road',
  'Foundry Lane',
  "King George's Field",
  'Quarry Road',
  'Chapel Street',
  'Tannery Lane',
  'The Common',
  'Riverside',
  'Pottery Lane',
  "Cricketers' Field",
  'Bridge Street',
  'The Drill Hall Ground',
  'Abbey Road End',
  'Manor Park',
  'Rope Walk',
  'Dairy Lane',
  'Hospital Fields',
  'Coronation Park',
  'The Brickyard',
  'Signal Box Lane',
  'Furnace Hill',
  'Sheepfold Lane',
  'Colliery Road',
  'Park Avenue',
  'The Green',
  "Weavers' Field",
  'North Bank',
  'Lime Kiln Lane',
  'Harbour View'
];
const WISHES = {
  youth: ['Play our youngsters', "We'd also like to see some of the academy lads get games this year."],
  crowd: ['Entertain the crowd', 'The fans want goals. Give them something to shout about.'],
  books: ['Bring the wages down', "The wage bill worries me. If we can bring it down, I'd be grateful."]
};
const JOBS = [
  'Runs a carpet shop on the high street.',
  'Owns the garage on Mill Road.',
  'A retired headteacher.',
  'Runs the bakery by the station.',
  'Owns a small building firm.'
];
let ONB = null;
const onbPick = a => a[Math.floor(RV() * a.length)];
/* another one than the one on screen */
const onbOther = (f, now) => {
  let x = f();
  for (let i = 0; i < 9 && x === now; i++) x = f();
  return x;
};
const onbName = () => `${onbPick(TOWNS)} ${onbPick(SUFFIX)}`;
const autoShort = n =>
  n
    .replace(/[^A-Za-z ]/g, '')
    .split(' ')[0]
    .slice(0, 3)
    .toUpperCase();
function onbFresh() {
  const name = onbName();
  return {
    step: 0,
    story: 'mid',
    name,
    short: autoShort(name),
    shortSet: false,
    ground: onbPick(GROUNDS),
    c1: onbPick(SWATCHES),
    c2: '#f4f1de',
    shape: onbPick(Object.keys(BADGE_SHAPES)),
    pattern: onbPick(BADGE_PATTERNS),
    emblem: onbPick(Object.keys(BADGE_EMBLEMS))
  };
}
function openOnb(mode = 'new') {
  if (mode === 'edit') {
    const T = US(),
      b = badgeOf(T);
    ONB = {
      edit: true,
      step: 2,
      name: T.name,
      short: shortOf(T),
      shortSet: true,
      ground: T.ground || onbPick(GROUNDS),
      c1: T.col,
      c2: T.col2,
      a1: T.away ? T.away.col : null,
      a2: T.away ? T.away.col2 : null,
      shape: b.shape,
      pattern: b.pattern,
      emblem: b.emblem || null,
      initials: b.initials
    };
  } else ONB = onbFresh();
  if (ONB.c1 === ONB.c2) ONB.c2 = '#13261a';
  $('#onb').hidden = false;
  document.body.classList.add('onbOn');
  renderOnb();
}
function closeOnb() {
  $('#onb').hidden = true;
  document.body.classList.remove('onbOn');
  ONB = null;
}
const onbBadge = (o, cls = 'badge') =>
  badgeSVG(
    {
      shape: o.shape,
      pattern: o.pattern,
      emblem: o.emblem,
      initials: o.emblem ? null : o.initials || autoShort(o.name)
    },
    o.c1,
    o.c2,
    cls
  );
const steps = n =>
  `<div class="osteps">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div>`;
/* the club as the player is building it, applied to the real team */
function onbApply(T) {
  const o = ONB;
  T.name = o.name.trim() || T.name;
  T.short = (o.short.trim() || autoShort(T.name)).toUpperCase().slice(0, 3);
  T.ground = o.ground.trim();
  T.col = o.c1;
  T.col2 = o.c2;
  if (o.a1) T.away = { col: o.a1, col2: o.a2 || o.c1 };
  else delete T.away;
  T.badge = {
    shape: o.shape,
    pattern: o.pattern,
    emblem: o.emblem || null,
    initials: o.emblem ? null : T.short
  };
  SPR_URL.clear();
}
/* the money side of the story: what's in the bank, and a fallen giant's big contracts and big following */
function clubStory(story) {
  const C = G.club;
  C.cash = STORIES[story].cash;
  if (story === 'giant') {
    C.wageCap = Math.ceil((wages(US()) * 1.02) / 5) * 5;
    C.sup = GIANT_SUP;
  }
}
const GIANT_SUP = 8500;
/* make the new game for the chosen story, with the player's club in it */
function onbAges(T, story) {
  /* an underdog squad is young, a fallen giant's has grown old together */
  for (const p of T.squad) {
    if (story === 'under' && p.age > 23 && p.ptype !== 'vet' && !(G.prev && p.id === G.prev.fav))
      p.age = Math.max(19, p.age - 4);
    if (story === 'giant' && p.age < 30 && p.pos !== 'GK') p.age += 4;
  }
}
/* the dice on the squad screen: another previous manager and squad for the same club; the league and the board stay */
function onbReroll() {
  const T = US(),
    story = G.story;
  for (let n = 0; n < 8; n++) {
    T.squad = [];
    namesInUse();
    Object.assign(T, buildClub(STORIES[story].lvl, story, true));
    if (!twoDeep(G.teams)) break;
  }
  G.prev = inherit(T, story);
  onbAges(T, story);
  prevMoves();
  for (const p of T.squad) {
    p.wage = fairWage(p);
    if (p.con == null) p.con = 1 + Math.floor(hashN(p.id + 'con') * 4);
  }
  G.club.wageCap = Math.round((wages(T) * 1.25) / 5) * 5;
  clubStory(story);
  G.club.wt = null;
  save();
}
function onbFound() {
  const o = ONB,
    st = STORIES[o.story];
  G = newGame(o.story);
  setChampRival();
  const T = US();
  onbApply(T);
  onbAges(T, o.story);
  prevMoves();
  G.story = o.story;
  G.div = DIVISION;
  const nm = NATIONS[0];
  G.board = {
    name: `${onbPick(nm.f)} ${onbPick(nm.l)}`,
    job: onbPick(JOBS),
    wish: st.wish
  };
  clubInit();
  clubStory(o.story);
  save();
}
/* a one-line description of a league club from its real data */
/* what the league knows about a club: last season's champions, the rival picked at the start */
/* at the start: the strongest other club won it last season; the rival is the club closest to you in strength */
function setChampRival() {
  const us = US(),
    others = G.teams.filter(T => T !== us),
    champ = [...others].sort((a, b) => rating(b) - rating(a))[0],
    rival = others
      .filter(T => T !== champ)
      .sort((a, b) => Math.abs(rating(a) - rating(us)) - Math.abs(rating(b) - rating(us)))[0];
  G.champ = G.teams.indexOf(champ);
  G.rival = G.teams.indexOf(rival);
}
const champOf = () => (G.champ != null ? G.teams[G.champ] : null);
const rivalOf = () => (G.rival != null ? G.teams[G.rival] : null);
function clubLine(T, champ) {
  const sty = {
      short: 'Keep the ball and pass it short.',
      direct: 'Play it long and early.',
      wing: 'Use the wings a lot.',
      shoot: 'Shoot from distance whenever they can.',
      counter:
        T.lvl >= TOP_LVL ? 'They let you have the ball and catch you on the break.' : 'Sit deep and counter.'
    }[T.tactic.style],
    age = T.squad.reduce((a, p) => a + p.age, 0) / T.squad.length;
  return `${T === champ ? 'Champions last season. ' : ''}${sty}${age > 28 ? ' An experienced squad.' : age < 23.5 ? ' A young squad.' : ''}`;
}
function onbLeague() {
  const us = US(),
    others = G.teams.filter(T => T !== us),
    champ = champOf(),
    rival = rivalOf(),
    rk = T => [...G.teams].sort((a, b) => rating(b) - rating(a)).indexOf(T),
    stars = T => '★'.repeat(5 - Math.floor(rk(T) / 2)).padEnd(5, '☆');
  const rows = [us, ...[...others].sort((a, b) => rating(b) - rating(a))]
    .map(
      T =>
        `<div class="olc${T === us ? ' me' : ''}">${badgeH(T)}<div><b>${esc(T.name)}${T === us ? ' <em>YOU</em>' : T === champ ? ' <em>CHAMPIONS</em>' : T === rival ? ' <em>RIVALS</em>' : ''}</b><span>${T === us ? `Your club. ${STORIES[G.story || 'mid'].n}.` : clubLine(T, champ) + (T === rival ? ' The nearest club to you in strength.' : '')}</span></div><small>${stars(T)}</small></div>`
    )
    .join('');
  return `${steps(3)}<p class="olab">Your league</p><h2>${esc(G.div || DIVISION)}</h2>
  <p class="olead">Eight clubs, and everyone plays everyone home and away. ${esc(champ.name)} won it last season.</p>
  <div class="ocols"><div class="ocard olist">${rows}</div>
  <div class="ocard oside"><p class="olab">How a season goes</p>
  <p>Three weeks of pre-season first, with friendlies and the transfer window open.</p>
  <p>Then fourteen league weeks. The window opens again around week seven.</p>
  <p>At the end, contracts run out and the youth coach brings in his new players.</p></div></div>
  <div class="ofoot"><button class="go" data-o="next">Next</button></div>`;
}
function onbBoard() {
  const C = G.club,
    B = G.board,
    st = G.story || 'mid',
    tgt = targetTxt(C.target);
  const first = {
    under: `"We know the squad is young. ${Cap(tgt)} would be a good season for us."`,
    mid: `"We've been in mid-table for a while now. ${Cap(tgt)} and we'd call it progress."`,
    giant: `"People here remember the title years. They'll expect ${tgt} at the least."`
  }[st];
  const money =
    st === 'giant'
      ? '"The wages are already as high as we can go, so be careful with new contracts."'
      : '"Money is tight, so please don\'t spend what we haven\'t got."';
  return `${steps(4)}<p class="olab">Meet the board</p>
  <div class="ocols"><div class="ocard"><div class="ochair"><img src="${chairURL()}" alt=""><div><b>${esc(B.name)}</b><span>Chairman. ${esc(B.job)}</span></div></div>
  <p class="oq">${first}</p><p class="oq">${money}</p><p class="oq">"${esc(WISHES[B.wish][1].replace(/^"|"$/g, ''))}"</p></div>
  <div class="ocard oside"><p class="olab">In small print</p><div class="ogrid">
  <div><small>Target</small><b>${Cap(tgt)}</b></div><div><small>Transfer budget</small><b>${money_(C.budget)}</b></div>
  <div><small>Wage limit</small><b>${money_(C.wageCap)} a week</b></div><div><small>Their wish</small><b>${WISHES[B.wish][0]}</b></div></div>
  <p class="onote">If you miss the target, the budget will be smaller next summer. If you beat it, there will be more to spend.</p></div></div>
  <div class="ofoot"><button class="go" data-o="next">Meet the squad</button></div>`;
}
const money_ = k => money(k);
function chairURL() {
  const c = document.createElement('canvas');
  c.width = 10;
  c.height = 14;
  const x = c.getContext('2d'),
    r = (a, b, w, h, f) => {
      x.fillStyle = f;
      x.fillRect(a, b, w, h);
    };
  r(3, 0, 4, 1, '#b0b0b0');
  r(3, 1, 4, 3, '#f1c9a5');
  r(2, 4, 6, 5, '#3a4a6b');
  r(4, 4, 2, 3, '#ffffff');
  r(4, 5, 1, 3, US().col);
  r(1, 4, 1, 4, '#3a4a6b');
  r(8, 4, 1, 4, '#3a4a6b');
  r(3, 9, 4, 3, '#2b2b2b');
  r(3, 12, 1, 2, '#2b2b2b');
  r(6, 12, 1, 2, '#2b2b2b');
  return c.toDataURL();
}
function onbSquad() {
  const T = US(),
    sq = [...T.squad],
    top = [...sq].sort((a, b) => best(b) - best(a))[0],
    kid = [...sq].filter(p => p !== top && p.age <= 20).sort((a, b) => best(b) - best(a))[0],
    pv = G.prev || {},
    byId = id => sq.find(p => p.id === id && p !== top && p !== kid),
    tr = sq.find(p => p !== top && p !== kid && !p.note && p.tr && p.tr.some(t => !TRAITS[t.id].flaw));
  const card = (p, t) =>
    p
      ? `<button class="osq" data-pid="${p.id}"><img src="${sprURL(T, p)}" alt=""><div><b>${pName(p)}</b><span>${p.np} · ${p.age} · rated ${best(p)}</span><span>${t}</span></div></button>`
      : '';
  const trT = tr && tr.tr.find(t => !TRAITS[t.id].flaw);
  /* the notes stay on their player cards after the start */
  ONB.notes = [
    [top, 'Your best player. The others look up to him.'],
    [kid, kid ? `Only ${kid.age}. The youth coach thinks he could go a long way.` : ''],
    [tr, trT ? `The coaches have noticed something in him when it comes to ${TRAITS[trT.id].how}.` : '']
  ];
  return `${steps(5)}<p class="olab">Your squad</p><h2>${T.squad.length} players</h2>
  <div class="ocard oprev"><div class="orow" style="justify-content:space-between;align-items:center"><p class="olab">The manager before you</p><button class="odice" data-o="dsquad" title="Another manager and squad">🎲 Reroll</button></div>
  <p>${esc(G.prev ? prevText(G.prev) : '')}</p></div>
  <div class="osqs">${card(top, 'Your best player. The others look up to him.')}
  ${card(kid, `Only ${kid ? kid.age : ''}. The youth coach thinks he could go a long way.`)}
  ${[byId(pv.fav), byId(pv.un)].map(p => card(p, p ? esc(p.note) : '')).join('')}
  ${card(!byId(pv.fav) || !byId(pv.un) ? tr : null, trT ? `The coaches have noticed something in him when it comes to ${TRAITS[trT.id].how}.` : '')}</div>
  <p class="olead">${thinTxt(T)} Worth looking at in the transfer window.</p>
  <div class="ofoot"><button class="go" data-o="done">Into pre-season</button></div>`;
}
function onbClub() {
  const o = ONB,
    near = G.teams.slice(1).find(T => {
      const h = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)),
        a = h(T.col),
        b = h(o.c1);
      return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 70;
    });
  const sw = k =>
    SWATCHES.map(
      c =>
        `<button class="osw${o[k] === c ? ' on' : ''}" data-o="${k}" data-v="${c}" style="background:${c}" aria-label="Colour ${c}"></button>`
    ).join('');
  const opt = (list, k, mk) =>
    list
      .map(
        v =>
          `<button class="oopt${o[k] === v ? ' on' : ''}" data-o="${k}" data-v="${v ?? ''}" aria-label="${v || 'initials'}">${badgeSVG(mk(v), o.c1, o.c2)}</button>`
      )
      .join('');
  const aw = o.a1 ? { col: o.a1, col2: o.a2 } : awayOf({ col: o.c1, col2: o.c2 }),
    kit = `<span class="okits"><span class="okit" title="Home" style="--c1:${o.c1};--c2:${o.c2}"><i></i><b></b><u></u></span><span class="okit" title="Away" style="--c1:${aw.col};--c2:${aw.col2}"><i></i><b></b><u></u></span></span>`,
    swA = k =>
      SWATCHES.map(
        c =>
          `<button class="osw${o[k] === c ? ' on' : ''}" data-o="${k}" data-v="${c}" style="background:${c}" aria-label="Away colour ${c}"></button>`
      ).join('');
  return `${o.edit ? '' : steps(2)}<h2>${o.edit ? 'Edit club' : 'Your club'}</h2>
  <div class="ocols oclub"><div class="ocard opre">${onbBadge(o, 'badge big')}${kit}<div><span class="osb"><i style="background:${o.c1}"></i>${esc((o.short || autoShort(o.name)).toUpperCase())} 0 – 0 ${esc(shortOf(G.teams[1]))}</span><small>On the scoreboard</small></div></div>
  <div class="oform"><div class="ocard"><p class="olab">Name</p><div class="orow onm"><input id="oName" maxlength="26" value="${esc(o.name)}" aria-label="Club name"><button class="odice" data-o="dname" aria-label="Another club name" title="Another club name">🎲</button></div>
  <label class="osl">On the scoreboard <input id="oShort" maxlength="3" value="${esc(o.short)}" aria-label="Short name" style="width:80px;text-transform:uppercase"></label>
  <p class="olab" style="margin-top:12px">Stadium</p><div class="orow onm"><input id="oGround" maxlength="24" value="${esc(o.ground)}" aria-label="Stadium name"><button class="odice" data-o="dground" aria-label="Another stadium name" title="Another stadium name">🎲</button></div></div>
  <div class="ocard"><p class="olab">Colours</p><div class="oswg">${sw('c1')}</div><small>Second colour</small><div class="oswg">${sw('c2')}</div>
  <p class="onote ${near ? 'warn' : 'ok'}">${near ? `${esc(near.name)} wear a similar colour.` : 'No other club in the league wears this colour.'}</p></div>
  <div class="ocard"><div class="orow" style="justify-content:space-between;align-items:center"><p class="olab">Away kit</p>${o.a1 ? '<button class="odice" data-o="aauto">Pick for me</button>' : '<small>Picked for you</small>'}</div>
  <small>Shirt</small><div class="oswg">${swA('a1')}</div><small>Shorts</small><div class="oswg">${swA('a2')}</div>
  <p class="onote">You wear this away from home when your usual colours are too close to the home side's.</p></div>
  <div class="ocard"><div class="orow" style="justify-content:space-between;align-items:center"><p class="olab">Badge</p><button class="odice" data-o="dice">🎲 Surprise me</button></div>
  <small>Shape</small><div class="oopts">${opt(Object.keys(BADGE_SHAPES), 'shape', v => ({ shape: v, pattern: 'plain' }))}</div>
  <small>Pattern</small><div class="oopts">${opt(BADGE_PATTERNS, 'pattern', v => ({ shape: o.shape, pattern: v }))}</div>
  <small>Emblem</small><div class="oopts">${opt([...Object.keys(BADGE_EMBLEMS), null], 'emblem', v => ({ shape: o.shape, pattern: 'plain', emblem: v, initials: v ? null : o.short || autoShort(o.name) }))}</div></div></div></div>
  ${o.edit ? `<div class="orow ofoot"><button data-o="cancel" style="flex:1">Cancel</button><button class="go" data-o="save" style="flex:1">Save</button></div>` : `<div class="orow ofoot"><button data-o="back" style="flex:1">Back</button><button class="go" data-o="next" style="flex:2">Next</button></div>`}`;
}
function onbStory() {
  return `${steps(1)}<h2>Where are we starting from?</h2><p class="olead">This sets your squad, your money and what the board expects.</p>
  <div class="ostories">${Object.entries(STORIES)
    .map(
      ([k, s]) =>
        `<button class="ostory${ONB.story === k ? ' on' : ''}" data-o="story" data-v="${k}"><span><b>${s.n}</b><small>${'★'.repeat(s.stars)}${'☆'.repeat(5 - s.stars)}</small></span><span>${s.d}</span></button>`
    )
    .join('')}</div>
  <div class="orow ofoot"><button data-o="back" style="flex:1">Back</button><button class="go" data-o="next" style="flex:2">Next</button></div>`;
}
function onbWelcome() {
  return `<div class="owel"><h1>Little Pitch<br><span>FC</span></h1><canvas id="oScene" width="170" height="100"></canvas>
  <div class="owb"><button class="go" data-o="next">Start a club</button><button data-o="quick">Just throw me in</button></div></div>`;
}
/* the welcome scene: three players knocking a ball about on a whole little pitch. Looks only: RV(), never R() */
function onbScene() {
  const cv = $('#oScene');
  if (!cv || !cv.getContext) return;
  const x = cv.getContext('2d'),
    W = 170,
    H = 100,
    r = (a, b, w, h, f) => {
      x.fillStyle = f;
      x.fillRect(Math.round(a), Math.round(b), w, h);
    },
    LINE = '#e9f5ea',
    spot = () => ({ x: 28 + RV() * 114, y: 18 + RV() * 64 }),
    P = [
      { x: 60, y: 34, c1: '#f2a93b', c2: '#1d2a44' },
      { x: 100, y: 52, c1: '#f2a93b', c2: '#1d2a44' },
      { x: 124, y: 62, c1: '#1d2a44', c2: '#ffffff' }
    ].map(p => ({ ...p, tx: p.x, ty: p.y, f: 1, step: 0 })),
    B = { x: 104, y: 60, h: 0, from: 1, to: 1, t: 0, dur: 0, sx: 0, sy: 0, ex: 0, ey: 0, hold: 0.8 };
  const pitch = () => {
    for (let i = 0; i < 10; i++) r(i * 17, 0, 17, H, i % 2 ? '#3f9a4e' : '#46a656');
    x.strokeStyle = LINE;
    x.lineWidth = 1;
    x.strokeRect(6.5, 6.5, W - 13, H - 13);
    r(84, 7, 1, H - 14, LINE);
    x.beginPath();
    x.arc(84.5, 50, 12, 0, 7);
    x.stroke();
    for (const side of [0, 1]) {
      const gx = side ? W - 7 : 7,
        d = side ? -1 : 1;
      x.strokeRect(side ? W - 6.5 - 18 : 6.5, 30.5, 18, 39); /* the box */
      x.strokeRect(side ? W - 6.5 - 7 : 6.5, 40.5, 7, 19); /* the six-yard box */
      r(gx + d * 13 - (side ? 1 : 0), 50, 1, 1, LINE); /* penalty spot */
      r(side ? W - 6 : 3, 44, 3, 12, 'rgba(255,255,255,.55)'); /* the goal */
    }
    r(84, 50, 1, 1, LINE);
  };
  const guy = p => {
    const a = Math.round(p.x) - 2,
      b = Math.round(p.y) - 9,
      run = Math.hypot(p.tx - p.x, p.ty - p.y) > 0.5,
      leg = run ? Math.floor(p.step * 8) % 2 : 0;
    r(a + 1, b, 3, 1, '#2b1d12');
    r(a + 1, b + 1, 3, 2, '#e6b48c');
    r(a + (p.f > 0 ? 3 : 1), b + 1, 1, 1, '#c98d68');
    r(a, b + 3, 5, 3, p.c1);
    r(a + 1, b + 6, 3, 2, p.c2);
    r(a + 1, b + 8 - (leg ? 1 : 0), 1, 2, '#e6b48c');
    r(a + 3, b + 8 - (leg ? 0 : 1), 1, 2, '#e6b48c');
  };
  const pass = () => {
    const from = B.to,
      to = [0, 1, 2].filter(i => i !== from)[RV() < 0.5 ? 0 : 1],
      q = P[to],
      s = spot(),
      dist = Math.hypot(s.x - P[from].x, s.y - P[from].y);
    q.tx = s.x;
    q.ty = s.y;
    Object.assign(B, {
      from,
      to,
      t: 0,
      dur: Math.max(0.7, dist / 55),
      sx: B.x,
      sy: B.y,
      ex: s.x + 2,
      ey: s.y,
      lob: dist > 60
    });
  };
  let last = 0;
  const frame = now => {
    if (!cv.isConnected) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    if (B.hold > 0) {
      B.hold -= dt;
      const h = P[B.to];
      B.x += (h.x + 2 * h.f - B.x) * Math.min(1, dt * 10);
      B.y += (h.y - B.y) * Math.min(1, dt * 10);
      if (B.hold <= 0) pass();
    } else {
      B.t += dt / B.dur;
      const k = Math.min(1, B.t),
        e = 1 - (1 - k) * (1 - k);
      B.x = B.sx + (B.ex - B.sx) * e;
      B.y = B.sy + (B.ey - B.sy) * e;
      B.h = B.lob ? Math.sin(k * Math.PI) * 8 : 0;
      if (k >= 1) B.hold = 0.5 + RV() * 0.9;
    }
    /* the two without the ball drift into space now and then */
    for (const [i, p] of P.entries()) {
      if (i !== B.to && RV() < dt * 0.4) Object.assign(p, (s => ({ tx: s.x, ty: s.y }))(spot()));
      const dx = p.tx - p.x,
        dy = p.ty - p.y,
        d = Math.hypot(dx, dy),
        sp = (i === B.to && B.hold <= 0 ? 42 : 18) * dt;
      if (d > 0.5) {
        p.x += (dx / d) * Math.min(d, sp);
        p.y += (dy / d) * Math.min(d, sp);
        p.step += dt;
        if (Math.abs(dx) > 0.5) p.f = dx > 0 ? 1 : -1;
      } else p.f = B.x > p.x ? 1 : -1;
    }
    pitch();
    r(B.x - 1, B.y, 2, 1, 'rgba(0,0,0,.25)');
    const order = [...P].sort((a, b) => a.y - b.y);
    for (const p of order) guy(p);
    r(B.x - 1, B.y - 1 - B.h, 2, 2, '#ffffff');
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
function renderOnb() {
  const o = ONB,
    el = $('#onb');
  el.innerHTML = `<div class="obox" data-s="${['welcome', 'story', 'club', 'league', 'board', 'squad'][o.step]}">${[onbWelcome, onbStory, onbClub, onbLeague, onbBoard, onbSquad][o.step]()}</div>`;
  if (o.step === 0) onbScene();
  el.scrollTop = 0;
}
function onbFinish(quick) {
  for (const [p, t] of (ONB && ONB.notes) || []) if (p && t && !p.note) p.note = t;
  prevSettles();
  save();
  closeOnb();
  tab = 'today';
  renderHub();
  if (!quick) startTour();
}
if (typeof addEventListener === 'function') {
  $('#onb').addEventListener('click', e => {
    const b = e.target.closest('[data-o],[data-pid]');
    if (!b || !ONB) return;
    if (b.dataset.pid) {
      const p = US().squad.find(q => String(q.id) === b.dataset.pid);
      if (p) openCard(p);
      return;
    }
    const o = ONB,
      k = b.dataset.o,
      v = b.dataset.v;
    if (k === 'next') {
      if (o.step === 2) onbFound();
      o.step++;
    } else if (k === 'back') o.step--;
    else if (k === 'quick') {
      o.story = 'mid';
      onbFound();
      onbFinish(true);
      return;
    } else if (k === 'done') {
      onbFinish();
      return;
    } else if (k === 'story') o.story = v;
    else if (k === 'c1' || k === 'c2' || k === 'shape' || k === 'pattern') o[k] = v;
    else if (k === 'a1' || k === 'a2') {
      const auto = awayOf({ col: o.c1, col2: o.c2 });
      o.a1 = o.a1 || auto.col;
      o.a2 = o.a2 || auto.col2;
      o[k] = v;
    } else if (k === 'aauto') o.a1 = o.a2 = null;
    else if (k === 'emblem') o.emblem = v || null;
    else if (k === 'dsquad') onbReroll();
    else if (k === 'dname') {
      o.name = onbOther(onbName, o.name);
      o.short = autoShort(o.name);
      o.shortSet = false;
    } else if (k === 'dground') o.ground = onbOther(() => onbPick(GROUNDS), o.ground);
    else if (k === 'dice') {
      o.c1 = onbPick(SWATCHES);
      do o.c2 = onbPick(SWATCHES);
      while (o.c2 === o.c1);
      o.shape = onbPick(Object.keys(BADGE_SHAPES));
      o.pattern = onbPick(BADGE_PATTERNS);
      o.emblem = onbPick(Object.keys(BADGE_EMBLEMS));
      o.a1 = o.a2 = null;
    } else if (k === 'cancel') {
      closeOnb();
      return;
    } else if (k === 'save') {
      onbApply(US());
      save();
      closeOnb();
      renderHub();
      return;
    } else return;
    renderOnb();
  });
  $('#onb').addEventListener('input', e => {
    if (!ONB) return;
    const o = ONB;
    if (e.target.id === 'oName') {
      o.name = e.target.value;
      if (!o.shortSet) {
        o.short = autoShort(o.name);
        const s = $('#oShort');
        if (s) s.value = o.short;
      }
    } else if (e.target.id === 'oShort') {
      o.short = e.target.value.toUpperCase();
      o.shortSet = true;
    } else if (e.target.id === 'oGround') o.ground = e.target.value;
  });
  /* the previews follow the name once typing stops */
  $('#onb').addEventListener('change', e => {
    if (ONB && (e.target.id === 'oName' || e.target.id === 'oShort')) renderOnb();
  });
}
/* the ? in the header: what this screen is for */
$('#helpBtn').addEventListener('click', () => helpTour());
