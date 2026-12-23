/** Q20. pnpm exec tsx packages/cli/src/what-worked.ts */
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadPinnedConstants } from '@payoff/constants';
import * as e from '@payoff/engine';
import { sandbox } from './sameness-harness';

const c = loadPinnedConstants();
type Effects = Record<string, number>;
type Observation = { week: number; day: string; town: string; subject: string; value: number; effects: Effects };
export function impact(values: number[], threshold: number) {
  return { min: values.reduce((a,b) => Math.min(a,b), Infinity), max: values.reduce((a,b) => Math.max(a,b), -Infinity),
    moved: values.filter(x => Math.abs(x) > threshold).length, n: values.length };
}

function orientation(f: e.FrozenWeek, ids: readonly [string, string], full = false) {
  const a = f.wrestlers[ids[0]]!, b = f.wrestlers[ids[1]]!;
  const face = a.alignment === 'face' ? a : b, heel = a.alignment === 'heel' ? a : b;
  return e.alignMult(face.grades.face.value * (full ? 1 : face.turnShare ?? 1),
    heel.grades.heel.value * (full ? 1 : heel.turnShare ?? 1), a.alignment === b.alignment);
}

/** Re-rank all matches after a change. Keep the draw, floor and capacity even on a sellout. */
function house(x: e.AttendanceContext, z: number, actual: number): Effects {
  const { frozen: f, town: t, card, night, shares, labels } = x;
  const n = card.length, price = e.nightPrice(f, night) / 100, big = night.cardKind === 'tentpole';
  const spend = e.nightPromoSpend(f, night, c), skill = f.staff.owner.grades.promotion;
  const lifts = card.map(m => Math.max(...m.wrestlers.map(id => e.attractionLift(f.wrestlers[id]!.attraction, f.calendar.week, t.id))));
  const parts = card.map((m, k): Effects => {
    const [a,b] = m.wrestlers, i = f.wrestlers[a]!, j = f.wrestlers[b]!, rel = f.relationships.get(e.pairKey(a,b));
    const hype = e.fHype(shares[k]!.hype, n, false);
    return {
      heat: Math.pow(rel?.heat ?? 1, c.HEAT_APPEAL_EXP), settled: 1 - (rel?.settled ?? 0),
      stars: 1 + 0.15 * (e.standingInput(i.starPower) + e.standingInput(j.starPower)),
      alignment: orientation(f,m.wrestlers), billing: e.positionWeight(labels[k]!,c),
      hype, angle: e.fHype(shares[k]!.hype,n,rel?.storyAngle ?? false) / hype,
      stip: e.stipAppealMult(m, f.stipFresh, f.finishes, night.cardKind),
      returns: 1 + e.RETURN_APPEAL * ((i.returnFade ?? 0) + (j.returnFade ?? 0)),
      tv: f.tv ? e.tvAppealMult(f.tv,a,b,t.id,big) : 1,
    };
  });
  const appeals = e.cardAppeals({ ...x, townId: t.id, cardKind: night.cardKind, tentpole: big });
  const meanWeight = parts.reduce((s,p) => s + p.billing!, 0) / n;
  function paid(remove = '') {
    const alternate = Object.hasOwn(parts[0]!, remove) || remove === 'attraction' || remove === 'turn';
    let bill = appeals;
    if (alternate) {
      const rows = parts.map((p,k) => Object.entries(p).reduce((product,[key,v]) => product * (
        key === remove ? (key === 'billing' ? meanWeight : 1) :
          remove === 'turn' && key === 'alignment' ? orientation(f,card[k]!.wrestlers,true) : v), 1));
      bill = remove === 'attraction' ? rows : e.withAttraction(rows, lifts);
    }
    const appeal = e.showAppeal({
      matchAppeals: bill, prestige: remove === 'prestige' ? 0 : f.prestige,
      ownerPromotion: remove === 'seller' ? 50 : skill,
      promoSpend: remove === 'advertising' ? 0 : remove === 'eventAds' ? e.promoSpendDollars(f.dials.promotion,c) : spend,
      buzz: remove === 'buzz' ? 0 : t.buzz, extraShows: remove === 'second' ? 0 : x.extraShows,
      trust: remove === 'trust' ? 1 : e.trust(t.reputation),
    }, c);
    const fans = e.fans(remove === 'population' ? 100000 : t.population, remove === 'popularity' ? 50 : t.popularity, c);
    const d = e.demand(fans, appeal, remove === 'price' ? c.PRICE_REF : price, c,
      remove === 'reputation' ? 1 : e.reputationDemand(t.reputation,c)) * (1 + (remove === 'closer' ? 0 : x.crowdLift ?? 0));
    return Math.floor(Math.min(remove === 'capacity' ? Infinity : t.capacity, d * Math.exp(remove === 'draw' ? 0 : 0.1 * z)));
  }
  assert.equal(paid(), actual);
  const keys = [...Object.keys(parts[0]!), 'turn','attraction','price','advertising','eventAds','closer','population',
    'popularity','seller','buzz','reputation','trust','prestige','second','draw','capacity'];
  return Object.fromEntries(keys.map(k => [k, 100 * (actual - paid(k)) / Math.max(1,actual)]));
}

