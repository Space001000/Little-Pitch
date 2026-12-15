/* Match lab instruments: runs inside the game's scope (appended after the game's own files by lab.mjs)
   and listens to the engine's events. It only reads match state and never draws from R. */
const DB={side:[0,0,0,0,0,0,0],gkc:{},brk:{n:0,shot:0,goal:0,fast:0,dt:0,cnt:0,cshot:0,cgoal:0},dec:{},passes:[],shots:[],tk:{att:0,jockey:0,win:0,miss:0,poke:0,gk:0},ev:{heavy:0,defl:0,throw:0,gkick:0,corner:0},runs:{FW:0,MF:0,DF:0},spells:[],chains:[],samples:[],cur:null,o:null,spell:null,chain:null,players:{},engS:{yes:0,no:0}};
const RL=m=>m.gk?'GK':m.sl[2],covr=(m)=>{let o=99;for(const q of M.ms)if(q.ti!==m.ti)o=Math.min(o,d2(q,m));return o};
function DBdec(m,ch){const r=RL(m),k=ch.kind||ch.k;(DB.dec[r]=DB.dec[r]||{})[k]=(DB.dec[r][k]||0)+1}
function DBpass(m,tx,ty,recv,kind){const b=M.ball,dr=dir(m.ti),dx=(tx-b.x)*dr,dy=ty-b.y,D=hyp(dx,dy)||1,c=dx/D;
 let lane=99;for(const o of M.ms)if(o.ti!==m.ti)lane=Math.min(lane,segDist(o.x,o.y,b.x,b.y,tx,ty));
 const third=(m.ti?PW-b.x:b.x)/PW;
 DB.cur={kind,fr:RL(m),to:recv?RL(recv):'?',D,dir:c>.5?'fwd':c<-.4?'back':'side',prog:dx,lane,cov:recv?covr(recv):99,third:third<1/3?'def':third<2/3?'mid':'att',run:recv&&recv.run>0?1:0,press:covr(m),recv,t:M.t,out:null};DB.passes.push(DB.cur);DB.lastEv='pass'}
function DBrecv(m,mine){if(mine&&DB.chain&&DB.chain.ti===m.ti)DB.chain.passes++;const p=DB.cur;if(p&&!p.out){p.out=mine?(m===p.recv?'recv':'mate'):'int';p.covR=covr(m);p.dt=M.t-p.t}DB.cur=null}
function DBshot(m,D,kind,out,wood,press){const b=M.ball;DB.shots.push({D,kind,out,wood,press,role:RL(m),ang:Math.abs(PH/2-b.y)/Math.max(D,1)});DB.lastEv='shot';if(DB.cur&&!DB.cur.out)DB.cur.out='?'}
function DBout(k){DB.ev[k]++;if(DB.cur&&!DB.cur.out)DB.cur.out='out';DB.cur=null;DB.lastEv=DB.lastEv||'out'}
function DBtick(){
 const b=M.ball,o=b.owner;
 for(const m of M.ms){m.dist=(m.dist||0)+hyp(m.x-(m.px??m.x),m.y-(m.py??m.y));m.spr=(m.spr||0)+(hyp(m.vx,m.vy)>5.5?DT:0)}
 if(o!==DB.o){if(DB.spell){const s=DB.spell,pm=s.m;s.dur=M.t-s.t;s.prog=((pm.ti?PW-pm.x:pm.x)-s.x0);s.end=o&&o.ti===pm.ti&&DB.lastEv!=='pass'?'?':DB.lastEv||'lost';/* the clock restarts at half-time: a spell across it has no length */if(s.dur>=0)DB.spells.push(s)}
  DB.spell=o?{m:o,role:RL(o),t:M.t,x0:o.ti?PW-o.x:o.x}:null;DB.lastEv=null;
  if(o){const ch=DB.chain;if(!ch||ch.ti!==o.ti){if(ch){ch.dur=M.t-ch.t;DB.chains.push(ch)}DB.chain={ti:o.ti,t:M.t,passes:0,x0:o.ti?PW-o.x:o.x,xmax:0}}}
  DB.o=o}
 if(DB.chain&&o){const px=o.ti?PW-o.x:o.x;DB.chain.xmax=Math.max(DB.chain.xmax,px);DB.chain.shot=DB.chain.shot||(b.shot&&b.shot.ti===DB.chain.ti)}
 if(b.shot&&DB.chain&&b.shot.ti===DB.chain.ti)DB.chain.shot=1;
 if(Math.round(M.t/DT)%15===0){const s={};for(const ti of [0,1]){const T=M.ms.filter(m=>m.ti===ti&&!m.gk),ys=T.map(m=>m.y),xs=T.map(m=>m.x),cx=xs.reduce((a,v)=>a+v,0)/10,cy=ys.reduce((a,v)=>a+v,0)/10;
   const poss=(o?o.ti:b.last?b.last.ti:-1)===ti;
   s[ti]={line:M.line[ti],poss,w:Math.max(...ys)-Math.min(...ys),dp:Math.max(...xs)-Math.min(...xs),near:T.filter(m=>d2(m,b)<10).length,nn:T.reduce((a,m)=>a+Math.min(...T.filter(q=>q!==m).map(q=>d2(q,m))),0)/10,
    beyond:T.filter(m=>{const ll=lastLine(ti);return (ti?PW-m.x:m.x)>ll+1}).length,ballThird:Math.floor(clamp((ti?PW-b.x:b.x)/PW,0,.999)*3)}}
  if(o){const dti=1-o.ti,gxo=ownGX(dti),inHalf=Math.abs(o.x-gxo)<PW/2;if(inHalf){const e=M.ms.some(m=>m.ti===dti&&m.eng);DB.engS[e?'yes':'no']++}}
  DB.samples.push(s)}
}
function DBft(){DB.ev.offside=(DB.ev.offside||0)+(M.offs||0);for(const m of M.ms){const r=RL(m),P=DB.players[r]=DB.players[r]||{n:0,dist:0,spr:0,fit:0};P.n++;P.dist+=m.dist||0;P.spr+=m.spr||0;P.fit+=m.fit;m.dist=0;m.spr=0}}

