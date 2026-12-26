import json, sys, statistics as st
T=sys.argv[1]
R=[]; W=[]
for f in (1,7,13,19):
    d=json.load(open(f'sp-{T}-{f}.json')); R+=d['rows']; W+=d['weekly']
K='s week kind label finish result own opp leader perf operf stars surprise quality gain lump transfer att heat blow side min exp'.split()
R=[dict(zip(K,r)) for r in R]
for r in R: r['net']=r['gain']+r['transfer']+r['lump']
L=[r for r in R if r['result']==-1]; Wn=[r for r in R if r['result']==1]; D=[r for r in R if r['result']==0]
def show(name, X):
    if len(X)<30: print(f'{name:44s} n={len(X)}'); return
    up=sum(r['net']>0 for r in X)/len(X); g=st.mean(r['gain'] for r in X); t=st.mean(r['transfer'] for r in X)
    c=st.mean(r['lump'] for r in X); hot=sum(r['lump']>0 for r in X)/len(X); cold=sum(r['lump']<0 for r in X)/len(X)
    print(f"{name:44s} n={len(X):6d} up {up*100:5.1f}%  perform {g:+.2f}  result {t:+.2f}  crowd {c:+.2f} (hot {hot*100:.1f}% cold {cold*100:.1f}%)  net {g+t+c:+.2f}  median {st.median(r['net'] for r in X):+.2f}")
print(len(R),'sides'); print('the page\'s way shows a plus for %.1f%% of losers, %.1f%% of clean'%(100*sum(r['exp']+r['transfer']>0 for r in L)/len(L),100*sum(r['exp']+r['transfer']>0 for r in L if r['finish']=='clean')/sum(r['finish']=='clean' for r in L))); show('winners',Wn); show('losers',L); show('draws',D)
for k in ('loop','big','tentpole'):
    show('loser '+k,[r for r in L if r['kind']==k]); show('  winner '+k,[r for r in Wn if r['kind']==k])
for f in ('clean','dirty','dq'): show('loser '+f,[r for r in L if r['finish']==f])
for q in ('good','ordinary','squash'): show('loser '+q,[r for r in L if r['quality']==q])
for lab in ('main','semi','third','fourth','fifth','opener'): show('loser '+lab,[r for r in L if r['label']==lab])
print()
B=[r for r in L if r['kind']!='loop' and r['finish']=='clean']
show('big show clean losers',B)
for q in ('good','ordinary','squash'): show('  '+q,[r for r in B if r['quality']==q])
for lo,hi in ((0,2.5),(2.5,3.5),(3.5,4.25),(4.25,5.1)): show(f'  stars {lo}-{hi}',[r for r in B if r['stars'] is not None and lo<=r['stars']<hi])
show('  heel star (>60% of leader) loses to lesser',[r for r in B if r['side']=='heel' and r['own']>.6*r['leader'] and r['opp']<r['own']*.7])
show('  star loses to a bigger or equal name',[r for r in B if r['own']>.6*r['leader'] and r['opp']>=r['own']])
show('  star loses, 4 stars or better',[r for r in B if r['own']>.6*r['leader'] and (r['stars'] or 0)>=4])
show('  small name loses to a star',[r for r in B if r['own']<.3*r['leader'] and r['opp']>.6*r['leader']])
for lo,hi in ((0,.15),(.15,.3),(.3,.5),(.5,.75),(.75,1.01)): show(f'all losers, own {lo}-{hi} of leader',[r for r in L if lo<=r['own']/r['leader']<hi])
print('weekly fade at 300:',300*.0112)
print()
import collections
for nm,cond in (('loser under half the winner\'s power', lambda r: r['own']<.5*r['opp']),('loser 0.5-0.9',lambda r:.5*r['opp']<=r['own']<.9*r['opp']),('about equal',lambda r:.9*r['opp']<=r['own']<=1.1*r['opp']),('loser 1.1-2x',lambda r:1.1*r['opp']<r['own']<=2*r['opp']),('loser more than twice the winner',lambda r:r['own']>2*r['opp'])):
    show(nm+', clean',[r for r in L if r['finish']=='clean' and cond(r)])
    X=[r for r in L if r['finish']=='clean' and cond(r)]
    if X: print('      as a share of his own power: %.2f%%'%(100*st.mean(r['net']/max(1,r['own']) for r in X)))
e=[r for r in L if r['week']<=13]; show('first 13 weeks, losers',e); show('  clean',[r for r in e if r['finish']=='clean']); show('  clean, main or semi',[r for r in e if r['finish']=='clean' and r['label'] in('main','semi')])
from collections import defaultdict
m=defaultdict(list)
for s,k,top,mean,n,cash in W: m[k].append((top,mean,cash))
for k in (1,26,52,104): print(k,'top %.0f mean %.0f cash %.0f'%tuple(st.mean(x[i] for x in m[k]) for i in range(3)))
