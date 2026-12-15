/* ---------- the people at the club: a guided tour after founding, and a pointer on Today now and then ----------
   The tour walks a new manager through the screens once (skippable, and the ? in the header starts it again).
   Pointers are suggestions from the same people, at most one a day, each only once a season, never alarms:
   the "Needs attention" list is for those. */
const STAFF_ROLE = {
  chair: ['chairman', '#3b3f4a'],
  asst: ['assistant manager', null],
  scout: ['scout', '#7a5a3a'],
  ground: ['groundsman', '#4b6b3a'],
  youth: ['youth coach', null]
};
/* everyone gets a name and a face once; the chairman's name comes from founding the club */
function staff(k) {
  G.staff = G.staff || {};
  if (!G.staff[k]) {
    const nm = NATIONS[0],
      h = Math.floor(hashN((US().name || '') + k) * 4294967296),
      name =
        k === 'chair' && G.board
          ? G.board.name
          : `${nm.f[h % nm.f.length]} ${nm.l[Math.floor(h / 7) % nm.l.length]}`;
    G.staff[k] = {
      id: 'staff-' + k,
      name,
      pac: 50,
      str: 50,
      tac: 50,
      skin: SKIN[(h >>> 3) % SKIN.length],
      hair: HAIR[(h >>> 9) % HAIR.length]
    };
  }
  return G.staff[k];
}
function staffFace(k) {
  const s = staff(k),
    T = US(),
    c = STAFF_ROLE[k][1] || T.col,
    kit = { shirt: c, shorts: k === 'asst' || k === 'youth' ? T.col2 : '#2a2f3a', sock: '#2a2f3a' };
  return sprite(s, kit, 'i').toDataURL();
}
const sayer = (k, text) =>
  `<div class="say"><img src="${staffFace(k)}" alt=""><div><b>${esc(staff(k).name)}</b><small>${STAFF_ROLE[k][0]}</small><p>${text}</p></div></div>`;

/* ----- the tour ----- */
/* every step belongs to a screen ('club:mkt' is a section of Club). The full tour after founding takes the
   steps marked intro, in order; the ? in the header shows only the steps for the screen you're on. */
const TOUR = [
  {
    who: 'chair',
    tab: 'today',
    intro: 1,
    at: () => $('#next'),
    t: 'This card shows what is coming up. Monday and Wednesday are for training, Saturday is the match.'
  },
  {
    who: 'chair',
    tab: 'today',
    at: () => $('#attn'),
    t: 'Anything that needs you turns up here. Tap a line to go straight to it.'
  },
  {
    who: 'asst',
    tab: 'squad',
    intro: 1,
    at: () => $('.lpitch'),
    t: 'This is who starts on Saturday. Tap two players to swap them. The number under each one is how good he is in that spot.'
  },
  {
    who: 'asst',
    tab: 'squad',
    at: () => $('.pcards'),
    t: 'Below is the whole squad. Tap a name to see his card, with everything we know about him.'
  },
  {
    who: 'asst',
    tab: 'train',
    intro: 1,
    at: () => $('.drills'),
    t: 'On training days you pick one drill for the whole squad. Light, normal or hard decides how much it takes out of them.'
  },
  {
    who: 'asst',
    tab: 'train',
    at: () => $('.xbtn') && $('.xbtn').parentElement,
    t: 'Extra work lets a few lads spend time on one thing of their own, on top of the drill.'
  },
  {
    who: 'asst',
    tab: 'tactics',
    intro: 1,
    at: () => $('[data-f]') && $('[data-f]').parentElement,
    t: 'Formation and style. A new style takes a few weeks of training before they are comfortable with it.'
  },
  {
    who: 'asst',
    tab: 'tactics',
    at: () => $('[data-crn]') && $('[data-crn]').parentElement,
    t: 'Who takes the penalties, free kicks and corners, and what they try to do with them.'
  },
  {
    who: 'chair',
    tab: 'club:over',
    at: () => $('.cashc'),
    t: 'Where the money stands, and how we are doing against what the board expects.'
  },
  {
    who: 'scout',
    tab: 'club:mkt',
    intro: 1,
    at: () => $('.mfil') || $('#panel'),
    t: 'These are the players I have heard about. Put one on the watch list and give me a week, and I can tell you a lot more.'
  },
  {
    who: 'chair',
    tab: 'club:league',
    at: () => $('#panel table'),
    t: 'Eight clubs, and we play everyone home and away. Tap a club to see how they like to play.'
  },
  {
    who: 'ground',
    tab: 'club:fac',
    intro: 1,
    at: () => $('.facg'),
    t: 'Anything you build costs money and takes a few weeks. While the work is going on, that part of the club works less well.'
  },
  {
    who: 'chair',
    tab: 'club:con',
    at: () => $('#panel'),
    t: 'Players in the last year of their deal. Agree a new one or they leave in the summer.'
  },
  {
    who: 'chair',
    tab: 'club:money',
    at: () => $('#panel'),
    t: 'Every pound in and out, week by week.'
  },
  {
    who: 'chair',
    tab: 'today',
    intro: 2,
    at: () => $('#next'),
    t: 'Play the next day from here when you are ready. Keep the wages under the limit and we will get on fine.'
  }
];
let tourSteps = null,
  tourI = 0,
  tourWalk = false, // the full tour: he walks to each screen himself
  tourEl = null,
  tourHL = null;