/* goal kicks and keeper releases, by kind */
let pendGK=false,brkCur=null,brkPrevTi=-1;
const brkTick=()=>{const b=M.ball,o=b.owner;if(!o)return;const ti=o.ti;
 if(ti!==brkPrevTi&&brkPrevTi>=0&&!M.rs&&!M.hands){const gxo=ownGX(1-ti);let behind=0;for(const q of M.ms)if(q.ti!==ti&&!q.gk&&Math.abs(q.x-gxo)<Math.abs(b.x-gxo))behind++;
  if(behind<=4&&fx(b.x,ti)<PW*0.6){brkCur={ti,t:M.t,shot:0};DB.brk.n++}else brkCur=null}
 brkPrevTi=ti;if(brkCur&&(M.t-brkCur.t>12||ti!==brkCur.ti))brkCur=null};
listeners.push((t,d)=>{
 if(t==='restart')pendGK=d.type==='gkick';
 if(t==='decide'&&d.m.gk){const c=(pendGK?'goalkick':M.hands===d.m?'hands':'feet')+':'+(d.ch.kind||d.ch.k);DB.gkc[c]=(DB.gkc[c]||0)+1;pendGK=false}
 if(t==='tick'){brkTick();const b=M.ball;DB.side[Math.min(6,Math.floor(Math.min(b.y,PH-b.y)/5))]++}
 if(t==='counter')DB.brk.cnt++;
 if(t==='shot'&&M.counter&&M.counter.ti===d.m.ti){DB.brk.cshot++;if(d.out==='goal')DB.brk.cgoal++}
 if(t==='shot'&&brkCur&&brkCur.ti===d.m.ti&&!brkCur.shot){brkCur.shot=1;DB.brk.shot++;DB.brk.dt+=M.t-brkCur.t;if(M.t-brkCur.t<6)DB.brk.fast++;if(d.out==='goal')DB.brk.goal++}
});
listeners.push((t,d)=>{switch(t){
 case 'pass':DBpass(d.m,d.tx,d.ty,d.recv,d.kind);break;
 case 'shot':DBshot(d.m,d.D,d.kind,d.out,d.wood,d.press);break;
 case 'block':DB.shots[DB.shots.length-1].blocked=1;break;
 case 'decide':DBdec(d.m,d.ch);DB.ev.dec=(DB.ev.dec||0)+1;if(d.top===false)DB.ev.notTop=(DB.ev.notTop||0)+1;break;
 case 'run':DB.runs[d.m.sl[2]]++;break;
 case 'receive':DBrecv(d.m,d.mine);break;
 case 'heavy':DB.ev.heavy++;break;
 case 'deflect':DB.ev.defl++;if(DB.cur&&!DB.cur.out&&DB.cur.recv&&d.m.ti!==DB.cur.recv.ti)DB.cur.out='defl';break;
 case 'restart':DBout(d.type);break;
 case 'hands':DBout('hands');break;
 case 'offside':if(DB.cur&&!DB.cur.out)DB.cur.out='offside';DB.cur=null;break;
 case 'tackle':{const r=d.result;if(r==='try'){DB.tk.att++;if(d.m.gk)DB.tk.gk++}else if(r==='jockey')DB.tk.jockey++;else if(r==='win'){DB.tk.win++;DB.lastEv='tackled'}else if(r==='miss')DB.tk.miss++;else if(r==='poke'){DB.tk.poke++;DB.lastEv='poked'}break}
 case 'tick':DBtick();break;
 case 'fulltime':DBft();break}});
window.__lp.DB=DB;
