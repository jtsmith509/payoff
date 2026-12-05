/**
 * Playtest assignments (D176, BETA-PLAN piece 5): the file `beta/assignments.json`, read by the beta's Worker (which hands
 * each tester the ones open to their cohort) and checked by the tests. Kept free of the engine so the Worker stays small.
 */
export type Difficulty = 'easy' | 'standard' | 'hard';
export interface Campaign { scenario: string; difficulty: Difficulty; seed: number }
export interface Assignment {
  id: string;
  /** A prepared position (positions.ts) by its ID, or a fresh campaign. */
  position?: string;
  campaign?: Campaign;
  /** Overrides the position's title and question. */
  title?: string;
  question?: string;
  /** Cohort letters, or `*` for every tester. */
  cohorts: string[];
  open: boolean;
  /**
   * The build a long-running test is held on (BETA-PLAN, pinning): its seven-character commit, archived as
   * `beta/builds/<build>.html` and served at `/b/<build>/`. Without it, the test runs on the current build.
   */
  build?: string;
}

const ID = /^[a-z0-9][a-z0-9-]{0,39}$/;
const COHORT = /^([A-Z]|\*)$/;
const DIFFICULTY = new Set(['easy', 'standard', 'hard']);
const BUILD = /^[0-9a-f]{7}$/;

/** The file's assignments, or an error naming the first thing wrong with it. */
export function parseAssignments(raw: unknown): Assignment[] {
  const list = (raw as { assignments?: unknown } | null)?.assignments;
  if (!Array.isArray(list)) throw new Error('assignments: expected { "assignments": [...] }');
  const seen = new Set<string>();
  return list.map((x: unknown, i): Assignment => {
    const a = x as Record<string, unknown>;
    const where = `assignments[${i}]`;
    if (typeof a?.id !== 'string' || !ID.test(a.id)) throw new Error(`${where}: id must be lowercase letters, digits and hyphens`);
    if (seen.has(a.id)) throw new Error(`${where}: id ${a.id} is used twice`);
    seen.add(a.id);
    if ((a.position === undefined) === (a.campaign === undefined)) throw new Error(`${a.id}: give a position or a campaign, not both`);
    if (a.position !== undefined && typeof a.position !== 'string') throw new Error(`${a.id}: position must be a position's ID`);
    let campaign: Campaign | undefined;
    if (a.campaign !== undefined) {
      const c = a.campaign as Record<string, unknown>;
      if (typeof c?.scenario !== 'string' || !DIFFICULTY.has(String(c.difficulty)) || !Number.isInteger(c.seed) || (c.seed as number) < 1) throw new Error(`${a.id}: a campaign needs a scenario, a difficulty (easy, standard, hard) and a territory number`);
      campaign = { scenario: c.scenario, difficulty: c.difficulty as Difficulty, seed: c.seed as number };
    }
    for (const k of ['title', 'question'] as const) if (a[k] !== undefined && (typeof a[k] !== 'string' || !(a[k] as string).trim())) throw new Error(`${a.id}: ${k} must be text`);
    if (campaign && (typeof a.title !== 'string' || typeof a.question !== 'string')) throw new Error(`${a.id}: a campaign needs a title and a question`);
    if (!Array.isArray(a.cohorts) || !a.cohorts.length || !a.cohorts.every((c) => typeof c === 'string' && COHORT.test(c))) throw new Error(`${a.id}: cohorts must be letters A-Z or *`);
    if (typeof a.open !== 'boolean') throw new Error(`${a.id}: open must be true or false`);
    if (a.build !== undefined && (typeof a.build !== 'string' || !BUILD.test(a.build))) throw new Error(`${a.id}: build must be a build's seven-character commit, as its report shows it`);
    return {
      id: a.id, ...(typeof a.position === 'string' ? { position: a.position } : {}), ...(campaign ? { campaign } : {}),
      ...(typeof a.title === 'string' ? { title: a.title } : {}), ...(typeof a.question === 'string' ? { question: a.question } : {}),
      cohorts: a.cohorts as string[], open: a.open, ...(typeof a.build === 'string' ? { build: a.build } : {}),
    };
  });
}

/** What a tester is given: the open assignments for their cohort (`*` for everyone). The owner sees every one. */
export const openTo = (list: readonly Assignment[], cohort: string | null, owner: boolean): Assignment[] =>
  list.filter((a) => owner || (a.open && (a.cohorts.includes('*') || (cohort !== null && a.cohorts.includes(cohort)))));

/** Where a pinned build is served (BETA-PLAN, pinning). */
export const pinnedPath = (build: string): string => `/b/${build}/`;
