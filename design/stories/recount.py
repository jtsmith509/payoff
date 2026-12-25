# Recounts every fact in every story paper.ts printed, from the raw reports beside them and by the names printed.
# Written from the stories, not from the rules in packages/web/src/paper-rules.ts. recount.py OUT.json …
import json, sys, datetime, collections
files = sys.argv[1:]
DAY = {'Mon':'Monday','Tue':'Tuesday','Wed':'Wednesday','Thu':'Thursday','Fri':'Friday','Sat':'Saturday'}
IX = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
MON = 'January February March April May June July August September October November December'.split()
def date(week, day): return datetime.date(1951,12,31) + datetime.timedelta(days=(week-1)*7 + IX.index(day))
class Career:
    def __init__(s, c):
        s.c = c; s.weeks = c['weeks']; s.rows = []; s.nights = []
        for k in s.weeks:
            r = k['rep']
            for ni, n in enumerate(r['nights']):
                N = dict(week=r['week'], day=n['day'], d=DAY[n['day']], t=n['town'], att=n['attendance'], cap=n['capacity'], kind=n['kind'], gate=n['gate'], ms=[], ni=ni)
                for i, m in enumerate(n['matches']):
                    w = m['winner'] if not m['broken'] else None
                    x = dict(week=r['week'], day=n['day'], d=DAY[n['day']], t=n['town'], att=n['attendance'], cap=n['capacity'], kind=n['kind'], a=m['a'], b=m['b'], w=w, f='none' if m['broken'] else m['finish'], min=m['minutes'], stars=m['critic'], main=i==len(n['matches'])-1, stip=m.get('stip'), belt=m.get('belt'), night=N)
                    N['ms'].append(x); s.rows.append(x)
                s.nights.append(N)
        s.first = s.weeks[0]['rep']['week']
def lose(x): return x['b'] if x['w']==x['a'] else x['a'] if x['w'] else None
def month(week, day, now): 
    d, n = date(week, day), now; gap = (n.year-d.year)*12+n.month-d.month
    return MON[d.month-1] + (f' {d.year}' if gap>=11 else '')
