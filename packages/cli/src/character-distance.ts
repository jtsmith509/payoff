/** Q7. Compare the names, faces and stories on offer, including unsigned talent. */
import { fork } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { seeded } from '../../web/src/art';
import { loadPinnedConstants } from '@payoff/constants';
import {
  ageAt, bandIndex, createDraftWorld, DEFAULT_HOOKS, generateDraftPool, officeDraft, tick, withTvMarket, wrestlerProfile,
  type Division, type World,
} from '@payoff/engine';
import { biography } from '../../web/src/biography';
import { assignPortraits, buildOf, type PortraitData } from '../../web/src/portraits';
import { runIdentity } from './run';

const c = loadPinnedConstants();
const pictures = JSON.parse(readFileSync(new URL('../../web/art/portraits/derived/index.json', import.meta.url), 'utf8')) as PortraitData;
export interface File {
  id: string; seed: number; week: number; division: Division; name: string; legal: string; side: string;
  age: number; height: number; weight: number; build: string; town: string; style: string; grades: number[];
  portrait: string; source: string; hook: string; story: string; intro: string; origin: string; surname: string;
}

export function encounters(seed: number, weeks = 416) {
  const draft = generateDraftPool(runIdentity(seed, c), c, { recipe: 3 });
  let w = withTvMarket(createDraftWorld(draft, officeDraft(draft, 'booker'), c, {
    title: true, style: { featureStyle: 'balanced', rosterStyle: 'mixed' },
    premises: true, presence: true, townMemory: true, styleFit: true, settledMemory: true, halls: true,
    admission: true, finishes: true, feuds: true, promos: true, promoEnds: true,
    starPowerRules: 'walk-v1', repeatRules: 'rotate-v1', nightRules: 'night-v1',
  }));
  const opening = new Set(draft.candidates.map(p => p.id));
  const seen = new Map<string, File>();
  const observe = (world: World, id: string, grades: number[]) => {
    const ch = world.characters[id]!, state = world.wrestlers[id]!, name = state.ringName ?? ch.name;
    const week = opening.has(id) ? 0 : world.week;
    const profile = wrestlerProfile({ seed, character: ch, billedName: name, alignment: state.alignment });
    const bio = biography(seed, ch, profile);
    seen.set(id, { id, seed, week, division: ch.division ?? 'men', name, legal: ch.name, side: state.alignment,
      age: Math.floor(ageAt(ch, Math.max(1, week))), height: profile.heightIn, weight: profile.weightLb,
      build: buildOf(seed, ch), town: profile.billedFrom, style: profile.style, grades, portrait: '',
      origin: bio.story.match(/^.*?\.”?(?= |$)/)?.[0] ?? bio.story, surname: name.split(' ').at(-1)!, source: ch.source, hook: bio.hook, story: bio.story, intro: profile.blurb.join(' ') });
  };
  while (w.status === 'running' && w.week < weeks) {
    const arrivals = new Map<string, number[]>();
    const next = tick(w, { constants: c, hooks: { ...DEFAULT_HOOKS, ownerDecisions(x) {
      for (const { id, est } of [...x.view.roster, ...x.view.pool]) {
        if (!seen.has(id)) arrivals.set(id, [est.physicality, est.storytelling, est.persona].map(bandIndex));
      }
      return DEFAULT_HOOKS.ownerDecisions(x);
    } } }).world;
    for (const [id, grades] of arrivals) observe(opening.has(id) ? w : next, id, grades);
    w = next;
  }
  // Portrait assignment uses creation order and retains even expired prospects.
  const portraits = assignPortraits(w, pictures);
  const people = [...seen.values()].sort((a, b) => a.week - b.week || a.id.localeCompare(b.id));
  for (const p of people) {
    const pic = portraits.get(p.id);
    if (!pic || pic.kind === 'drawn') throw Error('Missing painted face ' + p.id);
    p.portrait = pic.key;
  }
  return { seed, weeks: w.week, people };
}

const cap = (x: number, span: number) => Math.min(1, Math.abs(x) / span);
export function distance(a: File, b: File): number {
  if (a.division !== b.division) return 1;
  const grades = a.grades.reduce((s, x, i) => s + cap(x - b.grades[i]!, 6), 0) / 3;
  const size = Number(a.build !== b.build) / 2 + cap(a.height - b.height, 8) / 4
    + cap(a.weight - b.weight, a.division === 'men' ? 80 : 40) / 4;
  const billing = a.name === b.name ? 0 : a.surname === b.surname ? .5 : 1;
  return Math.min(1, .24 * Number(a.portrait !== b.portrait) + .18 * billing + .14 * Number(a.style !== b.style)
    + .12 * Number(a.hook !== b.hook) + .09 * Number(a.side !== b.side) + .08 * size + .04 * cap(a.age - b.age, 12)
    + .04 * Number(a.town !== b.town) + .04 * grades + .03 * Number(a.origin !== b.origin));
}

const near = .36;
export const label = (d: number) => d <= near ? 'same person' : d <= .65 ? 'similar' : 'different';

