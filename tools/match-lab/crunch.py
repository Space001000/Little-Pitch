import json,sys,collections as C
d=json.load(open(sys.argv[1]));DB=d['DB'];res=d['res'];N=len(res)
P=lambda a,b:f"{100*a/max(b,1):.0f}%"
print(f"== {sys.argv[1]}  matches {N}  goals/match {sum(a+b for a,b in res)/N:.2f}  (us {sum(a for a,b in res)/N:.2f} them {sum(b for a,b in res)/N:.2f})")
print("\n-- DECISIONS per match by role (on-ball choices)")
for r,v in DB['dec'].items():
  t=sum(v.values());print(f"  {r}: {t/N:5.1f}/match  "+"  ".join(f"{k} {P(n,t)}" for k,n in sorted(v.items(),key=lambda x:-x[1])))
ps=DB['passes'];print(f"\n-- PASSES {len(ps)/N:.1f}/match")
def comp(L):
  done=sum(1 for p in L if p['out'] in('recv','mate'));return f"n={len(L)/N:5.1f}/m  complete {P(done,len(L))}  to-intended {P(sum(p['out']=='recv' for p in L),len(L))}  int {P(sum(p['out']=='int' for p in L),len(L))}  out {P(sum(p['out']=='out' for p in L),len(L))}  defl {P(sum(p['out']=='defl' for p in L),len(L))}"
print("  all   ",comp(ps))
for k in ['pass','driven','long','cross']:print(f"  {k:7}",comp([p for p in ps if p['kind']==k]))
for k in ['fwd','side','back']:
  L=[p for p in ps if p['dir']==k];print(f"  dir {k:5}",comp(L),f" avgD {sum(p['D'] for p in L)/max(len(L),1):.1f}m")
for k in ['def','mid','att']:print(f"  from {k}-third",comp([p for p in ps if p['third']==k]))
print("  to role:",dict(C.Counter(p['to'] for p in ps)))
print("  from->to top:",C.Counter(p['fr']+'>'+p['to'] for p in ps).most_common(8))
import statistics as S
def cv(L,key):
  v=[p[key] for p in L if key in p and p[key]<90];return f"{S.median(v):.1f}" if v else '-'
print(f"  receiver cover at pass (median nearest opp m): {cv(ps,'cov')}  at arrival {cv(ps,'covR')}   lane clearance median {cv(ps,'lane')}")
for lo,hi in [(0,2),(2,4),(4,8),(8,99)]:
  L=[p for p in ps if lo<=p['cov']<hi];print(f"   target cover {lo}-{hi}m: {comp(L)}")
for lo,hi in [(0,1),(1,2),(2,4),(4,99)]:
  L=[p for p in ps if lo<=p['lane']<hi];print(f"   lane clear {lo}-{hi}m: {comp(L)}")
print(f"  passer under pressure (<2m): {P(sum(p['press']<2 for p in ps),len(ps))} of passes; to runners: {sum(p['run'] for p in ps)/N:.2f}/match")
print(f"  avg progress per pass {sum(p['prog'] for p in ps)/len(ps):.1f}m ; arrival time median {cv([p for p in ps if 'dt' in p],'dt')}s")
sh=DB['shots'];print(f"\n-- SHOTS {len(sh)/N:.1f}/match  avgD {sum(s['D'] for s in sh)/len(sh):.1f}m")
print("  outcome",dict(C.Counter(s['out'] for s in sh)),"blocked",sum(s.get('blocked',0) for s in sh),"woodwork",sum(s['wood'] for s in sh))
print("  kind",dict(C.Counter(s['kind'] for s in sh)),"by role",dict(C.Counter(s['role'] for s in sh)))
for lo,hi in [(0,12),(12,18),(18,25),(25,40)]:
  L=[s for s in sh if lo<=s['D']<hi];print(f"   {lo}-{hi}m: {len(L)/N:.1f}/m goal {P(sum(s['out']=='goal' and not s.get('blocked') for s in L),len(L))}")