bad = collections.Counter(); ok = collections.Counter(); shown = collections.Counter(); nocheck = set()
def check(C, k, n, v, T):
    wk = k['rep']['week']; rep = k['rep']; whole = C.first==1
    a, b, p, q, t, d = (v.get(x) for x in 'abpqtd'); g=v.get('g'); N=v.get('n'); M=v.get('m'); K=v.get('k'); X=v.get('x'); Y=v.get('y'); Z=v.get('z')
    upto = [x for x in C.rows if x['week']<=wk]; now=[x for x in upto if x['week']==wk]; old=[x for x in upto if x['week']<wk]; lw=[x for x in old if x['week']==wk-1]
    nights=[x for x in C.nights if x['week']==wk and x['ms']]; visits=[x for x in C.nights if x['week']<=wk and x['ms']]
    pr = lambda xs,a=a,b=b: [x for x in xs if {x['a'],x['b']}=={a,b}]
    of = lambda xs,i: [x for x in xs if i in (x['a'],x['b'])]
    W = lambda xs,i,f=None: sum(1 for x in xs if x['w']==i and (f is None or x['f']==f))
    cheer = lambda i: side(i)=='face'
    def side(i): 
        ids=[z for z,nm in C.c['names'].items() if nm==i]; return (k['side'].get(ids[0]) or '').lower() if ids else ''
    allp=pr(upto); np=pr(now); lp=pr(lw); op=pr(old)
    end = date(wk,'Mon')
    here=[x for x in nights if x['t']==t and x['d']==d]; H=here[-1] if here else None
    m = H['ms'][-1] if H else None
    onmatch=lambda: next((x for x in np if x['t']==t and x['d']==d), None)
    when=lambda x: month(x['week'],x['day'],date(wk,H['day'] if H else 'Mon'))
    tn=lambda xs: len({x['t'] for x in xs})
    alltowns={x['t'] for x in nights}; lasttowns={x['t'] for x in C.nights if x['week']==wk-1 and x['ms']}
    beat=lambda x,i=None: x['w'] and x['f']!='dq' and (i is None or x['w']==i)
    mains=[x['ms'][-1] for x in nights]; road=[x for x in nights if x['kind']=='loop']
    lroad=[x for x in C.nights if x['week']==wk-1 and x['ms'] and x['kind']=='loop']
    streak=lambda xs,i,won: next((j for j,x in enumerate(reversed(xs)) if not x['w'] or (x['w']==i)!=won), len(xs))
    V=[x for x in visits if x['t']==t]; vb=V[:V.index(H)] if H else []
    if n in (1,2,3,60,61):
        base = whole and W(allp,a,'dirty')==N>=10
        return base and {1:not cheer(a), 2:cheer(a), 3:W(allp,b,'dirty')==M and M<=N, 60:W(allp,b)==0 and len(allp)==M, 61:W(allp,a,'clean')==M>=1}[n]
    if n in (4,5,6,7,67):
        mm=[x for x in mains if a in (x['a'],x['b'])]; pre=[x for x in of(old,a)]; fm=mm[0]; early=[x for x in of(upto,a)]; early=early[:early.index(fm)]
        if not whole or any(x['main'] for x in pre): return False
        L=sum(1 for x in early if x['w'] and x['w']!=a)
        if n==4: return L==N and all(x['w'] and x['w']!=a for x in mm) and (not M or tn(mm)==M) and K==sum(1 for x in of(upto,a) if x['w'] and x['w']!=a)
        if n==5: return streak(early,a,True)==N and fm['t']==t and fm['d']==d and of(upto,a)[-1]['w'] not in (a,None)
        if n==6: return len(early)==N and tn(mm)==M==len(mm) and all(x['w']==a for x in mm)
        if n==7: return len(early)==N and tn(mm)==M and all(beat(x,b) and {x['a'],x['b']}=={a,b} for x in mm)
        return len(early)==N and fm['t']==t and fm['d']==d and fm['w']==a and fm['f']=='dirty'
    out=[x for x in np if x['main'] and x['f']=='dq' and x['w']==b]
    if n==8: return tn(out)==N and sum(x['att'] for x in out)==M and cheer(a)
    if n==56: mm=[x for x in np if x['main']]; return len(mm)==M==N+1==tn(mm) and all(x['w']==b for x in mm) and len(out)==1
    if n==57: return tn(out)==N and tn([x for x in lp if x['f']=='dq' and x['w']==a])==M and all(x['f']=='dq' for x in lp) and cheer(a) and not cheer(b)
    if n==58: return H['att']==H['cap']==N and onmatch()['f']=='dq' and onmatch()['w']==b and onmatch()['min']==M and cheer(a)
    if n==59: return whole and len(op)==N and not any(x['f']=='dq' and x['w']==b for x in op) and tn(out)==M
    if n in (9,10,11,12,62,63):
        x=allp[-1]
        if not (x['week']==wk and x['d']=='Saturday' and x['w']==a and any(f['how']=='blowoff' and {f['a'],f['b']}=={a,b} for f in rep['feudsEnded'])): return False
        gg=month(allp[0]['week'],allp[0]['day'],end)
        if n==62: return x['t']==t and x['min']==M and x['f']!='dq' and not cheer(a) and d=='Saturday'
        if not whole: return False
        if n==9: return W(allp,a)==N and W(allp,b)==M and g==gg and bool(K)==(N>1) and M>N
        if n==10: return W(allp,a)==N
        if n==11: return W(allp,a)==N and len(allp)==M and W(allp,b)==0
        if n==12: return len(allp)==N and g==gg and W(allp[:-1],a)==M==W(allp[:-1],b)
        return len(allp)-1==N and not any(y['w'] and y['f']=='clean' for y in allp[:-1]) and x['f']=='clean' and x['t']==t
    if n in (13,14,15,64):
        def top(w): 
            r=[x['ms'][-1] for x in C.nights if x['week']==w and x['ms'] and x['kind']=='loop']; s={frozenset((x['a'],x['b'])) for x in r}; return next(iter(s)) if len(s)==1 else None
        me=frozenset((a,b)); prev=[w for w in range(C.first,wk) if any(x['main'] and {x['a'],x['b']}==me for x in upto if x['week']==w)]
        if top(wk)!=me or not prev: return False
        gap=wk-prev[-1]
        if n==13: return gap==2 and top(wk-2)==me and top(wk-1) not in (None,me)
        if n==64: return gap-1==N
        th=[x for x in C.nights if x['week']==prev[-1] and x['t']==t and x['ms'] and x['kind']=='loop'][0]
        return th['att']==N and H['att']==M and g==when(th) and top(prev[-1])==me and (len(g.split())>1 or MON.index(g)!=date(wk,H['day']).month-1)
    if n in (16,17,65,66):
        if H['att']<H['cap']: return False
        if n==16: 
            best=max(vb,key=lambda x:max(y['stars'] or 0 for y in x['ms'])); return whole and N==H['cap'] and best['att']==M and when(best)==g and max(y['stars'] or 0 for y in H['ms'])<max(y['stars'] or 0 for y in best['ms'])
        if n==17: return K==H['att'] and any(x['att']==M and (date(wk,H['day'])-date(x['week'],x['day'])).days//7==N for x in vb)
        if n==65: return whole and N==H['cap'] and not any(x['att']>=x['cap'] for x in vb) and v['w']==10 and min(x['att'] for x in vb if x['week']>=wk-10)==M
        return N==H['cap'] and m['min']==M and {m['a'],m['b']}=={a,b}
    if n in (18,19,20,21):
        o=[x for x in lroad if x['t']==t][0]; om=o['ms'][-1]
        s={om['a'],om['b']}=={p,q} and {m['a'],m['b']}=={a,b} and {p,q}!={a,b}
        if n==18: return s and o['att']>=o['cap'] and H['att']>=H['cap']
        s=s and o['att']==N and H['att']==M
        return s and {19:M>N,20:M<N,21:o['d']==d and abs(M-N)<=0.03*N+1 }[n]
    st=[x for x in np if x['f']=='dirty' and x['w']==a]
    if n==22: return W(lp,b,'dirty')==N and len(st)==M
    if n==23: s2=[x for x in st if x['main']]; return tn(s2)==N and sum(x['att'] for x in s2)==M
    if n==68: return whole and W(op,a,'clean')==N and tn([x for x in st if x['main']])==M and cheer(a)
    if n==69: x=onmatch(); return x['f']=='dirty' and x['w']==a and x['att']==N and cheer(a)
    if n in (24,25,70,71,72):
        if not whole or W(allp,a)!=W(allp,b): return False
        w=W(allp,a); dr=sum(1 for x in allp if x['f']=='draw')
        if n==24: return w==N and W(allp,b,'clean')==N and W(allp,a,'dirty')==N and cheer(a) and not cheer(b)
        if n==25: return w==N and len(allp)==M and t in {x['t'] for x in np}
        if n==70: return len(allp)==N and w==M and dr==K and 2*M+K==N and K>M
        if n==71: return len(allp)==N and w==M and W(allp,a,'clean')+W(allp,b,'clean')==0
        return W(op,b)==M and W(op,a)==K and w==N and len(allp)==X
    if n in (26,27,73):
        ev=[e for e in rep.get('rosterEvents',[]) if e['kind']=='hire' and C.c['names'][e['id']]==a]
        if not ev or not whole: return False
        mine=of(upto,a)
        if n==73: return not mine
        return all(x['week']==wk for x in mine) and (len(mine)==N and all(x['w'] and x['w']!=a for x in mine) if n==26 else mine[0]['d']==d and all(x['w']==a for x in mine))
    if n in (28,29,74,75):
        fair=[x for x in np if x['f']=='clean' and x['w']==a]
        if n==28: return whole and W(allp,a)==N and W(allp,a,'clean')==1 and W(allp,a,'dq')==0 and fair[0]['d']==d
        if n==29: return whole and W(allp,a,'clean')==N and d in {x['d'] for x in fair} and not cheer(a)
        if n==74: x=onmatch(); return x in fair and x['att']==N and x['kind']!='loop' and not cheer(a)
        return {x['t'] for x in fair}==alltowns and len(alltowns)==N and all(x['w']==a and x['f']=='clean' for x in np) and cheer(b)
    if n==30:
        x=onmatch(); y=next(z for z in np if z['t']==v['u'] and z['d']==v['e']); return x['att']==N and y['att']==M and y['stars']<x['stars'] and all(z is x or (z['stars'] or 0)<x['stars'] for z in now)
    if n in (76,77,78): x=onmatch(); return x['stars']>=3.5 and x['att']==N and (v.get('c') in (None,x['cap'])) and (M is None or M==x['cap']-N) and N<x['cap']/2
    if n==31:
        x=onmatch(); y=next(z for z in np if z['t']==v['u'] and z['d']==v['e']); return x['min']==M and y['min']==N and N-M==K and abs(x['night']['gate']/x['att']-y['night']['gate']/y['att'])<1
    if n==79: x=onmatch(); return x['att']==x['cap']==N and x['min']==M
    if n==80: x=onmatch(); return x['f']=='dq' and x['w']==b and x['min']==M
    if n==81: x=onmatch(); y=next(z for z in np if z['t']==v['u'] and z['d']==v['e']); return beat(x,a) and beat(y,a) and x['min']==M and y['min']==X and M+X==K and t!=v['u'] and N==2
    if n==82: x=onmatch(); return x['f']=='clean' and x['w']==a and x['min']==M
    if n in (32,33,34,83):
        s=[x for x in allp if x['main'] and x['t']==t]
        if not whole or len(s)!=N: 
            s=s[:N]
            if s[-1]['d']!=d: return False
        if n==32: return all(x['att']>=x['cap'] for x in s)
        if n==83: return all(x['w']==b for x in s) and s[-1]['att']==M
        return s[0]['att']==M and s[-1]['att']==K and s[-1]['d']==d and ((K<M) if n==33 else (K>M))
    if n in (35,36,84,85):
        r=0
        for x in reversed(V[:V.index(H)+1]):
            if x['att']<x['cap']: break
            r+=1
        run=V[V.index(H)-r+1:V.index(H)+1]
        if n==35: return r==5
        if n==36: return r==N
        if r!=N or v['c']!=H['cap']: return False
        if n==84: return len({frozenset((x['ms'][-1]['a'],x['ms'][-1]['b'])) for x in run})==K
        return next(x for x in V if date(x['week'],x['day']).year==date(wk,H['day']).year)['att']==M<H['cap']
    if n in (37,38,86,87): o=k['office']; return o and v['o'] in o['office'] and (o['kind']=='rich')==(n in (37,86))
    if n in (39,88,89,90):
        best=max(vb,key=lambda x:x['att'])
        if not whole or H['att']!=N or not N>best['att'] or N>=H['cap']: return False
        if n==39: return M==H['cap']-N and M<H['cap']-best['att']
        if n==90: return M==best['att'] and {best['ms'][-1]['a'],best['ms'][-1]['b']}=={a,b}=={m['a'],m['b']}
        return M==best['att'] and v['c']==H['cap'] and when(best)==g and (H['cap']-N<100 if n==88 else N<H['cap']/2)
    if n in (40,41,91):
        l=vb[-1]
        if l['att']!=M or H['att']!=N: return False
        if n==91: return max(y['stars'] or 0 for y in l['ms'])==v['s']
        s={l['ms'][-1]['a'],l['ms'][-1]['b']}
        if n==41: return s=={a,b}=={m['a'],m['b']}
        return s=={p,q} and {m['a'],m['b']}=={a,b} and (not K or (l['week']==wk-1 and l['day']==H['day'] and l['kind']=='loop'))
    if n in (42,92):
        x=[y for y in of(old,a) if y['stip']=='llt' and y['w'] and y['w']!=a][-1]
        if not any(e['kind']=='returned' and C.c['names'][e['id']]==a for e in rep['rosterEvents']): return False
        if n==42: return x['w']==b and month(x['week'],x['day'],end)==g
        days=(date(wk,nights[0]['day'])-date(x['week'],x['day'])).days
        return whole and days//7==N==K and sum(1 for y in of(old,a) if y['w'] and y['w']!=a)==M
    if n in (43,93,94,95):
        me=frozenset((a,b)); r=0
        for w in range(wk,C.first-1,-1):
            z={frozenset((x['ms'][-1]['a'],x['ms'][-1]['b'])) for x in C.nights if x['week']==w and x['ms'] and x['kind']=='loop'}
            if z!={me}: break
            r+=1
        if r!=N: return False
        if n==43: return sum(1 for x in allp if x['main'] and x['week']>wk-N)==M
        s=lambda w: sum(x['att'] for x in C.nights if x['week']==w and x['ms'] and x['kind']=='loop')
        if n==93: return s(wk-N+1)==M and s(wk)==K and K>M
        return whole and len(allp)==M and W(allp,a)==K and W(allp,b)==X and K>X
    if n in (44,45,46,47,48,96,110,111,112,139):
        kind='release' if n in (44,45,46,47,48,96) else 'retirement' if n==139 else 'departure'
        ev=[e for e in rep['rosterEvents'] if e['kind']==kind and C.c['names'][e['id']]==a]
        r=of(upto,a); w=W(r,a); l=sum(1 for x in r if x['w'] and x['w']!=a); mm=[x for x in r if x['main']]
        if not ev or not whole: return False
        if n==44: return streak(r,a,True)==N and len(r)-N==M and l==M
        if n==45: return w==N and len(r)==M and (l==K if K else l==1)
        if n==46: return w==l==N
        if n==47: return l==N and len({x['w'] for x in r if x['w'] and x['w']!=a})==M
        if n==48: return len(r)==N
        if n==96: return len(r)==N and len(mm)==K and W(mm,a)==(0 if X=='none' else X)
        if n==139: return ev[0]['age']==N and len(r)==M and (len(mm)==K if K else len(mm)<2)
        if ev[0].get('why')!='not_renewed': return False
        if n==110: return len(r)==N and w==M and l==K and w>l
        if n==111: return len(r)==N and l==M and l>w and r[-1]['week']>=wk-1
        return len(r)==N and len(mm)==M
    if n in (49,50,97,51):
        c = p if n==51 else b
        r2={x['t']:x['ms'][-1] for x in road}; r1={x['t']:x['ms'][-1] for x in lroad}
        t2=all({x['a'],x['b']}=={a,c} and x['w']==a for x in r2.values()); t1=all({x['a'],x['b']}=={a,b} and x['w']==a for x in r1.values())
        if not (t1 and t2 and len(r1)>=4 and len(r2)>=4): return False
        if n==49: return all(beat(x,a) for x in np+lp)
        if n==50: return all(x['f']=='dq' for x in np) and tn(np)==N and all(beat(x,a) for x in lp)
        if n==97: return len(np+lp)==N and all(x['f']=='dirty' and x['w']==a for x in np+lp)
        return b!=p and all(beat(x) for x in list(r1.values())+list(r2.values()))
    if n==52: return [x['d'] for x in np]==['Monday','Tuesday','Wednesday','Thursday','Friday'] and all(x['f']=='draw' for x in np)
    if n==53: return {x['min'] for x in lp}=={N} and {x['min'] for x in np}=={M} and all(x['f']=='draw' for x in np+lp) and N>M
    if n==98: x=onmatch(); return x['f']=='draw' and x['att']==x['cap']==N and x['min']==M
    if n in (54,55,99,100):
        fe=[f for f in rep['feudsEnded'] if {f['a'],f['b']}=={a,b} and f['how']!='blowoff']
        if not fe or not whole: return False
        if n in (54,55):
            left=b if n==54 else a
            if not any(C.c['names'].get(e['id'])==left and e['kind'] in ('release','departure','retirement') for e in rep['rosterEvents']): return False
            return (len(allp)==N and W(allp,a)==M and W(allp,b)==K and M>K) if n==54 else (W(allp,a)==N and W(allp,b)==M and N>M)
        return len(allp)==N and month(allp[0]['week'],allp[0]['day'],end)==g and W(allp,a)==X and W(allp,b)==Y and sum(1 for x in allp if x['f']=='draw')==Z and X+Y+Z==N
    if n==101: x=onmatch(); return x['f']=='draw' and x['min']==M>=30 and x['att']==N
    if n==102: x=onmatch(); return x['f']=='clean' and x['w']==a and x['min']==M>=30 and x['att']==N
    if n==103: x=onmatch(); y=next(z for z in np if z['t']==v['u'] and z['d']==v['e'] and z is not x); return x['w']==a==y['w'] and x['min']==M and y['min']==K and x['main']
    if n in (104,105,106):
        x=onmatch(); i=[z for z in k['hurt'] if C.c['names'].get(z['who'])==a and z['rest']]
        if not i or rep.get('injured')!=a or DAY[i[-1]['day']]!=d or of(now,a)[-1] is not x: return False
        return beat(x,a) if n==104 else (x['main'] and x['w']==b) if n==105 else (not x['main'] and whole and len(of(upto,a))==N)
    if n in (107,108,109):
        if not whole or len(allp)!=N or any(x['w'] and x['f']=='clean' for x in allp): return False
        if n==107: return W(allp,a)+W(allp,b)==M and sum(1 for x in allp if x['f']=='dq')==K
        if n==108: return W(allp,a,'dirty')==K and W(allp,b,'dirty')==M
        return W(allp,a)==X and W(allp,b)==Y
    if n in (113,114,115,131,132):
        x=onmatch(); r=of(upto,a); pre=r[:r.index(x)]
        if n>130: return streak(pre,a,True)==N and x['w']==b and x['f']==('dq' if n==131 else 'clean')
        return streak(pre,a,False)==N and x['w']==a and x['f']=={113:'clean',114:'dirty',115:'dq'}[n]
    if n in (116,117,118): x=onmatch(); return x['att']==x['cap']==N and x['stars']==v['s']<=1.75
    if n in (119,120,121):
        x=onmatch(); pre=allp[:allp.index(x)]
        if not whole or len(pre)!=N or any(y['w'] and y['f']=='clean' for y in pre) or x['f']!='clean' or x['w']!=a: return False
        if n==119: return not any(y['f']=='draw' for y in pre) and not cheer(a)
        if n==120: return cheer(a)
        return W(pre,b)==M and W(pre,a)==K and W(allp,b)>W(allp,a) and W(allp,a,'clean')+W(allp,b,'clean')==1
    if n in (122,123,124):
        x=onmatch(); o=[y for y in upto if y is not x]; pk=max(y['stars'] or 0 for y in o)
        if not whole or x['stars']!=v['s'] or pk>=x['stars']: return False
        if n==122: return x['att']==N and x['cap']==v['c']
        if n==124: return x['f']=='dq' and x['w']==a
        y=[z for z in o if z['stars']==pk]; return len(y)==1 and {y[0]['a'],y[0]['b']}=={a,b} and pk==X and when(y[0])==g and y[0]['t']==v['u']
    if n in (125,126,134,135):
        r=of(upto,a); won=n>130
        if streak(r,a,won)!=N: return False
        if n==126: return whole and not W(r,a)
        if n==125: y=[x for x in r if x['w']==a][-1]; return month(y['week'],y['day'],date(wk,[z for z in r if z['week']==wk][-1]['day']))==g
        return cheer(a)==(n==135)
    if n in (127,128,129):
        if not (all(beat(x,b) for x in lp) and {x['t'] for x in lp}==lasttowns and len(lasttowns)==N and {x['t'] for x in np}==alltowns and len(alltowns)==M and all(x['w']==a for x in np)): return False
        if n==127: return W(np,a,'dirty')==X and W(np,a,'clean')==Y and X+Y==M
        return all(x['f']==('dirty' if n==128 else 'dq') for x in np)
    if n==130: x=allp[-1]; pre=allp[:-1]; return whole and x['t']==t and x['d']==d and x['w']==a and W(pre,a)==W(pre,b)==N
    if n==133: x=onmatch(); pre=allp[:allp.index(x)]; return whole and W(pre,b)==N and W(pre,a)==0 and x['w']==a
    if n==136: x=onmatch(); return x['f']=='none' and x['min']==M and x['att']==N
    if n==137: return all(x['att']>=x['cap'] for x in nights) and len(alltowns)==N and sum(x['att'] for x in nights)==M
    if n==138: 
        s=sorted(nights,key=lambda x:x['att']); return len(nights)==N==len(alltowns) and sum(x['att'] for x in nights)==M and sum(x['cap'] for x in nights)==v['c'] and s[-1]['att']==X and s[0]['att']==Y and s[-1]['t']==t and s[0]['t']==v['u']
    if 140<=n<=159 and n!=156:
        x=onmatch(); bl=x['belt']; nm=C.c['names']; ln=k['lineage']; cur=ln[-1]; bt=[y for y in upto if y['belt']]
        if not bl: return False
        chg=bl['from']!=bl['to']; hold=lambda r: nm[r['holder']]
        wonm=lambda r: month(r['won'],r['day'],date(wk,x['day']))
        if n in (140,141): return chg and bl['from'] is None and len(ln)==1 and x['w']==a and beat(x) and cheer(a)==(n==140)
        if n<150 or n==159:
            pv=ln[-2]
            if not (chg and nm[bl['to']]==a==x['w'] and nm[bl['from']]==b==hold(pv)): return False
            mm=x['night']['ms'][-1]
            # title matches b came out of still champion, counted match by match
            kept=[y for y in bt if y is not x and y['week']>pv['won'] and y['belt']['to']==pv['holder'] and y['belt']['from']==pv['holder']]
            if n==142: return x['f']=='dirty' and wonm(pv)==g
            if n==143: return mm is not x and {mm['a'],mm['b']}=={p,q}
            if n==144: return sum(1 for r in ln if hold(r)==a)==N>=2
            if n==145: return not kept and wonm(pv)==g
            if n==146: return len(kept)==M>=1 and wk-pv['won']==N
            if n==147: return x['f']=='clean' and cheer(a)
            if n==148: return pv['from'] and nm[pv['from']]==a and wonm(pv)==g
            if n==149: return x['kind']=='tentpole' and wonm(pv)==g
            both=[y for y in bt if {y['a'],y['b']}=={a,b}]; return len(both)==N and sum(1 for y in both if y['belt']['from']!=y['belt']['to'])==M
        if chg or nm[bl['to']]!=a: return False
        kept=[y for y in bt if y['week']>cur['won'] and y['belt']['to']==y['belt']['from']==cur['holder']]
        if n==150: return x['f']=='dq' and x['w']==b
        if n==151: return x['f']=='draw' and x['min']==N
        if not beat(x,a): return False
        if n==152: return x['f']=='dirty' and len(kept)==N
        if n==153: return x['f']=='clean' and not cheer(a)
        if n==154: return len(kept)==N and wonm(cur)==g
        if n==155: return x['att']==x['cap']==N and x['stars']==v['s']<=2
        if n==157: return sum(1 for y in kept if {y['a'],y['b']}=={a,b})==N
        return cur['from'] and nm[cur['from']]==b and wonm(cur)==g
    if n==156:
        r=k['lineage'][-1]; return rep['champ']['kind']=='vacant' and C.c['names'][r['holder']]==a and wk-r['won']==N and month(r['won'],r['day'],end)==g and any(C.c['names'].get(e['id'])==a and e.get('why')=='not_renewed' for e in rep['rosterEvents'])
    eps=[z['rep']['tv']['episode'] for z in C.weeks if z['rep']['week']<wk and z['rep'].get('tv',{}).get('episode')]
    tv=rep.get('tv'); e=tv and tv.get('episode'); r1=lambda x: f'{x+1e-9:.1f}'
    if n in (162,163,164,165):
        rv=tv['review']; al=[x['audience'] for x in eps]+[e['audience']] if e else [x['audience'] for x in eps]; s=K if n<164 else X
        if rv['ok']!=(n<164) or abs(sum(al[-N:])/N-s)>0.02 or M!=20.5: return False
        return True if n<164 else len(al)==K
    if n>=160:
        if not e or DAY[e['day']]!=d or (t and e['town']!=t) or abs(e['audience']-N)>1e-9 or (M!=20.5 and n not in (166,167)): return False
        au=[x['audience'] for x in eps]; fm=tv['offer']['form'] if tv.get('offer') else None
        if n==160: return not au and N>=M and whole
        if n==161: return not au and N<M and whole
        if n in (166,167):
            if not au or max(au)!=M or N<=M or not whole: return False
            return e['bout'] is None and not any(x['t']==e['town'] and x['d']==d and False for x in now) if n==166 else e['bout']['winner']==a and e['bout']['finish']!='dq'
        if n==168: return e['bout']['winner']==a and e['bout']['finish']!='dq' and N>=20.5 and onmatch()['stars']==v['s']
        if n==169: return e['bout'] is None and fm=='interview' and N>20.5
        if n==170: return N<min(au) and whole
        if n==171: return e['bout']['winner']==a and e['bout']['finish']!='dq' and N<20.5 and onmatch()['stars']==v['s']>=3.5
        if n==172: return au[-2:]==[X,Y] and max(X,Y,N)<20.5
        if n==173: return fm=='brawl' and N<20.5
        if n==174: return e['bout']['winner']==a and not onmatch0(now,e,a,b)['belt'] and C.c['names'][k['lineage'][-1]['holder']]==b and 'ended' not in k['lineage'][-1]
    nocheck.add(n); return True
def onmatch0(now,e,a,b): return next(x for x in now if x['t']==e['town'] and x['day']==e['day'] and {x['a'],x['b']}=={a,b})
careers=[(c['mode'],c['seed'],Career(c)) for f in files for c in json.load(open(f))]
ran=led=again=0
for mode, seed, C in careers:
    last={}
    for k in C.weeks:
        week=k['rep']['week']; ran+=1
        if k['told']:
            n=k['told']['n']; led+=1; again+=week-last.get(n,-99)<52; last[n]=week
        for f in k['fits']:
            why=''
            try: good=check(C,k,f['n'],f['v'],f)
            except Exception as ex: good=False; why=repr(ex)
            if good: ok[f['n']]+=1; continue
            bad[f['n']]+=1
            if shown[f['n']]<2: shown[f['n']]+=1; print('WRONG',f['n'],mode,seed,'week',week,f['story'][:230],f['v'],why)
print(f'{sum(ok.values())} right, {sum(bad.values())} wrong {dict(bad) or ""}; {led} of {ran} papers led with a story, {again} of them told within the year')
print('stories never true here:',sorted(set(range(1,175))-set(ok)-set(bad)),'; without a check:',sorted(nocheck))
sys.exit(1 if bad or again or nocheck else 0)