const tourOn = () => !!tourSteps;
const TAB_NAME = { today: 'Today', squad: 'Squad', train: 'Training', tactics: 'Tactics', club: 'Club' };
/* where he is now, in the same terms as a step's tab */
const tourHere = () => (tab === 'club' ? `club:${clubSub}` : tab);
const placeName = t => {
  const [a, b] = t.split(':');
  return b ? `Club · ${CLUB_SUBS.find(x => x[0] === b)[1]}` : TAB_NAME[a];
};
/* does he still have to go somewhere for this step? Today is always in view on a wide screen */
const tourAway = s => !(s.tab === 'today' && wide()) && tourHere() !== s.tab;
/* the full tour, after founding a club */
function startTour() {
  tourSteps = TOUR.filter(s => s.intro);
  tourI = 0;
  tourWalk = true;
  showTour();
}
/* the ?: just this screen */
function helpTour() {
  const here = tab === 'club' ? `club:${clubSub}` : wide() && tab === 'today' ? 'squad' : tab,
    list = TOUR.filter(s => s.tab === here && s.intro !== 2);
  tourSteps = list.length ? list : TOUR.filter(s => s.intro === 1);
  tourI = 0;
  tourWalk = false;
  showTour();
}
function endTour() {
  tourSteps = null;
  G.toured = 1;
  save();
  clearTour();
  renderHub();
}
function clearTour() {
  if (tourHL) tourHL.classList.remove('tourhl');
  tourHL = null;
  if (tourEl) tourEl.remove();
  tourEl = null;
  document.body.classList.remove('touring');
}
function tourBubble(who, place, text, buttons) {
  tourEl = document.createElement('div');
  tourEl.id = 'tour';
  tourEl.innerHTML = `<div class="tplace">${place}</div>${sayer(who, text)}<div class="tbtn">${buttons}</div>`;
  document.body.appendChild(tourEl);
}
function tourMark(el) {
  if (!el) return;
  el.classList.add('tourhl');
  tourHL = el;
}
/* desktop: the bubble sits next to what it points at; phone: along the bottom */
function tourPlace(el) {
  if (!tourEl) return;
  if (wide() && el) {
    const r = el.getBoundingClientRect(),
      w = 340,
      right = r.right + 16 + w < innerWidth,
      x = right ? r.right + 16 : Math.max(16, r.left - w - 16);
    tourEl.classList.add('side');
    tourEl.style.left = `${Math.min(x, innerWidth - w - 16)}px`;
    tourEl.style.top = `${clamp(r.top, 16, innerHeight - 260)}px`;
  }
  tourEl.classList.add('in');
}
function showTour() {
  clearTour();
  if (!tourOn()) return;
  const s = tourSteps[tourI],
    n = tourSteps.length,
    skip = `<button class="opt" data-tour="skip">${tourWalk ? 'Skip tour' : 'Close'}</button>`;
  document.body.classList.add('touring');
  /* first he goes there himself: point at the tab (then the Club section) and wait for the tap */
  if (tourWalk && tourAway(s)) {
    const [a, b] = s.tab.split(':'),
      top = tab !== a,
      btn = top ? $(`#tabs [data-t="${a}"]`) : $(`[data-cs="${b}"]`),
      name = top ? TAB_NAME[a] : CLUB_SUBS.find(x => x[0] === b)[1];
    tourMark(btn);
    if (btn) btn.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    tourBubble(
      s.who,
      placeName(tourHere()),
      top
        ? `Let's have a look at ${name}. Tap it ${wide() ? 'up here' : 'down here'}.`
        : `Now ${name}, along the top.`,
      `<span></span>${skip}`
    );
    tourPlace(btn);
    return;
  }
  if (tourAway(s)) goTo(s.tab);
  else if (s.tab === 'today' && wide()) renderPanel();
  const el = s.at();
  tourMark(el);
  tourBubble(
    s.who,
    placeName(s.tab),
    s.t,
    `<span>${n > 1 ? `${tourI + 1} of ${n}` : ''}</span>${tourI < n - 1 ? skip : ''}<button class="opt pri" data-tour="next">${tourI === n - 1 ? 'Done' : 'Next'}</button>`
  );
  /* he arrives at the top of the screen; it then scrolls gently to the part being explained */
  if (el) {
    scrollTo({ top: 0, behavior: 'instant' });
    /* a tall part is shown from its top, a small one in the middle of the screen */
    const tall = el.getBoundingClientRect().height > innerHeight * 0.55;
    setTimeout(() => el.scrollIntoView({ block: tall ? 'start' : 'center', behavior: 'smooth' }), 120);
    setTimeout(() => tourPlace(el), 650);
  } else tourPlace(null);
}
if (typeof addEventListener === 'function')
  document.addEventListener('click', e => {
    if (!tourOn()) return;
    const b = e.target.closest('[data-tour]');
    if (b) {
      if (b.dataset.tour === 'skip' || ++tourI >= tourSteps.length) return endTour();
      return showTour();
    }
    /* waiting for him to tap a tab: once he's there (or one level closer), carry on */
    if (tourWalk && tourHL && !tourEl.querySelector('[data-tour="next"]')) showTour();
  });

