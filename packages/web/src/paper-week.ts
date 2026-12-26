/** The paper on a week just played (I522): what its rules may know, and the story it runs. */
import { pronounsOf, type TickResult, type World } from '@payoff/engine';
import { bigShowOf, chooseStory, isTold, mustLead, type Editions, type Told } from './paper-choice';
import { storiesFor, type Cast, type Fit } from './paper-rules';
import { nameIn, type WeekReport } from './report';
import { titleOf } from './title';

/** The company as the week left it. */
export const castOf = (w: World, week: number): Cast => ({
  name: (id) => nameIn(w, id), woman: (id) => pronounsOf(w.characters[id]).he !== 'he',
  side: (id) => { const x = w.wrestlers[id]; return !x || x.turnedWeek === week ? null : x.alignment; },
});

export function truths(rep: WeekReport, earlier: readonly WeekReport[], { world: w, events }: Pick<TickResult, 'world' | 'events'>, classic: string): Fit[] {
  const news = events.find((e) => e.type === 'market_stretch'), lineage = titleOf(w)?.lineage;
  return storiesFor({
    rep, earlier, classic, ...(lineage ? { lineage } : {}), ...(news ? { office: news.payload as { kind: string; cause: string; office: string } } : {}),
    cast: castOf(w, rep.week),
  });
}

/** `changed`: the advertised main event didn't run. `classic` is the December show's name, without its article. `read`: stories other careers have shown this player. */
export function weekStory(rep: WeekReport, earlier: readonly WeekReport[], result: Pick<TickResult, 'world' | 'events'>, classic: string, editions: Editions, changed: boolean, read?: ReadonlyMap<number, number>): Told | null {
  const must = mustLead(rep, changed);
  if (must?.length === 0) return null;
  const fits = truths(rep, earlier, result, classic), past = new Map(Object.entries(editions).flatMap(([week, e]) => isTold(e) ? [[Number(week), e] as const] : []));
  return chooseStory(must ? fits.filter((f) => must.includes(f.n)) : fits, past, rep.week, result.world.identity.seed, must ? undefined : bigShowOf(rep), read);
}