/** Rebuild the recorded four phases, then change a single term before the nonlinear star curve.
 * Downstream choices are held fixed, including booth choices, substitutions and broken finishes. */
function stars(x: e.MatchContext, out: e.MatchOutcome, z: number): Effects {
  const { frozen: f, match: m, position: label, shares, matchCount: n } = x;
  const [a,b] = m.wrestlers, i = f.wrestlers[a]!, j = f.wrestlers[b]!;
  const grades = (w: typeof i) => ({ physicality: w.grades.physicality.value, storytelling: w.grades.storytelling.value, persona: w.grades.persona.value });
  const gi = grades(i), gj = grades(j), rel = f.relationships.get(e.pairKey(a,b))!;
  const ann = f.staff.announcer.grades, book = f.staff.booker.grades;
  const qb = e.qbasePair(gi,gj), choices = out.choices!, booth = out.booth!;
  const call = e.boothCall(e.boothSkill(ann.framing,ann.sellingTheStory),shares.focus,n);
  const equal = (key: keyof typeof gi) => e.qbasePair({ ...gi, [key]: 50 },{ ...gj, [key]: 50 });
  const alternatives: Record<string, readonly number[]> = {
    physicality: equal('physicality'), storytelling: equal('storytelling'), persona: equal('persona'),
  };
  function work(gone = '') {
    let sum = 0;
    for (let k = 0; k < 4; k++) {
      const coop = e.dilemmaMult(choices[a]![k]!,choices[b]![k]!);
      const dm = gone === 'cooperation' || (gone === 'finishWork' && k === 3) ? 1 :
        gone === 'repair' ? coop : e.damageControlled(coop,ann.damageControl);
      const voice = gone === 'booth' ? 1 : gone === 'focus' ?
        e.boothValue(booth[k]!,e.boothCall(e.boothSkill(ann.framing,ann.sellingTheStory),1/n,n),1/n) :
        e.boothValue(booth[k]!,call,shares.focus);
      const fit = gone !== 'fit' && out.fit?.phase === e.PHASES[k] ? out.fit!.factor : 1;
      sum += e.PHASE_WEIGHTS[k]! * (gone === 'pair' ? 0.5 : (alternatives[gone] ?? qb)[k]!) * dm * voice * fit;
    }
    return sum;
  }
  const minutes = out.judged ?? m.minutes, paced = e.pacedMatch(m,f.finishes);
  const range = e.lengthRange(gi,gj,label), mean = (gi.physicality + gj.physicality) / 2;
  const time = (t: number, pace = paced) => e.fTime(t,label,mean,range,pace);
  const ev = f.eventBudget, roll = x.roll!, pushes = e.nightPushes(roll);
  const skill = 0.8 * (gi.storytelling + gj.storytelling) / 200 + 0.2 * book.matchMaking / 100;
  const noise = (gone = '') => 1 + e.nightNoise(e.nightValue(gone === 'roll' ? 0 : z, gone !== 'wide' && roll.wide,
    (gone === 'crowd' ? 0 : pushes.house) + (gone === 'previous' ? 0 : pushes.after)), gone === 'control' ? 0.5 : skill,
    gone !== 'gamble' && e.isGamble(m.stip) ? e.NIGHT.GAMBLE : 1,c);
  const raw = work(), duration = time(minutes), align = orientation(f,m.wrestlers), random = noise();
  const factors: Effects = {
    heat: e.heatMult(rel.heat ?? 1,c), before: x.heatLift ?? 1, alignment: align, length: duration,
    slot: e.positionMult(label), production: e.fProd(shares.production,n,f.dials.production),
    hype: e.fHype(shares.hype,n,rel.storyAngle), repeat: x.repeat ?? 1, opener: x.openerLift ?? 1,
    occasion: x.cardKind === 'tentpole' && ev?.year === f.calendar.year ? e.occasionLift(ev.production/100,c) : 1,
    stip: e.stipStarsMult(m,f.stipFresh,f.finishes), moves: x.moves?.lift ?? 1,
  };
  const score = (quality: number, cap = true) => Math.min(cap && out.finish === 'no_contest' ? 2 : 5,e.starsFrom(quality,c));
  const total = Object.values(factors).reduce((a,b) => a*b,raw) * random;
  const actual = out.starsRaw!;
  assert(Math.abs(total - out.mOut!) < 1e-10 && Math.abs(score(total) - actual) < 1e-10);
  const effects: Effects = { broken: actual - score(total,false) };
  function replace(key: string, from: number, to: number) {
    effects[key] = from === to ? 0 : actual - score(total / from * to);
    assert(Number.isFinite(effects[key]));
  }
  for (const [k,v] of Object.entries(factors)) replace(k,v,1);
  for (const k of ['physicality','storytelling','persona','pair','cooperation','finishWork','repair','booth','focus','fit']) replace(k,raw,work(k));
  for (const k of ['roll','wide','crowd','previous','control','gamble']) replace(k,random,noise(k));
  replace('short',duration,minutes < range.low ? 1 : duration);
  const stamina = (10 + 25 * mean / 100) * (paced ? e.PACED_STAMINA : 1);
  replace('fatigue',duration,minutes > stamina ? duration / Math.exp(-(minutes-stamina)/10) : duration);
  replace('over',duration,!paced && minutes > range.high ? duration / Math.exp(-(minutes-range.high)/e.RANGE_PAST) : duration);
  replace('cut',duration,time(m.minutes));
  replace('pace',duration,time(minutes,false));
  replace('turn',align,orientation(f,m.wrestlers,true));
  replace('angle',factors.hype!,e.fHype(shares.hype,n,false));
  replace('dial',factors.production!,e.fProd(shares.production,n,'normal'));
  return effects;
}

