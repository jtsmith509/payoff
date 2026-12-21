import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { relative } from 'node:path';
import type { stepWeek, takeProposal, DEFAULT_HOOKS } from '@payoff/engine';
import type { Recorder } from './recorder';

type Edit = [string, string];
const after = (anchor: string, code: string): Edit => [anchor, anchor + '\n' + code];
const before = (anchor: string, code: string): Edit => [anchor, code + '\n' + anchor];
// Split expressions only in the instrumented bundle. Each original membership
// test runs once. JavaScript short-circuiting still decides which tests run.
const candidate = (id: string) =>
  `canSub(${id}) && __read(${id},'booked',tonight.has(${id}),v=>!v) && __read(${id},'provisional',taken.has(${id}),v=>!v) && fits(${id})`;
const edits: Record<string, Edit[]> = {
  'sim/tick.ts': [
    [
      'const nightTown = new Map(weekNights(cal).map((n) => [n.day, townAtIndex(world, n.townIndex)!.id]));',
      `const __dates=weekNights(cal);
    const nightTown=new Map(__dates.map((n)=>[n.day,townAtIndex(world,n.townIndex)!.id]));
    __tour.schedule(promo0.id,__dates,nightTown);`,
    ],
    after(
      "emit('cards_locked', null, [], { loop: cards.loop.id, big: cards.big?.id ?? null });",
      '__tour.locked(cards.loop,events.at(-1));',
    ),
    [
      "const available = (id: string): boolean => rosterSet.has(id) && w(id).status === 'active' && !outForWeek.has(id);",
      `const __read=(id,name,input,ok)=>__tour.test(id,name,input,ok(input));
    const available=(id:string)=>__read(id,'roster',rosterSet.has(id),v=>v)
      && __read(id,'status',w(id).status,v=>v==='active')
      && __read(id,'out',outForWeek.has(id),v=>!v);`,
    ],
    ['available(id) && !w(id).attraction;', "available(id) && __read(id,'visitor',!!w(id).attraction,v=>!v);"],
    after('const live = locked.matches.filter((m) => !dropped.has(m.id));', '__tour.enter(night,live);'),
    before('const ws: [string, string] = [m.wrestlers[0], m.wrestlers[1]];', '__tour.begin(m);'),
    [
      'if (available(orig)) continue;',
      '__tour.startSide(k,orig);const __ok=available(orig);__tour.original(__ok);if(__ok)continue;',
    ],
    [
      'const fits = (id: string) => divisionOf(characters[id]) === division;',
      "const fits = id=>__read(id,'division',divisionOf(characters[id]),v=>v===division);",
    ],
    after('const kept = subs.get(m.id)?.get(orig);', '__tour.carry(kept);'),
    ['canSub(kept) && !tonight.has(kept) && !taken.has(kept) && fits(kept)', candidate('kept')],
    after('const continuing = sub !== null;', '__tour.carried(continuing);'),
    after('const other = ws[1 - k]!;', '__tour.search(other);'),
    [
      'available(other) || tonight.has(other) || taken.has(other)',
      "available(other) || __read(other,'onCard',tonight.has(other),v=>v) || __read(other,'reserved',taken.has(other),v=>v)",
    ],
    ['canSub(id) && !tonight.has(id) && !taken.has(id) && fits(id)', '__tour.candidate(id) && ' + candidate('id')],
    after('const tiers = substitutionTiers(opponentAlignment, candidates);', '__tour.tiers(opponentAlignment,tiers);'),
    after('const offer = tiers[tier];', '__tour.tier(tier);'),
    after(
      'const pick = hooks.chooseSubstitute({ constants: c, match: m, outId: orig, tier, candidates: offer, view, rng: rng.ai });',
      '__tour.pick(pick);',
    ),
    after('pending.push({ orig, sub, continuing });', '__tour.provisional(sub,continuing);'),
    after(
      "emit('match_dropped', night.day, m.wrestlers, { matchId: m.id, cardId: locked.id, reason: 'no legal substitute' });",
      '__tour.drop(events.at(-1));',
    ),
    after(
      "emit('substitution', night.day, [p.orig, p.sub], { matchId: m.id, out: p.orig, in: p.sub, continuing: p.continuing, sameAlignment });",
      '__tour.confirm(p.orig,p.sub,events.at(-1));',
    ),
    after('index: indexOf.get(m.id)! });', '__tour.resolve(out.at(-1).match);'),
    before("if (night.cardKind === 'tentpole') lastTentpole =", '__tour.show(events.at(-1));'),
    before('// The moves learn from the night:', '__tour.result(m,i,events.at(-1));'),
    after('x.lifetimeAppearances += 1;', '__tour.credit(m,id,x.careerMatches,x.lifetimeAppearances);'),
    after(
      'unavailableRestOfWeek: unavailable, retiresNextWeek: x.pendingRetirement });',
      '__tour.injured(m,events.at(-1),x.id,unavailable);',
    ),
  ],
  'sim/hooks.ts': [
    [
      'const v = r && opp ? matchValue(r, opp, view.pairs.get(pairKey(r.id, opp.id))?.estHeat ?? 1, c) : 0;',
      `const __heat=r&&opp?view.pairs.get(pairKey(r.id,opp.id))?.estHeat??1:null;
    const v=r&&opp?matchValue(r,opp,__heat,c):0;
    __tour.score(cand.id,oppId,r??null,opp??null,__heat,v,v>bestV);`,
    ],
  ],
};
export function instrument(path: string, source: string) {
  for (const [anchor, replacement] of edits[path] ?? []) {
    const pieces = source.split(anchor);
    if (pieces.length !== 2) throw Error('missing or ambiguous tour anchor ' + path + ' ' + anchor.slice(0, 55));
    source = pieces.join(replacement);
  }
  return source;
}
export type Game = {
  stepWeek: typeof stepWeek;
  takeProposal: typeof takeProposal;
  DEFAULT_HOOKS: typeof DEFAULT_HOOKS;
  attach?: (r: Recorder | null) => void;
};
export async function observe(): Promise<Game> {
  const root = fileURLToPath(new URL('../../../engine/src/', import.meta.url));
  const seen = new Set<string>();
  const bundle = await build({
    stdin: {
      resolveDir: root,
      loader: 'ts',
      contents: "export {stepWeek,takeProposal} from './play/session'; export {DEFAULT_HOOKS} from './sim/hooks';",
    },
    write: false,
    bundle: true,
    format: 'esm',
    target: 'node22',
    platform: 'node',
    logLevel: 'silent',
    banner: { js: 'let __tour; export function attach(r){__tour=r;}' },
    plugins: [
      {
        name: 'tour',
        setup(builder) {
          builder.onLoad({ filter: /\.ts$/ }, ({ path }) => {
            const key = relative(root, path).replaceAll('\\', '/');
            if (!Object.hasOwn(edits, key)) return;
            seen.add(key);
            return { loader: 'ts', contents: instrument(key, readFileSync(path, 'utf8')) };
          });
        },
      },
    ],
  });
  if (seen.size !== Object.keys(edits).length) throw Error('missing tour producer');
  return import(
    /* @vite-ignore */ 'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0]!.contents).toString('base64')
  );
}
