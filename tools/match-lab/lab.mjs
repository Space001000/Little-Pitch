// Match lab: plays seasons of seeded matches headless with instruments attached, then prints a summary.
// node tools/match-lab/lab.mjs [seasons, default 3] [formation, e.g. 3-5-2] [first seed, default 1]
// Each season is a new league, 12 match weeks. Same arguments, same matches: compare before and after a change.
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createSim} from '../sim/headless.mjs';
const B=+process.argv[2]||3,FORM=process.argv[3]&&process.argv[3]!=='-'?process.argv[3]:null,S0=+process.argv[4]||1;
const here=new URL('./',import.meta.url),res=[];let all=null;
const plain=D=>{D.passes.forEach(x=>delete x.recv);D.spells.forEach(x=>delete x.m);
 return JSON.parse(JSON.stringify(D,(k,v)=>v&&typeof v==='object'&&v.p&&v.ti!==undefined?undefined:v))};
for(let k=0;k<B;k++){
 const L=createSim({extra:readFileSync(new URL('hooks.js',here),'utf8')});
 L.seedRng(S0*1000+k);L.freshGame();
 if(FORM)L.setFormation(FORM);
 for(let w=0;w<12;w++){
  L.nextSeed=(S0*1000+k)*100+w;L.startMatch();L.stopLoop();const M=L.M;M.skip=true;let n=0;
  while(M.state!=='ft'&&n++<200000){if(M.state==='ht'){L.closeModal();M.state='play';L.kickoff(1);continue}if(M.replay){L.endReplay();continue}L.step()}
  res.push([M.score[0],M.score[1]]);L.closeModal();
 }
 const DB=plain(L.DB);
 if(!all)all=DB;else{for(let i=0;i<7;i++)all.side[i]+=DB.side[i];for(const key of ['passes','shots','spells','chains','samples'])all[key]=all[key].concat(DB[key]);for(const g of ['tk','ev','runs','engS','gkc','brk'])for(const q in DB[g])all[g][q]=(all[g][q]||0)+DB[g][q];
  for(const r in DB.dec){all.dec[r]=all.dec[r]||{};for(const q in DB.dec[r])all.dec[r][q]=(all.dec[r][q]||0)+DB.dec[r][q]}
  for(const r in DB.players){const A=all.players[r]=all.players[r]||{n:0,dist:0,spr:0,fit:0};for(const q in DB.players[r])A[q]+=DB.players[r][q]}}
}
const out=new URL(`db_${(FORM||'base').replace(/[^\w-]+/g,'_')}_${S0}.json`,here);
writeFileSync(out,JSON.stringify({res,DB:all}));
process.stdout.write(execFileSync('python3',[new URL('crunch.py',here).pathname,out.pathname],{encoding:'utf8'}));
