# builds dbg.html (instrumented match lab) from the live index.html
import os
sp=os.path.dirname(os.path.abspath(__file__))+'/'
s=open(sp+'../../index.html').read()
def ins(a,b,after=True):
  global s
  assert s.count(a)==1,a[:60]
  s=s.replace(a,a+b if after else b+a)
ins("/* ---------- match engine ---------- */",open(sp+'dbhooks.js').read().replace("function DBrecv(m,mine){const p=DB.cur;","function DBrecv(m,mine){if(mine&&DB.chain&&DB.chain.ti===m.ti)DB.chain.passes++;const p=DB.cur;").replace("else DB.chain.passes+=DB.lastEv2==='pass'?1:0;","").replace("function DBft(){","function DBft(){DB.ev.offside=(DB.ev.offside||0)+(M.offs||0);"))
import re
s=re.sub(r"(function kick\(m,tx,ty,recv,kind(,va)?\)\{\n)",r"\1DBpass(m,tx,ty,recv,kind);",s,count=1)
ins("b.shot={m,ti,ty,out,k,wood,kind,tip,ky,D};","DBshot(m,D,kind,out,wood,press);")
ins("if(R()<.3+m.p.tac/400){b.shot=null;","DB.shots[DB.shots.length-1].blocked=1;")
ins("const ch=opts.reduce((a,c)=>c.v>a.v?c:a);","DBdec(m,ch);")
ins("m.run=rnd(1.8,3.2);","DB.runs[m.sl[2]]++;")
ins("const wasCross=b.cross&&mine;","DBrecv(m,mine);",False)
ins("if(chat()&&R()<.4)say(`Heavy touch from ${m.p.name}.`)","DB.ev.heavy++;",False)
ins("if(chat()&&R()<.3)say(`It deflects off ${m.p.name}.`)","DB.ev.defl++;if(DB.cur&&!DB.cur.out&&DB.cur.recv&&m.ti!==DB.cur.recv.ti)DB.cur.out='defl';",False)
ins("function goalKick(ti){","DBout('gkick');")
ins("function throwIn(){","DBout('throw');")
ins("function corner(ti,y){","DBout('corner');")
ins("M.hands=m;m.cd=rnd(1.3,2.5)}","DBout('hands');",False)
ins("function offside(m){","if(DB.cur&&!DB.cur.out)DB.cur.out='offside';DB.cur=null;")
for a,b in [("   if(!m.gk&&R()>.3+.55*m.p.agg)continue;","   DB.tk.att++;if(m.gk)DB.tk.gk++;if(!m.gk&&R()>.3+.55*m.p.agg){DB.tk.jockey++;continue;}"),
 ("   if(R()<p){evid(m,'wall',.5);own.stun=rnd(.5,.9);","   if(R()<p){evid(m,'wall',.5);DB.tk.win++;DB.lastEv='tackled';own.stun=rnd(.5,.9);"),
 ("   else{evid(own,'show',.5);m.stun=rnd(.5,1);m.vx*=.3;","   else{evid(own,'show',.5);DB.tk.miss++;m.stun=rnd(.5,1);m.vx*=.3;"),
 ("   if(R()<.3+m.p.tac/250){const a=R()*6.3,v=rnd(3,6);b.owner=null;","   if(R()<.3+m.p.tac/250){DB.tk.poke++;DB.lastEv='poked';const a=R()*6.3,v=rnd(3,6);b.owner=null;")]:
  assert s.count(a)==1,a[:50];s=s.replace(a,b)
ins(" ballStep();contests()}","DBtick();",False)
ins(" M.state='ft';cancelAnimationFrame(raf);","DBft();",False)
open(sp+'dbg.html','w').write(s)
print('lab built')
