const {chromium}=require('playwright');
const B=+process.argv[2]||2,FORM=process.argv[3]||null;
(async()=>{const br=await chromium.launch();const res=[];let all=null;const errs=[];
for(let k=0;k<B;k++){const ctx=await br.newContext();const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+require('path').join(__dirname,'dbg.html'));await p.waitForTimeout(300);
 if(FORM){await p.click('[data-t=tactics]');await p.click(`[data-f="${FORM}"]`);}
 for(let w=0;w<12;w++){await p.click('#kick');await p.click('#skip');const t=(await p.textContent('#mcard')).replace(/\s+/g,' ');const m=t.match(/(\d+) – (\d+)/);res.push([+m[1],+m[2]]);await p.click('#ftGo');}
 const DB=await p.evaluate(()=>{const D=window.DB;D.passes.forEach(x=>delete x.recv);D.spells.forEach(x=>delete x.m);return JSON.parse(JSON.stringify(D,(k,v)=>v&&typeof v==="object"&&v.p&&v.ti!==undefined?undefined:v))});
 if(!all)all=DB;else{for(const key of ['passes','shots','spells','chains','samples'])all[key]=all[key].concat(DB[key]);for(const g of ['tk','ev','runs','engS'])for(const q in DB[g])all[g][q]=(all[g][q]||0)+DB[g][q];
  for(const r in DB.dec){all.dec[r]=all.dec[r]||{};for(const q in DB.dec[r])all.dec[r][q]=(all.dec[r][q]||0)+DB.dec[r][q]}
  for(const r in DB.players){const A=all.players[r]=all.players[r]||{n:0,dist:0,spr:0,fit:0};for(const q in DB.players[r])A[q]+=DB.players[r][q]}}
 await ctx.close()}
require('fs').writeFileSync(`db_${FORM||'base'}.json`,JSON.stringify({res,DB:all}));console.log('done',res.length,errs);await br.close()})();
