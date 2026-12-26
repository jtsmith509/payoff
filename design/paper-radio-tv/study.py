"""How often would each of the three change its mind about the player? (BACKLOG 237)

usage: python3 -I study.py CAREERS.json [CAREERS.json ...]

Each file is a list of {seed, weeks: [{rep}]}, `rep` being a week's report as a save archives it.
"""
import json, statistics, sys

CUTS = {'paper': (.6, .84), 'radio': (.7, .85), 'station': (18.5, 20.5)}  # below the first: cool. From the second: on your side.
careers = [g for f in sys.argv[1:] for g in json.load(open(f, encoding='utf8'))]
changes = {k: [] for k in CUTS}
share = {k: [0, 0, 0] for k in CUTS}
for g in careers:
    weeks = [w['rep'] for w in g['weeks']]
    fair, heard = [], []
    mind, last, moved = dict.fromkeys(CUTS), dict.fromkeys(CUTS), dict.fromkeys(CUTS, 0)
    for i, r in enumerate(weeks):
        fair += [n['matches'][-1]['finish'] == 'clean' for n in r['nights'] if n['kind'] != 'loop' and n['matches']]
        show = (r.get('tv') or {}).get('episode')
        if show: heard.append(show['audience'])
        road = [n for w in weeks[max(0, i - 3):i + 1] for n in w['nights'] if n['kind'] == 'loop']
        now = {
            'paper': sum(fair[-6:]) / len(fair[-6:]) if len(fair) >= 4 else None,
            'radio': sum(n['attendance'] for n in road) / sum(n['capacity'] for n in road) if road and i >= 3 else None,
            'station': sum(heard[-6:]) / 6 if len(heard) >= 6 else None,
        }
        for k, x in now.items():
            if x is None: continue
            level = 0 if x < CUTS[k][0] else 1 if x < CUTS[k][1] else 2
            if mind[k] is None: mind[k] = level
            elif level != mind[k] and (k == 'paper' or level == last[k]): mind[k] = level; moved[k] += 1
            last[k] = level
            share[k][mind[k]] += 1
    for k in CUTS: changes[k].append(moved[k])
for k in CUTS:
    s = sum(share[k])
    print(f"{k}: {min(changes[k])} to {max(changes[k])} changes, median {statistics.median(changes[k])}; weeks cool / used to you / on your side: "
          + ' / '.join(f'{round(100 * x / s)}%' for x in share[k]))
