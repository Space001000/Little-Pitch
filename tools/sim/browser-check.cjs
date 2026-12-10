// Plays the baseline's seeded matches in the real page (Playwright + Chromium) and compares them with
// tools/sim/baseline.txt, which check.mjs makes in Node. Same lines means the browser and Node play identical matches.
// Usage: node tools/sim/browser-check.cjs [file.html] [nSeeds, default 30] [mode: skip|watch]
const {chromium}=require('playwright'),path=require('path');
(async()=>{
 const file=path.resolve(process.argv[2]||path.join(__dirname,'../../index.html')),N=+process.argv[3]||30,mode=process.argv[4]||'skip';
 const b=await chromium.launch(),p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+file);await p.waitForTimeout(200);
 // a script tag shares the page's global scope (let/const), page.evaluate does not
 await p.addScriptTag({content:`window.__out=(${String((N,mode)=>{const lines=[];
  for(let s=1;s<=N;s++){
   const L=window.__lp;L.seedRng(1000+s);L.freshGame();L.nextSeed=s*7919;L.startMatch();L.stopLoop();const M=L.M;
   M.skip=mode==='skip';let n=0;
   while(M.state!=='ft'&&n++<200000){if(M.state==='ht'){L.closeModal();M.state='play';L.kickoff(1);continue}if(M.replay){L.endReplay();continue}L.step()}
   const b=M.ball;lines.push([s,M.score.join('-'),M.shots.join('/'),M.poss.map(x=>x.toFixed(2)).join('/'),M.t.toFixed(2),b.x.toFixed(3),b.y.toFixed(3),L.R().toFixed(8)].join(' '));
   L.closeModal();}
  return lines})})(${N},${JSON.stringify(mode)});`});const out=await p.evaluate(()=>window.__out);
 if(!out){console.log("ERR",errs);process.exit(1)}
 const base=require('fs').readFileSync(path.join(__dirname,'baseline.txt'),'utf8').trim().split('\n').slice(0,N),bad=out.filter((l,i)=>l!==base[i]);
 console.log(bad.length?`${bad.length}/${N} matches differ from the Node baseline:\n`+bad.slice(0,5).join('\n'):`same: the browser plays all ${N} seeded matches exactly as Node does (${mode})`);if(bad.length)process.exitCode=1;if(errs.length)console.log('ERR',errs);await b.close()})();
