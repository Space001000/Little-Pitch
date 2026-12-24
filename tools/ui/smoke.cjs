/* UI smoke test: opens the built index.html on a phone and a desktop viewport, visits every
   new-club screen, tab and Club section, swaps two players, opens the extra-work sheet, plays a match to full time.
   Fails on any page error or horizontal overflow. Screenshots go to tools/ui/out/ (not committed).
   Keep this in step with the UI: when a screen, id or data attribute changes, change it here too. */
const { chromium, devices } = require('playwright');
const path = require('path');
const fs = require('fs');
const OUT = path.join(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });
const URL = 'file://' + path.resolve(__dirname, '../../index.html');
(async () => {
  const b = await chromium.launch();
  let bad = 0;
  for (const [tag, ctx] of [
    ['phone', { ...devices['iPhone 13'] }],
    ['desktop', { viewport: { width: 1280, height: 860 } }]
  ]) {
    const c = await b.newContext(ctx),
      p = await c.newPage(),
      errs = [],
      over = [];
    p.on('pageerror', e => errs.push(e.message));
    const shot = n => p.screenshot({ path: `${OUT}/${tag}-${n}.png`, fullPage: true });
    const overflow = async n => {
      const k = await p.evaluate(
        () =>
          [...document.querySelectorAll('body *')].filter(e => {
            const r = e.getBoundingClientRect();
            if (!r.width || r.right <= innerWidth + 1) return false;
            for (let a = e.parentElement; a; a = a.parentElement) {
              const o = getComputedStyle(a).overflowX;
              if (o === 'auto' || o === 'scroll' || o === 'hidden') return false;
            }
            return true;
          }).length
      );
      if (k) over.push(`${n}: ${k}`);
    };
    const tab = t => p.click(`#tabs [data-t="${t}"]`);
    await p.goto(URL);
    await p.evaluate(() => localStorage.clear());
    await p.reload();
    await p.waitForTimeout(400);
    // a fresh load opens the new-club screens: go through all of them once (phone), or skip (desktop)
    if (tag === 'phone') {
      for (const n of ['welcome', 'story', 'club', 'league', 'board', 'squad']) {
        await shot('onb-' + n);
        await overflow('onb-' + n);
        if (n === 'story') await p.click('#onb [data-o="story"][data-v="under"]');
        if (n === 'club') {
          /* the dice give another club and stadium name */
          for (const [b, i] of [
            ['dname', '#oName'],
            ['dground', '#oGround']
          ]) {
            const was = await p.inputValue(i);
            await p.click(`#onb [data-o="${b}"]`);
            if ((await p.inputValue(i)) === was) errs.push(`${b}: the name did not change`);
          }
          await shot('onb-club-dice');
          await p.fill('#oName', 'Harbour Wanderers');
          await p.click('#onb [data-o="dice"]');
        }
        if (n === 'squad') {
          const was = await p.textContent('#onb .oprev');
          if (!/was the manager here/.test(was)) throw new Error('no previous manager on the squad screen');
          let now = was;
          for (let i = 0; i < 4 && now === was; i++) {
            await p.click('#onb [data-o="dsquad"]');
            now = await p.textContent('#onb .oprev');
          }
          if (now === was) throw new Error('the squad dice rolled nothing new');
        }
        await p.click('#onb [data-o="next"], #onb [data-o="done"]');
      }
    } else await p.click('#onb [data-o="quick"]');
    if (!(await p.evaluate(() => document.getElementById('onb').hidden)))
      errs.push('new-club screens still open');
    /* the guided tour: after founding on the phone it runs by itself; on desktop the ? starts it */
    /* phone: the full tour after founding (it asks him to tap each tab himself); desktop: the ? explains the
       screen you're on (Squad: 3 steps) */
    if (tag !== 'phone') await p.click('#helpBtn');
    for (let i = 0, said = 0; i < 45 && (await p.$('#tour')); i++) {
      await p.waitForTimeout(1100);
      if (!(await p.$('.tourhl'))) errs.push(`tour: nothing highlighted at bubble ${i + 1}`);
      if (await p.$('[data-tour="next"]')) {
        said++;
        await shot('tour-' + said);
        await p.click('[data-tour="next"]');
      } else {
        await shot('tour-go-' + (i + 1));
        await p.click('.tourhl');
      }
    }
    if (await p.$('#tour')) errs.push('tour: still open after the last step');
    /* a pointer from someone at the club on Today, in pre-season with money in the bank */
    if (tag === 'phone') await p.click('#tabs [data-t="today"]');
    if (!(await p.$('.ptr'))) errs.push('no pointer on Today in pre-season');
    else {
      await shot('pointer');
      await p.click('.ptr [data-ptr]:not([data-pgo])');
    }
    /* the market's filters, while the pre-season window is open: a position, a sort and the affordability toggle */
    await p.click('#tabs [data-t="club"]');
    await p.click('[data-cs="mkt"]');
    {
      await p.click('[data-mf="DF"]');
      await p.selectOption('#mkS', 'fee');
      await p.click('[data-mt="aff"]');
      await shot('club-mkt-filtered');
      await overflow('club-mkt-filtered');
      await p.click('[data-mf="all"]');
      await p.click('[data-mt="aff"]');
    }
    if (tag === 'phone') await p.click('#tabs [data-t="today"]');
    if (await p.$('#youthDone')) await p.click('#youthDone');
    for (let k = 0; k < 3 && (await p.evaluate(() => __lp.G.pre > 0)); k++) {
      await p.click('#dRest');
      await p.click('#dRest');
      await p.click('#preSkip');
    }
    await shot('today');
    await overflow('today');
    await tab('squad');
    await p.click('.lpitch .dot[data-i="3"]');
    await p.click('.bench [data-i="11"]');
    /* wingers have a group of their own, and midfield means DM, CM and AM */
    await p.click('[data-sqf="W"]');
    if (await p.evaluate(() => __lp.G.teams[0].squad.filter(q => q.np === 'W').length !== document.querySelectorAll('.pc').length))
      errs.push('the W filter should list exactly the wingers');
    await p.click('[data-sqf="MF"]');
    await shot('squad');
    await overflow('squad');
    await p.click('.pc >> nth=0');
    await p.click('#cardX');
    await tab('train');
    await p.click('[data-fo="drib"]');
    await p.click('.xbtn >> nth=1');
    await p.click('#mcard [data-pfset="sho"]');
    await shot('train');
    await overflow('train');
    /* the list's filters: one position, a sort, then Extra work only (the player just given extra work) */
    await p.click('[data-trf="MF"]');
    await p.selectOption('#trS', 'grow');
    await shot('train-filtered');
    await overflow('train-filtered');
    await p.click('[data-trf="all"]');
    await p.click('[data-trx]');
    if ((await p.locator('.trow').count()) !== 1) errs.push('Extra work filter should show one player');
    await p.click('[data-trx]');
    await p.selectOption('#trS', 'pos');
    await tab('tactics');
    await p.click('[data-f="4-3-3"]');
    await p.click('[data-s="counter"]');
    await shot('tactics');
    await overflow('tactics');
    /* player instructions: from the squad's swap bar, which ends the swap, then set one and see the mark */
    await tab('squad');
    await p.click('.lpitch .dot[data-i="9"]');
    await p.click('#insGo');
    if (await p.evaluate(() => document.querySelector('#hub').dataset.tab !== 'tactics'))
      errs.push('Instructions button should open Tactics');
    await p.click('#insEd [data-insk="sho"][data-insv="1"]');
    await p.click('#insEd [data-insk="pas"][data-insv="-1"]');
    if (!(await p.locator('#insEd [data-insk="drb"][data-insv="1"][disabled]').count()))
      errs.push('a third instruction should be disabled');
    if (!(await p.locator('.insw .dot .insm').count())) errs.push('no instruction mark on the line-up');
    await shot('tactics-ins');
    await overflow('tactics-ins');
    await p.click('.insw .dot[data-ins="2"]');
    await tab('squad');
    if (await p.locator('.lpitch .dot.sel').count())
      errs.push('a swap was still in progress after Instructions');
    await tab('tactics');
    /* a formation with roles: the line-up shows the number 10 and the holding mids */
    await p.click('[data-f="4-2-3-1"]');
    await tab('squad');
    if ((await p.locator('.lpitch .dot').count()) !== 11) throw new Error('line-up should show 11 players');
    if (!(await p.locator('.lpitch .dot .ps', { hasText: 'AM' }).count()))
      throw new Error('no AM spot in 4-2-3-1');
    await shot('squad-4231');
    await overflow('squad-4231');
    await tab('tactics');
    await tab('club');
    for (const s of ['over', 'mkt', 'league', 'cup', 'fac', 'con', 'money']) {
      await p.click(`[data-cs="${s}"]`);
      await shot('club-' + s);
      await overflow('club-' + s);
    }
    /* a club's page: its squad, one player, have him watched, ask his price */
    await p.click('[data-cs="league"]');
    await p.click('#panel [data-clb] >> nth=0');
    if ((await p.locator('#mcard .cprow').count()) < 14) errs.push('club page shows no full squad');
    await shot('clubpage');
    await overflow('clubpage');
    await p.click('#mcard .cprow >> nth=8');
    await shot('clubplayer');
    await p.click('#mcard [data-cpw]');
    if (await p.$('#mcard [data-cpa]')) {
      await p.click('#mcard [data-cpa]');
      if (!(await p.$('#mcard [data-buy]'))) errs.push('no price after asking about a player');
    }
    await shot('clubplayer2');
    await overflow('clubplayer2');
    await p.click('#mcard [data-cpb]');
    await p.click('#mcard [data-cpx]');
    await p.click('[data-cs="over"]');
    await p.click('[data-o="edit"]');
    await p.click('#onb [data-o="a1"] >> nth=0');
    await shot('club-edit');
    await p.click('#onb [data-o="cancel"]');
    if (tag === 'phone') await tab('today');
    await p.click('#dTrain');
    /* the session's result is a training report card */
    if (!(await p.locator('.res.rep').count())) throw new Error('no training report after a session');
    await shot('report');
    await overflow('report');
    await p.click('#dRest');
    /* the match plan: a dial and a job before kick-off, for this match only */
    await p.click('[data-gpo]');
    await p.click('#mcard [data-gpd="line:-1"]');
    await p.click('#mcard .gpp [data-gpp] >> nth=9');
    await p.click('#mcard .gpa >> nth=0');
    if ((await p.locator('#mcard [data-gpj]').count()) !== 1) errs.push('no job after asking a player something');
    await shot('plan-pre');
    /* a man on their striker, before kick-off */
    await p.click('#mcard [data-gpv="them"]');
    await p.click('#mcard .gpp .dng');
    await p.click('#mcard [data-gpon^="mark"] >> nth=0');
    if ((await p.locator('#mcard [data-gpj]').count()) !== 2) errs.push('no man-marking job');
    await shot('plan-mark');
    await overflow('plan-mark');
    await overflow('plan-pre');
    const xi = await p.evaluate(() => __lp.G.teams[0].squad.map(q => q.id).join());
    await p.click('#mcard [data-gpgo]');
    await p.waitForTimeout(1500);
    await shot('match');
    await overflow('match');
    /* the names button switches, and the whole row fits */
    await p.click('#names');
    if ((await p.getAttribute('#names', 'aria-pressed')) !== 'false') errs.push('names button does not switch off');
    await p.click('#names');
    if (await p.evaluate(() => { const c = document.querySelector('#match .ctl'); return c.scrollWidth > c.clientWidth + 1; }))
      errs.push('match buttons do not fit');
    /* the marker has been told: he follows his man on the pitch */
    if (!(await p.evaluate(() => { for (let i = 0; i < 300; i++) if (__lp.M.state === 'play' && !__lp.M.replay) __lp.step(); return __lp.M.ms.some(m => m.ti === 0 && m.man && m.man.ti === 1); })))
      errs.push('nobody is man-marking');
    /* a substitution waits for the next dead ball; on a phone the plan opens over the match */
    const pl = tag === 'phone' ? '#mcard' : '#planSide';
    if (tag === 'phone') await p.click('#planBtn');
    await p.click(`${pl} [data-gpt="subs"]`);
    await p.click(`${pl} .gpp [data-gpp] >> nth=8`);
    await p.click(`${pl} [data-gpin]:not([disabled]) >> nth=0`);
    if ((await p.evaluate(() => __lp.M.wait.length + '/' + __lp.M.subs[0])) !== '1/0')
      errs.push('the substitute is not waiting on the touchline');
    await shot('plan-subs');
    await overflow('plan-subs');
    if (tag === 'phone') await p.click('#mcard [data-gpgo]');
    await p.click('#skip');
    await p.waitForSelector('#modal.on #ftGo', { timeout: 60000 });
    if ((await p.evaluate(() => __lp.M.subs[0])) < 1) errs.push('the substitute never came on');
    if ((await p.evaluate(() => __lp.G.teams[0].squad.map(q => q.id).join())) !== xi)
      errs.push('the line-up changed after the match');
    await shot('fulltime');
    await p.click('#ftGo');
    /* week 2: the first round of the cup on Wednesday, forced level so it goes to penalties */
    if (!(await p.$('#next [data-go="club:cup"]'))) errs.push('no line about the cup tie on Today');
    await shot('today-cupweek');
    await p.click('#dRest');
    if (!(await p.$('#kickC'))) throw new Error('no cup tie on Wednesday of week 2');
    await shot('today-cup');
    await overflow('today-cup');
    /* a good man on the bench has been left out for a while: after this one he asks for games */
    const benched = await p.evaluate(() => {
      const G = __lp.G,
        b = G.teams[0].squad.slice(11).find(q => q.pos !== 'GK' && !(q.inj > 0));
      for (const k of ['pac', 'sho', 'pas', 'tac', 'drb', 'tec', 'str', 'sta']) b[k] = 85;
      Object.assign(b, { age: 24, out: 6, lastYr: false, trial: false });
      /* every starter available, or he would be put in the team before kick-off */
      for (const q of G.teams[0].squad.slice(0, 11)) Object.assign(q, { inj: 0, ban: 0, cban: 0 });
      return b.name;
    });
    await p.click('#kickC');
    await p.evaluate(() => {
      const L = __lp;
      L.M.skip = true;
      for (let n = 0; n < 60000 && !L.M.so; n++) {
        if (L.M.half === 2 && L.M.t > 380) L.M.score[1] = L.M.score[0];
        L.step();
      }
      /* three kicks in, the fourth about to be taken */
      for (let n = 0; n < 9000 && L.M.so.kicks.flat().length < 3; n++) L.step();
      for (let n = 0; n < 900 && L.M.so.ph !== 'run'; n++) L.step();
      L.M.skip = false;
    });
    await p.waitForTimeout(500);
    await shot('shootout');
    await overflow('shootout');
    await p.click('#skip');
    await p.waitForSelector('#modal.on #ftGo', { timeout: 60000 });
    if (!(await p.$('.ftp'))) errs.push('no penalties line on the cup full-time card');
    if (!(await p.textContent('#mcard')).includes('came to see you'))
      errs.push(
        'the benched man did not ask for games: ' +
          (await p.evaluate(n => {
            const q = __lp.G.teams[0].squad.find(x => x.name === n);
            return JSON.stringify({
              out: q.out,
              mins: q.mins,
              inj: q.inj,
              xi: __lp.G.teams[0].squad.indexOf(q),
              pos: q.pos
            });
          }, benched))
      );
    if (!(await p.evaluate(() => __lp.G.teams[0].squad.some(q => q.mins >= 90))))
      errs.push('no minutes counted');
    await shot('fulltime-cup');
    await overflow('fulltime-cup');
    await p.click('#ftGo');
    if (!(await p.textContent('#attn')).includes(`Wants to play more: ${benched}`))
      errs.push('no line about him on Today');
    await shot('today-asks');
    await tab('squad');
    await shot('squad-asks');
    await tab('club');
    await p.click('[data-cs="cup"]');
    await shot('club-cup-after');
    await overflow('club-cup-after');
    console.log(tag, errs.length || over.length ? 'FAIL' : 'ok', errs, over);
    if (errs.length || over.length) bad++;
    await c.close();
  }
  await b.close();
  process.exit(bad ? 1 : 0);
})();