print(f"  shots under pressure <2m: {P(sum(s['press']<2 for s in sh),len(sh))}")
tk=DB['tk'];print(f"\n-- TACKLES per match: in range {tk['att']/N:.1f}, jockeyed {tk['jockey']/N:.1f}, won {tk['win']/N:.1f}, missed(beaten) {tk['miss']/N:.1f}, pokes {tk['poke']/N:.1f}  win rate of committed {P(tk['win'],tk['win']+tk['miss'])}")
print("   events/match",{k:round(v/N,1) for k,v in DB['ev'].items()}," runs/match",{k:round(v/N,1) for k,v in DB['runs'].items()})
sp=DB['spells'];print(f"\n-- ON-BALL SPELLS {len(sp)/N:.0f}/match")
for r in ['GK','DF','MF','FW']:
  L=[s for s in sp if s['role']==r]
  if L:print(f"  {r}: n {len(L)/N:5.1f} dur {S.mean(s['dur'] for s in L):.2f}s carry {S.mean(s['prog'] for s in L):+.1f}m  ends {dict(C.Counter(s['end'] for s in L).most_common(5))}")
ch=DB['chains'];print(f"\n-- POSSESSIONS {len(ch)/N:.0f}/match  passes median {S.median(c['passes'] for c in ch)}  mean {S.mean(c['passes'] for c in ch):.1f}  dur mean {S.mean(c.get('dur',0) for c in ch):.1f}s")
print("   passes dist",sorted(C.Counter(min(c['passes'],8) for c in ch).items()))
print(f"   reached final third {P(sum(c['xmax']>70 for c in ch),len(ch))}  reached box-ish (>88m) {P(sum(c['xmax']>88 for c in ch),len(ch))}  ended in shot {P(sum(bool(c.get('shot')) for c in ch),len(ch))}")
sa=DB['samples'];
def avg(f,pos):
  v=[f(s[str(t)]) for s in sa for t in (0,1) if s[str(t)]['poss']==pos];return sum(v)/len(v)
print("\n-- SHAPE (outfield 10)          in possession | out of possession")
for nm,f in [('width m',lambda q:q['w']),('depth m',lambda q:q['dp']),('within 10m of ball',lambda q:q['near']),('avg nearest teammate m',lambda q:q['nn']),('beyond last defender',lambda q:q['beyond'])]:
  print(f"   {nm:24} {avg(f,True):6.1f} | {avg(f,False):6.1f}")
bt=C.Counter(s['0']['ballThird'] for s in sa);print("   ball in team0's def/mid/att third:",[P(bt[i],len(sa)) for i in range(3)])
e=DB['engS'];print(f"   when opponent carries in our half, someone stepping out: {P(e['yes'],e['yes']+e['no'])}")
print("\n-- RUNNING per player per match")
for r,v in DB['players'].items():print(f"   {r}: {v['dist']/v['n']:.0f}m  sprint {v['spr']/v['n']:.0f}s  end fitness {v['fit']/v['n']:.0f}")

gk=DB.get('gkc',{})
if gk:
  print("\n-- KEEPER DISTRIBUTION (per match)")
  for ctx in ['goalkick','hands','feet']:
    v={k.split(':')[1]:n for k,n in gk.items() if k.startswith(ctx+':')};t=sum(v.values())
    if t:print(f"  {ctx:8}: {t/N:4.1f}/match  "+"  ".join(f"{k} {P(n,t)}" for k,n in sorted(v.items(),key=lambda x:-x[1])))
br=DB.get('brk')
if br and br['n']:
  print(f"\n-- BREAKS: ball won with <=4 opponents behind it, outside the final 40%: {br['n']/N:.1f}/match")
  print(f"  shot within 12s: {P(br['shot'],br['n'])}  within 6s: {P(br['fast'],br['n'])}  goals: {br['goal']/N:.2f}/match  avg time to shot {br['dt']/max(br['shot'],1):.1f}s")
  print(f"  engine counters: {br.get('cnt',0)/N:.1f}/match  shots during a counter {br.get('cshot',0)/N:.2f}/match  goals {br.get('cgoal',0)/N:.2f}/match")
sd=DB.get('side')
if sd:
  t=sum(sd);print("\n-- WIDTH: ball distance to the nearest touchline  "+"  ".join(f"{i*5}-{i*5+5}m {P(v,t)}" for i,v in enumerate(sd)))
