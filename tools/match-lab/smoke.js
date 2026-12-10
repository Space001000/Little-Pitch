const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').join(__dirname,'../../index.html'));await p.waitForTimeout(300);
const N=+process.argv[2]||10;let tg=0;
for(let w=0;w<N;w++){if(await p.$('#newSeason'))await p.click('#newSeason');if(await p.$('#nsGo'))await p.click('#nsGo');
await p.click('#kick');await p.click('#skip');const t=(await p.textContent('#mcard')).replace(/\s+/g,' ');
const m=t.match(/(\d+) – (\d+).*?(\d+)%Possession(\d+)%(\d+)Shots(\d+)(\d+)On target(\d+)/);console.log(m?m.slice(1).join(' '):t.slice(0,120));if(m)tg+=+m[1]+ +m[2];await p.click('#ftGo');}
console.log('goals/match',tg/N,'ERR',errs);await b.close()})();