/* ----- pointers on Today ----- */
/* each: a key (shown once a season), who says it, when it applies, the words, and where it takes you */
const POINTERS = [
  {
    k: 'build',
    who: 'ground',
    when: C => G.pre > 0 && !C.build && C.cash >= 600,
    t: () =>
      'Pre-season is the quiet time for building work. If we start now, most of it is done before the first home game.',
    go: 'club:fac'
  },
  {
    k: 'fans',
    who: 'chair',
    when: C => G.pre > 0 && fl('fan') < 2 && C.cash >= FAC.find(f => f.k === 'fan').cost[fl('fan')],
    t: () =>
      'The bar and the shop pay for themselves over a season. I would rather have them open before we kick off.',
    go: 'club:fac'
  },
  {
    k: 'style',
    who: 'asst',
    when: () => {
      const T = US();
      return (T.fam[T.tactic.style] || 0) < 45 && G.day < 2;
    },
    t: () => {
      const T = US();
      return `The lads don't know how we want to play yet. A session or two on ${esc(STYLES[T.tactic.style].name)} would help.`;
    },
    go: 'train'
  },
  {
    k: 'extra',
    who: 'asst',
    when: () => G.day < 2 && trainPlan(US()).pf.length === 0 && (G.week >= 1 || G.pre > 0),
    t: () => 'Nobody is doing extra work this week. A couple of the younger lads would get a lot out of it.',
    go: 'train'
  },
  {
    k: 'setp',
    who: 'asst',
    when: () => G.day === 2 && G.week === 0 && G.pre === 0,
    t: () => 'First league game today. Have a look at who takes the free kicks and corners before we go.',
    go: 'tactics'
  },
  {
    k: 'window',
    who: 'scout',
    when: () => winOpen() && !(G.watch && G.watch.length),
    t: () => 'The window is open and I am not watching anyone yet. Give me a name or two.',
    go: 'club:mkt'
  },
  {
    k: 'medic',
    who: 'chair',
    when: () => US().squad.filter(p => p.inj > 0).length >= 3 && fl('med') < 2,
    t: () => 'Three injured at once. The physio keeps telling me the medical room is too small.',
    go: 'club:fac'
  }
];
/* today's pointer: the first that applies and hasn't been seen this season */
function pointerToday() {
  if (!G.club || tourOn()) return null;
  const seen = (G.ptr = G.ptr || {});
  for (const P of POINTERS) if (seen[P.k] !== G.season && P.when(G.club)) return P;
  return null;
}
function pointerHTML() {
  const P = pointerToday();
  return P
    ? `<div class="ptr">${sayer(P.who, P.t())}<div class="tbtn"><button class="opt" data-ptr="${P.k}" data-pgo="${P.go}">Show me</button><button class="opt" data-ptr="${P.k}">Thanks</button></div></div>`
    : '';
}
function pointerClick(e) {
  const b = e.target.closest('[data-ptr]');
  if (!b) return false;
  (G.ptr = G.ptr || {})[b.dataset.ptr] = G.season;
  save();
  if (b.dataset.pgo) goTo(b.dataset.pgo);
  else renderAttn();
  return true;
}