export function measure(seed: number, count = 52, verify = false, page = false) {
  let w = sandbox(seed,'night',c), cancelled = 0;
  const houses: Observation[] = [], bouts: Observation[] = [];
  const hooks: e.SimHooks = {
    ...e.DEFAULT_HOOKS,
    attendance(x) {
      const recorder = new e.RngRecorder(x.rng);
      const r = e.attendanceModel({ ...x, rng: recorder });
      houses.push({ week: w.week+1, day: x.night.day, town: x.town.name, subject: String(e.nightPrice(x.frozen,x.night)),
        value: r.attendance, effects: house(x,recorder.log[0]![1],r.attendance) });
      return r;
    },
    resolveMatch(x) {
      const recorder = new e.RngRecorder(x.rng);
      const r = e.DEFAULT_HOOKS.resolveMatch({ ...x, rng: recorder });
      bouts.push({ week: w.week+1, day: x.night.day, town: x.town.name, value: r.starsRaw!,
        subject: [x.position,...x.match.wrestlers.map(id => w.wrestlers[id]?.ringName ?? id),x.match.minutes,r.finish].join('/'),
        effects: stars(x,r,recorder.log[0]![1]) });
      return r;
    },
  };
  while (w.week < count && w.status === 'running') {
    let active = hooks;
    if (page) {
      // Replay the Office choices recorded during the browser visits. All cards are proposals.
      let answers: e.WeekAnswers = {};
      for (;;) {
        const step = e.stepWeek(w,c,answers);
        if (step.kind === 'done') break;
        assert(step.kind === 'decision');
        answers = e.takeProposal(answers,step.decision);
        if (step.decision.kind === 'owner' && seed === 7 && ((w.week >= 1 && w.week <= 7) || w.week === 9)) {
          answers = { ...answers, owner: { ...answers.owner!, hire: null, release: null } };
        }
      }
      active = e.playerHooks(answers,hooks).hooks;
    }
    const r = e.tick(w,{ constants: c, hooks: active });
    if (verify) assert.equal(e.worldHash(r.world),e.worldHash(e.tick(w,{ constants: c,hooks:e.DEFAULT_HOOKS }).world));
    cancelled += r.events.filter(x => x.type === 'show_cancelled').length;
    w = r.world;
  }
  return { weeks:w.week, houses, bouts, cancelled };
}

/** For the page comparison, one largest practical contrast in each unit. Never add the effects. */
function leader(rows: Observation[], candidates: string[]) {
  return rows.flatMap(r => candidates.map(k => ({ town: r.town, day: r.day, subject: r.subject,
    value: r.value, k, delta: r.effects[k]! }))).sort((a,b) => Math.abs(b.delta)-Math.abs(a.delta))[0]!;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const houses: Observation[] = [], bouts: Observation[] = [];
  let cancelled = 0, weeks = 0;
  const pages = [];
  const excluded = [];
  for (let seed = 1; weeks < 60*52; seed++) {
    const run = measure(seed);
    if (run.weeks < 52) { excluded.push([seed,run.weeks]); continue; }
    houses.push(...run.houses);
    bouts.push(...run.bouts);
    cancelled += run.cancelled;
    weeks += run.weeks;
  }
  for (const [seed,end] of [[7,11],[2,1]] as const) {
    const run = measure(seed,end,false,true);
    for (let week=1; week<=end; week++) {
      const h = run.houses.filter(r => r.week === week), b = run.bouts.filter(r => r.week === week);
      pages.push({ seed, week, paid: h.map(r => r.value), official: b.map(r => e.starsDisplay(r.value)),
        allHouse: leader(h,Object.keys(h[0]!.effects)), allStars: leader(b,Object.keys(b[0]!.effects)),
        house: leader(h,['price','heat','settled','alignment','hype','stip','closer','returns']),
        rating: leader(b,['length','pace','slot','before','opener','repeat','stip','heat','alignment','fit','cut']),
      });
    }
  }
  const table = (rows: Observation[], threshold: number) => Object.fromEntries(
    Object.keys(rows[0]!.effects).map(k => [k,impact(rows.map(r => r.effects[k]!),threshold)]));
  console.log(JSON.stringify({ weeks, excluded, cancelled, houses: table(houses,5), bouts: table(bouts,0.25), pages },null,2));
}
