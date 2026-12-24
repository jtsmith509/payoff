# python3 check.py EDITED.txt FACTS.json: checks bracketed stories against their facts and the brief's rules
import re,sys,json
ONES='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TENS=[None,None,'twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety']
W={w:i for i,w in enumerate(ONES)}
for t in range(2,10):
    W[TENS[t]]=t*10
    for o in range(1,10): W[TENS[t]+'-'+ONES[o]]=t*10+o
W.update(once=1,twice=2,first=1,second=2,third=3,fourth=4,fifth=5)
def val(x):
    x=x.lower().replace(',','').strip()
    if x in W: return W[x]
    return float(x) if re.fullmatch(r'\d+(\.\d+)?',x) else None
facts={j['n']:j for j in json.load(open(sys.argv[2]))}
blocks=[b for b in re.split(r'\n\s*\n',open(sys.argv[1]).read().strip())]
tot=0
for b in blocks:
    n,head,*body=b.split('\n'); n=int(n); body=' '.join(body); j=facts[n]; src='\n'.join(j['facts'])
    nums={float(x.replace(',','')) for x in re.findall(r'\d[\d,]*\.?\d*(?<![,.])',src)}|{float(W[w]) for w in re.findall(r'[a-z]+(?:-[a-z]+)?',src.lower()) if w in W}
    bad=[]
    for x in re.findall(r'\[([^\]]+)\]',head+' '+body):
        v=val(x)
        if v is not None:
            if float(v) not in nums:
                ok=[f'{a:g}{o}{c:g}' for a in nums for c in nums for o,r in (('+',a+c),('-',a-c)) if r==v]
                bad.append(f'{x} = {ok[0]}' if ok else f'{x} NOT IN FACTS')
        elif x.lower().replace('the ','') not in src.lower(): bad.append(f'"{x}" not in facts')
    plain=re.sub(r'\[[^\]]+\]','',head+' '+body)
    left=[w for w in re.findall(r"\d[\d,]*|\b(?:"+'|'.join(sorted(W,key=len,reverse=True))+r")\b",plain.lower()) if w not in('one','once','first')]
    if left: bad.append('unbracketed '+','.join(left))
    if re.search(r'[—–;]|\b(man|men|guy|guys)\b',plain): bad.append('dash/man')
    t=re.sub(r'[\[\]]','',body); w=len(t.split()); h=len(re.sub(r'[\[\]]','',head).split()); sn=len(re.findall(r'[.?!](?=\s|$)',t)); tot+=w
    if w>50: bad.append(f'{w} words')
    if not 2<=h<=7: bad.append(f'headline {h}')
    if not 2<=sn<=4: bad.append(f'{sn} sentences')
    if bad: print(n,'|',' ; '.join(bad))
print(len(blocks),'stories, average',round(tot/len(blocks),1),'words')
