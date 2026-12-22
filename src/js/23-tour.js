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
    kit = {
      shirt: c,
      shorts: k === 'asst' || k === 'youth' ? T.col2 : '#2a2f3a',
      sock: '#2a2f3a',
      plain: true
    };
  return sprite(s, kit, 'i').toDataURL();
}
const sayer = (k, text) =>
  `<div class="say"><img src="${staffFace(k)}" alt=""><div><b>${esc(staff(k).name)}</b><small>${STAFF_ROLE[k][0]}</small><p>${text}</p></div></div>`;

/* ----- the tour ----- */
/* every step belongs to a screen ('club:mkt' is a section of Club). The full tour after founding takes the
   steps marked intro, in order; the ? in the header shows only the steps for the screen you're on. */
const TOUR = [
  /* Today */
  {
    who: 'chair',
    tab: 'today',
    intro: 1,
    at: () => $('#next'),
    t: 'This card shows what is coming up. Monday and Wednesday are for training, Saturday is the match. You play each day from here.'
  },
  {
    who: 'chair',
    tab: 'today',
    intro: 1,
    at: () => $('#attn'),
    t: 'Anything that needs you turns up here, and now and then one of us will have a suggestion. Tap a line to go straight to it.'
  },
  /* Squad */
  {
    who: 'asst',
    tab: 'squad',
    intro: 1,
    at: () => $('.lpitch'),
    t: 'This is who starts on Saturday. Tap a player and then another to swap them. The number under each one is how good he is in that spot, and red means he is out of position.'
  },
  {
    who: 'asst',
    tab: 'squad',
    intro: 1,
    at: () => $('.bench'),
    t: 'The bench. These are the lads you can bring on during a match. Tap one and then a starter to swap them.'
  },
  {
    who: 'asst',
    tab: 'squad',
    intro: 1,
    at: () => $('.pcards'),
    t: 'The whole squad. Tap a name for his card: his stats, how fast he learns, his traits once we know them, and how fit he is.'
  },
  /* Training */
  {
    who: 'asst',
    tab: 'train',
    intro: 1,
    at: () => $('.drills'),
    t: 'On training days you pick one drill for the whole squad. Each one works on a couple of things, shown under its name.'
  },
  {
    who: 'asst',
    tab: 'train',
    intro: 1,
    at: () => $('[data-int]') && $('[data-int]').parentElement,
    t: 'How hard they work. Hard sessions teach more but tire them out, and there is a small risk of a knock. Go easy before a match.'
  },
  {
    who: 'asst',
    tab: 'train',
    intro: 1,
    at: () => $('.trows'),
    t: 'Extra work. A few players can spend time on one thing of their own, on top of the drill. The arrows next to a stat show how quickly he picks that up, once we have seen enough of him.'
  },
  /* Tactics */
  {
    who: 'asst',
    tab: 'tactics',
    intro: 1,
    at: () => $('.forms'),
    t: 'The formation. It decides which positions the eleven on the Squad page play.'
  },
  {
    who: 'asst',
    tab: 'tactics',
    intro: 1,
    at: () => $('.stys'),
    t: 'How we play. A new style takes a few weeks of training before the lads are comfortable with it. The bar shows how well they know each one.'
  },
  {
    who: 'asst',
    tab: 'tactics',
    intro: 1,
    at: () => $('[data-m]') && $('[data-m]').parentElement,
    t: 'Defensive sits deeper and takes fewer risks, attacking pushes on. You can change it during a match too.'
  },
  {
    who: 'asst',
    tab: 'tactics',
    intro: 1,
    at: () => $('.lpitch.sm'),
    t: 'Tap a player here to ask him for more or less of something: shooting, passing, running at people, cutting inside. Some follow orders better than others.'
  },
  {
    who: 'asst',
    tab: 'tactics',
    intro: 1,
    at: () => $('.spk'),
    t: 'Who takes the penalties, free kicks and corners, and what they try to do with them. Left on auto, the best man on the pitch takes them.'
  },
  /* Club */
  {
    who: 'chair',
    tab: 'club:over',
    intro: 1,
    at: () => $('.cashc'),
    t: 'Where the money stands. If it runs out, transfers and building work stop until it comes back.'
  },
  {
    who: 'chair',
    tab: 'club:over',
    intro: 1,
    at: () => $('.clubg'),
    t: 'Keep the wages under the limit, and this is where we are against the target the board set. The supporters come with results, and pay at the gate.'
  },
  {
    who: 'scout',
    tab: 'club:mkt',
    intro: 1,
    at: () => ($('[data-mshow]') && $('[data-mshow]').closest('.res')) || $('.mfil'),
    t: 'When I think we are short somewhere, I will say so here, with a name.'
  },
  {
    who: 'scout',
    tab: 'club:mkt',
    intro: 1,
    at: () => $('.mlist') || $('.mfil') || $('#panel'),
    t: 'These are the players I have heard about. Tap Scout next to one and give me a week, and I can tell you a lot more. You can only sign players while the window is open.'
  },
  {
    who: 'scout',
    tab: 'club:mkt',
    at: () => $('[data-lst]') && $('[data-lst]').parentElement,
    t: 'List a player here and other clubs start bidding during a window.'
  },
  {
    who: 'chair',
    tab: 'club:league',
    at: () => $('#panel table'),
    t: 'Eight clubs, and we play everyone home and away. Tap a club to see how they like to play.'
  },
  {
    who: 'chair',
    tab: 'club:cup',
    at: () => $('#panel .ctie') || $('#panel .note'),
    t: 'The County Cup is on four Wednesdays in the season. The bigger clubs from the leagues above are in it, and some of the local sides. Lose once and we are out.'
  },
  {
    who: 'ground',
    tab: 'club:fac',
    intro: 1,
    at: () => $('.facg'),
    t: 'Anything you build costs money and takes a few weeks. While the work is going on, that part of the club works less well. One job at a time.'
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
    t: () =>
      wide()
        ? 'This card stays on the left whatever screen you are on. Play the next day from it when you are ready, and press the ? at the top if you want any screen explained again.'
        : 'Back on Today. Play the next day from this card when you are ready, and press the ? at the top if you want any screen explained again.'
  }
];
let tourShown = '',
  tourSteps = null,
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
  tourShown = '';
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
  tourShown = '';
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
    typeof s.t === 'function' ? s.t() : s.t,
    `<span>${n > 1 ? `${tourI + 1} of ${n}` : ''}</span>${tourI < n - 1 ? skip : ''}<button class="opt pri" data-tour="next">${tourI === n - 1 ? 'Done' : 'Next'}</button>`
  );
  /* he arrives at the top of the screen; it then scrolls gently to the part being explained */
  if (el) {
    if (tourShown !== tourHere()) scrollTo({ top: 0, behavior: 'instant' });
    tourShown = tourHere();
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
    k: 'newnp',
    who: 'asst',
    when: () => G.npDone && G.npDone.s === G.season && US().squad.some(p => p.id === G.npDone.id),
    t: () => {
      const p = US().squad.find(q => q.id === G.npDone.id);
      return `${esc(p.name)} looks at home ${SPOT_AT[p.np]} now. I'd call him a ${NP_NAME[p.np].toLowerCase()} these days.`;
    },
    go: 'squad'
  },
  {
    k: 'tryspot',
    who: 'asst',
    when: () =>
      G.npTry && G.npTry.s === G.season && US().squad.some(p => p.id === G.npTry.id && p.np !== G.npTry.np),
    t: () =>
      spotHint(
        US().squad.find(p => p.id === G.npTry.id),
        G.npTry
      ),
    go: 'squad'
  },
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
    k: 'yellows',
    who: 'asst',
    when: () =>
      G.pre === 0 &&
      US()
        .squad.slice(0, 11)
        .some(p => p.yc === BAN_YELLOWS - 1 && !(p.ban > 0)),
    t: () => {
      const p = US()
        .squad.slice(0, 11)
        .find(q => q.yc === BAN_YELLOWS - 1);
      return `${p.name} is on two yellows. One more and he misses a game.`;
    },
    go: 'squad'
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