/** A person counts at most once per comparison, even if several people match. */
export function countTwins(here: File[], history: File[]) {
  const local = new Set<File>(), prior = new Set<File>();
  const match = (a: File, b: File) => {
    // A different portrait and wholly different billing already cost .42.
    if (a.portrait !== b.portrait && a.surname !== b.surname) return false;
    return distance(a, b) <= near;
  };
  for (const [i, x] of here.entries()) {
    for (let j = 0; j < i; j++) if (match(x, here[j]!)) {
      local.add(x); local.add(here[j]!);
    }
    if (history.some(y => match(x, y))) prior.add(x);
  }
  return { local: local.size, prior: prior.size };
}

type Career = ReturnType<typeof encounters>;
const fields = ['name', 'legal', 'side', 'age', 'build', 'style', 'town', 'grades', 'portrait', 'source', 'hook', 'origin', 'story', 'intro'] as const;
const variants = ['current', 'hook', 'origin', 'both'] as const;
function variant(p: File, kind: typeof variants[number]): File {
  if (kind === 'current') return p;
  // Split each existing text into three independent choices. No change to the actual generator.
  const suffix = (field: string) => ':' + Math.floor(3 * seeded(field + '/' + p.seed + '/' + p.id)());
  return { ...p, hook: p.hook + (kind === 'origin' ? '' : suffix('hook')),
    origin: p.origin + (kind === 'hook' ? '' : suffix('origin')) };
}

function describe(careers: Career[], division: Division) {
  const groups = careers.map(r => r.people.filter(p => p.division === division));
  const values = groups.flat();
  const traits = fields.map(field => {
    const first = groups.map(g => {
      const used = new Set<string>();
      const at = g.findIndex(x => {
        const v = String(x[field]);
        if (used.has(v)) return true;
        used.add(v);
        return false;
      });
      return at < 0 ? Infinity : at + 1;
    }).sort((a, b) => a - b);
    return { field, distinct: new Set(values.map(x => String(x[field]))).size, careersRepeating: first.filter(Number.isFinite).length,
      medianFirstRepeat: (first[99]! + first[100]!) / 2 }; // Infinity serializes as null: fewer than half repeat.
  });
  const runs = variants.map(kind => {
    const lists = groups.map(g => g.map(p => variant(p, kind)));
    const series = lists.map((g, i) => ({ seed: careers[i]!.seed, people: g.length,
      ...countTwins(g, i < 3 ? [] : lists.slice(i - 3, i).flat()) }));
    return { kind, local: series.reduce((s, x) => s + x.local, 0), prior: series.reduce((s, x) => s + x.prior, 0), series };
  });
  return { division, people: values.length, priorEligible: groups.slice(3).flat().length, traits, runs };
}

const dir = new URL('../../../design/character-distance/', import.meta.url);
type Pair = { a: string; b: string; label: string; why: string };
function validate() {
  const pairs = JSON.parse(readFileSync(new URL('judgment.json', dir), 'utf8')) as Pair[];
  const files = new Map<string, File>();
  for (const seed of new Set(pairs.flatMap(p => [p.a, p.b]).map(x => Number(x.split('/')[0])))) {
    for (const p of encounters(seed, seed === 1 ? 416 : 13).people) files.set(seed + '/' + p.id, p);
  }
  return pairs.map(pair => {
    const a = files.get(pair.a)!, b = files.get(pair.b)!;
    const d = distance(a, b);
    return { ...pair, distance: +d.toFixed(5), predicted: label(d), files: [a, b] };
  });
}

async function batch(first: number, size: number) {
  const groups = Array.from({ length: Math.min(size, 4) }, (_, i) =>
    Array.from({ length: size }, (_, j) => j).filter(j => j % 4 === i).map(j => String(first + j)));
  return (await Promise.all(groups.map(group => new Promise<Career[]>((resolve, reject) => {
    const worker = fork(fileURLToPath(import.meta.url), group);
    const records: Career[] = [];
    worker.on('message', x => records.push(x as Career));
    worker.on('error', reject);
    worker.on('exit', code => code === 0 && records.length === group.length ? resolve(records) : reject(Error('Incomplete lives')));
  })))).flat().sort((a, b) => a.seed - b.seed);
}

async function main() {
  if (process.send) {
    for (const seed of process.argv.slice(2)) process.send(encounters(Number(seed)));
    return;
  }
  const save = (file: string, value: unknown) => writeFileSync(new URL(file + '.json', dir), JSON.stringify(value, null, 2) + '\n');
  const judged = validate();
  save('pairs', judged);
  console.log('Agreement', judged.filter(p => p.predicted === p.label).length, '/', judged.length);
  const complete: Career[] = [], stopped: number[] = [];
  for (let first = 1; complete.length < 200; ) {
    const size = Math.max(4, 200 - complete.length);
    for (const r of await batch(first, size)) {
      if (r.weeks === 416) complete.push(r);
      else stopped.push(r.seed);
      if (complete.length === 200) break;
    }
    console.log('Complete', complete.length, 'early endings', stopped.length);
    first += size;
  }
  for (const div of ['men', 'women'] as const) {
    const result = describe(complete, div);
    save(div, { ...result, stopped });
    console.log(div, result.people, result.priorEligible, result.runs.map(({ series: _rows, ...x }) => x));
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
