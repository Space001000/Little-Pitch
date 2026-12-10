// Runs the game's own source files in Node, with a do-nothing stand-in for the browser (DOM, canvas, storage).
// Nothing is drawn; the match engine runs exactly as in the page, so a seed gives the same match here as there.
import {readFileSync,readdirSync} from 'node:fs';
import vm from 'node:vm';
const SRC=new URL('../../src/js/',import.meta.url);

/* a stand-in for every browser object: any property is another stand-in, calling one returns one,
   and it turns into 0 or '' where a number or text is needed */
function stub(){const f=function(){};let p;p=new Proxy(f,{
 get:(t,k)=>k===Symbol.toPrimitive?(h=>h==='number'?0:''):k in t&&k!=='prototype'?t[k]:p,
 apply:()=>p,construct:()=>p,set:()=>true});return p}

export function createSim({extra=''}={}){
 const S=stub(),store={};
 const ctx={console,Math,JSON,Date,Map,Set,Array,Object,Number,String,Symbol,Proxy,Promise,Error,parseInt,parseFloat,isNaN,Infinity,
  document:S,ResizeObserver:function(){return S},devicePixelRatio:1,performance:{now:()=>0},
  requestAnimationFrame:()=>0,cancelAnimationFrame:()=>{},
  localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}}};
 ctx.scrollTo=()=>{};ctx.window=ctx;vm.createContext(ctx);
 const files=readdirSync(SRC).filter(f=>f.endsWith('.js')).sort();
 const code=files.map(f=>readFileSync(new URL(f,SRC),'utf8')).join('\n')+'\n'+extra+'\n;globalThis.__lp=window.__lp;';
 vm.runInContext(code,ctx,{filename:'little-pitch.js'});
 return ctx.__lp;
}

/* play one whole match from a league seed and a match seed; skipping is identical to watching */
export function playMatch(L,leagueSeed,matchSeed){
 L.seedRng(leagueSeed);L.freshGame();L.nextSeed=matchSeed;L.startMatch();L.stopLoop();
 const M=L.M;M.skip=true;let n=0;
 while(M.state!=='ft'&&n++<200000){if(M.state==='ht'){L.closeModal();M.state='play';L.kickoff(1);continue}if(M.replay){L.endReplay();continue}L.step()}
 L.closeModal();return M;
}
export const fingerprint=(s,M,L)=>{const b=M.ball;return [s,M.score.join('-'),M.shots.join('/'),M.poss.map(x=>x.toFixed(2)).join('/'),M.t.toFixed(2),b.x.toFixed(3),b.y.toFixed(3),L.R().toFixed(8)].join(' ')};
