# Reads the finished sentences and recounts their numbers from the saved results, without using memory.mjs.
import json, collections, os
D = os.path.dirname(os.path.abspath(__file__)) + '/'
C = {c['seed']: c for n in (1, 11, 21, 31) for c in json.load(open(D + f'c-{n}.json'))}
ones = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
tens = ' ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')
def num(n):
    return ones[n] if n < 20 else tens[n // 10] + ('-' + ones[n % 10] if n % 10 else '') if n < 100 else 'a hundred' if n == 100 else 'a hundred and ' + num(n - 100) if n < 200 else str(n)
times = lambda n: 'once' if n == 1 else 'twice' if n == 2 else num(n) + ' times'
def rows(c, upto):
    for w in c['weeks']:
        if w['week'] > upto: break
        for n in w['nights']:
            for i, m in enumerate(n['matches']):
                if m.get('ids'): yield w['week'], n, m, i == len(n['matches']) - 1
ok = collections.Counter(); bad = collections.defaultdict(list)
def need(s, text, *bits):
    miss = [b for b in bits if b.lower() not in text.lower()]
    k = s['kind'] + ' / ' + s['id']
    if miss: bad[k].append((s['seed'], s['week'], miss, text))
    else: ok[k] += 1
for s in json.load(open(D + 'told.json')):
    c, wk, t, k = C[s['seed']], s['week'], s['t'], s['id']
    R = list(rows(c, wk)); this = [r for r in R if r[0] == wk]
    pair = set(s['key'].split('+'))
    P = [r for r in R if set(r[2]['ids']) == pair] if len(pair) == 2 else []
    win = lambda i, f=None: sum(1 for r in P if r[2]['w'] == i and (f is None or r[2]['f'] == f))
    if k in ('bank', 'check', 'lying around'):
        q = sorted((win(i, 'dirty') for i in pair), reverse=True); need(s, t, num(q[0]) + ' matches', *([num(q[1]) + ' back'] if k == 'lying around' else []))
    elif s['kind'] == 'a feud is settled':
        w = P[-1][2]['w']; l = (pair - {w}).pop()
        if P[-1][1]['day'] != 'Sat' or P[-1][2]['f'] != 'clean': bad[k].append((s['seed'], wk, 'not a clean Saturday', t)); continue
        need(s, t, *{'everybody agrees': [times(win(l)), times(win(w))], 'closer': [], 'by one': [times(len(P)), num(win(l)) + ' each'], 'shut out': [num(len(P)) + ' matches']}[k])
        if k == 'shut out' and win(l): bad[k].append((s['seed'], wk, 'he won some', t))
    elif s['kind'] == 'a wrestler is let go':
        M = [r for r in R if s['key'] in r[2]['ids']]; W = [r[2]['w'] == s['key'] for r in M if r[2]['w']]; w, l = sum(W), len(W) - sum(W)
        need(s, t, *{'a winning streak': [f'first {num(l)} matches', f'won {num(w)} in a row'], 'found the five': [num(w), num(len(M)) + ' matches'], 'came with': [num(w), num(l)], 'somebody has to': [num(l) + ' matches', num(len({r[2]['w'] for r in M if r[2]['w'] and r[2]['w'] != s['key']})) + ' people'], 'meant to': [num(len(M)) + ' matches']}[k])
        if k == 'a winning streak' and W != [False] * l + [True] * w: bad[k].append((s['seed'], wk, 'order', t))
    elif s['kind'] == 'a first main event':
        me = s['key']; mine = [r for r in R if me in r[2]['ids']]; at = next(i for i, r in enumerate(mine) if r[3]); early = mine[:at]; mains = [r for r in this if r[3] and me in r[2]['ids']]
        if mine[at][0] != wk: bad[k].append((s['seed'], wk, 'had one before', t)); continue
        lost = sum(1 for r in early if r[2]['w'] and r[2]['w'] != me)
        need(s, t, *{'fifty-five': [num(lost) + ' matches', num(lost + len(mains)) + '.'], 'none in a row': [], 'sat down': [num(len(early)) + ' matches', f'in {num(len(mains))} towns'], 'home early': [times(len(early)), f'in {num(len(mains))} towns']}[k])
    elif k == 'just to see':
        v = max(pair, key=lambda i: win(i, 'clean') if any(r[2]['w'] == i and r[2]['f'] == 'clean' and r[0] == wk for r in P) else -1)
        need(s, t, times(win(v)));
        if win(v, 'clean') != 1: bad[k].append((s['seed'], wk, 'clean before', t))
    elif k == 'both':
        a, b = pair; need(s, t, times(len(P)), num(win(a)) + ' each')
        if win(a) != win(b): bad[k].append((s['seed'], wk, 'not level', t))
    elif k in ('four thousand', 'two records', 'were there', 'count the seats', 'a tie'):
        n = next((r[1] for r in this if r[1]['town'] == s['town']), None)
        if k == 'four thousand':
            need(s, t, f"{n['att']:,} people")
            best = sorted((m['critic'] for r in {id(x[1]): x[1] for x in this}.values() for m in r['matches']), reverse=True)
            if max(m['critic'] for m in n['matches']) != best[0] or best[0] == best[1]: bad[k].append((s['seed'], wk, 'not the best', t))
        elif k == 'two records':
            need(s, t, f"{n['att']:,} people", f"{n['cap'] - n['att']:,} seats")
            if any(r[1]['att'] >= n['att'] for r in R if r[0] < wk and r[1]['town'] == s['town']): bad[k].append((s['seed'], wk, 'no record', t))
        elif k == 'were there':
            seen = [r for r in R if r[1]['town'] == s['town']]; top = max(r[2]['critic'] for r in seen); r = next(r for r in seen if r[2]['critic'] == top)
            need(s, t, f"{r[1]['att']:,} of us")
        else:
            H = []
            for r in R:
                if r[1]['town'] == s['town'] and (not H or H[-1] is not r[1]): H.append(r[1])
            q = 0
            for h in reversed(H):
                if h['att'] < h['cap']: break
                q += 1
            ok[f"{s['kind']} / {k}"] += 1 if q in (5, 10, 15) or q > 5 else 0
print('checked and right:', sum(ok.values())); print('; '.join(f'{v} {k}' for k, v in ok.items()))
for k, v in bad.items():
    print('WRONG', k, len(v)); [print('   ', x) for x in v[:3]]
